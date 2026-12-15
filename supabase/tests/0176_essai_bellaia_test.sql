do $ESSAI$
declare r text[] := '{}'; n int; ok boolean;
begin
  execute $MIG$

create table if not exists public.bellaia_illustrations (
  id text primary key check (id ~ '^ILL-[A-Z]{3}-[0-9]{4}$'),
  nom text not null check (length(trim(nom)) > 0),
  categorie text not null check (categorie in ('alphabet','fruits','legumes','animaux','insectes','flore','objets','transports','metiers','monuments','paysages','culture_guyanaise','traditions','personnages','alimentation','monnaie','scolaire')),
  mots_cles text[] not null default '{}',
  statut text not null default 'brouillon' check (statut in ('a_produire','brouillon','pilote','validee','refusee','archivee')),
  version_active int,
  cree_par uuid default auth.uid(), cree_le timestamptz not null default now(), maj_le timestamptz not null default now()
);
create table if not exists public.bellaia_illustration_versions (
  illustration_id text not null references public.bellaia_illustrations(id) on delete restrict,
  n int not null check (n > 0),
  fichier text not null,                              -- chemin dans le compartiment privé « illustrations »
  sha256 text not null unique check (sha256 ~ '^[0-9a-f]{64}$'),
  largeur_px int not null check (largeur_px > 0), hauteur_px int not null check (hauteur_px > 0),
  source text not null check (length(trim(source)) > 0),
  droits text not null check (droits in ('creation_interne','licence_commerciale_explicite','domaine_public','outil_generatif_conditions_a_verifier','droits_non_verifies')),
  licence_url text, statut text not null default 'brouillon' check (statut in ('brouillon','pilote','validee','refusee','archivee')),
  note text, ajoutee_par uuid default auth.uid(), ajoutee_le timestamptz not null default now(),
  primary key (illustration_id, n)
);
create table if not exists public.bellaia_illustration_usages (
  support_type text not null check (support_type in ('fiche','imagier','abecedaire','livre','carte','jeu','imprimable')),
  support_id text not null, etat_support text not null default 'brouillon' check (etat_support in ('brouillon','publie')),
  illustration_id text not null references public.bellaia_illustrations(id) on delete restrict,
  version int, cadre_l_mm numeric not null check (cadre_l_mm > 0), cadre_h_mm numeric not null check (cadre_h_mm > 0),
  maj_le timestamptz not null default now(),
  primary key (support_type, support_id, illustration_id)
);
create table if not exists public.bellaia_illustration_journal (
  id bigint generated always as identity primary key, illustration_id text, action text not null, details jsonb not null default '{}',
  par uuid default auth.uid(), le timestamptz not null default now()
);

-- Versions : ajout seul
create or replace function public.bellaia_illustration_versions_garde() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'DELETE' then raise exception 'Une version d''illustration ne se supprime pas (historique conservé).'; end if;
  if (new.fichier, new.sha256, new.largeur_px, new.hauteur_px, new.source, new.droits, new.illustration_id, new.n)
     is distinct from (old.fichier, old.sha256, old.largeur_px, old.hauteur_px, old.source, old.droits, old.illustration_id, old.n) then
    raise exception 'Fichier, empreinte, dimensions, source et droits d''une version ne se modifient pas : ajouter une nouvelle version.';
  end if;
  if new.statut = 'validee' and old.statut <> 'validee' and not public.is_fondatrice() then raise exception 'Seule la fondatrice valide une illustration.'; end if;
  insert into public.bellaia_illustration_journal(illustration_id, action, details) values (new.illustration_id, 'version '||new.n||' : '||old.statut||' → '||new.statut, '{}'::jsonb);
  return new;
end $$;
drop trigger if exists bellaia_illustration_versions_garde on public.bellaia_illustration_versions;
create trigger bellaia_illustration_versions_garde before update or delete on public.bellaia_illustration_versions for each row execute function public.bellaia_illustration_versions_garde();

-- Illustrations : validation contrôlée
create or replace function public.bellaia_illustrations_garde() returns trigger language plpgsql security definer set search_path = public as $$
declare v record;
begin
  if tg_op = 'DELETE' then raise exception 'Une illustration ne se supprime pas : l''archiver.'; end if;
  if new.statut = 'validee' and (tg_op = 'INSERT' or old.statut is distinct from 'validee' or old.version_active is distinct from new.version_active) then
    if not public.is_fondatrice() then raise exception 'Seule la fondatrice valide une illustration.'; end if;
    select * into v from public.bellaia_illustration_versions where illustration_id = new.id and n = new.version_active;
    if not found then raise exception 'Version active introuvable.'; end if;
    if v.droits not in ('creation_interne','licence_commerciale_explicite','domaine_public') then raise exception 'Droits commerciaux non établis : validation impossible.'; end if;
    if greatest(v.largeur_px, v.hauteur_px) < 800 then raise exception 'Miniature : validation impossible.'; end if;
  end if;
  new.maj_le := now();
  if tg_op = 'UPDATE' then insert into public.bellaia_illustration_journal(illustration_id, action, details) values (new.id, 'fiche : '||old.statut||' → '||new.statut, jsonb_build_object('version_active', new.version_active)); end if;
  return new;
