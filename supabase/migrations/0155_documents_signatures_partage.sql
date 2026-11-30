-- ═══════════════════════════════════════════════════════════
-- 0155 — Bellaïa Documents : verrou du document signé, journal de signature, partage limité et isolation par entreprise.
-- PRÉPARÉE, NON APPLIQUÉE. Application après sauvegarde restaurée (« COMPLET ») et accord explicite de la fondatrice.
-- Strictement ADDITIVE et idempotente : trois colonnes nullables sur bellaia_documents, deux tables nouvelles, des
-- fonctions, des déclencheurs et des politiques nouvelles. Aucune donnée existante modifiée ; aucune politique existante
-- retirée. Les lignes existantes (organisation_id nul = documents internes de Bella'Studio) gardent exactement leurs accès.
-- Principes :
--  • Isolation : un document portant organisation_id n'est lisible et modifiable que par CETTE entreprise (dirigeante,
--    rôle « fondatrice_pole » actif, ou permission explicite « documents.gerer » pour « ORG:<id> » accordée par elle).
--    La fondatrice générale N'A PAS d'accès automatique (politique RESTRICTIVE qui s'ajoute aux politiques existantes).
--  • Verrou : un document signé ne se modifie ni ne se supprime ; ses versions non plus. Toute évolution passe par un
--    avenant (document_avenant), nouveau document lié (avenant_de). La signature passe uniquement par document_signer
--    ou document_partage_accepter, qui écrivent le journal (qui, quand, empreinte SHA-256 du contenu signé).
--  • Partage : lien à jeton (seule son empreinte SHA-256 est conservée), destinataire facultatif, date d'expiration
--    obligatoire (au plus 365 jours, règle produit), révocation tracée ; créé et révoqué par l'entreprise émettrice seulement.
--  • Signatures électroniques avancée et qualifiée (eIDAS) : refusées tant qu'aucun prestataire n'est connecté.
-- Dépend de (en production) : bellaia_documents, bellaia_document_versions, bellaia_organisations, bellaia_roles,
-- bellaia_permissions, est_staff_bellaia(). En attente : 0147 (fonction « fondatrice_pole » = dirigeante d'une entreprise).
-- Sans 0147, aucune dirigeante n'existe : l'accès aux documents d'entreprise reste FERMÉ (aucun accès par défaut), les
-- documents internes gardent leurs accès actuels. Ordre : après 0147 (seule dépendance ; aucun objet de 0152 utilisé).
-- Retour arrière : rollback/0155_documents_signatures_partage_rollback.sql
-- ═══════════════════════════════════════════════════════════

-- 1. Colonnes ajoutées (nullables, sans valeur par défaut)
alter table public.bellaia_documents add column if not exists organisation_id uuid;
alter table public.bellaia_documents add column if not exists avenant_de uuid;
alter table public.bellaia_documents add column if not exists empreinte text;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'bellaia_documents_organisation_fk') then
    alter table public.bellaia_documents add constraint bellaia_documents_organisation_fk foreign key (organisation_id) references public.bellaia_organisations(id);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'bellaia_documents_avenant_fk') then
    alter table public.bellaia_documents add constraint bellaia_documents_avenant_fk foreign key (avenant_de) references public.bellaia_documents(id);
  end if;
end $$;
create index if not exists idx_docs_organisation on public.bellaia_documents (organisation_id) where organisation_id is not null;
comment on column public.bellaia_documents.organisation_id is 'Entreprise émettrice (partenaire). Nul = document interne de Bella''Studio. Ne change jamais une fois fixée.';
comment on column public.bellaia_documents.empreinte is 'SHA-256 (hexadécimal) du contenu au moment de la signature.';

