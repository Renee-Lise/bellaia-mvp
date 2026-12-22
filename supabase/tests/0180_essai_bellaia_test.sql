-- Essai 0180 v2 sur bellaia-test (socle minimal de 0179 + 0180 deux fois, contrôles, retour arrière, réapplication ;
-- transaction ANNULÉE). Généré ; ne jamais exécuter en production. Résultat v1 (4 tables) : 13/13 conformes le 22/12.
do $ESSAI$
declare r text[] := '{}'; n int; m180 text; tabs text[] := array['academy_preferences','academy_livrables','academy_exercices','academy_exercices_corriges','academy_lecon_contenus','academy_criteres'];
begin
  create table public.academy_programmes (id text primary key, titre text not null);
  create table public.academy_lecons (id uuid primary key default gen_random_uuid(), programme_id text references public.academy_programmes(id), code text, titre text);
  create table public.academy_competences (id uuid primary key default gen_random_uuid(), programme_id text references public.academy_programmes(id), code text, libelle text);
  alter table public.academy_programmes enable row level security; alter table public.academy_lecons enable row level security;
  grant select, insert on public.academy_programmes, public.academy_lecons to authenticated;
  create policy p1 on public.academy_programmes for all to authenticated using (public.is_fondatrice()) with check (public.is_fondatrice());
  create policy p2 on public.academy_lecons for all to authenticated using (public.is_fondatrice()) with check (public.is_fondatrice());
  m180 := $MIG2$
create table if not exists public.academy_preferences (
  profil_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  prefs jsonb not null default '{}'::jsonb check (jsonb_typeof(prefs) = 'object' and pg_column_size(prefs) <= 16384),
  maj timestamptz not null default now()
);
create table if not exists public.academy_livrables (
  id uuid primary key default gen_random_uuid(),
  profil_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  lecon_id uuid references public.academy_lecons(id) on delete set null,
  competence_id uuid references public.academy_competences(id) on delete set null,
  titre text not null check (length(btrim(titre)) between 3 and 200),
  preuve text not null check (length(btrim(preuve)) between 3 and 2000 and preuve !~* '^http://'),
  statut text not null default 'declare' check (statut in ('declare', 'verifie')),
  created_at timestamptz not null default now()
);
create index if not exists academy_livrables_profil on public.academy_livrables(profil_id, created_at desc);
create table if not exists public.academy_exercices (
  id uuid primary key default gen_random_uuid(),
  lecon_id uuid not null references public.academy_lecons(id) on delete cascade,
  numero int not null, consigne text not null, criteres jsonb, bareme numeric check (bareme is null or bareme > 0),
  unique (lecon_id, numero)
);
create table if not exists public.academy_lecon_contenus (
  lecon_id uuid primary key references public.academy_lecons(id) on delete cascade,
  objectif text, cours text, exemple text, etapes jsonb check (etapes is null or jsonb_typeof(etapes) = 'array'),
  livrable_attendu text, version text
);
create table if not exists public.academy_criteres (
  id uuid primary key default gen_random_uuid(),
  programme_id text not null references public.academy_programmes(id) on delete cascade,
  code text not null, titre text not null, max_points numeric not null check (max_points > 0),
  preuves jsonb check (preuves is null or jsonb_typeof(preuves) = 'array'), ordre int not null default 1,
  unique (programme_id, code)
);
create table if not exists public.academy_exercices_corriges (
  exercice_id uuid primary key references public.academy_exercices(id) on delete cascade,
  solution text not null
);

