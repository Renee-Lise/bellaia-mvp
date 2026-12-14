-- Scénarios 0172 (après application + import). Une ligne « ok | contrôle » par test.
create or replace function pg_temp.essai(sql text) returns text language plpgsql as $$
begin execute sql; return 'accepté'; exception when others then return 'refusé : ' || sqlerrm; end $$;
grant execute on function pg_temp.essai(text) to public;
create temp table r (n serial, ok boolean, controle text); grant all on r to public; grant usage on sequence r_n_seq to public;
insert into r(ok, controle) select count(*) = 117, '117 fiches importées (' || count(*) || ')' from public.pedago_fiches;
insert into r(ok, controle) select count(distinct id_fiche) = 117 and min(id_fiche) = '001' and max(id_fiche) = '117', 'identifiants 001-117 uniques' from public.pedago_fiches;
insert into r(ok, controle) select count(distinct pdf_page) = 117, '117 pages distinctes' from public.pedago_fiches;
insert into r(ok, controle) select count(*) = 200, '200 exercices (' || count(*) || ')' from public.pedago_exercices;
insert into r(ok, controle) select count(*) = 200, '200 corrigés privés (' || count(*) || ')' from public.pedago_corriges;
insert into r(ok, controle) select bool_and(statut = 'brouillon'), 'import en brouillon' from public.pedago_fiches;
insert into r(ok, controle) select count(*) = 0, 'aucune compétence inventée à l''import' from public.pedago_fiches where competence is not null;
insert into r(ok, controle) select not exists (select 1 from public.pedago_exercices where donnees_publiques::text ~ 'liste_adulte|corrige'), 'aucun champ de corrigé dans les données publiques';
-- Cliente connectée, collection en brouillon : rien de visible
set role authenticated; select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1"}', false);
insert into r(ok, controle) select count(*) = 0, 'cliente : aucune fiche visible tant que rien n''est publié' from public.pedago_fiches;
insert into r(ok, controle) select count(*) = 0, 'cliente : aucun exercice visible' from public.pedago_exercices;
insert into r(ok, controle) select d like 'refusé%', 'cliente : corrigés inaccessibles (' || left(d, 50) || ')' from pg_temp.essai('select * from public.pedago_corriges') d;
select pg_temp.essai($q$update public.pedago_collections set statut = 'publie'; update public.pedago_fiches set statut = 'a_controler'$q$);
reset role;
insert into r(ok, controle) select (select statut from public.pedago_collections) = 'brouillon' and not exists (select 1 from public.pedago_fiches where statut <> 'brouillon'), 'cliente : tentative de publication sans effet (0 ligne modifiée)';
-- Anon : rien
set role anon;
insert into r(ok, controle) select d like 'refusé%', 'anon : fiches inaccessibles' from pg_temp.essai('select * from public.pedago_fiches') d;
insert into r(ok, controle) select d like 'refusé%', 'anon : corrigés inaccessibles' from pg_temp.essai('select * from public.pedago_corriges') d;
reset role;
-- Fondatrice : voit tout sauf les corrigés en direct (serveur seul) ; circuit éditorial contrôlé
set role authenticated; select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000f1"}', false);
insert into r(ok, controle) select count(*) = 117, 'fondatrice : 117 fiches en aperçu' from public.pedago_fiches;
insert into r(ok, controle) select d like 'refusé%', 'fondatrice : corrigés lus seulement par le serveur' from pg_temp.essai('select * from public.pedago_corriges') d;
insert into r(ok, controle) select d like 'refusé : Transition%', 'brouillon → publié direct refusé' from pg_temp.essai($q$update public.pedago_fiches set statut = 'publie' where id_fiche = '001'$q$) d;
insert into r(ok, controle) select d = 'accepté', 'brouillon → à contrôler → validé' from pg_temp.essai($q$update public.pedago_fiches set statut = 'a_controler' where id_fiche = '001'; update public.pedago_fiches set statut = 'valide' where id_fiche = '001'$q$) d;
insert into r(ok, controle) select d like 'refusé : Publication impossible%', 'publication refusée sans compétence renseignée' from pg_temp.essai($q$update public.pedago_fiches set statut = 'publie' where id_fiche = '001'$q$) d;
insert into r(ok, controle) select d = 'accepté', 'publication manuelle après compétence renseignée' from pg_temp.essai($q$update public.pedago_fiches set competence = 'Compétence de test', statut = 'publie' where id_fiche = '001'; update public.pedago_collections set statut = 'publie'$q$) d;
reset role;
-- Cliente : seule la fiche publiée devient visible ; progression privée
set role authenticated; select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1"}', false);
insert into r(ok, controle) select count(*) = 1, 'cliente : seule la fiche publiée est visible (' || count(*) || ')' from public.pedago_fiches;
insert into r(ok, controle) select count(*) >= 1, 'cliente : exercices de la fiche publiée seulement' from public.pedago_exercices;
insert into r(ok, controle) select d = 'accepté', 'cliente : enregistre sa progression' from pg_temp.essai($q$insert into public.pedago_progressions (exercice_id, etat, resultat) select id, 'reussi', '[true]' from public.pedago_exercices limit 1$q$) d;
insert into r(ok, controle) select d like 'refusé%', 'cliente : ne peut pas écrire la progression d''une autre' from pg_temp.essai($q$insert into public.pedago_progressions (profil_id, exercice_id, etat) select '00000000-0000-0000-0000-0000000000c2', id, 'reussi' from public.pedago_exercices limit 1$q$) d;
reset role;
set role authenticated; select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2"}', false);
insert into r(ok, controle) select count(*) = 0, 'autre cliente : ne voit pas la progression de la première' from public.pedago_progressions;
reset role;
insert into r(ok, controle) select (select public from storage.buckets where id = 'pedago-cahiers') = false, 'compartiment des fichiers privé';
select n, ok, controle from r order by n;
