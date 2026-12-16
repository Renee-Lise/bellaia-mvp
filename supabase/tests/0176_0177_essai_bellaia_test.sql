do $ESSAI$
declare r text[] := '{}'; n int; ok boolean; x text; j jsonb;
begin
  execute $MIG$
-- ═══════════════════════════════════════════════════════════
-- 0176 — Bibliothèque centralisée d'illustrations (Bella'Studio Éditions). Préparée le 15/12/2026, révisée le 16/12/2026
-- (GO conditionnel du 16/12 : droits ChatGPT, métadonnées d'origine, séparation adulte/jeunesse, doublons).
-- Application : GO spécifique de la fondatrice obligatoire. Retour arrière : rollback/0176_bibliotheque_illustrations_rollback.sql
-- Règles serveur (miroir de src/modules/illustrations/bibliotheque.ts) :
--  • versions en ajout seul (fichier, empreinte, dimensions, source et droits jamais réécrits ; aucune suppression) ;
--  • validation par la fondatrice uniquement, droits commerciaux établis, pas de miniature (< 800 px) ;
--  • un support PUBLIÉ ne change jamais d'illustration silencieusement ; un brouillon ne reçoit qu'une illustration validée ;
--  • journal des interventions en ajout seul ; compartiment de stockage privé ;
--  • public : jeunesse / tous publics / adulte ; une illustration adulte n'est visible que de la fondatrice et ne peut
--    jamais être posée dans un support jeunesse ; pas deux fiches de même nom dans une catégorie, pas deux fichiers identiques ;
--  • images générées (ChatGPT…) : « usage commercial sous réserve des conditions applicables et des droits de tiers » —
--    jamais présentées comme libres de droits ni exclusives ; outil, date, consigne et conditions obligatoires.
-- Réutilise is_fondatrice() et a_permission() (déjà en production).
-- ═══════════════════════════════════════════════════════════

create table if not exists public.bellaia_illustrations (
  id text primary key check (id ~ '^ILL-[A-Z]{3}-[0-9]{4}$'),
  nom text not null check (length(trim(nom)) > 0),
  categorie text not null check (categorie in ('alphabet','fruits','legumes','animaux','insectes','flore','objets','transports','metiers','monuments','paysages','culture_guyanaise','traditions','personnages','alimentation','monnaie','scolaire')),
  mots_cles text[] not null default '{}',
  statut text not null default 'brouillon' check (statut in ('a_produire','brouillon','pilote','validee','refusee','archivee')),
  public_cible text not null default 'jeunesse' check (public_cible in ('jeunesse','tous_publics','adulte')),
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
  droits text not null check (droits in ('creation_interne','licence_commerciale_explicite','domaine_public','outil_generatif_usage_commercial_sous_reserve','outil_generatif_conditions_a_verifier','droits_non_verifies')),
  licence_url text,                                   -- conditions d'utilisation consultées (adresse officielle)
  outil text,                                         -- origine : outil ou auteur (ex. « ChatGPT (OpenAI) »)
  cree_le_origine date,                               -- date de création de l'original
  consigne text,                                      -- consigne de génération (images générées)
  restrictions text,                                  -- restrictions éventuelles (droits de tiers, marques, personnes…)
  check (droits <> 'outil_generatif_usage_commercial_sous_reserve' or (outil is not null and cree_le_origine is not null and length(trim(coalesce(consigne,''))) > 0 and licence_url ~ '^https://')), statut text not null default 'brouillon' check (statut in ('brouillon','pilote','validee','refusee','archivee')),
  note text, ajoutee_par uuid default auth.uid(), ajoutee_le timestamptz not null default now(),
  primary key (illustration_id, n)
);
create table if not exists public.bellaia_illustration_usages (
  support_type text not null check (support_type in ('fiche','imagier','abecedaire','livre','carte','jeu','imprimable')),
  support_id text not null, public_support text not null default 'jeunesse' check (public_support in ('jeunesse','tous_publics','adulte')), etat_support text not null default 'brouillon' check (etat_support in ('brouillon','publie')),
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
    if v.droits not in ('creation_interne','licence_commerciale_explicite','domaine_public','outil_generatif_usage_commercial_sous_reserve') then raise exception 'Droits commerciaux non établis : validation impossible.'; end if;
    if greatest(v.largeur_px, v.hauteur_px) < 800 then raise exception 'Miniature : validation impossible.'; end if;
  end if;
  new.maj_le := now();
  if tg_op = 'UPDATE' then insert into public.bellaia_illustration_journal(illustration_id, action, details) values (new.id, 'fiche : '||old.statut||' → '||new.statut, jsonb_build_object('version_active', new.version_active)); end if;
  return new;
end $$;
drop trigger if exists bellaia_illustrations_garde on public.bellaia_illustrations;
create trigger bellaia_illustrations_garde before insert or update or delete on public.bellaia_illustrations for each row execute function public.bellaia_illustrations_garde();

-- Usages : jamais de remplacement silencieux d'un support publié ; un brouillon ne reçoit qu'une illustration validée ;
-- séparation stricte : une illustration adulte ne va jamais dans un support jeunesse ou tous publics.
create or replace function public.bellaia_illustration_usages_garde() returns trigger language plpgsql security definer set search_path = public as $$
declare i record;
begin
  select * into i from public.bellaia_illustrations where id = new.illustration_id;
  if i.public_cible = 'adulte' and new.public_support <> 'adulte' then raise exception 'Séparation adulte / jeunesse : illustration adulte interdite dans ce support.'; end if;
  if new.public_support = 'adulte' and i.public_cible = 'jeunesse' then raise exception 'Séparation adulte / jeunesse : illustration jeunesse interdite dans un support adulte.'; end if;
  if tg_op = 'INSERT' then
    if new.version is not null and (i.statut <> 'validee' or i.version_active is distinct from new.version) then raise exception 'Seule la version validée d''une illustration peut être posée dans un support.'; end if;
  elsif new.version is distinct from old.version then
    if old.etat_support = 'publie' then raise exception 'Support publié : l''illustration ne change pas (republier manuellement une nouvelle version du support).'; end if;
    if new.version is not null and (i.statut <> 'validee' or i.version_active is distinct from new.version) then raise exception 'Seule la version validée d''une illustration peut être posée dans un support.'; end if;
    insert into public.bellaia_illustration_journal(illustration_id, action, details)
      values (new.illustration_id, 'remplacement', jsonb_build_object('support', new.support_type||':'||new.support_id, 'avant', old.version, 'apres', new.version));
  end if;
  if tg_op = 'UPDATE' and (new.public_support, new.support_type, new.support_id, new.illustration_id) is distinct from (old.public_support, old.support_type, old.support_id, old.illustration_id) and old.etat_support = 'publie' then
    raise exception 'Support publié : son identité ne change pas.';
  end if;
  new.maj_le := now(); return new;
end $$;
drop trigger if exists bellaia_illustration_usages_garde on public.bellaia_illustration_usages;
create trigger bellaia_illustration_usages_garde before insert or update on public.bellaia_illustration_usages for each row execute function public.bellaia_illustration_usages_garde();

-- Doublons : une seule fiche par nom dans une catégorie (l'empreinte des fichiers est déjà unique)
create unique index if not exists bellaia_illustrations_nom_unique on public.bellaia_illustrations (categorie, lower(trim(nom)));
-- Le public d'une illustration déjà posée dans un support ne s'élargit pas vers l'adulte
create or replace function public.bellaia_illustrations_public_garde() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.public_cible is distinct from old.public_cible and exists (select 1 from public.bellaia_illustration_usages u where u.illustration_id = new.id and u.public_support is distinct from new.public_cible and (new.public_cible = 'adulte' or u.public_support = 'adulte')) then
    raise exception 'Séparation adulte / jeunesse : ce changement de public toucherait des supports existants.';
  end if;
  return new;
end $$;
drop trigger if exists bellaia_illustrations_public_garde on public.bellaia_illustrations;
create trigger bellaia_illustrations_public_garde before update on public.bellaia_illustrations for each row execute function public.bellaia_illustrations_public_garde();

-- Journal : ajout seul
create or replace function public.bellaia_illustration_journal_garde() returns trigger language plpgsql as $$ begin raise exception 'Journal en ajout seul.'; end $$;
drop trigger if exists bellaia_illustration_journal_garde on public.bellaia_illustration_journal;
create trigger bellaia_illustration_journal_garde before update or delete on public.bellaia_illustration_journal for each row execute function public.bellaia_illustration_journal_garde();

revoke all on function public.bellaia_illustration_versions_garde(), public.bellaia_illustrations_garde(), public.bellaia_illustration_usages_garde(), public.bellaia_illustrations_public_garde() from public, anon, authenticated;

-- Droits : fondatrice ; assistante éditoriale selon ses permissions existantes (EDITIONS)
alter table public.bellaia_illustrations enable row level security;
alter table public.bellaia_illustration_versions enable row level security;
alter table public.bellaia_illustration_usages enable row level security;
alter table public.bellaia_illustration_journal enable row level security;
revoke all on public.bellaia_illustrations, public.bellaia_illustration_versions, public.bellaia_illustration_usages, public.bellaia_illustration_journal from anon;
-- Les illustrations ADULTES ne sont visibles et modifiables que par la fondatrice.
create or replace function public.bellaia_illustration_accessible(p_id text, p_perm text) returns boolean language sql stable security definer set search_path = public as $$
  select public.is_fondatrice() or (public.a_permission(p_perm, 'EDITIONS') and exists (select 1 from public.bellaia_illustrations i where i.id = p_id and i.public_cible <> 'adulte'));
$$;
revoke all on function public.bellaia_illustration_accessible(text, text) from public, anon;
grant execute on function public.bellaia_illustration_accessible(text, text) to authenticated;
drop policy if exists bellaia_illustrations_lire on public.bellaia_illustrations;
create policy bellaia_illustrations_lire on public.bellaia_illustrations for select to authenticated using (public.is_fondatrice() or (public_cible <> 'adulte' and public.a_permission('editions.ressources.consulter', 'EDITIONS')));
drop policy if exists bellaia_illustrations_ecrire on public.bellaia_illustrations;
create policy bellaia_illustrations_ecrire on public.bellaia_illustrations for insert to authenticated with check (public.is_fondatrice() or (public_cible <> 'adulte' and public.a_permission('editions.fiches.creer', 'EDITIONS')));
drop policy if exists bellaia_illustrations_modifier on public.bellaia_illustrations;
create policy bellaia_illustrations_modifier on public.bellaia_illustrations for update to authenticated using (public.is_fondatrice() or (public_cible <> 'adulte' and public.a_permission('editions.brouillons.modifier', 'EDITIONS'))) with check (public.is_fondatrice() or (public_cible <> 'adulte' and public.a_permission('editions.brouillons.modifier', 'EDITIONS')));
do $$ declare t text; begin
  foreach t in array array['bellaia_illustration_versions','bellaia_illustration_usages'] loop
    execute format('drop policy if exists %1$s_lire on public.%1$s', t);
    execute format('create policy %1$s_lire on public.%1$s for select to authenticated using (public.bellaia_illustration_accessible(illustration_id, ''editions.ressources.consulter''))', t);
    execute format('drop policy if exists %1$s_ecrire on public.%1$s', t);
    execute format('create policy %1$s_ecrire on public.%1$s for insert to authenticated with check (public.bellaia_illustration_accessible(illustration_id, ''editions.fiches.creer''))', t);
    execute format('drop policy if exists %1$s_modifier on public.%1$s', t);
    execute format('create policy %1$s_modifier on public.%1$s for update to authenticated using (public.bellaia_illustration_accessible(illustration_id, ''editions.brouillons.modifier'')) with check (public.bellaia_illustration_accessible(illustration_id, ''editions.brouillons.modifier''))', t);
  end loop;
end $$;
drop policy if exists bellaia_illustration_journal_lire on public.bellaia_illustration_journal;
create policy bellaia_illustration_journal_lire on public.bellaia_illustration_journal for select to authenticated using (public.is_fondatrice());

-- Compartiment privé
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('illustrations', 'illustrations', false, 52428800, array['image/png','image/jpeg','image/webp','image/tiff','image/svg+xml','application/pdf'])
  on conflict (id) do update set public = false;
drop policy if exists illustrations_lire on storage.objects;
create policy illustrations_lire on storage.objects for select to authenticated using (bucket_id = 'illustrations' and (public.is_fondatrice() or public.a_permission('editions.ressources.consulter', 'EDITIONS')));
drop policy if exists illustrations_deposer on storage.objects;
create policy illustrations_deposer on storage.objects for insert to authenticated with check (bucket_id = 'illustrations' and (public.is_fondatrice() or public.a_permission('editions.fiches.creer', 'EDITIONS')));

$MIG$;
  execute $MIG$
-- ═══════════════════════════════════════════════════════════
-- 0177 — Disponibilité et maintenance (Bellaïa One). Préparée le 15/12/2026, révisée le 16/12/2026 (GO conditionnel :
-- profils partenaires, comptes à plusieurs rôles, identification par le serveur). GO spécifique requis.
-- Retour arrière : rollback/0177_disponibilite_maintenance_rollback.sql
--  • une seule configuration (ligne id = 1), modifiable par la fondatrice uniquement, versionnée ;
--  • journal des interventions en ajout seul ;
--  • disponibilite_publique() : configuration SANS la liste des comptes autorisés (lisible par tous, y compris anon) ;
--  • disponibilite_compte_autorise() : vrai seulement pour le compte appelant s'il figure dans la liste (accès réservé) ;
--  • disponibilite_mes_profils() : TOUS les profils du compte appelant, calculés par la base (fondatrice, rôles actifs,
--    hôte BSH, profil « partenaire » ou « cliente » de profiles) ; lecture seule ;
--  • ne touche à aucun rôle ni aucune permission (aucune écriture hors de ses deux tables).
-- ═══════════════════════════════════════════════════════════

create table if not exists public.bellaia_disponibilite (
  id int primary key default 1 check (id = 1),
  config jsonb not null default '{"version":0,"general":null,"autorises":[],"profils":{},"poles":{},"fonctions":{},"signature":"Bella''Studio — L''excellence se construit."}',
  version int not null default 0,
  maj_par uuid, maj_le timestamptz not null default now()
);
insert into public.bellaia_disponibilite (id) values (1) on conflict (id) do nothing;
create table if not exists public.bellaia_disponibilite_journal (
  id bigint generated always as identity primary key, version int not null, resume text not null, config jsonb not null,
  par uuid default auth.uid(), le timestamptz not null default now()
);

create or replace function public.bellaia_disponibilite_garde() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'DELETE' then raise exception 'La configuration de disponibilité ne se supprime pas.'; end if;
  if not public.is_fondatrice() then raise exception 'Seule la fondatrice modifie la disponibilité.'; end if;
  if coalesce(new.config->'profils', '{}'::jsonb) ? 'fondatrice' then raise exception 'Le profil fondatrice ne peut pas être fermé.'; end if;
  new.version := old.version + 1; new.maj_par := auth.uid(); new.maj_le := now();
  new.config := jsonb_set(new.config, '{version}', to_jsonb(new.version));
  insert into public.bellaia_disponibilite_journal(version, resume, config) values (new.version, coalesce(new.config->>'resume', 'modification'), new.config - 'resume');
  new.config := new.config - 'resume';
  return new;
end $$;
drop trigger if exists bellaia_disponibilite_garde on public.bellaia_disponibilite;
create trigger bellaia_disponibilite_garde before update or delete on public.bellaia_disponibilite for each row execute function public.bellaia_disponibilite_garde();
create or replace function public.bellaia_disponibilite_journal_garde() returns trigger language plpgsql as $$ begin raise exception 'Journal en ajout seul.'; end $$;
drop trigger if exists bellaia_disponibilite_journal_garde on public.bellaia_disponibilite_journal;
create trigger bellaia_disponibilite_journal_garde before update or delete on public.bellaia_disponibilite_journal for each row execute function public.bellaia_disponibilite_journal_garde();

create or replace function public.disponibilite_publique() returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce((select config - 'autorises' || jsonb_build_object('autorises', '[]'::jsonb) from public.bellaia_disponibilite where id = 1), '{}'::jsonb)
$$;
create or replace function public.disponibilite_compte_autorise() returns boolean language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and exists (select 1 from public.bellaia_disponibilite d where d.id = 1 and d.config->'autorises' ? auth.uid()::text)
$$;
-- Profils du compte appelant, pour le contrôle serveur de la maintenance. Lecture seule.
-- Rôles qualite / autre / fondatrice_pole = « collaborateur » (personnel, jamais « cliente »). Rôles révoqués ignorés.
create or replace function public.disponibilite_mes_profils() returns jsonb language sql stable security definer set search_path = public as $$
  select case
    when auth.uid() is null then jsonb_build_object('profils', jsonb_build_array('visiteur'), 'compte', null)
    when public.is_fondatrice() then jsonb_build_object('profils', jsonb_build_array('fondatrice'), 'compte', auth.uid())
    else jsonb_build_object('compte', auth.uid(), 'profils', coalesce((
      select jsonb_agg(distinct p order by p) from (
        select case when r.role in ('qualite','autre','fondatrice_pole') then 'collaborateur' else r.role end as p
          from public.bellaia_roles r where r.user_id = auth.uid() and r.statut = 'actif'
        union select 'hote' where public.est_hote_bsh()
        union select case when pr.role in ('client','cliente') then 'cliente' else pr.role end
          from public.profiles pr where pr.id = auth.uid()
      ) s where p in ('cliente','prestataire','partenaire','hote','assistante','collaborateur','fournisseur')
    ), '["cliente"]'::jsonb))
  end
$$;
revoke all on function public.disponibilite_mes_profils() from public;
grant execute on function public.disponibilite_mes_profils() to anon, authenticated;
revoke all on function public.bellaia_disponibilite_garde() from public, anon, authenticated;
grant execute on function public.disponibilite_publique() to anon, authenticated;
grant execute on function public.disponibilite_compte_autorise() to authenticated;

alter table public.bellaia_disponibilite enable row level security;
alter table public.bellaia_disponibilite_journal enable row level security;
revoke all on public.bellaia_disponibilite, public.bellaia_disponibilite_journal from anon;
drop policy if exists disponibilite_lire on public.bellaia_disponibilite;
create policy disponibilite_lire on public.bellaia_disponibilite for select to authenticated using (public.is_fondatrice());
drop policy if exists disponibilite_modifier on public.bellaia_disponibilite;
create policy disponibilite_modifier on public.bellaia_disponibilite for update to authenticated using (public.is_fondatrice()) with check (public.is_fondatrice());
drop policy if exists disponibilite_journal_lire on public.bellaia_disponibilite_journal;
create policy disponibilite_journal_lire on public.bellaia_disponibilite_journal for select to authenticated using (public.is_fondatrice());

$MIG$;
  -- fondatrice (bellaia-test)
  perform set_config('request.jwt.claims', json_build_object('sub','cddc9e66-6e0f-4cd9-b7ba-b7d2b4c823d7','role','authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', 'cddc9e66-6e0f-4cd9-b7ba-b7d2b4c823d7', true);
  execute 'set local role authenticated';
  insert into public.bellaia_illustrations(id, nom, categorie) values ('ILL-FRU-0001','Ananas','fruits');
  insert into public.bellaia_illustration_versions(illustration_id,n,fichier,sha256,largeur_px,hauteur_px,source,droits) values
    ('ILL-FRU-0001',1,'fruits/ananas_v1.png',repeat('a',64),3000,3000,'Essai','licence_commerciale_explicite'),
    ('ILL-FRU-0001',2,'fruits/ananas_v2.png',repeat('b',64),3000,3000,'Essai','outil_generatif_conditions_a_verifier');
  r := r || text 'A fondatrice crée illustration + 2 versions : OK';
  begin update public.bellaia_illustration_versions set sha256 = repeat('c',64) where n = 1; r := r || text 'B réécriture sha : ÉCHEC'; exception when others then r := r || text 'B réécriture sha refusée : OK'; end;
  begin delete from public.bellaia_illustration_versions where n = 1; r := r || ('C suppression version : ' || case when (select count(*) from public.bellaia_illustration_versions where n=1)=0 then 'ÉCHEC' else 'OK (0 ligne)' end); exception when others then r := r || text 'C suppression version refusée : OK'; end;
  begin update public.bellaia_illustrations set statut='validee', version_active=2 where id='ILL-FRU-0001'; r := r || text 'D validation « conditions à vérifier » : ÉCHEC'; exception when others then r := r || text 'D validation « conditions à vérifier » refusée : OK'; end;
  update public.bellaia_illustrations set statut='validee', version_active=1 where id='ILL-FRU-0001';
  r := r || text 'E validation v1 (licence) : OK';
  insert into public.bellaia_illustration_usages(support_type,support_id,etat_support,illustration_id,version,cadre_l_mm,cadre_h_mm) values
    ('fiche','GSCP-001','brouillon','ILL-FRU-0001',null,40,40),('livre','ABC','publie','ILL-FRU-0001',null,60,60);
  update public.bellaia_illustration_usages set version=1 where support_id='GSCP-001';
  r := r || text 'F brouillon reçoit la version validée : OK';
  begin update public.bellaia_illustration_usages set version=1 where support_id='ABC'; r := r || text 'G support publié modifié : ÉCHEC'; exception when others then r := r || text 'G support publié protégé : OK'; end;
  begin update public.bellaia_illustration_usages set version=2 where support_id='GSCP-001'; r := r || text 'H version non validée posée : ÉCHEC'; exception when others then r := r || text 'H version non validée refusée : OK'; end;
  select count(*) into n from public.bellaia_illustration_journal; r := r || ('I journal : ' || n || ' entrée(s)');
  begin update public.bellaia_illustration_journal set action='x'; r := r || case when (select count(*) from public.bellaia_illustration_journal where action='x')>0 then 'J journal modifiable : ÉCHEC' else 'J journal non modifiable : OK' end; exception when others then r := r || text 'J journal en ajout seul : OK'; end;
  -- Images ChatGPT : usage commercial sous réserve, métadonnées obligatoires
  insert into public.bellaia_illustrations(id, nom, categorie) values ('ILL-ANI-0001','Iguane','animaux');
  begin insert into public.bellaia_illustration_versions(illustration_id,n,fichier,sha256,largeur_px,hauteur_px,source,droits,outil) values ('ILL-ANI-0001',1,'animaux/iguane.png',repeat('d',64),2048,2048,'ChatGPT','outil_generatif_usage_commercial_sous_reserve','ChatGPT (OpenAI)'); r := r || text 'O image générée sans consigne ni conditions : ÉCHEC'; exception when others then r := r || text 'O image générée sans consigne ni conditions refusée : OK'; end;
  insert into public.bellaia_illustration_versions(illustration_id,n,fichier,sha256,largeur_px,hauteur_px,source,droits,outil,cree_le_origine,consigne,licence_url,restrictions) values ('ILL-ANI-0001',1,'animaux/iguane.png',repeat('d',64),2048,2048,'ChatGPT','outil_generatif_usage_commercial_sous_reserve','ChatGPT (OpenAI)','2026-12-16','Iguane vert réaliste, fond blanc','https://openai.com/fr-FR/policies/eu-terms-of-use/','Non exclusive ; droits de tiers réservés');
  update public.bellaia_illustrations set statut='validee', version_active=1 where id='ILL-ANI-0001';
  r := r || text 'P image ChatGPT complète validée (sous réserve) : OK';
  begin insert into public.bellaia_illustration_versions(illustration_id,n,fichier,sha256,largeur_px,hauteur_px,source,droits) values ('ILL-ANI-0001',2,'animaux/iguane_copie.png',repeat('d',64),2048,2048,'Essai','creation_interne'); r := r || text 'Q fichier en double : ÉCHEC'; exception when others then r := r || text 'Q fichier en double refusé : OK'; end;
  begin insert into public.bellaia_illustrations(id, nom, categorie) values ('ILL-FRU-0009',' ananas ','fruits'); r := r || text 'R fiche en double : ÉCHEC'; exception when others then r := r || text 'R fiche en double refusée : OK'; end;
  -- Séparation adulte / jeunesse
  insert into public.bellaia_illustrations(id, nom, categorie, public_cible) values ('ILL-PER-0001','Silhouette','personnages','adulte');
  begin insert into public.bellaia_illustration_usages(support_type,support_id,illustration_id,cadre_l_mm,cadre_h_mm) values ('fiche','GSCP-002','ILL-PER-0001',40,40); r := r || text 'S adulte dans support jeunesse : ÉCHEC'; exception when others then r := r || text 'S adulte dans support jeunesse refusée : OK'; end;
  begin insert into public.bellaia_illustration_usages(support_type,support_id,public_support,illustration_id,cadre_l_mm,cadre_h_mm) values ('livre','ADULTE-1','adulte','ILL-FRU-0001',40,40); r := r || text 'T jeunesse dans support adulte : ÉCHEC'; exception when others then r := r || text 'T jeunesse dans support adulte refusée : OK'; end;
  begin update public.bellaia_illustrations set public_cible='adulte' where id='ILL-FRU-0001'; r := r || text 'U bascule vers adulte d''une image posée en jeunesse : ÉCHEC'; exception when others then r := r || text 'U bascule vers adulte refusée : OK'; end;
  -- assistante éditoriale fictive de bellaia-test (permissions EDITIONS existantes)
  perform set_config('request.jwt.claims', json_build_object('sub','9eb6d024-477a-4e41-8ffc-dd8879fd46e9','role','authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', '9eb6d024-477a-4e41-8ffc-dd8879fd46e9', true);
  select count(*) into n from public.bellaia_illustrations; r := r || ('V assistante voit ' || n || ' illustration(s) (2 attendues, jamais l''adulte) : ' || case when n=2 and not exists (select 1 from public.bellaia_illustrations where public_cible='adulte') then 'OK' else 'ÉCHEC' end);
  begin insert into public.bellaia_illustrations(id,nom,categorie,public_cible) values ('ILL-PER-0002','Y','personnages','adulte'); r := r || text 'W assistante crée une illustration adulte : ÉCHEC'; exception when others then r := r || text 'W création adulte par l''assistante refusée : OK'; end;
  begin update public.bellaia_illustrations set statut='validee', version_active=1 where id='ILL-ANI-0001' and false; insert into public.bellaia_illustrations(id,nom,categorie,statut,version_active) values ('ILL-LEG-0001','Z','legumes','validee',1); r := r || text 'X assistante valide : ÉCHEC'; exception when others then r := r || text 'X validation par l''assistante refusée : OK'; end;
  -- compte sans permission
  perform set_config('request.jwt.claims', json_build_object('sub','00000000-0000-0000-0000-00000000abcd','role','authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000abcd', true);
  select count(*) into n from public.bellaia_illustrations; r := r || ('K compte sans permission voit ' || n || ' illustration(s) : ' || case when n=0 then 'OK' else 'ÉCHEC' end);
  begin insert into public.bellaia_illustrations(id,nom,categorie) values ('ILL-FRU-0002','X','fruits'); r := r || text 'L compte sans permission crée : ÉCHEC'; exception when others then r := r || text 'L création refusée : OK'; end;
  execute 'reset role';
  select not has_table_privilege('anon','public.bellaia_illustrations','select') into ok; r := r || ('M anon sans accès : ' || case when ok then 'OK' else 'ÉCHEC' end);
  select (select public from storage.buckets where id='illustrations') = false into ok; r := r || ('N compartiment privé : ' || case when ok then 'OK' else 'ÉCHEC' end);
  perform set_config('request.jwt.claims', json_build_object('sub','00000000-0000-0000-0000-00000000abcd','role','authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000abcd', true);
  execute 'set local role authenticated';
  update public.bellaia_disponibilite set config = jsonb_set(config,'{general}','{"mode":"ferme"}') where id = 1; get diagnostics n = row_count;
  r := r || ('A compte sans droit modifie : ' || case when n = 0 then 'refusé (0 ligne) OK' else 'ÉCHEC' end);
  perform set_config('request.jwt.claims', json_build_object('sub','cddc9e66-6e0f-4cd9-b7ba-b7d2b4c823d7','role','authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', 'cddc9e66-6e0f-4cd9-b7ba-b7d2b4c823d7', true);
  update public.bellaia_disponibilite set config = config || jsonb_build_object('poles', jsonb_build_object('BSH', jsonb_build_object('mode','ferme')), 'autorises', jsonb_build_array('00000000-0000-0000-0000-00000000abcd'), 'resume', 'fermeture pôle BSH') where id = 1;
  select version into n from public.bellaia_disponibilite; r := r || text ('B fondatrice ferme BSH : version ' || n);
  begin update public.bellaia_disponibilite set config = config || '{"profils":{"fondatrice":{"mode":"ferme"}}}' where id = 1; r := r || text 'C fermer la fondatrice : ÉCHEC'; exception when others then r := r || text 'C fermer la fondatrice refusé : OK'; end;
  select count(*) into n from public.bellaia_disponibilite_journal; r := r || text ('D journal : ' || n || ' entrée(s)');
  begin update public.bellaia_disponibilite_journal set resume='x'; get diagnostics n = row_count; r := r || text ('E journal : ' || n || ' ligne modifiée ' || case when n = 0 then 'OK' else 'ÉCHEC' end); exception when others then r := r || text 'E journal en ajout seul : OK'; end;
  begin delete from public.bellaia_disponibilite where id = 1; get diagnostics n = row_count; r := r || text ('F suppression : ' || n || ' ligne supprimée ' || case when n = 0 then 'OK' else 'ÉCHEC' end); exception when others then r := r || text 'F suppression refusée : OK'; end;
  execute 'reset role';
  execute 'set local role anon';
  select public.disponibilite_publique() into j;
  r := r || text ('G lecture publique (anon) : pôle BSH ' || coalesce(j#>>'{poles,BSH,mode}','?') || ', comptes autorisés masqués : ' || case when jsonb_array_length(j->'autorises') = 0 then 'OK' else 'ÉCHEC' end);
  begin perform 1 from public.bellaia_disponibilite; r := r || text 'H anon lit la table : ÉCHEC'; exception when others then r := r || text 'H anon sans accès direct à la table : OK'; end;
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub','00000000-0000-0000-0000-00000000abcd','role','authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000abcd', true);
  execute 'set local role authenticated';
  select public.disponibilite_compte_autorise() into ok; r := r || text ('I compte listé reconnu autorisé : ' || case when ok then 'OK' else 'ÉCHEC' end);
  perform set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000ee', true);
  select public.disponibilite_compte_autorise() into ok; r := r || text ('J autre compte non autorisé : ' || case when not ok then 'OK' else 'ÉCHEC' end);
  execute 'reset role';
  -- GO du 16/12 : profils calculés par la base (comptes fictifs de bellaia-test)
  perform set_config('request.jwt.claims', json_build_object('sub','b0a44c68-29ba-49df-9139-5643aba04950','role','authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', 'b0a44c68-29ba-49df-9139-5643aba04950', true);
  execute 'set local role authenticated';
  select public.disponibilite_mes_profils() into j; r := r || text ('K partenaire reconnue : ' || (j->>'profils') || case when j->'profils' = '["partenaire"]'::jsonb and j->>'compte' = 'b0a44c68-29ba-49df-9139-5643aba04950' then ' OK' else ' ÉCHEC' end);
  perform set_config('request.jwt.claims', json_build_object('sub','9eb6d024-477a-4e41-8ffc-dd8879fd46e9','role','authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', '9eb6d024-477a-4e41-8ffc-dd8879fd46e9', true);
  select public.disponibilite_mes_profils() into j; r := r || text ('L assistante : ' || (j->>'profils') || case when j->'profils' ? 'assistante' and not j->'profils' ? 'cliente' then ' OK' else ' ÉCHEC' end);
  perform set_config('request.jwt.claims', json_build_object('sub','717451c1-4d2b-41a7-a5ea-f8f25b53d3b4','role','authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', '717451c1-4d2b-41a7-a5ea-f8f25b53d3b4', true);
  select public.disponibilite_mes_profils() into j; r := r || text ('M cliente : ' || (j->>'profils') || case when j->'profils' = '["cliente"]'::jsonb then ' OK' else ' ÉCHEC' end);
  perform set_config('request.jwt.claims', json_build_object('sub','cddc9e66-6e0f-4cd9-b7ba-b7d2b4c823d7','role','authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', 'cddc9e66-6e0f-4cd9-b7ba-b7d2b4c823d7', true);
  select public.disponibilite_mes_profils() into j; r := r || text ('N fondatrice : ' || (j->>'profils') || case when j->'profils' = '["fondatrice"]'::jsonb then ' OK' else ' ÉCHEC' end);
  -- rôles multiples (essai annulé : rôle ajouté puis retiré avec l'essai) ; aucune écriture hors des tables de 0177 par la fonction
  execute 'reset role';
  select count(*) into n from public.bellaia_roles; 
  insert into public.bellaia_roles(user_id, role, statut) values ('717451c1-4d2b-41a7-a5ea-f8f25b53d3b4', 'prestataire', 'actif');
  perform set_config('request.jwt.claims', json_build_object('sub','717451c1-4d2b-41a7-a5ea-f8f25b53d3b4','role','authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', '717451c1-4d2b-41a7-a5ea-f8f25b53d3b4', true);
  execute 'set local role authenticated';
  select public.disponibilite_mes_profils() into j; r := r || text ('O cliente ET prestataire : ' || (j->>'profils') || case when j->'profils' = '["cliente", "prestataire"]'::jsonb then ' OK' else ' ÉCHEC' end);
  execute 'reset role';
  execute 'set local role anon';
  perform set_config('request.jwt.claims', '{"role":"anon"}', true); perform set_config('request.jwt.claim.sub', '', true);
  select public.disponibilite_mes_profils() into j; r := r || text ('P sans session : ' || (j->>'profils') || case when j->'profils' = '["visiteur"]'::jsonb then ' OK' else ' ÉCHEC' end);
  execute 'reset role';
  raise exception 'ESSAI_0176_0177_ANNULE %', array_to_string(r, ' | ');

end $ESSAI$;
