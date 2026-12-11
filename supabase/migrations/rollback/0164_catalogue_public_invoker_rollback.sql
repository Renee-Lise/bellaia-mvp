-- Retour arrière SÛR de 0164 (version 2, décision de la fondatrice du 11/12/2026).
-- Il NE rétablit PAS les anciennes vues « SECURITY DEFINER » ni la publication des quantités de stock :
-- les 3 vues gardent leur nom mais lisent directement les tables sources avec les droits de la personne qui lit
-- (security_invoker) et une liste de colonnes publiques explicite. Comme les tables sources n'autorisent la lecture
-- qu'à la fondatrice (règles « false » pour anon et clientes), LE CATALOGUE PUBLIC DEVIENT VIDE pour le public :
-- c'est une désactivation temporaire assumée, en attendant une correction. Aucune donnée métier supprimée.
-- La colonne stocks.mode_commercial est conservée si elle contient au moins un réglage (aucune perte de donnée).
begin;
drop trigger if exists trg_catalogue_public_stocks on public.stocks;
drop trigger if exists trg_catalogue_public_produits on public.catalogue_produits;
drop trigger if exists trg_catalogue_public_variantes on public.catalogue_variantes;
drop view if exists public.v_catalogue_public;
drop view if exists public.v_catalogue_food_public;
drop view if exists public.v_variantes_food_public;
create view public.v_catalogue_public with (security_invoker = true) as
  select id, nom, nom_produit, categorie, univers, statut, image_url, tailles, composition, usage_conseils, entretien,
    case when notes is null or notes ~* '(import|concorde|r[ée]f\.?\s*[0-9]|prix d.achat|achat|fournisseur|sumup|caisse|[àa] compl[ée]ter|[àa] valider|marge|co[uû]t|interne)' then null::text else notes end as notes,
    prix_vente, null::text as statut_commercial, created_at
  from public.stocks where univers = any (array['BSH', 'ODYSSEE']) and statut = 'actif';
create view public.v_catalogue_food_public with (security_invoker = true) as
  select id, nom, categorie_slug, sous_categorie, description_courte, prix, prix_promotion, tags, galerie_photos, allergenes, ordre, business_unit,
    public.food_produit_commandable(id, allergenes, recette_id) as commandable,
    case when public.food_produit_commandable(id, allergenes, recette_id) then null::text else 'Fiche produit en cours de finalisation'::text end as mention
  from public.catalogue_produits where business_unit = 'FOOD' and visible_client and disponible and statut = 'actif';
create view public.v_variantes_food_public with (security_invoker = true) as
  select v.id, v.produit_id, v.nom, v.prix, v.disponible from public.catalogue_variantes v join public.catalogue_produits p on p.id = v.produit_id
  where v.disponible and p.business_unit = 'FOOD' and p.visible_client and p.disponible and p.statut = 'actif';
grant select on public.v_catalogue_public, public.v_catalogue_food_public, public.v_variantes_food_public to anon, authenticated;
drop function if exists public.catalogue_public_rafraichir();
drop table if exists public.catalogue_public_variantes;
drop table if exists public.catalogue_public_food;
drop table if exists public.catalogue_public_stocks;
do $$ begin
  if not exists (select 1 from public.stocks where mode_commercial is not null) then
    alter table public.stocks drop constraint if exists stocks_mode_commercial_check;
    alter table public.stocks drop column if exists mode_commercial;
  else
    raise notice 'stocks.mode_commercial conservée : % réglage(s) existant(s)', (select count(*) from public.stocks where mode_commercial is not null);
  end if;
end $$;
commit;
