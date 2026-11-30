-- Retour arrière de 0155 — Documents : signatures, partage, isolation.
-- Aucune donnée détruite :
--  • journal de signature et partages : table vide supprimée ; table contenant des lignes CONSERVÉE, accès fermé
--    (politiques retirées, droits révoqués) ;
--  • colonnes organisation_id, avenant_de, empreinte : supprimées seulement si elles sont entièrement vides ;
--  • si un document porte organisation_id, l'isolation (politique RESTRICTIVE et document_peut) est CONSERVÉE pour ne
--    jamais exposer les documents d'une entreprise partenaire à la fondatrice générale.
-- Les fonctions d'usage, déclencheurs et politiques permissives ajoutés sont retirés. Idempotent.
drop trigger if exists trg_documents_permissions_garde on public.bellaia_permissions;
drop function if exists public.documents_permissions_garde();
drop function if exists public.document_accorder(uuid, uuid, timestamptz);
drop function if exists public.document_retirer(uuid, uuid);
drop function if exists public.document_partage_accepter(text, text, text, text);
drop function if exists public.document_partage_lire(text, text);
drop function if exists public.document_partager(uuid, timestamptz, text, boolean);
drop function if exists public.document_revoquer_partage(uuid);
drop function if exists public.document_avenant(uuid);
drop function if exists public.document_signer(uuid, text, text, text);
drop trigger if exists trg_documents_verrou on public.bellaia_documents;
drop function if exists public.documents_verrou();
drop trigger if exists trg_document_versions_verrou on public.bellaia_document_versions;
drop function if exists public.document_versions_verrou();
drop policy if exists documents_entreprise on public.bellaia_documents;
drop policy if exists versions_entreprise on public.bellaia_document_versions;

do $$
declare t text; vide boolean;
begin
  foreach t in array array['bellaia_documents_signatures', 'bellaia_documents_partages'] loop
    if to_regclass('public.' || t) is not null then
      execute format('drop policy if exists signatures_lecture on public.%I', t);
      execute format('drop policy if exists partages_lecture on public.%I', t);
      execute format('select not exists (select 1 from public.%I)', t) into vide;
      if vide then
        execute format('drop table public.%I cascade', t);
      else
        raise notice '% conservée (données présentes), accès fermé', t;
        execute format('revoke all on public.%I from anon, authenticated', t);
      end if;
    end if;
  end loop;
end $$;
-- La fonction de validation des liens dépend du type de la table des partages : retirée seulement avec elle.
do $$ begin
  if to_regclass('public.bellaia_documents_partages') is null then
    drop function if exists public.document_partage_valide(text, text);
  else
    revoke execute on function public.document_partage_valide(text, text) from public, anon, authenticated;
  end if;
end $$;
do $$ begin
  if to_regclass('public.bellaia_documents_signatures') is null then
    drop function if exists public.documents_signatures_ajout_seul();
  end if;
end $$;

create or replace function pg_temp.colonne_remplie(c text) returns boolean language plpgsql as $f$
declare r boolean := false;
begin
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'bellaia_documents' and column_name = c) then
    execute format('select exists (select 1 from public.bellaia_documents where %I is not null)', c) into r;
  end if;
  return r;
end $f$;
do $$
begin
  if pg_temp.colonne_remplie('organisation_id') then
    raise notice 'Documents d''entreprise présents : isolation conservée (documents_isolation_entreprise, versions_isolation_entreprise, document_peut)';
  else
    drop policy if exists documents_isolation_entreprise on public.bellaia_documents;
    drop policy if exists versions_isolation_entreprise on public.bellaia_document_versions;
    drop function if exists public.document_acces(uuid);
    drop function if exists public.document_org(uuid);
    drop function if exists public.document_peut(uuid);
    drop index if exists public.idx_docs_organisation;
    alter table public.bellaia_documents drop constraint if exists bellaia_documents_organisation_fk;
    alter table public.bellaia_documents drop column if exists organisation_id;
  end if;
  if not pg_temp.colonne_remplie('avenant_de') then
    alter table public.bellaia_documents drop constraint if exists bellaia_documents_avenant_fk;
    alter table public.bellaia_documents drop column if exists avenant_de;
  else
    raise notice 'Avenants présents : colonne avenant_de conservée';
  end if;
  if not pg_temp.colonne_remplie('empreinte') then
    alter table public.bellaia_documents drop column if exists empreinte;
  else
    raise notice 'Empreintes de signature présentes : colonne empreinte conservée';
  end if;
  if to_regclass('public.bellaia_documents_signatures') is null and to_regclass('public.bellaia_documents_partages') is null then
    drop function if exists public.document_empreinte(text);
  end if;
end $$;
