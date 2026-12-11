-- 0164 : vues publiques en « invoker » sur projections. Chaque ligne doit afficher « t ». Transaction annulée par l'exécuteur.
create temp table attendu as
  select (select count(*) from public.stocks where univers = any (array['BSH','ODYSSEE']) and statut = 'actif') s,
         (select count(*) from public.catalogue_produits where business_unit = 'FOOD' and visible_client and disponible and statut = 'actif') f,
         (select count(*) from public.catalogue_variantes v join public.catalogue_produits p on p.id = v.produit_id where v.disponible and p.business_unit = 'FOOD' and p.visible_client and p.disponible and p.statut = 'actif') v;
grant select on attendu to anon, authenticated;
select '01 les 3 vues sont en security_invoker', (select count(*) from pg_class where relname in ('v_catalogue_public','v_catalogue_food_public','v_variantes_food_public') and reloptions @> array['security_invoker=true']) = 3;
set local role anon;
select '02 anonyme : même nombre de produits BSH/Odyssée qu''avant', (select count(*) from public.v_catalogue_public) = (select s from attendu);
select '03 anonyme : même nombre de produits Food', (select count(*) from public.v_catalogue_food_public) = (select f from attendu);
select '04 anonyme : même nombre de variantes', (select count(*) from public.v_variantes_food_public) = (select v from attendu);
select '05 anonyme : la colonne « commandable » est calculée', (select count(*) from public.v_catalogue_food_public where commandable is null) = 0;
select '06 anonyme : aucune ligne lisible directement dans stocks', (select count(*) from public.stocks) = 0;
select '07 anonyme : aucune ligne dans catalogue_produits', (select count(*) from public.catalogue_produits) = 0;
reset role;
select '08 aucune colonne de coût, marge ou prix d''achat dans les projections', not exists (select 1 from information_schema.columns where table_schema='public' and table_name like 'catalogue_public_%' and column_name in ('prix_achat','cout_revient','marge','taux_marge','cout','sku','stock','metadata','reference'));
select '09 la mise à jour n''est pas appelable par l''API', not has_function_privilege('anon', 'public.catalogue_public_rafraichir()', 'execute') and not has_function_privilege('authenticated', 'public.catalogue_public_rafraichir()', 'execute');
select '10 anonyme ne peut pas écrire dans une projection', not has_table_privilege('anon', 'public.catalogue_public_food', 'insert') and not has_table_privilege('authenticated', 'public.catalogue_public_stocks', 'update');
-- Synchronisation : un produit retiré disparaît, une note interne n'apparaît jamais.
update public.stocks set statut = 'inactif' where id = (select id from public.catalogue_public_stocks limit 1);
select '11 un produit désactivé disparaît du catalogue public', (select count(*) from public.catalogue_public_stocks) = (select s from attendu) - 1 or (select s from attendu) = 0;
update public.stocks set statut = 'actif', notes = 'prix d''achat 4 € chez le fournisseur' where id in (select id from public.stocks where univers = 'BSH' limit 1);
select '12 une note interne n''est jamais publiée', not exists (select 1 from public.catalogue_public_stocks where notes ~* 'achat|fournisseur');
