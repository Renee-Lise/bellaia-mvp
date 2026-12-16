-- ═══════════════════════════════════════════════════════════
-- 0143_food_offre_du_jour.sql — VERSION 2 (16/12/2026). STATUT : PRÉPARÉE, NON APPLIQUÉE (GO spécifique requis).
-- Révision : la version du 24/11 était antérieure à 0164 (vues publiques en « security_invoker » sur les tables
--   catalogue_public_food / catalogue_public_variantes). Appliquée telle quelle, elle aurait relu catalogue_produits,
--   fermé au public : catalogue client vide en permanence. Cette version conserve exactement le modèle de 0164.
-- Objet : côté base, un produit Bella'Food absent de l'offre PUBLIÉE du jour (food_menu_jour, heure de Guyane)
--   n'est plus lisible par les vues publiques. La fondatrice garde la vue complète.
-- Effet immédiat mesuré le 16/12 : 0 offre publiée → LE CATALOGUE FOOD PUBLIC PASSE DE 116 PRODUITS À 0
--   jusqu'à la publication d'une offre du jour (décision de la fondatrice).
-- Impact : aucune donnée modifiée ; deux vues redéfinies (mêmes colonnes, security_invoker conservé) ; une fonction.
-- Retour arrière : supabase/migrations/rollback/0143_food_offre_du_jour_rollback.sql (définitions 0164 relevées le 16/12).
-- ═══════════════════════════════════════════════════════════
create or replace function public.food_offre_produits_du_jour()
returns setof uuid language sql stable security definer set search_path = public as $$
  select distinct (e->>'produit_id')::uuid
  from public.food_menu_jour m,
       jsonb_array_elements(case when jsonb_typeof(m.items) = 'array' then m.items else '[]'::jsonb end) e
  where m.statut = 'publie'
    and m.date = (now() at time zone 'America/Cayenne')::date
    and e->>'type' = 'plat'
    and (e->>'produit_id') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
$$;
revoke all on function public.food_offre_produits_du_jour() from public;
grant execute on function public.food_offre_produits_du_jour() to anon, authenticated;

create or replace view public.v_catalogue_food_public with (security_invoker = true) as
 SELECT id, nom, categorie_slug, sous_categorie, description_courte, prix, prix_promotion, tags, galerie_photos, allergenes, ordre, business_unit,
    food_produit_commandable(id, allergenes, recette_id) AS commandable,
    CASE WHEN food_produit_commandable(id, allergenes, recette_id) THEN NULL::text ELSE 'Fiche produit en cours de finalisation'::text END AS mention
   FROM catalogue_public_food c
  WHERE public.is_fondatrice() OR c.id IN (SELECT public.food_offre_produits_du_jour());

create or replace view public.v_variantes_food_public with (security_invoker = true) as
 SELECT id, produit_id, nom, prix, disponible
   FROM catalogue_public_variantes v
  WHERE public.is_fondatrice() OR v.produit_id IN (SELECT public.food_offre_produits_du_jour());

grant select on public.v_catalogue_food_public, public.v_variantes_food_public to anon, authenticated;