-- 2. Droits
create or replace function public.document_peut(org uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and org is not null and (
    exists (select 1 from public.bellaia_roles r where r.user_id = auth.uid() and r.organisation_id = org
              and r.role = 'fondatrice_pole' and r.statut = 'actif')
    or exists (select 1 from public.bellaia_permissions bp where bp.user_id = auth.uid() and bp.permission = 'documents.gerer'
              and bp.univers = 'ORG:' || org::text and (bp.expire_le is null or bp.expire_le > now())));
$$;
comment on function public.document_peut(uuid) is 'Droit sur les documents d''une entreprise : dirigeante ou permission explicite. Aucun accès automatique de la fondatrice générale.';
create or replace function public.document_acces(org uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select case when org is null then public.est_staff_bellaia() else public.document_peut(org) end;
$$;
create or replace function public.document_org(doc uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select organisation_id from public.bellaia_documents where id = doc;
$$;
create or replace function public.document_empreinte(t text) returns text
language sql immutable set search_path = public as $$ select encode(sha256(convert_to(coalesce(t, ''), 'UTF8')), 'hex') $$;
revoke execute on function public.document_peut(uuid) from public, anon;
revoke execute on function public.document_acces(uuid) from public, anon;
revoke execute on function public.document_org(uuid) from public, anon;
grant execute on function public.document_peut(uuid), public.document_acces(uuid), public.document_org(uuid) to authenticated;

-- 3. Politiques : entreprise émettrice (permissive) + isolation (RESTRICTIVE, s'ajoute aux politiques existantes)
do $$ begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'bellaia_documents' and policyname = 'documents_entreprise') then
    create policy documents_entreprise on public.bellaia_documents for all to authenticated
      using (organisation_id is not null and public.document_peut(organisation_id))
      with check (organisation_id is not null and public.document_peut(organisation_id));
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'bellaia_documents' and policyname = 'documents_isolation_entreprise') then
    create policy documents_isolation_entreprise on public.bellaia_documents as restrictive for all to public
      using (organisation_id is null or public.document_peut(organisation_id) or (client_id is not null and client_id = auth.uid()))
      with check (organisation_id is null or public.document_peut(organisation_id));
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'bellaia_document_versions' and policyname = 'versions_entreprise') then
    create policy versions_entreprise on public.bellaia_document_versions for all to authenticated
      using (public.document_org(document_id) is not null and public.document_peut(public.document_org(document_id)))
      with check (public.document_org(document_id) is not null and public.document_peut(public.document_org(document_id)));
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'bellaia_document_versions' and policyname = 'versions_isolation_entreprise') then
    create policy versions_isolation_entreprise on public.bellaia_document_versions as restrictive for all to public
      using (public.document_org(document_id) is null or public.document_peut(public.document_org(document_id)))
      with check (public.document_org(document_id) is null or public.document_peut(public.document_org(document_id)));
  end if;
end $$;

-- 4. Verrou du document signé (et entreprise jamais modifiée)
create or replace function public.documents_verrou() returns trigger
language plpgsql set search_path = public as $$
begin
  if tg_op = 'DELETE' then
    if coalesce(old.signe, false) then raise exception 'Document signé : suppression interdite'; end if;
    return old;
  end if;
  if tg_op = 'INSERT' then
    if coalesce(new.signe, false) then raise exception 'Un document naît non signé : signature par document_signer uniquement'; end if;
    if new.avenant_de is not null and new.organisation_id is distinct from (select d.organisation_id from public.bellaia_documents d where d.id = new.avenant_de) then
      raise exception 'Un avenant appartient à la même entreprise que le document d''origine';
    end if;
    return new;
  end if;
  if old.organisation_id is not null and new.organisation_id is distinct from old.organisation_id then
    raise exception 'Un document ne change pas d''entreprise';
  end if;
  if coalesce(old.signe, false) then
    if (new.titre, new.contenu_html, new.fichier_url, new.storage_path, new.version, new.empreinte, new.signe, new.signe_le,
        new.organisation_id, new.client_id, new.avenant_de, new.type_fichier, new.reference, new.module, new.categorie,
        new.entite_table, new.entite_id, new.entite_type, new.hote_id, new.type_mime, new.taille_octets, new.taille_bytes)
       is distinct from
       (old.titre, old.contenu_html, old.fichier_url, old.storage_path, old.version, old.empreinte, old.signe, old.signe_le,
        old.organisation_id, old.client_id, old.avenant_de, old.type_fichier, old.reference, old.module, old.categorie,
        old.entite_table, old.entite_id, old.entite_type, old.hote_id, old.type_mime, old.taille_octets, old.taille_bytes) then
      raise exception 'Document signé : modification interdite, créer un avenant (document_avenant)';
    end if;
    if new.statut is distinct from old.statut and new.statut not in ('signe', 'archive') then
      raise exception 'Document signé : seul l''archivage est possible';
    end if;
    return new;
  end if;
  if coalesce(new.signe, false) and current_setting('bellaia.signature_en_cours', true) is distinct from old.id::text then
    raise exception 'Signature uniquement par document_signer ou document_partage_accepter (journal obligatoire)';
  end if;
  return new;
