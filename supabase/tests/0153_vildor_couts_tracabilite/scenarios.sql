-- 0153 + fonction « fondatrice_pole » d'Elsa limitée à Vil'Dor (personnes et entreprises FICTIVES). Chaque ligne doit afficher « t ».
-- E = « Elsa » fictive, dirigeante de C1 (Vil'Dor) par le script préparé supabase/dossiers/vildor/attribuer_fondatrice_pole_elsa.sql
--     (exécuté par executer.sh AVANT ce fichier, avec -v elsa_id / -v vildor_org).
-- F = fondatrice générale ; L2 = dirigeante de C2 ; A = assistante.
\set F '00000000-0000-0000-0000-0000000000f1'
\set E '00000000-0000-0000-0000-00000000e15a'
\set L2 '00000000-0000-0000-0000-00000000a002'
\set A '00000000-0000-0000-0000-00000000c001'
\set C1 '00000000-0000-0000-0000-0000000000c1'
\set C2 '00000000-0000-0000-0000-0000000000c2'
\set I1 '00000000-0000-0000-0000-000000000531'
\set R1 '00000000-0000-0000-0000-000000000532'
\set PC1 '00000000-0000-0000-0000-000000000533'
\set PC2 '00000000-0000-0000-0000-000000000534'
\set AC1 '00000000-0000-0000-0000-000000000535'
create or replace function pg_temp.admin(q text) returns text language plpgsql as $$
begin execute q; return 'accepté'; exception when others then return 'refusé'; end $$;
-- Données « système » (administratrice de la base) : autre entreprise, données de Bella'Studio, Core
insert into auth.users (id, email) values (:'L2', 'dirigeante2@exemple.invalid') on conflict do nothing;
insert into public.bellaia_organisations (id, nom_commercial) values (:'C2', 'Entreprise B (fictive)') on conflict do nothing;
insert into public.bellaia_roles (user_id, role, organisation_id) values (:'L2', 'fondatrice_pole', :'C2');
insert into public.paiement_commandes (id, organisation_id, reference, total_centimes, client_nom) values (:'PC2', :'C2', 'B-0001', 4000, 'Client B fictif');
-- Commande directe de Vil'Dor préexistante (créée par l'administratrice pour le test).
insert into public.paiement_commandes (id, organisation_id, reference, total_centimes, client_nom) values (:'PC1', :'C1', 'VD-0001', 6000, 'Cliente fictive');
-- Vues de tableau de bord : « security_invoker = true » comme en production (relevé en lecture seule le 30/11 ; absent de la réplique).
alter view public.v_dashboard_finances set (security_invoker = true);
select pg_temp.admin($q$insert into public.invoices (id, numero, total_ttc, solde_restant, statut, date_emission) values ('00000000-0000-0000-0000-000000000ffa', 'FAC-FICTIVE', 900, 900, 'envoyée', current_date)$q$) as inv_ins \gset
insert into public.atelier_ingredients (organisation_id, nom) values (:'C2', 'Sucre B');
select pg_temp.admin($q$insert into public.food_recettes (id, nom) values ('00000000-0000-0000-0000-000000000f0d', 'Recette Bella''Food fictive')$q$) as food_ins \gset
select pg_temp.admin($q$insert into public.food_stocks (id, nom) values ('00000000-0000-0000-0000-000000000f0e', 'Stock Bella''Food fictif')$q$) as stock_ins \gset
select pg_temp.admin($q$insert into public.bellaia_commandes (id, reference, total) values ('00000000-0000-0000-0000-000000000c0d', 'BS-0001', 120)$q$) as cmd_ins \gset
select pg_temp.admin($q$insert into public.bellaia_factures (id, reference, total_ttc) values ('00000000-0000-0000-0000-000000000fac', 'F-0001', 120)$q$) as fac_ins \gset
insert into public.bellaia_actions (id, titre, priorite, statut, responsable) values
  ('00000000-0000-0000-0000-0000000a0531', 'Action confiée à E (fictive)', 2, 'a_faire', :'E'), ('00000000-0000-0000-0000-0000000a0532', 'Action de la fondatrice (fictive)', 1, 'a_faire', null);
insert into public.bellaia_rapports (texte) values ('Rapport fictif de développement');