do $$ declare t text; begin
  foreach t in array array['academy_preferences','academy_livrables','academy_exercices','academy_exercices_corriges','academy_lecon_contenus','academy_criteres'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon', t);
  end loop;
  foreach t in array array['academy_preferences','academy_livrables'] loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('drop policy if exists %I on public.%I', t || '_fondatrice', t);
    execute format('create policy %I on public.%I for all to authenticated using (public.is_fondatrice() and profil_id = auth.uid()) with check (public.is_fondatrice() and profil_id = auth.uid())', t || '_fondatrice', t);
  end loop;
end $$;
do $$ declare t text; begin
  foreach t in array array['academy_exercices','academy_lecon_contenus','academy_criteres'] loop   -- catalogue : fondatrice seule
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('drop policy if exists %I on public.%I', t || '_fondatrice', t);
    execute format('create policy %I on public.%I for all to authenticated using (public.is_fondatrice()) with check (public.is_fondatrice())', t || '_fondatrice', t);
  end loop;
end $$;
revoke all on public.academy_exercices_corriges from authenticated;     -- corrigés : serveur seul, aucune règle

-- Interrupteur de maintenance (0178) : les nouvelles tables reçoivent le verrou, si 0178 est présente.
do $VERROU$
declare r record;
begin
  if to_regprocedure('public.bellaia_verrou_maintenance()') is null then return; end if;
  for r in select x as t from unnest(array['academy_preferences','academy_livrables','academy_exercices','academy_exercices_corriges','academy_lecon_contenus','academy_criteres']) x loop
    insert into public.bellaia_disponibilite_tables(table_name, pole, fonction) values (r.t, null, null) on conflict (table_name) do nothing;
    execute format('drop trigger if exists bellaia_verrou_maintenance on public.%I', r.t);
    execute format('create trigger bellaia_verrou_maintenance before insert or update or delete on public.%I for each statement execute function public.bellaia_verrou_maintenance()', r.t);
  end loop;
end $VERROU$;

$MIG2$;
  execute m180; execute m180;
  select count(*) into n from pg_tables where schemaname='public' and tablename = any(tabs); r := r || ('A tables : ' || n || '/6 (2 passages)');
  select count(*) into n from pg_class where relnamespace='public'::regnamespace and relname = any(tabs) and relkind='r' and relrowsecurity; r := r || ('B RLS : ' || n || '/6');
  select count(*) into n from unnest(tabs) x where has_table_privilege('anon','public.'||x,'select'); r := r || ('C anonyme : ' || n || ' (attendu 0)');
  r := r || ('D corrigés auth/anon : ' || has_table_privilege('authenticated','public.academy_exercices_corriges','select') || '/' || has_table_privilege('anon','public.academy_exercices_corriges','select'));
  perform set_config('request.jwt.claims', json_build_object('sub','cddc9e66-6e0f-4cd9-b7ba-b7d2b4c823d7','role','authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', 'cddc9e66-6e0f-4cd9-b7ba-b7d2b4c823d7', true);
  execute 'set local role authenticated';
  insert into public.academy_programmes values ('essai-prog', 'Programme fictif');
  insert into public.academy_lecons(programme_id, code, titre) values ('essai-prog', 'L1', 'Leçon fictive');
  insert into public.academy_lecon_contenus(lecon_id, objectif, etapes) select id, 'Objectif fictif', '["a","b"]' from public.academy_lecons;
  insert into public.academy_criteres(programme_id, code, titre, max_points, preuves) values ('essai-prog', 'c1', 'Critère fictif', 6, '["p"]');
  insert into public.academy_exercices(lecon_id, numero, consigne) select id, 1, 'Consigne fictive' from public.academy_lecons;
  insert into public.academy_preferences(prefs) values ('{"seuils":{"quiz":{"score":21}}}') on conflict (profil_id) do update set prefs = excluded.prefs, maj = now();
  insert into public.academy_preferences(prefs) values ('{"seuils":{"quiz":{"score":22}}}') on conflict (profil_id) do update set prefs = excluded.prefs, maj = now();
  insert into public.academy_livrables(titre, preuve) values ('Livrable fictif', 'https://exemple.invalid/x');
  select count(*) into n from public.academy_preferences where prefs->'seuils'->'quiz'->>'score' = '22'; r := r || ('E fondatrice : contenus, critères, exercice, livrable ; préférences mises à jour (upsert) ' || n || '/1');
  begin insert into public.academy_lecon_contenus(lecon_id, etapes) select id, '{"x":1}' from public.academy_lecons; r := r || text 'F ÉCHEC : étapes non tableau acceptées';
  exception when others then r := r || text 'F étapes invalides refusées OK'; end;
  begin perform 1 from public.academy_exercices_corriges; r := r || text 'G ÉCHEC : corrigés lisibles';
  exception when others then r := r || text 'G corrigés non lisibles (navigateur) OK'; end;
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub','c1b65cc2-53e8-4c31-86f6-c0e4285a469b','role','authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', 'c1b65cc2-53e8-4c31-86f6-c0e4285a469b', true);
  execute 'set local role authenticated';
  select (select count(*) from public.academy_preferences)+(select count(*) from public.academy_livrables)+(select count(*) from public.academy_exercices)+(select count(*) from public.academy_lecon_contenus)+(select count(*) from public.academy_criteres) into n;
  r := r || ('H cliente : lignes visibles ' || n || ' (attendu 0)');
  begin insert into public.academy_preferences(prefs) values ('{}'); r := r || text 'I ÉCHEC : préférences clientes';
  exception when others then r := r || text 'I préférences clientes refusées OK'; end;
  begin insert into public.academy_livrables(titre, preuve) values ('Intrusion', 'https://exemple.invalid'); r := r || text 'J ÉCHEC : livrable client';
  exception when others then r := r || text 'J livrable client refusé OK'; end;
  execute 'reset role';
  drop table if exists public.academy_exercices_corriges; drop table if exists public.academy_criteres; drop table if exists public.academy_lecon_contenus;
  drop table if exists public.academy_exercices; drop table if exists public.academy_livrables; drop table if exists public.academy_preferences;
  select count(*) into n from pg_tables where schemaname='public' and tablename = any(tabs); r := r || ('K retour arrière : ' || n || ' table restante (attendu 0)');
  execute m180;
  select count(*) into n from pg_tables where schemaname='public' and tablename = any(tabs); r := r || ('L réapplication : ' || n || '/6');
  raise exception 'ESSAI_0180_V2_ANNULE %', array_to_string(r, ' | ');
end $ESSAI$;
