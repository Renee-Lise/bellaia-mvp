-- 0164 v2 : vues publiques en « invoker » sur projections à colonnes explicites ; statuts commerciaux au lieu des quantités.
-- Chaque ligne doit afficher « t ». Transaction annulée par l'exécuteur (aucune donnée conservée).
-- Jeu d'essai créé AVANT les contrôles d'accès (la base de test peut être vide : jamais de comparaison 0 = 0).
insert into public.stocks (id, nom_produit, nom, univers, statut, quantite, prix_vente, notes) values
  ('00000000-0000-0000-0000-000000164a01', 'Essai A', 'Essai A', 'BSH', 'actif', 3, 19.9, 'Belle pièce'),
  ('00000000-0000-0000-0000-000000164a02', 'Essai B', 'Essai B', 'BSH', 'actif', 0, 25, null),
  ('00000000-0000-0000-0000-000000164a03', 'Essai C', 'Essai C', 'BSH', 'inactif', 9, 30, null),
  ('00000000-0000-0000-0000-000000164a04', 'Essai D', 'Essai D', 'ODYSSEE', 'brouillon', 9, 12, null),
  ('00000000-0000-0000-0000-000000164a05', 'Essai E', 'Essai E', 'SECRET', 'actif', 9, 40, null),
  ('00000000-0000-0000-0000-000000164a06', 'Essai F', 'Essai F', 'ODYSSEE', 'actif', 2, 9, null);
insert into public.catalogue_produits (id, nom, business_unit, statut, visible_client, disponible, prix) values
  ('00000000-0000-0000-0000-000000164f02', 'Essai Food public', 'FOOD', 'actif', true, true, 7);
insert into public.catalogue_variantes (id, produit_id, nom, prix, disponible) values ('00000000-0000-0000-0000-000000164f12', '00000000-0000-0000-0000-000000164f02', 'Petit', 7, true);
create temp table attendu as
  select (select count(*) from public.stocks where univers = any (array['BSH','ODYSSEE']) and statut = 'actif') s,
         (select count(*) from public.catalogue_produits where business_unit = 'FOOD' and visible_client and disponible and statut = 'actif') f,
         (select count(*) from public.catalogue_variantes v join public.catalogue_produits p on p.id = v.produit_id where v.disponible and p.business_unit = 'FOOD' and p.visible_client and p.disponible and p.statut = 'actif') v;