-- ═══ A. La fonction donne bien la direction de Vil'Dor (et seulement de Vil'Dor) ═══
select pg_temp.essai(:'E', format($q$insert into atelier_ingredients (id, organisation_id, nom, unite, prix_centimes, prix_pour_quantite, prix_source) values (%L,%L,'Farine T55','g',120,1000,'facture')$q$, :'I1', :'C1')) as e_ing \gset
select '01 E dirige l''atelier de Vil''Dor (0151)', :'e_ing' = 'accepté'
union all select '02 E crée une commande directe de Vil''Dor (0149, droit « encaisser » de la dirigeante)', pg_temp.essai(:'E', format($q$insert into paiement_commandes (organisation_id, reference, total_centimes) values (%L,'VD-0002',100)$q$, :'C1')) = 'accepté'
union all select '03 E voit les commandes de Vil''Dor seulement (2)', pg_temp.compte(:'E', 'select count(*) from paiement_commandes') = 2
union all select '04 E ne voit ni l''atelier ni les commandes de l''autre entreprise', pg_temp.compte(:'E', format('select count(*) from atelier_ingredients where organisation_id = %L', :'C2')) = 0 and pg_temp.compte(:'E', format('select count(*) from paiement_commandes where organisation_id = %L', :'C2')) = 0
union all select '05 E ne crée rien dans l''autre entreprise', pg_temp.essai(:'E', format($q$insert into atelier_ingredients (organisation_id, nom) values (%L,'Intrus')$q$, :'C2')) = 'refusé'
-- ═══ B. Aucune escalade globale ═══
union all select '06 is_fondatrice() reste FAUX pour E', pg_temp.compte(:'E', 'select count(*) from (select 1 where public.is_fondatrice()) x') = 0
union all select '07 aucune donnée de Bella''Food (recettes, stocks) visible', pg_temp.compte(:'E', 'select count(*) from food_recettes') <= 0 and pg_temp.compte(:'E', 'select count(*) from food_stocks') <= 0
union all select '08 aucune commande ni facture globale de Bella''Studio visible', pg_temp.compte(:'E', 'select count(*) from bellaia_commandes') <= 0 and pg_temp.compte(:'E', 'select count(*) from bellaia_factures') <= 0
union all select '09 aucune finance globale : tableau de bord financier à zéro pour E malgré une facture réelle', :'inv_ins' = 'accepté' and (select ca_facture_mois from v_dashboard_finances) = 900 and pg_temp.compte(:'E', 'select (coalesce(ca_facture_mois,0) + coalesce(total_en_attente,0))::int from v_dashboard_finances') <= 0
union all select '10 Core : aucun rapport de développement visible ni créable', pg_temp.compte(:'E', 'select count(*) from bellaia_rapports') <= 0 and pg_temp.essai(:'E', $q$insert into bellaia_rapports (texte) values ('x')$q$) = 'refusé'
union all select '11 Core : seule l''action dont E est responsable est visible', pg_temp.compte(:'E', 'select count(*) from bellaia_actions') = 1
union all select '12 E ne s''attribue aucune autre fonction (ex. dirigeante de C2)', pg_temp.essai(:'E', format($q$insert into bellaia_roles (user_id, role, organisation_id) values (%L,'fondatrice_pole',%L)$q$, :'E', :'C2')) = 'refusé'
union all select '13 E ne s''attribue aucune permission globale', pg_temp.essai(:'E', format($q$insert into bellaia_permissions (user_id, permission, univers) values (%L,'acces_complet','*')$q$, :'E')) = 'refusé'
union all select '14 E ne se rend pas fondatrice générale (profil)', pg_temp.essai(:'E', format($q$update profiles set role = 'fondatrice' where id = %L$q$, :'E')) = 'refusé' or pg_temp.compte(:'E', 'select count(*) from (select 1 where public.is_fondatrice()) x') = 0
union all select '15 E ne délègue rien sur une autre entreprise', pg_temp.essai(:'E', format('select atelier_accorder(%L, %L, %L)', :'C2', :'A', 'consulter')) = 'refusé'
union all select '16 E ne délègue que des permissions « atelier.* » (pas de permission arbitraire)', pg_temp.essai(:'E', format('select atelier_accorder(%L, %L, %L)', :'C1', :'A', 'tout')) = 'refusé';