end $$;
do $$ begin
  if not exists (select 1 from pg_trigger where tgname = 'trg_documents_verrou') then
    create trigger trg_documents_verrou before insert or update or delete on public.bellaia_documents for each row execute function public.documents_verrou();
  end if;
end $$;

create or replace function public.document_versions_verrou() returns trigger
language plpgsql security definer set search_path = public as $$
declare d uuid := case when tg_op = 'DELETE' then old.document_id else new.document_id end;
begin
  if exists (select 1 from public.bellaia_documents where id = d and coalesce(signe, false))
     or (tg_op = 'UPDATE' and exists (select 1 from public.bellaia_documents where id = old.document_id and coalesce(signe, false))) then
    raise exception 'Document signé : versions figées, créer un avenant';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;
do $$ begin
  if not exists (select 1 from pg_trigger where tgname = 'trg_document_versions_verrou') then
    create trigger trg_document_versions_verrou before insert or update or delete on public.bellaia_document_versions for each row execute function public.document_versions_verrou();
  end if;
end $$;

-- 5. Journal de signature (ajout seulement)
create table if not exists public.bellaia_documents_signatures (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.bellaia_documents(id),
  organisation_id uuid references public.bellaia_organisations(id),
  type_signature text not null check (type_signature in ('dessinee', 'acceptation_electronique')),
  signataire_id uuid,
  signataire_nom text not null check (length(btrim(signataire_nom)) between 1 and 200),
  empreinte text not null check (empreinte ~ '^[0-9a-f]{64}$'),
  version integer,
  partage_id uuid,
  signe_le timestamptz not null default now()
);
create index if not exists idx_doc_signatures_document on public.bellaia_documents_signatures (document_id);
alter table public.bellaia_documents_signatures enable row level security;
revoke all on public.bellaia_documents_signatures from anon;
revoke insert, update, delete, truncate on public.bellaia_documents_signatures from authenticated;
grant select on public.bellaia_documents_signatures to authenticated;
do $$ begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'bellaia_documents_signatures' and policyname = 'signatures_lecture') then
    create policy signatures_lecture on public.bellaia_documents_signatures for select to authenticated using (public.document_acces(organisation_id));
  end if;
end $$;
create or replace function public.documents_signatures_ajout_seul() returns trigger
language plpgsql set search_path = public as $$
begin raise exception 'Journal de signature : ni modification ni suppression'; end $$;
do $$ begin
  if not exists (select 1 from pg_trigger where tgname = 'trg_documents_signatures_ajout_seul') then
    create trigger trg_documents_signatures_ajout_seul before update or delete on public.bellaia_documents_signatures for each row execute function public.documents_signatures_ajout_seul();
  end if;
end $$;

