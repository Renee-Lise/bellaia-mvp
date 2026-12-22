-- ═══════════════════════════════════════════════════════════════════════════════
-- 0180 — Bellaïa Academy, vague 2 : préférences synchronisées avec le compte, livrables réellement produits,
--        contenus de leçon (cours, exemple, étapes, livrable attendu), exercices pratiques avec corrigés côté serveur
--        seulement, grille de l'évaluation pratique finale (barème du support : 6 + 6 + 6 + 2 = 20 points).
-- PRÉPARÉE, NON APPLIQUÉE : application en production seulement après GO explicite de la fondatrice.
-- Retour arrière : rollback/0180_academy_vague2_rollback.sql
-- Principes :
--  • AJOUTS seulement (6 tables) ; aucune table existante modifiée ; dépend de 0179 ;
--  • espace confidentiel de la fondatrice : ses propres lignes, et elle seule (aucun autre compte) ;
--  • corrigés des exercices : table sans aucune règle navigateur (serveur seul), comme academy_quiz_reponses ;
--  • un livrable reste « déclaré » tant qu'il n'est pas vérifié ; la preuve (lien https ou description) est obligatoire ;
--  • aucun contenu de cours dans ce dépôt public : les exercices sont importés depuis les sources privées.
-- ═══════════════════════════════════════════════════════════════════════════════
begin;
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
commit;
