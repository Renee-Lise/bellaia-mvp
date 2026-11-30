-- 0151 : atelier d'une entreprise (personnes et entreprises fictives). Chaque ligne doit afficher « t ».
-- F = fondatrice générale de Bella'Studio ; L = dirigeante de C1 (Vil'Dor, fictive) ; L2 = dirigeante de C2 ; A = assistante.
\set F '00000000-0000-0000-0000-0000000000f1'
\set L '00000000-0000-0000-0000-00000000a001'
\set L2 '00000000-0000-0000-0000-00000000a002'
\set A '00000000-0000-0000-0000-00000000c001'
\set C1 '00000000-0000-0000-0000-0000000000c1'
\set C2 '00000000-0000-0000-0000-0000000000c2'
\set I1 '00000000-0000-0000-0000-000000000101'
\set I2 '00000000-0000-0000-0000-000000000102'
\set FO2 '00000000-0000-0000-0000-000000000202'
create or replace function pg_temp.admin(q text) returns text language plpgsql as $$
begin execute q; return 'accepté'; exception when others then return 'refusé'; end $$;
insert into auth.users (id, email) values (:'L2', 'dirigeante2@exemple.invalid') on conflict do nothing;
insert into public.bellaia_organisations (id, nom_commercial) values (:'C2', 'Entreprise B (fictive)') on conflict do nothing;
insert into public.bellaia_roles (user_id, role, organisation_id) values (:'L', 'fondatrice_pole', :'C1'), (:'L2', 'fondatrice_pole', :'C2');
-- Données de C2 (créées par le système)
insert into public.atelier_fournisseurs (id, organisation_id, nom) values (:'FO2', :'C2', 'Fournisseur B (fictif)');
insert into public.atelier_ingredients (id, organisation_id, nom, unite) values (:'I2', :'C2', 'Farine B', 'g');

select pg_temp.essai(:'L', format($q$insert into atelier_ingredients (id, organisation_id, nom, unite, allergenes) values (%L,%L,'Farine T55','g','{gluten}')$q$, :'I1', :'C1')) as ing \gset
select '01 la dirigeante crée un ingrédient de SON entreprise', :'ing' = 'accepté'
union all select '02 elle ne crée rien pour une autre entreprise', pg_temp.essai(:'L', format($q$insert into atelier_ingredients (organisation_id, nom) values (%L,'Sucre')$q$, :'C2')) = 'refusé'
union all select '03 elle ne voit pas les ingrédients de l''autre entreprise', pg_temp.compte(:'L', 'select count(*) from atelier_ingredients') = 1
union all select '04 l''autre dirigeante ne voit que les siens', pg_temp.compte(:'L2', format('select count(*) from atelier_ingredients where organisation_id = %L', :'C1')) = 0
union all select '05 la fondatrice générale ne voit PAS l''atelier de l''entreprise', pg_temp.compte(:'F', 'select count(*) from atelier_ingredients') = 0
union all select '06 la fondatrice générale ne crée rien dans l''atelier', pg_temp.essai(:'F', format($q$insert into atelier_ingredients (organisation_id, nom) values (%L,'Beurre')$q$, :'C1')) = 'refusé'
union all select '07 visiteur : aucun accès', pg_temp.compte_anon('select count(*) from atelier_ingredients') <= 0
union all select '08 visiteur : vue des stocks fermée', pg_temp.compte_anon('select count(*) from atelier_stocks') <= 0
union all select '09 l''assistante sans permission ne voit rien', pg_temp.compte(:'A', 'select count(*) from atelier_ingredients') = 0
union all select '10 clé composée : un ingrédient de C1 ne peut pas désigner un fournisseur de C2', pg_temp.essai(:'L', format($q$insert into atelier_ingredients (organisation_id, nom, fournisseur_id) values (%L,'Oeufs',%L)$q$, :'C1', :'FO2')) = 'refusé'
union all select '11 clé composée : un mouvement de C1 ne peut pas viser un ingrédient de C2', pg_temp.admin(format($q$insert into atelier_mouvements (organisation_id, ingredient_id, type, quantite) values (%L,%L,'entree',10)$q$, :'C1', :'I2')) = 'refusé'
union all select '12 exclusion : ingrédient « lardons » refusé', pg_temp.essai(:'L', format($q$insert into atelier_ingredients (organisation_id, nom) values (%L,'Lardons fumés')$q$, :'C1')) = 'refusé'
union all select '13 exclusion : « rhum ambré » refusé', pg_temp.essai(:'L', format($q$insert into atelier_ingredients (organisation_id, nom) values (%L,'Rhum ambré')$q$, :'C1')) = 'refusé'
union all select '14 exclusion : « foie gras » et « magret de canard » refusés', pg_temp.essai(:'L', format($q$insert into atelier_ingredients (organisation_id, nom) values (%L,'Foie gras')$q$, :'C1')) = 'refusé' and pg_temp.essai(:'L', format($q$insert into atelier_ingredients (organisation_id, nom) values (%L,'Magret de canard')$q$, :'C1')) = 'refusé'
union all select '15 « vinaigre de cidre », « vinaigre de vin » et « sirop sans alcool » acceptés (pas de faux positif)', pg_temp.essai(:'L', format($q$insert into atelier_ingredients (organisation_id, nom, unite) values (%L,'Vinaigre de cidre','ml')$q$, :'C1')) = 'accepté' and pg_temp.essai(:'L', format($q$insert into atelier_ingredients (organisation_id, nom, unite) values (%L,'Vinaigre de vin','ml')$q$, :'C1')) = 'accepté' and pg_temp.essai(:'L', format($q$insert into atelier_ingredients (organisation_id, nom, unite) values (%L,'Sirop de grenadine sans alcool','ml')$q$, :'C1')) = 'accepté'
union all select '16 exclusion : recette dont le produit contient de l''alcool refusée', pg_temp.essai(:'L', format($q$insert into atelier_recettes (organisation_id, nom, produit) values (%L,'Baba','Baba au rhum')$q$, :'C1')) = 'refusé'
union all select '17 prix sans source refusé (jamais de prix inventé)', pg_temp.essai(:'L', format($q$update atelier_ingredients set prix_centimes = 150, prix_pour_quantite = 1000 where id = %L$q$, :'I1')) = 'refusé'
union all select '18 prix avec source (facture) accepté', pg_temp.essai(:'L', format($q$update atelier_ingredients set prix_centimes = 150, prix_pour_quantite = 1000, prix_source = 'facture' where id = %L$q$, :'I1')) = 'accepté';

