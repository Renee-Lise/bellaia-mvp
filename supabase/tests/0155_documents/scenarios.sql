-- 0155 : signatures, partage et isolation des documents (personnes et entreprises FICTIVES). Chaque ligne doit afficher « t ».
-- F = fondatrice générale ; L = dirigeante de C1 ; L2 = dirigeante de C2 ; A = collaboratrice de C1 ; X = compte sans droit.
\set F '00000000-0000-0000-0000-0000000000f1'
\set L '00000000-0000-0000-0000-00000000a001'
\set L2 '00000000-0000-0000-0000-00000000a002'
\set A '00000000-0000-0000-0000-00000000c001'
\set X '00000000-0000-0000-0000-00000000d001'
\set C1 '00000000-0000-0000-0000-0000000000c1'
\set C2 '00000000-0000-0000-0000-0000000000c2'
\set D1 '00000000-0000-0000-0000-000000000d01'
\set D2 '00000000-0000-0000-0000-000000000d02'
\set DI '00000000-0000-0000-0000-000000000d09'
create or replace function pg_temp.admin(q text) returns text language plpgsql as $$
begin execute q; return 'accepté'; exception when others then return 'refusé'; end $$;
create or replace function pg_temp.valeur(sub text, q text) returns text language plpgsql as $$
declare v text; begin perform set_config('request.jwt.claims', json_build_object('sub', sub)::text, true); execute 'set local role authenticated'; execute q into v; execute 'reset role'; return v;
exception when others then execute 'reset role'; return null; end $$;
create or replace function pg_temp.essai_anon(q text) returns text language plpgsql as $$
begin perform set_config('request.jwt.claims', '{}', true); execute 'set local role anon'; execute q; execute 'reset role'; return 'accepté';
exception when others then execute 'reset role'; return 'refusé'; end $$;
create or replace function pg_temp.maj(sub text, q text) returns int language plpgsql as $$
declare n int; begin perform set_config('request.jwt.claims', json_build_object('sub', sub)::text, true); execute 'set local role authenticated'; execute 'with u as (' || q || ' returning 1) select count(*) from u' into n; execute 'reset role'; return n;
exception when others then execute 'reset role'; return -1; end $$;

-- Comptes et entreprises fictifs
insert into auth.users (id, email) values (:'F', 'fondatrice@exemple.invalid'), (:'L', 'dirigeante1@exemple.invalid'), (:'L2', 'dirigeante2@exemple.invalid'),
  (:'A', 'collaboratrice@exemple.invalid'), (:'X', 'sansdroit@exemple.invalid') on conflict do nothing;
insert into public.profiles (id, prenom, role, statut) values (:'F', 'Fondatrice', 'fondatrice', 'actif'), (:'L', 'Dirigeante', 'partenaire', 'actif'),
  (:'L2', 'Dirigeante B', 'partenaire', 'actif'), (:'A', 'Collaboratrice', 'partenaire', 'actif'), (:'X', 'Sans droit', 'cliente', 'actif') on conflict (id) do update set role = excluded.role, prenom = excluded.prenom, statut = excluded.statut;