-- 6. Partages (lien à jeton, expiration obligatoire, révocation)
create table if not exists public.bellaia_documents_partages (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.bellaia_documents(id),
  organisation_id uuid references public.bellaia_organisations(id),
  destinataire_email text check (destinataire_email is null or destinataire_email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  jeton_empreinte text not null unique check (jeton_empreinte ~ '^[0-9a-f]{64}$'),
  autorise_acceptation boolean not null default false,
  cree_par uuid,
  cree_le timestamptz not null default now(),
  expire_le timestamptz not null,
  revoque_le timestamptz,
  revoque_par uuid,
  consultations integer not null default 0,
  derniere_consultation timestamptz,
  constraint partage_expiration check (expire_le > cree_le and expire_le <= cree_le + interval '365 days')
);
create index if not exists idx_doc_partages_document on public.bellaia_documents_partages (document_id);
alter table public.bellaia_documents_partages enable row level security;
revoke all on public.bellaia_documents_partages from anon;
revoke insert, update, delete, truncate on public.bellaia_documents_partages from authenticated;
grant select on public.bellaia_documents_partages to authenticated;
do $$ begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'bellaia_documents_partages' and policyname = 'partages_lecture') then
    create policy partages_lecture on public.bellaia_documents_partages for select to authenticated using (public.document_acces(organisation_id));
  end if;
end $$;

-- 7. Fonctions d'usage (contrôle d'accès explicite : elles s'exécutent avec les droits du propriétaire)
create or replace function public.document_signer(p_document uuid, p_type text, p_signataire text, p_empreinte text) returns uuid
language plpgsql security definer set search_path = public as $$
declare d public.bellaia_documents%rowtype; e text; j uuid;
begin
  select * into d from public.bellaia_documents where id = p_document for update;
  if not found or not public.document_acces(d.organisation_id) then raise exception 'Document introuvable ou accès refusé'; end if;
  if coalesce(d.signe, false) then raise exception 'Document déjà signé : créer un avenant'; end if;
  if p_type in ('signature_electronique_avancee', 'signature_electronique_qualifiee') then raise exception 'Prestataire de signature non connecté'; end if;
  if p_type not in ('dessinee', 'acceptation_electronique') then raise exception 'Type de signature inconnu'; end if;
  if coalesce(d.statut, '') not in ('finalise', 'envoye') then raise exception 'Document non finalisé'; end if;
  if position('[À COMPLÉTER' in coalesce(d.contenu_html, '')) > 0 then raise exception 'Champs à compléter : signature impossible'; end if;
  e := public.document_empreinte(d.contenu_html);
  if p_empreinte is distinct from e then raise exception 'Empreinte différente : le contenu présenté n''est pas celui du document'; end if;
  perform set_config('bellaia.signature_en_cours', d.id::text, true);
  update public.bellaia_documents set signe = true, signe_le = now(), statut = 'signe', empreinte = e where id = d.id;
  perform set_config('bellaia.signature_en_cours', '', true);
  insert into public.bellaia_documents_signatures (document_id, organisation_id, type_signature, signataire_id, signataire_nom, empreinte, version)
    values (d.id, d.organisation_id, p_type, auth.uid(), btrim(p_signataire), e, d.version) returning id into j;
  return j;
end $$;