select pg_temp.essai(:'L', format($q$insert into atelier_mouvements (organisation_id, ingredient_id, type, quantite) values (%L,%L,'entree',1000)$q$, :'C1', :'I1')) as e1 \gset
select '19 entrée de stock (1000 g)', :'e1' = 'accepté'
union all select '20 sortie supérieure au stock refusée (jamais de stock négatif)', pg_temp.essai(:'L', format($q$insert into atelier_mouvements (organisation_id, ingredient_id, type, quantite) values (%L,%L,'sortie',1500)$q$, :'C1', :'I1')) = 'refusé'
union all select '21 perte sans motif refusée', pg_temp.essai(:'L', format($q$insert into atelier_mouvements (organisation_id, ingredient_id, type, quantite) values (%L,%L,'perte',10)$q$, :'C1', :'I1')) = 'refusé'
union all select '22 quantité nulle ou négative refusée', pg_temp.essai(:'L', format($q$insert into atelier_mouvements (organisation_id, ingredient_id, type, quantite) values (%L,%L,'entree',-5)$q$, :'C1', :'I1')) = 'refusé';

select pg_temp.essai(:'L', format($q$insert into atelier_mouvements (organisation_id, ingredient_id, type, quantite) values (%L,%L,'sortie',400)$q$, :'C1', :'I1')) as s1 \gset
select pg_temp.essai(:'L', format($q$insert into atelier_mouvements (organisation_id, ingredient_id, type, quantite, motif) values (%L,%L,'perte',100,'sac percé')$q$, :'C1', :'I1')) as p1 \gset
select '23 sortie de 400 g puis perte motivée de 100 g', :'s1' = 'accepté' and :'p1' = 'accepté'
union all select '24 stock courant = 500 g (vue)', pg_temp.compte(:'L', format('select stock::int from atelier_stocks where ingredient_id = %L', :'I1')) = 500
union all select '25 mouvements non modifiables', pg_temp.essai(:'L', 'update atelier_mouvements set quantite = 1') = 'refusé'
union all select '26 mouvements non supprimables', pg_temp.compte(:'L', 'with d as (delete from atelier_mouvements returning 1) select count(*) from d') <= 0 and pg_temp.compte(:'L', 'select count(*) from atelier_mouvements') = 3
union all select '27 la fondatrice générale ne voit pas les stocks', pg_temp.compte(:'F', 'select count(*) from atelier_stocks') = 0;

