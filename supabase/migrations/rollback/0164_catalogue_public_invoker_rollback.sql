-- Retour arrière de 0164 : définitions d'origine des 3 vues (relevées en production le 11/12/2026), à l'identique.
-- Rétablit les alertes ERROR « security_definer_view » ; aucune donnée métier touchée (projections supprimées).
create or replace view public.v_catalogue_public as
  select id, nom, nom_produit, categorie, univers, statut, image_url, tailles, composition, usage_conseils, entretien,
    case when notes is null or notes ~* '(import|concorde|r[ée]f\.?\s*[0-9]|prix d.achat|achat|fournisseur|sumup|caisse|[àa] compl[ée]ter|[àa] valider|marge|co[uû]t|interne)'::text then null::text else notes end as notes,
    prix_vente, quantite, quantite_min, created_at
  from public.stocks where (univers = any (array['BSH'::text, 'ODYSSEE'::text])) and statut = 'actif'::text;
create or replace view public.v_catalogue_food_public as
  select id, nom, categorie_slug, sous_categorie, description_courte, prix, prix_promotion, tags, galerie_photos, allergenes, ordre, business_unit,
    public.food_produit_commandable(id, allergenes, recette_id) as commandable,
    case when public.food_produit_commandable(id, allergenes, recette_id) then null::text else 'Fiche produit en cours de finalisation'::text end as mention
  from public.catalogue_produits p where business_unit = 'FOOD'::text and visible_client and disponible and statut = 'actif'::text;
create or replace view public.v_variantes_food_public as
  select v.id, v.produit_id, v.nom, v.prix, v.disponible from public.catalogue_variantes v join public.catalogue_produits p on p.id = v.produit_id
  where v.disponible and p.business_unit = 'FOOD'::text and p.visible_client and p.disponible and p.statut = 'actif'::text;
alter view public.v_catalogue_public reset (security_invoker);
alter view public.v_catalogue_food_public reset (security_invoker);
alter view public.v_variantes_food_public reset (security_invoker);
drop trigger if exists trg_catalogue_public_stocks on public.stocks;
drop trigger if exists trg_catalogue_public_produits on public.catalogue_produits;
drop trigger if exists trg_catalogue_public_variantes on public.catalogue_variantes;
drop function if exists public.catalogue_public_rafraichir();
drop table if exists public.catalogue_public_stocks;
drop table if exists public.catalogue_public_food;
drop table if exists public.catalogue_public_variantes;
