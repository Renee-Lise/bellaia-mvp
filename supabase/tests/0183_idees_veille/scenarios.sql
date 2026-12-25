-- 0183 : idées et veille, contrôles de sécurité (transaction annulée par l'appelant). F = un compte fondatrice réel de la copie,
-- X = un autre compte réel (non fondatrice), anonyme. Données de test inventées, aucune donnée réelle lue ni affichée.
select id as "F" from public.profiles where role = 'fondatrice' order by id limit 1 \gset
select id as "X" from public.profiles where coalesce(role, '') <> 'fondatrice' order by id limit 1 \gset
select '00 recettes avant', (select count(*) from food_recettes) >= 0;
create temp table _n as select (select count(*) from food_recettes) n;
grant select on _n to authenticated;
select '01 fondatrice : idée enregistrée', pg_temp.essai(:'F', $q$insert into food_idees(ref,lot,titre,famille,poles,composants_cites) values ('T-I-1','TEST','Briochette test','briochette','{vildor}','{farine,beurre}')$q$) = 'accepté';
select '02 fondatrice : relit son idée', pg_temp.compte(:'F', $q$select count(*) from food_idees where ref='T-I-1'$q$) = 1;
select '03 fondatrice : veille en « frs » conservée sans conversion', pg_temp.essai(:'F', $q$insert into food_veille(ref,lot,titre,prix_source,unite_source,forfait) values ('T-V-1','TEST','Forfait tiers',1500,'frs',true)$q$) = 'accepté'
  and (select prix_eur is null and prix_source = 1500 and unite_source = 'frs' and devise_iso is null from food_veille where ref='T-V-1');
select '04 publication de la veille impossible', pg_temp.essai(:'F', $q$insert into food_veille(ref,lot,titre,publication_autorisee) values ('T-V-2','TEST','x',true)$q$) = 'refusé'
  and pg_temp.essai(:'F', $q$update food_veille set publication_autorisee = true where ref='T-V-1'$q$) = 'refusé';
select '05 univers hors liste refusé', pg_temp.essai(:'F', $q$insert into food_idees(ref,lot,titre,poles) values ('T-I-2','TEST','x','{core}')$q$) = 'refusé';
select '06 doublon de référence refusé (aucun écrasement)', pg_temp.essai(:'F', $q$insert into food_idees(ref,lot,titre) values ('T-I-1','TEST','autre')$q$) = 'refusé';
select '07 date de modification posée par le déclencheur', pg_temp.essai(:'F', $q$update food_idees set etat='ecartee' where ref='T-I-1'$q$) = 'accepté' and (select modifie_le >= cree_le from food_idees where ref='T-I-1');
select '08 autre compte : ne voit rien', pg_temp.compte(:'X', $q$select (select count(*) from food_idees)+(select count(*) from food_veille)$q$) = 0;
select '09 autre compte : écriture refusée', pg_temp.essai(:'X', $q$insert into food_idees(ref,lot,titre) values ('T-I-9','TEST','pirate')$q$) = 'refusé'
  and pg_temp.essai(:'X', $q$insert into food_veille(ref,lot,titre) values ('T-V-9','TEST','pirate')$q$) = 'refusé';
select '10 autre compte : modification et suppression sans effet', pg_temp.compte(:'X', $q$with u as (update food_idees set titre='x' returning 1), d as (delete from food_veille returning 1) select (select count(*) from u)+(select count(*) from d)$q$) = 0
  and (select count(*) from food_veille where ref='T-V-1') = 1;
select '11 anonyme : lecture et écriture refusées', pg_temp.compte_anon($q$select count(*) from food_idees$q$) <= 0 and pg_temp.compte_anon($q$select count(*) from food_veille$q$) <= 0
  and pg_temp.essai('', $q$insert into food_idees(ref,lot,titre) values ('T-I-8','TEST','x')$q$) = 'refusé';
select '12 RLS activée et forcée sur les deux tables', (select bool_and(relrowsecurity and relforcerowsecurity) from pg_class where oid in ('public.food_idees'::regclass, 'public.food_veille'::regclass));
select '13 aucun droit anonyme', not has_table_privilege('anon', 'public.food_idees', 'select') and not has_table_privilege('anon', 'public.food_veille', 'select');
select '14 recettes intactes', (select count(*) from food_recettes) = (select n from _n);