select pg_temp.essai(:'L', format($q$insert into atelier_mouvements (organisation_id, ingredient_id, type, quantite, motif) values (%L,%L,'inventaire',450,'comptage du soir')$q$, :'C1', :'I1')) as inv \gset
select '28 inventaire : le stock compté remplace le calcul (450 g)', :'inv' = 'accepté' and pg_temp.compte(:'L', format('select stock::int from atelier_stocks where ingredient_id = %L', :'I1')) = 450
union all select '29 une ligne ne change pas d''entreprise', pg_temp.admin(format($q$update atelier_ingredients set organisation_id = %L where id = %L$q$, :'C2', :'I1')) = 'refusé'
union all select '30 client direct créé par la dirigeante', pg_temp.essai(:'L', format($q$insert into atelier_clients (organisation_id, nom, allergies) values (%L,'Cliente fictive','fruits à coque')$q$, :'C1')) = 'accepté'
union all select '31 l''autre dirigeante ne voit pas ce client', pg_temp.compte(:'L2', 'select count(*) from atelier_clients') = 0
union all select '32 préparation dont l''échéance précède le jour de fabrication refusée', pg_temp.essai(:'L', format($q$insert into atelier_preparations (organisation_id, produit, quantite, echeance, a_faire_le) values (%L,'Tarte',1,'2026-12-01','2026-12-02')$q$, :'C1')) = 'refusé'
union all select '33 achat sans montant connu accepté (total inconnu, jamais 0 inventé)', pg_temp.essai(:'L', format($q$insert into atelier_achats (organisation_id, statut, lignes) values (%L,'a_commander','[{"ingredient":"Farine T55","quantite":2000}]')$q$, :'C1')) = 'accepté' and pg_temp.compte(:'L', 'select count(*) from atelier_achats where total_centimes is null') = 1
union all select '34 la fondatrice générale ne s''accorde pas l''accès à l''atelier', pg_temp.essai(:'F', format($q$insert into bellaia_permissions (user_id, permission, univers) values (%L,'atelier.consulter',%L)$q$, :'F', 'ORG:' || :'C1')) = 'refusé'
union all select '35 ... ni à une autre personne', pg_temp.essai(:'F', format($q$insert into bellaia_permissions (user_id, permission, univers) values (%L,'atelier.consulter',%L)$q$, :'A', 'ORG:' || :'C1')) = 'refusé'
union all select '36 la fondatrice générale ne peut pas utiliser atelier_accorder', pg_temp.essai(:'F', format('select atelier_accorder(%L, %L, %L)', :'C1', :'F', 'consulter')) = 'refusé';

select pg_temp.essai(:'L', format('select atelier_accorder(%L, %L, %L)', :'C1', :'A', 'consulter')) as acc \gset
select '37 la dirigeante accorde la consultation à l''assistante', :'acc' = 'accepté'
union all select '38 l''assistante consulte alors l''atelier de cette entreprise seulement', pg_temp.compte(:'A', 'select count(*) from atelier_ingredients') = 4 and pg_temp.compte(:'A', format('select count(*) from atelier_ingredients where organisation_id = %L', :'C2')) = 0
union all select '39 ... sans pouvoir modifier (permission « gerer » distincte)', pg_temp.essai(:'A', format($q$insert into atelier_ingredients (organisation_id, nom) values (%L,'Sel')$q$, :'C1')) = 'refusé'
union all select '40 ... ni créer d''achat (permission « achats » distincte)', pg_temp.essai(:'A', format($q$insert into atelier_achats (organisation_id) values (%L)$q$, :'C1')) = 'refusé';

select pg_temp.essai(:'L', format('select atelier_retirer(%L, %L, %L)', :'C1', :'A', 'consulter')) as ret \gset
select '41 retrait de la permission : l''assistante ne voit plus rien', :'ret' = 'accepté' and pg_temp.compte(:'A', 'select count(*) from atelier_ingredients') = 0;
select set_config('request.jwt.claims', '{}', false) is not null as raz \gset
select pg_temp.admin(format($q$insert into bellaia_suspensions (user_id, univers, motif) values (%L,'*','scénario de test')$q$, :'L2')) as susp \gset
select '42 dirigeante suspendue (0136) : plus aucun accès', :'susp' = 'accepté' and pg_temp.compte(:'L2', 'select count(*) from atelier_ingredients') = 0;