-- ═══ C. 0153 : coûts, prix, traçabilité, réception, rappel ═══
select set_config('request.jwt.claims', '{}', false) is not null as _r1 \gset
select pg_temp.essai(:'E', format($q$insert into atelier_parametres (organisation_id, taux_horaire_centimes) values (%L, 1800)$q$, :'C1')) as e_par \gset
select pg_temp.essai(:'E', format($q$insert into atelier_recettes (id, organisation_id, nom, produit, rendement, lignes, temps_minutes, emballage_centimes_par_unite, energie_centimes_par_fournee, prix_vente_centimes) values (%L,%L,'Sablés','Sablés',20,%L,60,10,50,150)$q$, :'R1', :'C1', format('[{"ingredient_id":"%s","quantite":500}]', :'I1'))) as e_rec \gset
select pg_temp.essai(:'E', format('select atelier_accorder(%L, %L, %L)', :'C1', :'A', 'gerer')) as e_acc \gset
select pg_temp.essai(:'A', format($q$update atelier_recettes set prix_vente_valide = true where id = %L$q$, :'R1')) as a_valide \gset
select pg_temp.essai(:'A', format($q$update atelier_parametres set taux_horaire_centimes = 1 where organisation_id = %L$q$, :'C1')) as a_taux \gset
select pg_temp.essai(:'E', format($q$update atelier_recettes set prix_vente_valide = true where id = %L$q$, :'R1')) as e_valide \gset
select prix_vente_valide as valide_apres, (prix_vente_valide_par = :'E'::uuid) as valide_par_e from atelier_recettes where id = :'R1' \gset
select pg_temp.essai(:'A', format($q$update atelier_recettes set prix_vente_centimes = 160 where id = %L$q$, :'R1')) as a_prix \gset
select prix_vente_valide as valide_apres_changement from atelier_recettes where id = :'R1' \gset
select '17 taux horaire saisi par la dirigeante', :'e_par' = 'accepté'
union all select '18 recette chiffrée (temps, emballage, énergie, prix proposé)', :'e_rec' = 'accepté'
union all select '19 la délégation « gerer » ne permet PAS de valider un prix', :'e_acc' = 'accepté' and :'a_valide' = 'refusé'
union all select '20 ... ni de changer le taux horaire (paramètre financier de la dirigeante)', pg_temp.compte(:'E', format('select taux_horaire_centimes from atelier_parametres where organisation_id = %L', :'C1')) = 1800
union all select '21 la dirigeante valide le prix (date et auteur enregistrés)', :'e_valide' = 'accepté' and :'valide_apres' = 't' and :'valide_par_e' = 't'
union all select '22 un changement de prix repasse en « proposition »', :'a_prix' = 'accepté' and :'valide_apres_changement' = 'f'
union all select '23 la fondatrice générale ne lit pas les paramètres de coûts', pg_temp.compte(:'F', 'select count(*) from atelier_parametres') = 0;

select set_config('request.jwt.claims', '{}', false) is not null as _r2 \gset
select pg_temp.essai(:'E', format($q$insert into atelier_achats (id, organisation_id, reference, statut, lignes) values ('00000000-0000-0000-0000-000000000536',%L,'ACH-1','commande',%L)$q$, :'C1',
  format('[{"ingredient_id":"%s","quantite_base":5000,"lot":"F-13","dlc":"2026-12-20"},{"ingredient":"Sucre","quantite":"2 kg"}]', :'I1'))) as e_ach \gset
select pg_temp.essai(:'E', $q$update atelier_achats set statut = 'recu', date_reception = '2026-11-30' where id = '00000000-0000-0000-0000-000000000536'$q$) as e_recu \gset
select pg_temp.essai(:'E', $q$update atelier_achats set statut = 'commande' where id = '00000000-0000-0000-0000-000000000536'$q$) as e_retour \gset
select pg_temp.essai(:'E', $q$update atelier_achats set statut = 'recu' where id = '00000000-0000-0000-0000-000000000536'$q$) as e_recu2 \gset
select set_config('request.jwt.claims', '{}', false) is not null as _r3 \gset
select '24 réception d''achat : entrée de stock automatique (5000 g) et lot F-13 créé', :'e_ach' = 'accepté' and :'e_recu' = 'accepté'
  and (select count(*) from atelier_mouvements where achat_id = '00000000-0000-0000-0000-000000000536' and type = 'entree' and quantite = 5000) = 1
  and (select count(*) from atelier_lots where numero_lot = 'F-13' and dlc = '2026-12-20') = 1
union all select '25 réception rejouée : aucune entrée en double (idempotence)', :'e_retour' = 'accepté' and :'e_recu2' = 'accepté' and (select count(*) from atelier_mouvements where achat_id = '00000000-0000-0000-0000-000000000536') = 1
union all select '26 stock après réception = 5000 g', pg_temp.compte(:'E', format('select stock::int from atelier_stocks where ingredient_id = %L', :'I1')) = 5000
union all select '27 relevé de température conforme accepté', pg_temp.essai(:'E', format($q$insert into atelier_temperatures (organisation_id, enceinte, valeur, seuil_min, seuil_max) values (%L,'Frigo 1',3,0,4)$q$, :'C1')) = 'accepté'
union all select '28 relevé hors seuil SANS action corrective refusé', pg_temp.essai(:'E', format($q$insert into atelier_temperatures (organisation_id, enceinte, valeur, seuil_min, seuil_max) values (%L,'Frigo 1',7,0,4)$q$, :'C1')) = 'refusé'
union all select '29 relevé hors seuil AVEC action corrective accepté', pg_temp.essai(:'E', format($q$insert into atelier_temperatures (organisation_id, enceinte, valeur, seuil_min, seuil_max, action_corrective) values (%L,'Frigo 1',7,0,4,'Produits déplacés, porte réparée')$q$, :'C1')) = 'accepté'
union all select '30 relevés non modifiables (journal)', pg_temp.essai(:'E', 'update atelier_temperatures set valeur = 2') = 'refusé' or pg_temp.compte(:'E', 'select count(*) from atelier_temperatures where valeur = 2') = 0
union all select '31 lot de production avec DLC antérieure à la fabrication refusé', pg_temp.essai(:'E', format($q$insert into atelier_lots_production (organisation_id, numero, produit, quantite, fabrique_le, dlc) values (%L,'VD-X','Sablés',20,'2026-11-30','2026-11-29')$q$, :'C1')) = 'refusé';