create or replace function public.document_avenant(p_document uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare d public.bellaia_documents%rowtype; n uuid;
begin
  select * into d from public.bellaia_documents where id = p_document;
  if not found or not public.document_acces(d.organisation_id) then raise exception 'Document introuvable ou accès refusé'; end if;
  if not coalesce(d.signe, false) then raise exception 'Avenant réservé aux documents signés : modifier le brouillon'; end if;
  insert into public.bellaia_documents (titre, module, categorie, type_fichier, contenu_html, statut, version, tags, notes, client_id, organisation_id, avenant_de, signe)
    values ('Avenant — ' || d.titre, d.module, d.categorie, d.type_fichier, d.contenu_html, 'brouillon', 1, d.tags,
            'Avenant au document ' || d.id::text || ' (signé, empreinte ' || coalesce(d.empreinte, 'inconnue') || ').', d.client_id, d.organisation_id, d.id, false)
    returning id into n;
  return n;
end $$;

create or replace function public.document_partager(p_document uuid, p_expire_le timestamptz, p_destinataire text default null, p_acceptation boolean default false) returns text
language plpgsql security definer set search_path = public as $$
declare d public.bellaia_documents%rowtype; jeton text;
begin
  select * into d from public.bellaia_documents where id = p_document;
  if not found or not public.document_acces(d.organisation_id) then raise exception 'Document introuvable ou accès refusé'; end if;
  if p_expire_le is null or p_expire_le <= now() then raise exception 'Date d''expiration obligatoire et future'; end if;
  jeton := encode(sha256(convert_to(gen_random_uuid()::text || clock_timestamp()::text || gen_random_uuid()::text, 'UTF8')), 'hex');
  insert into public.bellaia_documents_partages (document_id, organisation_id, destinataire_email, jeton_empreinte, autorise_acceptation, cree_par, expire_le)
    values (d.id, d.organisation_id, nullif(lower(btrim(coalesce(p_destinataire, ''))), ''), public.document_empreinte(jeton), coalesce(p_acceptation, false), auth.uid(), p_expire_le);
  return jeton; -- transmis une seule fois ; seule son empreinte est conservée
end $$;

create or replace function public.document_revoquer_partage(p_partage uuid) returns boolean
language plpgsql security definer set search_path = public as $$
declare p public.bellaia_documents_partages%rowtype;
begin
  select * into p from public.bellaia_documents_partages where id = p_partage for update;
  if not found or not public.document_acces(p.organisation_id) then raise exception 'Partage introuvable ou accès refusé'; end if;
  if p.revoque_le is not null then raise exception 'Partage déjà révoqué'; end if;
  update public.bellaia_documents_partages set revoque_le = now(), revoque_par = auth.uid() where id = p.id;
  return true;
end $$;

-- Lecture par lien : message unique quelle que soit la cause (pas d'indice sur l'existence du lien).
create or replace function public.document_partage_valide(p_jeton text, p_email text) returns public.bellaia_documents_partages
language plpgsql security definer set search_path = public as $$
declare p public.bellaia_documents_partages%rowtype;
begin
  select * into p from public.bellaia_documents_partages where jeton_empreinte = public.document_empreinte(p_jeton) for update;
  if not found or p.revoque_le is not null or p.expire_le <= now()
     or (p.destinataire_email is not null and p.destinataire_email is distinct from nullif(lower(btrim(coalesce(p_email, ''))), '')) then
    raise exception 'Lien de partage invalide, expiré ou révoqué';
  end if;
  return p;
end $$;
revoke execute on function public.document_partage_valide(text, text) from public, anon, authenticated;

create or replace function public.document_partage_lire(p_jeton text, p_email text default null)
returns table (titre text, contenu_html text, signe boolean, signe_le timestamptz, empreinte text, expire_le timestamptz)
language plpgsql security definer set search_path = public as $$
declare p public.bellaia_documents_partages%rowtype;
begin
  p := public.document_partage_valide(p_jeton, p_email);
  update public.bellaia_documents_partages set consultations = consultations + 1, derniere_consultation = now() where id = p.id;
  return query select d.titre, d.contenu_html, coalesce(d.signe, false), d.signe_le, d.empreinte, p.expire_le from public.bellaia_documents d where d.id = p.document_id;
end $$;

create or replace function public.document_partage_accepter(p_jeton text, p_email text, p_signataire text, p_empreinte text) returns uuid
language plpgsql security definer set search_path = public as $$
declare p public.bellaia_documents_partages%rowtype; d public.bellaia_documents%rowtype; e text; j uuid;
begin
  p := public.document_partage_valide(p_jeton, p_email);
  if not p.autorise_acceptation then raise exception 'Ce lien ne permet pas l''acceptation'; end if;
  select * into d from public.bellaia_documents where id = p.document_id for update;
  if coalesce(d.signe, false) then raise exception 'Document déjà signé'; end if;
  if coalesce(d.statut, '') not in ('finalise', 'envoye') then raise exception 'Document non finalisé'; end if;
  if position('[À COMPLÉTER' in coalesce(d.contenu_html, '')) > 0 then raise exception 'Champs à compléter : acceptation impossible'; end if;
  e := public.document_empreinte(d.contenu_html);
  if p_empreinte is distinct from e then raise exception 'Empreinte différente : le contenu présenté n''est pas celui du document'; end if;
  perform set_config('bellaia.signature_en_cours', d.id::text, true);
  update public.bellaia_documents set signe = true, signe_le = now(), statut = 'signe', empreinte = e where id = d.id;
  perform set_config('bellaia.signature_en_cours', '', true);
  insert into public.bellaia_documents_signatures (document_id, organisation_id, type_signature, signataire_id, signataire_nom, empreinte, version, partage_id)
    values (d.id, d.organisation_id, 'acceptation_electronique', auth.uid(), btrim(p_signataire), e, d.version, p.id) returning id into j;
  return j;
end $$;

-- 8. Permission « documents.gerer » : accordée ou retirée par la dirigeante de l'entreprise seulement
create or replace function public.documents_permissions_garde() returns trigger
language plpgsql security invoker set search_path = public as $$
declare l record;
begin
  l := case when tg_op = 'DELETE' then old else new end;
  if (l.permission like 'documents.%' or (tg_op = 'UPDATE' and old.permission like 'documents.%'))
     and current_setting('bellaia.documents_accord', true) is distinct from 'oui'
     and current_user in ('authenticated', 'anon') then
    raise exception 'Permission documents : accordée uniquement par la dirigeante de l''entreprise';
  end if;
  return l;
end $$;
do $$ begin
  if not exists (select 1 from pg_trigger where tgname = 'trg_documents_permissions_garde') then
    create trigger trg_documents_permissions_garde before insert or update or delete on public.bellaia_permissions for each row execute function public.documents_permissions_garde();
  end if;
end $$;
create or replace function public.document_accorder(p_org uuid, p_user uuid, p_expire_le timestamptz default null) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.bellaia_roles r where r.user_id = auth.uid() and r.organisation_id = p_org and r.role = 'fondatrice_pole' and r.statut = 'actif') then
    raise exception 'Réservé à la dirigeante de l''entreprise';
  end if;
  perform set_config('bellaia.documents_accord', 'oui', true);
  insert into public.bellaia_permissions (user_id, permission, univers, expire_le) values (p_user, 'documents.gerer', 'ORG:' || p_org::text, p_expire_le);
  perform set_config('bellaia.documents_accord', '', true);
  return true;