end $$;
drop trigger if exists bellaia_illustrations_garde on public.bellaia_illustrations;
create trigger bellaia_illustrations_garde before insert or update or delete on public.bellaia_illustrations for each row execute function public.bellaia_illustrations_garde();

-- Usages : jamais de remplacement silencieux d'un support publié ; un brouillon ne reçoit qu'une illustration validée
create or replace function public.bellaia_illustration_usages_garde() returns trigger language plpgsql security definer set search_path = public as $$
declare i record;
begin
  if tg_op = 'UPDATE' and new.version is distinct from old.version then
    if old.etat_support = 'publie' then raise exception 'Support publié : l''illustration ne change pas (republier manuellement une nouvelle version du support).'; end if;
    select * into i from public.bellaia_illustrations where id = new.illustration_id;
    if new.version is not null and (i.statut <> 'validee' or i.version_active is distinct from new.version) then raise exception 'Seule la version validée d''une illustration peut être posée dans un support.'; end if;
    insert into public.bellaia_illustration_journal(illustration_id, action, details)
      values (new.illustration_id, 'remplacement', jsonb_build_object('support', new.support_type||':'||new.support_id, 'avant', old.version, 'apres', new.version));
  end if;
  new.maj_le := now(); return new;
end $$;
drop trigger if exists bellaia_illustration_usages_garde on public.bellaia_illustration_usages;
create trigger bellaia_illustration_usages_garde before update on public.bellaia_illustration_usages for each row execute function public.bellaia_illustration_usages_garde();

-- Journal : ajout seul
create or replace function public.bellaia_illustration_journal_garde() returns trigger language plpgsql as $$ begin raise exception 'Journal en ajout seul.'; end $$;
drop trigger if exists bellaia_illustration_journal_garde on public.bellaia_illustration_journal;
create trigger bellaia_illustration_journal_garde before update or delete on public.bellaia_illustration_journal for each row execute function public.bellaia_illustration_journal_garde();

revoke all on function public.bellaia_illustration_versions_garde(), public.bellaia_illustrations_garde(), public.bellaia_illustration_usages_garde() from public, anon, authenticated;

-- Droits : fondatrice ; assistante éditoriale selon ses permissions existantes (EDITIONS)
alter table public.bellaia_illustrations enable row level security;
alter table public.bellaia_illustration_versions enable row level security;
alter table public.bellaia_illustration_usages enable row level security;
alter table public.bellaia_illustration_journal enable row level security;
revoke all on public.bellaia_illustrations, public.bellaia_illustration_versions, public.bellaia_illustration_usages, public.bellaia_illustration_journal from anon;
do $$ declare t text; begin
  foreach t in array array['bellaia_illustrations','bellaia_illustration_versions','bellaia_illustration_usages'] loop
    execute format('drop policy if exists %1$s_lire on public.%1$s', t);
    execute format('create policy %1$s_lire on public.%1$s for select to authenticated using (public.is_fondatrice() or public.a_permission(''editions.ressources.consulter'', ''EDITIONS''))', t);
    execute format('drop policy if exists %1$s_ecrire on public.%1$s', t);
    execute format('create policy %1$s_ecrire on public.%1$s for insert to authenticated with check (public.is_fondatrice() or public.a_permission(''editions.fiches.creer'', ''EDITIONS''))', t);
    execute format('drop policy if exists %1$s_modifier on public.%1$s', t);
    execute format('create policy %1$s_modifier on public.%1$s for update to authenticated using (public.is_fondatrice() or public.a_permission(''editions.brouillons.modifier'', ''EDITIONS'')) with check (public.is_fondatrice() or public.a_permission(''editions.brouillons.modifier'', ''EDITIONS''))', t);
  end loop;
end $$;
drop policy if exists bellaia_illustration_journal_lire on public.bellaia_illustration_journal;
create policy bellaia_illustration_journal_lire on public.bellaia_illustration_journal for select to authenticated using (public.is_fondatrice());

-- Compartiment privé
insert into storage.buckets (id, name, public) values ('illustrations', 'illustrations', false) on conflict (id) do update set public = false;
drop policy if exists illustrations_lire on storage.objects;
create policy illustrations_lire on storage.objects for select to authenticated using (bucket_id = 'illustrations' and (public.is_fondatrice() or public.a_permission('editions.ressources.consulter', 'EDITIONS')));
drop policy if exists illustrations_deposer on storage.objects;
create policy illustrations_deposer on storage.objects for insert to authenticated with check (bucket_id = 'illustrations' and (public.is_fondatrice() or public.a_permission('editions.fiches.creer', 'EDITIONS')));

