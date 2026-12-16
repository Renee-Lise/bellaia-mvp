-- Retour arrière de 0143 v2 : vues publiques remises à l'identique des définitions de 0164 relevées en production le 16/12/2026.
create or replace view public.v_catalogue_food_public with (security_invoker = true) as
 SELECT id, nom, categorie_slug, sous_categorie, description_courte, prix, prix_promotion, tags, galerie_photos, allergenes, ordre, business_unit,
    food_produit_commandable(id, allergenes, recette_id) AS commandable,
    CASE WHEN food_produit_commandable(id, allergenes, recette_id) THEN NULL::text ELSE 'Fiche produit en cours de finalisation'::text END AS mention
   FROM catalogue_public_food;
create or replace view public.v_variantes_food_public with (security_invoker = true) as
 SELECT id, produit_id, nom, prix, disponible
   FROM catalogue_public_variantes;
grant select on public.v_catalogue_food_public, public.v_variantes_food_public to anon, authenticated;
drop function if exists public.food_offre_produits_du_jour();
