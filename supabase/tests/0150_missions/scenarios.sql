-- 0150 : centre de missions (comptes fictifs). Chaque ligne doit afficher « t ».
-- Les écritures sont faites AVANT les contrôles (\gset) : un contrôle de la même instruction ne verrait pas l'écriture.
\set F '00000000-0000-0000-0000-0000000000f1'
\set A '00000000-0000-0000-0000-00000000c001'
\set M '00000000-0000-0000-0000-00000000b001'
create or replace function pg_temp.admin(q text) returns text language plpgsql as $$ begin execute q; return 'accepté'; exception when others then return 'refusé'; end $$;
-- Structure réelle de production (vérifiée le 10/12) : univers, titre et decision sont obligatoires.
insert into public.bellaia_actions (id, univers, titre, decision, priorite, statut, created_at) values
  ('00000000-0000-0000-0000-0000000a0001', 'STUDIO', 'Action fictive 1', 'Décision fictive 1', 1, 'a_faire', now()),
  ('00000000-0000-0000-0000-0000000a0002', 'FOOD', 'Action fictive 2', 'Décision fictive 2', 2, 'a_faire', now());
select pg_temp.admin(format($q$update bellaia_actions set responsable = %L, projet = 'Projet fictif', pole = 'FOOD' where id = '00000000-0000-0000-0000-0000000a0002'$q$, :'A')) as attrib \gset
select pg_temp.admin($q$insert into bellaia_actions (id, univers, titre, decision, priorite, statut) values ('00000000-0000-0000-0000-0000000a0003','STUDIO','Fictive 3','Décision fictive 3',2,'a_faire')$q$) as ins \gset
select pg_temp.admin($q$update bellaia_actions set etape_livraison = 'developpe' where id = '00000000-0000-0000-0000-0000000a0001'$q$) as dev \gset
select avancement as av_dev from bellaia_actions where id = '00000000-0000-0000-0000-0000000a0001' \gset
select pg_temp.admin($q$update bellaia_actions set avancement = 99 where id = '00000000-0000-0000-0000-0000000a0001'$q$) as av_main \gset
select pg_temp.admin($q$update bellaia_actions set etape_livraison = 'presque_fini' where id = '00000000-0000-0000-0000-0000000a0001'$q$) as etape_inconnue \gset
select pg_temp.admin($q$update bellaia_actions set etape_livraison = 'operationnel' where id = '00000000-0000-0000-0000-0000000a0001'$q$) as op_sans_preuve \gset
select pg_temp.admin($q$update bellaia_actions set preuves = '[{"type":"commit","ref":"abc1234"}]', etape_livraison = 'operationnel' where id = '00000000-0000-0000-0000-0000000a0001'$q$) as op_preuve \gset
select avancement as av_op, jsonb_array_length(historique) as nb_hist from bellaia_actions where id = '00000000-0000-0000-0000-0000000a0001' \gset
select pg_temp.admin($q$update bellaia_actions set statut = 'sans_objet' where id = '00000000-0000-0000-0000-0000000a0003'$q$) as sans_objet \gset
select pg_temp.admin($q$update bellaia_actions set statut = 'archive' where id = '00000000-0000-0000-0000-0000000a0003'$q$) as archive \gset
select (archive_le is not null) as archive_date from bellaia_actions where id = '00000000-0000-0000-0000-0000000a0003' \gset
select pg_temp.admin($q$update bellaia_actions set origine = 'inconnu' where id = '00000000-0000-0000-0000-0000000a0001'$q$) as origine \gset
select pg_temp.essai(:'A', $q$update bellaia_actions set statut = 'fait' where id = '00000000-0000-0000-0000-0000000a0002'$q$) as maj_resp \gset
select statut as statut_apres_resp from bellaia_actions where id = '00000000-0000-0000-0000-0000000a0002' \gset
select pg_temp.essai(:'F', $q$insert into bellaia_rapports (texte) values ('Rapport fictif : commit abc1234, tests 12/12')$q$) as rapport \gset
select set_config('request.jwt.claims', '{}', false) is not null as _raz \gset
select pg_temp.admin($q$update bellaia_actions set statut = 'reporte' where id = '00000000-0000-0000-0000-0000000a0002'$q$) as reporte \gset
select count(*) as total from bellaia_actions \gset
select '01 identifiant unique attribué (format ACT-0000)', (select count(*) from bellaia_actions where identifiant ~ '^ACT-[0-9]{4,}$') = :total and (select count(distinct identifiant) from bellaia_actions) = :total
union all select '02 nouvelle action : identifiant automatique', :'ins' = 'accepté' and (select identifiant from bellaia_actions where id = '00000000-0000-0000-0000-0000000a0003') like 'ACT-%'
union all select '03 avancement calculé depuis l''étape (développé = 40 %)', :'dev' = 'accepté' and :av_dev = 40
union all select '04 avancement non saisissable à la main', :'av_main' = 'refusé'
union all select '05 étape inconnue refusée', :'etape_inconnue' = 'refusé'
union all select '06 « opérationnel » sans preuve refusé', :'op_sans_preuve' = 'refusé'
union all select '07 « opérationnel » avec preuve accepté (100 %)', :'op_preuve' = 'accepté' and :av_op = 100
union all select '08 statut « sans objet » (doublon) accepté', :'sans_objet' = 'accepté'
union all select '09 historique automatique des changements (jamais effacé)', :nb_hist >= 2
union all select '10 archivage daté', :'archive' = 'accepté' and :'archive_date' = 't'
union all select '11 origine inconnue refusée', :'origine' = 'refusé'
union all select '12 la responsable voit l''action qui lui est confiée, et seulement elle', :'attrib' = 'accepté' and pg_temp.compte(:'A', 'select count(*) from bellaia_actions') = 1
union all select '13 la responsable ne modifie pas l''action', :'statut_apres_resp' = 'a_faire'
union all select '14 une cliente ne voit aucune action', pg_temp.compte(:'M', 'select count(*) from bellaia_actions') = 0
union all select '15 visiteur : aucune action', pg_temp.compte_anon('select count(*) from bellaia_actions') <= 0
union all select '16 la fondatrice voit tout', pg_temp.compte(:'F', 'select count(*) from bellaia_actions') = :total
union all select '17 rapports : la fondatrice enregistre un rapport', :'rapport' = 'accepté'
union all select '18 rapports : invisibles pour la responsable et la cliente', pg_temp.compte(:'A', 'select count(*) from bellaia_rapports') = 0 and pg_temp.compte(:'M', 'select count(*) from bellaia_rapports') = 0
union all select '19 anciens statuts toujours valides', :'reporte' = 'accepté';
