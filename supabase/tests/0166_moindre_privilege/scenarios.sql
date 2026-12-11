-- 0166 : moindre privilège sur stocks, catalogue_produits, catalogue_variantes. Chaque ligne doit afficher « t ».
-- Résultat bellaia-test du 12/12/2026 : 12/12. Transaction annulée par l'exécuteur.
create or replace function pg_temp.c166(role_ text, sub text, q text) returns text language plpgsql as $$
declare r text; begin perform set_config('request.jwt.claims', case when sub is null then '{}' else json_build_object('sub', sub, 'role', role_)::text end, true); execute 'set local role ' || role_; execute q into r; execute 'reset role'; return coalesce(r, '(null)');
exception when others then execute 'reset role'; return 'REFUS:' || sqlstate; end $$;
insert into auth.users (id, instance_id, aud, role, email) values ('00000000-0000-0000-0000-0000000c1a66','00000000-0000-0000-0000-000000000000','authenticated','authenticated','cliente.0166@exemple.test') on conflict do nothing;
insert into public.stocks (id, nom_produit, nom, univers, statut, quantite, prix_vente, prix_achat) values ('00000000-0000-0000-0000-00000000b166','Essai 0166','Essai 0166','BSH','actif',4,30,12);
insert into public.catalogue_produits (id, nom, business_unit, statut, visible_client, disponible, prix) values ('00000000-0000-0000-0000-00000000f166','Essai Food 0166','FOOD','actif',true,true,8);
select '01 anon : lecture de stocks refusée', pg_temp.c166('anon', null, 'select count(*)::text from public.stocks') = 'REFUS:42501';
select '02 anon : catalogue_produits et catalogue_variantes refusés', pg_temp.c166('anon', null, 'select count(*)::text from public.catalogue_produits') = 'REFUS:42501' and pg_temp.c166('anon', null, 'select count(*)::text from public.catalogue_variantes') = 'REFUS:42501';
select '03 anon : écriture refusée', pg_temp.c166('anon', null, $q$ with x as (insert into public.stocks(nom_produit) values ('pirate') returning 1) select count(*)::text from x $q$) = 'REFUS:42501';
select '04 anon : catalogue public BSH lisible', pg_temp.c166('anon', null, $q$ select statut_commercial from public.v_catalogue_public where id='00000000-0000-0000-0000-00000000b166' $q$) = 'disponible';
select '05 anon : catalogue Food public lisible', pg_temp.c166('anon', null, $q$ select (commandable is not null)::text from public.v_catalogue_food_public where id='00000000-0000-0000-0000-00000000f166' $q$) = 'true';
select '06 anon : variantes publiques lisibles', pg_temp.c166('anon', null, 'select count(*)::text from public.v_variantes_food_public') not like 'REFUS%';
select '07 cliente : 0 ligne de stocks', pg_temp.c166('authenticated', '00000000-0000-0000-0000-0000000c1a66', 'select count(*)::text from public.stocks') = '0';
select '08 cliente : TRUNCATE interdit', pg_temp.c166('authenticated', '00000000-0000-0000-0000-0000000c1a66', 'truncate public.stocks; select ''fait''') = 'REFUS:42501';
select '09 cliente : ajout au panier toujours possible', pg_temp.c166('authenticated', '00000000-0000-0000-0000-0000000c1a66', $q$ with x as (insert into public.panier_items(stock_id) values ('00000000-0000-0000-0000-00000000b166') returning 1) select count(*)::text from x $q$) = '1';
select '10 droits restants corrects', has_table_privilege('authenticated','public.stocks','select,insert,update,delete') and not has_table_privilege('authenticated','public.stocks','truncate') and not has_table_privilege('authenticated','public.catalogue_produits','trigger');
update public.stocks set prix_vente = 31 where id = '00000000-0000-0000-0000-00000000b166';
select '11 synchronisation des projections intacte', (select prix_vente from public.catalogue_public_stocks where id='00000000-0000-0000-0000-00000000b166') = 31;
select '12 aucune colonne confidentielle publique', not exists (select 1 from information_schema.columns where table_schema='public' and table_name in ('v_catalogue_public','v_catalogue_food_public','v_variantes_food_public') and column_name in ('quantite','prix_achat','cout_revient','marge'));