select pg_temp.essai(:'E', format($q$insert into atelier_lots_production (id, organisation_id, numero, recette_id, produit, quantite, fabrique_le, dlc) values ('00000000-0000-0000-0000-000000000537',%L,'VD-20261130-01',%L,'Sablés',20,'2026-11-30','2026-12-10')$q$, :'C1', :'R1')) as e_lp \gset
select pg_temp.essai(:'E', format($q$insert into atelier_lots_composition (organisation_id, lot_production_id, lot_ingredient_id, quantite) select %L, '00000000-0000-0000-0000-000000000537', id, 500 from atelier_lots where numero_lot = 'F-13'$q$, :'C1')) as e_comp \gset
select pg_temp.essai(:'E', format($q$insert into atelier_clients (id, organisation_id, nom) values (%L,%L,'Cliente fictive')$q$, :'AC1', :'C1')) as e_cli \gset
select pg_temp.essai(:'E', format($q$insert into atelier_commande_lignes (organisation_id, paiement_commande_id, atelier_client_id, recette_id, lot_production_id, produit, quantite, prix_unitaire_centimes) values (%L,%L,%L,%L,'00000000-0000-0000-0000-000000000537','Sablés',40,150)$q$, :'C1', :'PC1', :'AC1', :'R1')) as e_ligne \gset
select '32 lot de production, composition et ligne de commande livrée enregistrés', :'e_lp' = 'accepté' and :'e_comp' = 'accepté' and :'e_cli' = 'accepté' and :'e_ligne' = 'accepté'
union all select '33 rappel du lot d''ingrédient F-13 : commande VD-0001 et cliente retrouvées', pg_temp.compte(:'E', $q$select count(*) from atelier_rappel_lot((select id from atelier_lots where numero_lot = 'F-13'), null) where commande = 'VD-0001' and client = 'Cliente fictive'$q$) = 1
union all select '34 une ligne de Vil''Dor ne vise pas une commande de l''autre entreprise (clé composée)', pg_temp.essai(:'E', format($q$insert into atelier_commande_lignes (organisation_id, paiement_commande_id, produit, quantite) values (%L,%L,'Sablés',1)$q$, :'C1', :'PC2')) = 'refusé'
union all select '35 l''autre dirigeante ne voit ni lots, ni températures, ni lignes de Vil''Dor', pg_temp.compte(:'L2', 'select (select count(*) from atelier_lots) + (select count(*) from atelier_temperatures) + (select count(*) from atelier_commande_lignes)') = 0
union all select '36 l''autre dirigeante : rappel du lot F-13 vide (rien ne fuit)', pg_temp.compte(:'L2', $q$select count(*) from atelier_rappel_lot((select id from atelier_lots where numero_lot = 'F-13'), null)$q$) <= 0
union all select '37 la fondatrice générale ne voit pas la traçabilité de Vil''Dor', pg_temp.compte(:'F', 'select (select count(*) from atelier_lots) + (select count(*) from atelier_temperatures) + (select count(*) from atelier_lots_production)') = 0
union all select '38 visiteur : aucun accès', pg_temp.compte_anon('select count(*) from atelier_temperatures') <= 0 and pg_temp.compte_anon('select count(*) from atelier_commande_lignes') <= 0;

-- ═══ D. Suspension et révocation de la fonction ═══
select set_config('request.jwt.claims', '{}', false) is not null as _r4 \gset
select pg_temp.admin(format($q$insert into bellaia_suspensions (user_id, univers, motif) values (%L,'*','scénario de test')$q$, :'E')) as susp \gset
select '39 E suspendue (0136) : plus aucun accès à Vil''Dor', :'susp' = 'accepté' and pg_temp.compte(:'E', 'select count(*) from atelier_ingredients') = 0 and pg_temp.compte(:'E', 'select count(*) from paiement_commandes') = 0;
select pg_temp.admin(format($q$update bellaia_suspensions set levee_le = now(), levee_par = %L, levee_motif = 'fin du test' where user_id = %L$q$, :'F', :'E')) as levee \gset
select '40 suspension levée : accès rétabli', :'levee' = 'accepté' and pg_temp.compte(:'E', 'select count(*) from atelier_ingredients') = 1;