grant select on attendu to anon, authenticated;
select '01 les 3 vues sont en security_invoker', (select count(*) from pg_class where relname in ('v_catalogue_public','v_catalogue_food_public','v_variantes_food_public') and reloptions @> array['security_invoker=true']) = 3;
select '02 anonyme : même nombre de produits BSH/Odyssée (au moins les 3 essais publics)', (select s from attendu) >= 3 and pg_temp.compte_anon('select count(*) from public.v_catalogue_public') = (select s from attendu);
select '03 anonyme : même nombre de produits Food (au moins 1)', (select f from attendu) >= 1 and pg_temp.compte_anon('select count(*) from public.v_catalogue_food_public') = (select f from attendu);
select '04 anonyme : même nombre de variantes (au moins 1)', (select v from attendu) >= 1 and pg_temp.compte_anon('select count(*) from public.v_variantes_food_public') = (select v from attendu);
select '05 anonyme : « commandable » est calculé', pg_temp.compte_anon('select count(*) from public.v_catalogue_food_public where commandable is null') = 0;
select '06 anonyme : aucune ligne lisible dans stocks (alors qu''il en existe)', (select count(*) from public.stocks) >= 6 and pg_temp.compte_anon('select count(*) from public.stocks') = 0;
select '07 anonyme : aucune ligne dans catalogue_produits ni catalogue_variantes (alors qu''il en existe)', (select count(*) from public.catalogue_produits) >= 1 and pg_temp.compte_anon('select count(*) from public.catalogue_produits') = 0 and pg_temp.compte_anon('select count(*) from public.catalogue_variantes') = 0;
select '08 cliente connectée : même catalogue que le public, aucune ligne de stocks', pg_temp.compte('00000000-0000-0000-0000-00000000c164', 'select count(*) from public.v_catalogue_public') = (select s from attendu) and pg_temp.compte('00000000-0000-0000-0000-00000000c164', 'select count(*) from public.stocks') = 0;
select '09 aucune colonne confidentielle dans les projections ni les vues', not exists (select 1 from information_schema.columns where table_schema='public' and (table_name like 'catalogue_public_%' or table_name in ('v_catalogue_public','v_catalogue_food_public','v_variantes_food_public')) and column_name in ('quantite','quantite_min','seuil_alerte','prix_achat','cout_revient','marge','taux_marge','cout','sku','stock','metadata','reference','fournisseur','mode_commercial','branche','unite'));
select '10 v_catalogue_public : liste de colonnes exacte', (select string_agg(column_name, ',' order by ordinal_position) from information_schema.columns where table_schema='public' and table_name='v_catalogue_public') = 'id,nom,nom_produit,categorie,univers,statut,image_url,tailles,composition,usage_conseils,entretien,notes,prix_vente,statut_commercial,created_at';
select '11 la mise à jour n''est pas appelable par l''API', not has_function_privilege('anon', 'public.catalogue_public_rafraichir()', 'execute') and not has_function_privilege('authenticated', 'public.catalogue_public_rafraichir()', 'execute');
select '12 personne ne peut écrire dans une projection', not has_table_privilege('anon', 'public.catalogue_public_food', 'insert') and not has_table_privilege('authenticated', 'public.catalogue_public_stocks', 'update') and not has_table_privilege('authenticated', 'public.catalogue_public_variantes', 'delete');
select '13 statuts publics limités aux 4 valeurs', not exists (select 1 from public.catalogue_public_stocks where statut_commercial is null or statut_commercial not in ('disponible','epuise','sur_commande','precommande'));
select '14 « sur commande » / « précommande » jamais attribués sans réglage manuel', not exists (select 1 from public.catalogue_public_stocks c join public.stocks s on s.id = c.id where c.statut_commercial in ('sur_commande','precommande') and s.mode_commercial is null);
create or replace function pg_temp.c164_refuse() returns boolean language plpgsql as $$
begin update public.stocks set mode_commercial = 'disponible' where id = '00000000-0000-0000-0000-000000164a01'; return false;
exception when check_violation then return true; end $$;
select '15 le réglage manuel refuse toute autre valeur que sur_commande / precommande', pg_temp.c164_refuse();
select '08b anonyme : un article d''essai public est lisible avec son statut, jamais sa quantité', pg_temp.compte_anon('select count(*) from public.v_catalogue_public where id = ''00000000-0000-0000-0000-000000164a01'' and statut_commercial = ''disponible''') = 1;
select '15b contrainte du réglage présente', exists (select 1 from pg_constraint where conname = 'stocks_mode_commercial_check');
select '16 création : un produit actif devient public', exists (select 1 from public.catalogue_public_stocks where id = '00000000-0000-0000-0000-000000164a01');
select '17 quantité > 0 sans réglage → disponible', (select statut_commercial from public.catalogue_public_stocks where id = '00000000-0000-0000-0000-000000164a01') = 'disponible';
select '18 quantité 0 sans réglage → épuisé (jamais sur commande)', (select statut_commercial from public.catalogue_public_stocks where id = '00000000-0000-0000-0000-000000164a02') = 'epuise';
select '19 un produit inactif ou en brouillon n''est jamais public', not exists (select 1 from public.catalogue_public_stocks where id in ('00000000-0000-0000-0000-000000164a03','00000000-0000-0000-0000-000000164a04'));
select '20 un autre univers (ex. adulte privé) n''est jamais public', not exists (select 1 from public.catalogue_public_stocks where id = '00000000-0000-0000-0000-000000164a05');
select '21 séparation : un article Odyssée n''apparaît jamais dans le filtre BSH', pg_temp.compte_anon('select count(*) from public.v_catalogue_public where univers = ''BSH'' and id = ''00000000-0000-0000-0000-000000164a06''') = 0 and pg_temp.compte_anon('select count(*) from public.v_catalogue_public where univers = ''ODYSSEE'' and id = ''00000000-0000-0000-0000-000000164a06''') = 1;
-- Modification
update public.stocks set mode_commercial = 'precommande' where id = '00000000-0000-0000-0000-000000164a02';
select '22 réglage manuel « précommande » publié', (select statut_commercial from public.catalogue_public_stocks where id = '00000000-0000-0000-0000-000000164a02') = 'precommande';
update public.stocks set mode_commercial = 'sur_commande' where id = '00000000-0000-0000-0000-000000164a02';
select '23 réglage manuel « sur commande » publié', (select statut_commercial from public.catalogue_public_stocks where id = '00000000-0000-0000-0000-000000164a02') = 'sur_commande';
update public.stocks set mode_commercial = null, quantite = 0 where id = '00000000-0000-0000-0000-000000164a01';
select '24 rupture de stock → épuisé', (select statut_commercial from public.catalogue_public_stocks where id = '00000000-0000-0000-0000-000000164a01') = 'epuise';
update public.stocks set prix_vente = 21.5, notes = 'prix d''achat 4 € chez le fournisseur' where id = '00000000-0000-0000-0000-000000164a01';
select '25 modification du prix propagée', (select prix_vente from public.catalogue_public_stocks where id = '00000000-0000-0000-0000-000000164a01') = 21.5;
select '26 une note interne n''est jamais publiée', (select notes from public.catalogue_public_stocks where id = '00000000-0000-0000-0000-000000164a01') is null;
-- Dépublication et suppression
update public.stocks set statut = 'inactif' where id = '00000000-0000-0000-0000-000000164a06';
select '27 dépublication : le produit disparaît', not exists (select 1 from public.catalogue_public_stocks where id = '00000000-0000-0000-0000-000000164a06');
update public.stocks set univers = 'SECRET' where id = '00000000-0000-0000-0000-000000164a02';
select '28 changement vers un univers non public : disparaît', not exists (select 1 from public.catalogue_public_stocks where id = '00000000-0000-0000-0000-000000164a02');
delete from public.stocks where id = '00000000-0000-0000-0000-000000164a01';
select '29 suppression : le produit disparaît', not exists (select 1 from public.catalogue_public_stocks where id = '00000000-0000-0000-0000-000000164a01');
-- Food : brouillon jamais public, publication, dépublication, variantes
insert into public.catalogue_produits (id, nom, business_unit, statut, visible_client, disponible, prix) values ('00000000-0000-0000-0000-000000164f01', 'Essai Food', 'FOOD', 'brouillon', false, true, 5);
insert into public.catalogue_variantes (id, produit_id, nom, prix, disponible) values ('00000000-0000-0000-0000-000000164f11', '00000000-0000-0000-0000-000000164f01', 'Grand', 6, true);
select '30 Food : un brouillon et ses variantes ne sont jamais publics', not exists (select 1 from public.catalogue_public_food where id = '00000000-0000-0000-0000-000000164f01') and not exists (select 1 from public.catalogue_public_variantes where id = '00000000-0000-0000-0000-000000164f11');
update public.catalogue_produits set statut = 'actif', visible_client = true where id = '00000000-0000-0000-0000-000000164f01';
select '31 Food : publication → produit et variante publics', exists (select 1 from public.catalogue_public_food where id = '00000000-0000-0000-0000-000000164f01') and exists (select 1 from public.catalogue_public_variantes where id = '00000000-0000-0000-0000-000000164f11');
update public.catalogue_produits set visible_client = false where id = '00000000-0000-0000-0000-000000164f01';
select '32 Food : masqué → produit et variante retirés', not exists (select 1 from public.catalogue_public_food where id = '00000000-0000-0000-0000-000000164f01') and not exists (select 1 from public.catalogue_public_variantes where id = '00000000-0000-0000-0000-000000164f11');
select '33 le décompte public reste cohérent après les essais', (select count(*) from public.catalogue_public_stocks) = (select count(*) from public.stocks where univers = any (array['BSH','ODYSSEE']) and statut = 'actif');