end $$;
create or replace function public.document_retirer(p_org uuid, p_user uuid) returns integer
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  if not exists (select 1 from public.bellaia_roles r where r.user_id = auth.uid() and r.organisation_id = p_org and r.role = 'fondatrice_pole' and r.statut = 'actif') then
    raise exception 'Réservé à la dirigeante de l''entreprise';
  end if;
  perform set_config('bellaia.documents_accord', 'oui', true);
  delete from public.bellaia_permissions where user_id = p_user and permission = 'documents.gerer' and univers = 'ORG:' || p_org::text;
  get diagnostics n = row_count;
  perform set_config('bellaia.documents_accord', '', true);
  return n;
end $$;

revoke execute on function public.document_signer(uuid, text, text, text) from public, anon;
revoke execute on function public.document_avenant(uuid) from public, anon;
revoke execute on function public.document_partager(uuid, timestamptz, text, boolean) from public, anon;
revoke execute on function public.document_revoquer_partage(uuid) from public, anon;
revoke execute on function public.document_accorder(uuid, uuid, timestamptz) from public, anon;
revoke execute on function public.document_retirer(uuid, uuid) from public, anon;
grant execute on function public.document_signer(uuid, text, text, text), public.document_avenant(uuid), public.document_partager(uuid, timestamptz, text, boolean),
  public.document_revoquer_partage(uuid), public.document_accorder(uuid, uuid, timestamptz), public.document_retirer(uuid, uuid) to authenticated;
revoke execute on function public.document_partage_lire(text, text) from public;
revoke execute on function public.document_partage_accepter(text, text, text, text) from public;
grant execute on function public.document_partage_lire(text, text), public.document_partage_accepter(text, text, text, text) to anon, authenticated;

comment on table public.bellaia_documents_signatures is 'Journal de signature (ajout seulement) : qui, quand, empreinte SHA-256 du contenu signé.';
comment on table public.bellaia_documents_partages is 'Partages par lien : empreinte du jeton, destinataire facultatif, expiration obligatoire, révocation tracée.';