$MIG$;
  -- fondatrice
  perform set_config('request.jwt.claims', json_build_object('sub','cddc9e66-6e0f-4cd9-b7ba-b7d2b4c823d7','role','authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', 'cddc9e66-6e0f-4cd9-b7ba-b7d2b4c823d7', true);
  execute 'set local role authenticated';
  insert into public.bellaia_illustrations(id, nom, categorie) values ('ILL-FRU-0001','Ananas','fruits');
  insert into public.bellaia_illustration_versions(illustration_id,n,fichier,sha256,largeur_px,hauteur_px,source,droits) values
    ('ILL-FRU-0001',1,'fruits/ananas_v1.png',repeat('a',64),3000,3000,'Essai','licence_commerciale_explicite'),
    ('ILL-FRU-0001',2,'fruits/ananas_v2.png',repeat('b',64),3000,3000,'Essai','outil_generatif_conditions_a_verifier');
  r := r || text 'A fondatrice crée illustration + 2 versions : OK';
  begin update public.bellaia_illustration_versions set sha256 = repeat('c',64) where n = 1; r := r || text 'B réécriture sha : ÉCHEC'; exception when others then r := r || text 'B réécriture sha refusée : OK'; end;
  begin delete from public.bellaia_illustration_versions where n = 1; r := r || ('C suppression version : ' || case when (select count(*) from public.bellaia_illustration_versions where n=1)=0 then 'ÉCHEC' else 'OK (0 ligne, RLS)' end); exception when others then r := r || text 'C suppression version refusée : OK'; end;
  begin update public.bellaia_illustrations set statut='validee', version_active=2 where id='ILL-FRU-0001'; r := r || text 'D validation sans droits commerciaux : ÉCHEC'; exception when others then r := r || text 'D validation sans droits commerciaux refusée : OK'; end;
  update public.bellaia_illustrations set statut='validee', version_active=1 where id='ILL-FRU-0001';
  r := r || text 'E validation v1 (licence) : OK';
  insert into public.bellaia_illustration_usages(support_type,support_id,etat_support,illustration_id,version,cadre_l_mm,cadre_h_mm) values
    ('fiche','GSCP-001','brouillon','ILL-FRU-0001',null,40,40),('livre','ABC','publie','ILL-FRU-0001',null,60,60);
  update public.bellaia_illustration_usages set version=1 where support_id='GSCP-001';
  r := r || text 'F brouillon reçoit la version validée : OK';
  begin update public.bellaia_illustration_usages set version=1 where support_id='ABC'; r := r || text 'G support publié modifié : ÉCHEC'; exception when others then r := r || text 'G support publié protégé : OK'; end;
  begin update public.bellaia_illustration_usages set version=2 where support_id='GSCP-001'; r := r || text 'H version non validée posée : ÉCHEC'; exception when others then r := r || text 'H version non validée refusée : OK'; end;
  select count(*) into n from public.bellaia_illustration_journal; r := r || ('I journal : ' || n || ' entrée(s)');
  begin update public.bellaia_illustration_journal set action='x'; r := r || case when (select count(*) from public.bellaia_illustration_journal where action='x')>0 then 'J journal modifiable : ÉCHEC' else 'J journal non modifiable (RLS) : OK' end; exception when others then r := r || text 'J journal en ajout seul : OK'; end;
  -- compte sans permission
  perform set_config('request.jwt.claims', json_build_object('sub','00000000-0000-0000-0000-00000000abcd','role','authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000abcd', true);
  select count(*) into n from public.bellaia_illustrations; r := r || ('K compte sans permission voit ' || n || ' illustration(s) : ' || case when n=0 then 'OK' else 'ÉCHEC' end);
  begin insert into public.bellaia_illustrations(id,nom,categorie) values ('ILL-FRU-0002','X','fruits'); r := r || text 'L compte sans permission crée : ÉCHEC'; exception when others then r := r || text 'L création refusée : OK'; end;
  execute 'reset role';
  select not has_table_privilege('anon','public.bellaia_illustrations','select') into ok; r := r || ('M anon sans accès : ' || case when ok then 'OK' else 'ÉCHEC' end);
  select (select public from storage.buckets where id='illustrations') = false into ok; r := r || ('N compartiment privé : ' || case when ok then 'OK' else 'ÉCHEC' end);
  raise exception 'ESSAI_0176_ANNULE %', array_to_string(r, ' | ');
end $ESSAI$;