insert into public.bellaia_organisations (id, nom_commercial) values (:'C1', 'Entreprise A (fictive)'), (:'C2', 'Entreprise B (fictive)') on conflict do nothing;
-- Simulation de 0147 (en attente, même contrainte) : la fonction « fondatrice_pole » (dirigeante d'une entreprise) existe.
alter table public.bellaia_roles drop constraint if exists bellaia_roles_role_check;
alter table public.bellaia_roles add constraint bellaia_roles_role_check check (role = any (array['assistante','prestataire','fournisseur','hote','collaborateur','qualite','autre','fondatrice_pole']));
insert into public.bellaia_roles (user_id, role, organisation_id, statut) values (:'L', 'fondatrice_pole', :'C1', 'actif'), (:'L2', 'fondatrice_pole', :'C2', 'actif');

-- Isolation
select '01 la dirigeante crée un document de SON entreprise', pg_temp.essai(:'L', format($q$insert into bellaia_documents (id, titre, module, organisation_id, contenu_html, statut, version) values (%L,'Contrat A','documents',%L,'Contrat complet','brouillon',1)$q$, :'D1', :'C1')) = 'accepté'
union all select '02 elle ne crée rien pour une autre entreprise', pg_temp.essai(:'L', format($q$insert into bellaia_documents (titre, module, organisation_id) values ('X','documents',%L)$q$, :'C2')) = 'refusé'
union all select '03 la fondatrice générale crée un document interne (accès existant conservé)', pg_temp.essai(:'F', format($q$insert into bellaia_documents (id, titre, module, contenu_html, statut) values (%L,'Interne','documents','Texte interne','finalise')$q$, :'DI')) = 'accepté'
union all select '04 la fondatrice générale ne voit PAS le document de l''entreprise', pg_temp.compte(:'F', format('select count(*) from bellaia_documents where id = %L', :'D1')) = 0
union all select '05 elle voit toujours les documents internes', pg_temp.compte(:'F', format('select count(*) from bellaia_documents where id = %L', :'DI')) = 1
union all select '06 l''autre entreprise ne voit pas le document', pg_temp.compte(:'L2', 'select count(*) from bellaia_documents') = 0
union all select '07 la dirigeante ne voit pas les documents internes de Bella''Studio', pg_temp.compte(:'L', 'select count(*) from bellaia_documents') = 1
union all select '08 un compte sans droit ne voit rien', pg_temp.compte(:'X', 'select count(*) from bellaia_documents') = 0
union all select '09 visiteur : aucun accès', pg_temp.compte_anon('select count(*) from bellaia_documents') <= 0
union all select '10 la fondatrice générale ne modifie pas le document de l''entreprise', pg_temp.maj(:'F', format($q$update bellaia_documents set titre = 'piraté' where id = %L$q$, :'D1')) = 0
union all select '11 la fondatrice générale ne s''accorde pas l''accès aux documents de l''entreprise', pg_temp.essai(:'F', format($q$insert into bellaia_permissions (user_id, permission, univers) values (%L,'documents.gerer','ORG:%s')$q$, :'F', :'C1')) = 'refusé'
union all select '12 l''autre dirigeante ne peut pas accorder l''accès à C1', pg_temp.essai(:'L2', format('select document_accorder(%L,%L)', :'C1', :'L2')) = 'refusé'
union all select '13 un document ne change pas d''entreprise', pg_temp.essai(:'L', format($q$update bellaia_documents set organisation_id = %L where id = %L$q$, :'C2', :'D1')) = 'refusé';

select '14 la dirigeante accorde l''accès à une collaboratrice', pg_temp.essai(:'L', format('select document_accorder(%L,%L)', :'C1', :'A')) = 'accepté'
union all select '15 la collaboratrice voit le document de C1, pas plus', pg_temp.compte(:'A', 'select count(*) from bellaia_documents') = 1
union all select '16 version 1 enregistrée par la dirigeante', pg_temp.essai(:'L', format($q$insert into bellaia_document_versions (document_id, version, contenu) values (%L,1,'Contrat complet')$q$, :'D1')) = 'accepté'
union all select '17 la fondatrice générale ne voit pas les versions du document de C1', pg_temp.compte(:'F', format('select count(*) from bellaia_document_versions where document_id = %L', :'D1')) = 0;

-- Signature : verrou et journal
select '18 signature directe (signe = true) refusée : journal obligatoire', pg_temp.essai(:'L', format($q$update bellaia_documents set signe = true where id = %L$q$, :'D1')) = 'refusé'
union all select '19 signature d''un brouillon refusée', pg_temp.essai(:'L', format($q$select document_signer(%L,'dessinee','Client fictif',document_empreinte('Contrat complet'))$q$, :'D1')) = 'refusé'
union all select '20 document finalisé', pg_temp.essai(:'L', format($q$update bellaia_documents set statut = 'finalise' where id = %L$q$, :'D1')) = 'accepté'
union all select '21 signature électronique qualifiée refusée (prestataire non connecté)', pg_temp.essai(:'L', format($q$select document_signer(%L,'signature_electronique_qualifiee','Client fictif',document_empreinte('Contrat complet'))$q$, :'D1')) = 'refusé'
union all select '22 empreinte différente du contenu refusée', pg_temp.essai(:'L', format($q$select document_signer(%L,'dessinee','Client fictif',document_empreinte('Autre texte'))$q$, :'D1')) = 'refusé'
union all select '23 la fondatrice générale ne signe pas le document de l''entreprise', pg_temp.essai(:'F', format($q$select document_signer(%L,'dessinee','Client fictif',document_empreinte('Contrat complet'))$q$, :'D1')) = 'refusé';

select '24 signature dessinée avec la bonne empreinte', pg_temp.essai(:'L', format($q$select document_signer(%L,'dessinee','Client fictif',document_empreinte('Contrat complet'))$q$, :'D1')) = 'accepté'
union all select '25 journal : qui, quand, empreinte SHA-256 et version', pg_temp.compte(:'L', format($q$select count(*) from bellaia_documents_signatures where document_id = %L and signataire_nom = 'Client fictif' and signataire_id = %L and empreinte = document_empreinte('Contrat complet') and signe_le is not null and version = 1$q$, :'D1', :'L')) = 1
union all select '26 document marqué signé, empreinte enregistrée', pg_temp.compte(:'L', format($q$select count(*) from bellaia_documents where id = %L and signe and statut = 'signe' and empreinte = document_empreinte('Contrat complet')$q$, :'D1')) = 1
union all select '27 document signé : contenu non modifiable', pg_temp.essai(:'L', format($q$update bellaia_documents set contenu_html = 'réécrit' where id = %L$q$, :'D1')) = 'refusé'
union all select '28 document signé : non supprimable', pg_temp.essai(:'L', format($q$delete from bellaia_documents where id = %L$q$, :'D1')) = 'refusé' and pg_temp.admin(format($q$delete from bellaia_documents where id = %L$q$, :'D1')) = 'refusé'
union all select '29 document signé : aucune nouvelle version, versions figées', pg_temp.essai(:'L', format($q$insert into bellaia_document_versions (document_id, version, contenu) values (%L,2,'réécrit')$q$, :'D1')) = 'refusé' and pg_temp.admin(format($q$update bellaia_document_versions set contenu = 'x' where document_id = %L$q$, :'D1')) = 'refusé'
union all select '30 journal de signature : ni modification ni suppression (même par l''administrateur)', pg_temp.admin('update bellaia_documents_signatures set signataire_nom = ''Autre''') = 'refusé' and pg_temp.admin('delete from bellaia_documents_signatures') = 'refusé'
union all select '31 journal : aucune écriture directe par l''application', pg_temp.essai(:'L', format($q$insert into bellaia_documents_signatures (document_id, type_signature, signataire_nom, empreinte) values (%L,'dessinee','Faux',document_empreinte('x'))$q$, :'D1')) = 'refusé'
union all select '32 journal invisible pour la fondatrice générale et l''autre entreprise', pg_temp.compte(:'F', 'select count(*) from bellaia_documents_signatures') = 0 and pg_temp.compte(:'L2', 'select count(*) from bellaia_documents_signatures') = 0
union all select '33 archivage d''un document signé possible', pg_temp.essai(:'L', format($q$update bellaia_documents set statut = 'archive' where id = %L$q$, :'D1')) = 'accepté';

-- Avenant
select pg_temp.valeur(:'L', format('select document_avenant(%L)::text', :'D1')) as av \gset
select '34 avenant créé : lié, même entreprise, brouillon non signé', pg_temp.compte(:'L', format($q$select count(*) from bellaia_documents where id = %L and avenant_de = %L and organisation_id = %L and not signe and statut = 'brouillon' and titre like 'Avenant — %%'$q$, :'av', :'D1', :'C1')) = 1
union all select '35 avenant d''un document non signé refusé', pg_temp.essai(:'L', format('select document_avenant(%L)', :'av')) = 'refusé'
union all select '36 la fondatrice générale ne crée pas d''avenant au document de l''entreprise', pg_temp.essai(:'F', format('select document_avenant(%L)', :'D1')) = 'refusé';

-- Partage
select pg_temp.valeur(:'L', format($q$select document_partager(%L, now() + interval '7 days', 'Client@Exemple.invalid', false)$q$, :'D1')) as jeton \gset
select '37 partage créé par l''entreprise émettrice (jeton de 64 caractères)', length(:'jeton') = 64
union all select '38 seule l''empreinte du jeton est conservée', (select count(*) from bellaia_documents_partages where jeton_empreinte = document_empreinte(:'jeton') and jeton_empreinte <> :'jeton' and destinataire_email = 'client@exemple.invalid') = 1
union all select '39 partages visibles par l''entreprise seulement', pg_temp.compte(:'L', 'select count(*) from bellaia_documents_partages') = 1 and pg_temp.compte(:'F', 'select count(*) from bellaia_documents_partages') = 0 and pg_temp.compte(:'L2', 'select count(*) from bellaia_documents_partages') = 0
union all select '40 la fondatrice générale ne partage pas le document de l''entreprise', pg_temp.essai(:'F', format($q$select document_partager(%L, now() + interval '7 days')$q$, :'D1')) = 'refusé'
union all select '41 expiration passée refusée', pg_temp.essai(:'L', format($q$select document_partager(%L, now() - interval '1 day')$q$, :'D1')) = 'refusé'
union all select '42 expiration au-delà de 365 jours refusée', pg_temp.essai(:'L', format($q$select document_partager(%L, now() + interval '400 days')$q$, :'D1')) = 'refusé'
union all select '43 visiteur avec le bon jeton et le bon destinataire : lecture', pg_temp.compte_anon(format($q$select count(*) from document_partage_lire(%L, 'client@exemple.invalid')$q$, :'jeton')) = 1
union all select '44 autre destinataire refusé', pg_temp.compte_anon(format($q$select count(*) from document_partage_lire(%L, 'autre@exemple.invalid')$q$, :'jeton')) = -1
union all select '45 jeton faux refusé', pg_temp.compte_anon(format($q$select count(*) from document_partage_lire(%L, 'client@exemple.invalid')$q$, :'jeton' || 'x')) = -1
;
select '46 consultations comptées', (select consultations from bellaia_documents_partages where jeton_empreinte = document_empreinte(:'jeton')) = 1
union all select '47 visiteur : tables de partage et de signature fermées', pg_temp.compte_anon('select count(*) from bellaia_documents_partages') <= 0 and pg_temp.compte_anon('select count(*) from bellaia_documents_signatures') <= 0;

select id as partage1 from bellaia_documents_partages where jeton_empreinte = document_empreinte(:'jeton') \gset
select '48 l''autre entreprise ne révoque pas le partage', pg_temp.essai(:'L2', format('select document_revoquer_partage(%L)', :'partage1')) = 'refusé'
union all select '49 la fondatrice générale ne révoque pas', pg_temp.essai(:'F', format('select document_revoquer_partage(%L)', :'partage1')) = 'refusé'
union all select '50 révocation par l''entreprise émettrice, tracée', pg_temp.essai(:'L', format('select document_revoquer_partage(%L)', :'partage1')) = 'accepté'
;
select '51 partage RÉVOQUÉ : lecture refusée ; révocation tracée (qui)', (select revoque_par from bellaia_documents_partages where id = :'partage1') = :'L'::uuid and pg_temp.compte_anon(format($q$select count(*) from document_partage_lire(%L, 'client@exemple.invalid')$q$, :'jeton')) = -1;

-- Partage expiré (créé dans le passé par l'administrateur avec un jeton connu)
insert into bellaia_documents_partages (document_id, organisation_id, jeton_empreinte, cree_le, expire_le) values (:'D1', :'C1', document_empreinte('jeton-expire-fictif'), now() - interval '10 days', now() - interval '1 day');
select '52 partage EXPIRÉ : lecture refusée', pg_temp.compte_anon($q$select count(*) from document_partage_lire('jeton-expire-fictif')$q$) = -1;

-- Acceptation électronique par lien (sur l'avenant finalisé)
select pg_temp.essai(:'L', format($q$update bellaia_documents set contenu_html = 'Avenant complet', statut = 'finalise' where id = %L$q$, :'av')) as fin \gset
select pg_temp.valeur(:'L', format($q$select document_partager(%L, now() + interval '3 days', null, true)$q$, :'av')) as j2 \gset
select pg_temp.valeur(:'L', format($q$select document_partager(%L, now() + interval '3 days', null, false)$q$, :'av')) as j3 \gset
select '53 lien sans autorisation d''acceptation : acceptation refusée', :'fin' = 'accepté' and pg_temp.essai_anon(format($q$select document_partage_accepter(%L, null, 'Client fictif', document_empreinte('Avenant complet'))$q$, :'j3')) = 'refusé'
union all select '54 acceptation par lien avec une empreinte différente refusée', pg_temp.essai_anon(format($q$select document_partage_accepter(%L, null, 'Client fictif', document_empreinte('Autre'))$q$, :'j2')) = 'refusé'
union all select '55 acceptation électronique par lien acceptée', pg_temp.essai_anon(format($q$select document_partage_accepter(%L, null, 'Client fictif', document_empreinte('Avenant complet'))$q$, :'j2')) = 'accepté'
;
select '56 journal : acceptation liée au partage, avenant signé', (select count(*) from bellaia_documents_signatures s join bellaia_documents_partages p on p.id = s.partage_id where s.document_id = :'av' and s.type_signature = 'acceptation_electronique') = 1 and (select signe from bellaia_documents where id = :'av')
union all select '57 seconde acceptation refusée (déjà signé)', pg_temp.essai_anon(format($q$select document_partage_accepter(%L, null, 'Client fictif', document_empreinte('Avenant complet'))$q$, :'j2')) = 'refusé'
union all select '58 la dirigeante retire l''accès de la collaboratrice', pg_temp.valeur(:'L', format('select document_retirer(%L,%L)::text', :'C1', :'A')) = '1' and pg_temp.compte(:'A', 'select count(*) from bellaia_documents') = 0
union all select '59 documents internes : la fondatrice générale modifie toujours un document interne non signé', pg_temp.maj(:'F', format($q$update bellaia_documents set titre = 'Interne modifié' where id = %L$q$, :'DI')) = 1;
