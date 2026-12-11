-- ═══════════════════════════════════════════════════════════
-- 0164 — Catalogue public : fin des 3 vues « SECURITY DEFINER » (alertes ERROR Supabase 0010_security_definer_view).
-- PRÉPARÉE, NON APPLIQUÉE EN PRODUCTION (bellaia-test d'abord ; production sur GO de la fondatrice).
-- Problème : v_catalogue_public, v_catalogue_food_public et v_variantes_food_public s'exécutaient avec les droits du
-- propriétaire et contournaient les règles d'accès ; la seule barrière était leur définition. Le rôle anonyme garde un droit
-- de lecture sur TOUTES les colonnes des tables (prix d'achat, coût de revient, marge), neutralisé par une règle « false » :
-- passer simplement les vues en « invoker » obligerait à ouvrir ces tables et exposerait les marges.
-- Correctif : trois tables de PROJECTION PUBLIQUE ne contenant que les colonnes publiques des lignes publiques, tenues à jour
-- par déclencheurs ; les vues gardent leur nom et leurs colonnes (aucun changement de code) mais s'exécutent avec les droits
-- de la personne qui lit (security_invoker). Les notes internes ne sont plus filtrées à la lecture : elles sont nettoyées à
-- l'écriture dans la projection (même règle). Aucune donnée existante modifiée. Idempotente.
-- Retour arrière : rollback/0164_catalogue_public_invoker_rollback.sql (définitions d'origine à l'identique).
-- ═══════════════════════════════════════════════════════════

-- 1. Tables de projection (structure copiée des colonnes publiques, aucune ligne au départ)
create table if not exists public.catalogue_public_stocks as
  select id, nom, nom_produit, categorie, univers, statut, image_url, tailles, composition, usage_conseils, entretien,
         notes, prix_vente, quantite, quantite_min, created_at from public.stocks where false;
create table if not exists public.catalogue_public_food as
  select id, nom, categorie_slug, sous_categorie, description_courte, prix, prix_promotion, tags, galerie_photos, allergenes,
         ordre, business_unit, recette_id from public.catalogue_produits where false;
create table if not exists public.catalogue_public_variantes as
  select v.id, v.produit_id, v.nom, v.prix, v.disponible from public.catalogue_variantes v where false;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'catalogue_public_stocks_pkey') then alter table public.catalogue_public_stocks add primary key (id); end if;
  if not exists (select 1 from pg_constraint where conname = 'catalogue_public_food_pkey') then alter table public.catalogue_public_food add primary key (id); end if;
  if not exists (select 1 from pg_constraint where conname = 'catalogue_public_variantes_pkey') then alter table public.catalogue_public_variantes add primary key (id); end if;
end $$;
comment on table public.catalogue_public_stocks is 'Projection PUBLIQUE de stocks (BSH, Odyssée, actifs) : colonnes publiques seulement, notes nettoyées. Tenue par déclencheurs (0164).';
comment on table public.catalogue_public_food is 'Projection PUBLIQUE du catalogue Food (visible, disponible, actif) : jamais coût de revient ni marge. Tenue par déclencheurs (0164).';
comment on table public.catalogue_public_variantes is 'Projection PUBLIQUE des variantes Food disponibles de produits publics : jamais coût ni stock interne. Tenue par déclencheurs (0164).';

-- 2. Mise à jour (droits du propriétaire, réservée aux déclencheurs : non appelable par l'API)
create or replace function public.catalogue_public_rafraichir() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  delete from public.catalogue_public_stocks;
  insert into public.catalogue_public_stocks
    select id, nom, nom_produit, categorie, univers, statut, image_url, tailles, composition, usage_conseils, entretien,
           case when notes is null or notes ~* '(import|concorde|r[ée]f\.?\s*[0-9]|prix d.achat|achat|fournisseur|sumup|caisse|[àa] compl[ée]ter|[àa] valider|marge|co[uû]t|interne)' then null else notes end,
           prix_vente, quantite, quantite_min, created_at
    from public.stocks where univers = any (array['BSH', 'ODYSSEE']) and statut = 'actif';
  delete from public.catalogue_public_food;
  insert into public.catalogue_public_food
    select id, nom, categorie_slug, sous_categorie, description_courte, prix, prix_promotion, tags, galerie_photos, allergenes, ordre, business_unit, recette_id
    from public.catalogue_produits where business_unit = 'FOOD' and visible_client and disponible and statut = 'actif';
  delete from public.catalogue_public_variantes;
  insert into public.catalogue_public_variantes
    select v.id, v.produit_id, v.nom, v.prix, v.disponible from public.catalogue_variantes v join public.catalogue_produits p on p.id = v.produit_id
    where v.disponible and p.business_unit = 'FOOD' and p.visible_client and p.disponible and p.statut = 'actif';
  return null;
end $$;
revoke execute on function public.catalogue_public_rafraichir() from public, anon, authenticated;
drop trigger if exists trg_catalogue_public_stocks on public.stocks;
create trigger trg_catalogue_public_stocks after insert or update or delete or truncate on public.stocks for each statement execute function public.catalogue_public_rafraichir();
drop trigger if exists trg_catalogue_public_produits on public.catalogue_produits;
create trigger trg_catalogue_public_produits after insert or update or delete or truncate on public.catalogue_produits for each statement execute function public.catalogue_public_rafraichir();
drop trigger if exists trg_catalogue_public_variantes on public.catalogue_variantes;
create trigger trg_catalogue_public_variantes after insert or update or delete or truncate on public.catalogue_variantes for each statement execute function public.catalogue_public_rafraichir();

-- 3. Remplissage initial (même effet qu'un déclencheur)
do $$ begin
  delete from public.catalogue_public_stocks;
  insert into public.catalogue_public_stocks
    select id, nom, nom_produit, categorie, univers, statut, image_url, tailles, composition, usage_conseils, entretien,
           case when notes is null or notes ~* '(import|concorde|r[ée]f\.?\s*[0-9]|prix d.achat|achat|fournisseur|sumup|caisse|[àa] compl[ée]ter|[àa] valider|marge|co[uû]t|interne)' then null else notes end,
           prix_vente, quantite, quantite_min, created_at
    from public.stocks where univers = any (array['BSH', 'ODYSSEE']) and statut = 'actif';
  delete from public.catalogue_public_food;
  insert into public.catalogue_public_food
    select id, nom, categorie_slug, sous_categorie, description_courte, prix, prix_promotion, tags, galerie_photos, allergenes, ordre, business_unit, recette_id
    from public.catalogue_produits where business_unit = 'FOOD' and visible_client and disponible and statut = 'actif';
  delete from public.catalogue_public_variantes;
  insert into public.catalogue_public_variantes
    select v.id, v.produit_id, v.nom, v.prix, v.disponible from public.catalogue_variantes v join public.catalogue_produits p on p.id = v.produit_id
    where v.disponible and p.business_unit = 'FOOD' and p.visible_client and p.disponible and p.statut = 'actif';
end $$;

-- 4. Accès : lecture seule pour tous, aucune écriture par l'API
alter table public.catalogue_public_stocks enable row level security;
alter table public.catalogue_public_food enable row level security;
alter table public.catalogue_public_variantes enable row level security;
revoke all on public.catalogue_public_stocks, public.catalogue_public_food, public.catalogue_public_variantes from anon, authenticated;
grant select on public.catalogue_public_stocks, public.catalogue_public_food, public.catalogue_public_variantes to anon, authenticated;
drop policy if exists catalogue_public_lecture on public.catalogue_public_stocks;
drop policy if exists catalogue_public_lecture on public.catalogue_public_food;
drop policy if exists catalogue_public_lecture on public.catalogue_public_variantes;
create policy catalogue_public_lecture on public.catalogue_public_stocks for select to anon, authenticated using (true);
create policy catalogue_public_lecture on public.catalogue_public_food for select to anon, authenticated using (true);
create policy catalogue_public_lecture on public.catalogue_public_variantes for select to anon, authenticated using (true);

-- 5. Vues : mêmes noms, mêmes colonnes, droits de la personne qui lit
create or replace view public.v_catalogue_public with (security_invoker = true) as
  select id, nom, nom_produit, categorie, univers, statut, image_url, tailles, composition, usage_conseils, entretien,
         notes, prix_vente, quantite, quantite_min, created_at
  from public.catalogue_public_stocks;
create or replace view public.v_catalogue_food_public with (security_invoker = true) as
  select id, nom, categorie_slug, sous_categorie, description_courte, prix, prix_promotion, tags, galerie_photos, allergenes, ordre, business_unit,
         public.food_produit_commandable(id, allergenes, recette_id) as commandable,
         case when public.food_produit_commandable(id, allergenes, recette_id) then null::text else 'Fiche produit en cours de finalisation'::text end as mention
  from public.catalogue_public_food;
create or replace view public.v_variantes_food_public with (security_invoker = true) as
  select id, produit_id, nom, prix, disponible from public.catalogue_public_variantes;
grant select on public.v_catalogue_public, public.v_catalogue_food_public, public.v_variantes_food_public to anon, authenticated;
