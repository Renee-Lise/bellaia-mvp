-- ═══════════════════════════════════════════════════════════
-- 0164 — Catalogue public : fin des 3 vues « SECURITY DEFINER » (alertes ERROR Supabase 0010_security_definer_view)
--        + décision de la fondatrice du 11/12/2026 sur les stocks (version 2).
-- GO A2-6 sous conditions (11/12/2026). Appliquée d'abord sur bellaia-test.
-- Problème : v_catalogue_public, v_catalogue_food_public et v_variantes_food_public s'exécutaient avec les droits du
-- propriétaire et contournaient les règles d'accès ; v_catalogue_public publiait en plus les QUANTITÉS EXACTES de stock.
-- Décision stocks : le public ne voit plus que des statuts commerciaux — disponible, epuise, sur_commande, precommande.
--   « Sur commande » et « Précommande » ne sont JAMAIS déduits : ils viennent uniquement de la nouvelle colonne
--   stocks.mode_commercial, renseignée à la main. Sans réglage : quantité > 0 → disponible, sinon → epuise.
--   Quantités, seuils, prix d'achat, fournisseurs, coûts, marges et notes internes restent réservés aux personnes autorisées.
-- Correctif : trois tables de PROJECTION PUBLIQUE à LISTE DE COLONNES EXPLICITE (lignes publiques seulement), tenues à jour
-- par déclencheurs ; les vues gardent leur nom, s'exécutent avec les droits de la personne qui lit (security_invoker) et
-- n'ont plus de colonne quantite / quantite_min (remplacées par statut_commercial). Notes internes nettoyées à l'écriture.
-- Aucune donnée existante modifiée. Idempotente (y compris par-dessus la version 1 appliquée sur bellaia-test).
-- Retour arrière : rollback/0164_catalogue_public_invoker_rollback.sql — SÛR : il ne recrée jamais de vue « definer » ni
-- de quantités ; le catalogue public devient temporairement VIDE (désactivation) au lieu d'exposer des données.
-- ═══════════════════════════════════════════════════════════

-- 0. Réglage commercial explicite (nullable : aucune valeur attribuée automatiquement)
alter table public.stocks add column if not exists mode_commercial text;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'stocks_mode_commercial_check') then
    alter table public.stocks add constraint stocks_mode_commercial_check check (mode_commercial is null or mode_commercial in ('sur_commande', 'precommande'));
  end if;
end $$;
comment on column public.stocks.mode_commercial is 'Réglage manuel du statut public : sur_commande ou precommande. NULL = automatique (disponible si quantité > 0, sinon épuisé). Jamais attribué automatiquement (0164).';

-- Les vues sont recréées (colonnes retirées) : on les supprime d'abord ; elles n'ont aucune dépendance (vérifié en production).
drop view if exists public.v_catalogue_public;
drop view if exists public.v_catalogue_food_public;
drop view if exists public.v_variantes_food_public;
-- Version 1 éventuellement présente (bellaia-test) : retirer les colonnes de quantité de la projection.
do $$ begin
  if to_regclass('public.catalogue_public_stocks') is not null then
    alter table public.catalogue_public_stocks drop column if exists quantite, drop column if exists quantite_min;
    alter table public.catalogue_public_stocks add column if not exists statut_commercial text;
  end if;
end $$;

-- 1. Tables de projection (structure copiée des colonnes publiques, aucune ligne au départ)
create table if not exists public.catalogue_public_stocks as
  select id, nom, nom_produit, categorie, univers, statut, image_url, tailles, composition, usage_conseils, entretien,
         notes, prix_vente, null::text as statut_commercial, created_at from public.stocks where false;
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
comment on table public.catalogue_public_stocks is 'Projection PUBLIQUE de stocks (BSH, Odyssée, actifs) : colonnes publiques seulement, statut commercial au lieu des quantités, notes nettoyées. Tenue par déclencheurs (0164).';
comment on table public.catalogue_public_food is 'Projection PUBLIQUE du catalogue Food (visible, disponible, actif) : jamais coût de revient ni marge. Tenue par déclencheurs (0164).';
comment on table public.catalogue_public_variantes is 'Projection PUBLIQUE des variantes Food disponibles de produits publics : jamais coût ni stock interne. Tenue par déclencheurs (0164).';

-- 2. Mise à jour (droits du propriétaire, réservée aux déclencheurs : non appelable par l'API)
create or replace function public.catalogue_public_rafraichir() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  -- Un seul rafraîchissement à la fois : sans ce verrou, deux écritures simultanées pourraient réinsérer les mêmes lignes.
  perform pg_advisory_xact_lock(hashtext('catalogue_public_rafraichir'));
  delete from public.catalogue_public_stocks;
  insert into public.catalogue_public_stocks (id, nom, nom_produit, categorie, univers, statut, image_url, tailles, composition,
                                             usage_conseils, entretien, notes, prix_vente, statut_commercial, created_at)
    select id, nom, nom_produit, categorie, univers, statut, image_url, tailles, composition, usage_conseils, entretien,
           case when notes is null or notes ~* '(import|concorde|r[ée]f\.?\s*[0-9]|prix d.achat|achat|fournisseur|sumup|caisse|[àa] compl[ée]ter|[àa] valider|marge|co[uû]t|interne)' then null else notes end,
           prix_vente,
           coalesce(mode_commercial, case when coalesce(quantite, 0) > 0 then 'disponible' else 'epuise' end),
           created_at
    from public.stocks where univers = any (array['BSH', 'ODYSSEE']) and statut = 'actif';
  delete from public.catalogue_public_food;
  insert into public.catalogue_public_food (id, nom, categorie_slug, sous_categorie, description_courte, prix, prix_promotion, tags,
                                           galerie_photos, allergenes, ordre, business_unit, recette_id)
    select id, nom, categorie_slug, sous_categorie, description_courte, prix, prix_promotion, tags, galerie_photos, allergenes, ordre, business_unit, recette_id
    from public.catalogue_produits where business_unit = 'FOOD' and visible_client and disponible and statut = 'actif';
  delete from public.catalogue_public_variantes;
  insert into public.catalogue_public_variantes (id, produit_id, nom, prix, disponible)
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
  insert into public.catalogue_public_stocks (id, nom, nom_produit, categorie, univers, statut, image_url, tailles, composition,
                                             usage_conseils, entretien, notes, prix_vente, statut_commercial, created_at)
    select id, nom, nom_produit, categorie, univers, statut, image_url, tailles, composition, usage_conseils, entretien,
           case when notes is null or notes ~* '(import|concorde|r[ée]f\.?\s*[0-9]|prix d.achat|achat|fournisseur|sumup|caisse|[àa] compl[ée]ter|[àa] valider|marge|co[uû]t|interne)' then null else notes end,
           prix_vente,
           coalesce(mode_commercial, case when coalesce(quantite, 0) > 0 then 'disponible' else 'epuise' end),
           created_at
    from public.stocks where univers = any (array['BSH', 'ODYSSEE']) and statut = 'actif';
  delete from public.catalogue_public_food;
  insert into public.catalogue_public_food (id, nom, categorie_slug, sous_categorie, description_courte, prix, prix_promotion, tags,
                                           galerie_photos, allergenes, ordre, business_unit, recette_id)
    select id, nom, categorie_slug, sous_categorie, description_courte, prix, prix_promotion, tags, galerie_photos, allergenes, ordre, business_unit, recette_id
    from public.catalogue_produits where business_unit = 'FOOD' and visible_client and disponible and statut = 'actif';
  delete from public.catalogue_public_variantes;
  insert into public.catalogue_public_variantes (id, produit_id, nom, prix, disponible)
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

-- 5. Vues : mêmes noms, colonnes explicites (sans quantités), droits de la personne qui lit
create view public.v_catalogue_public with (security_invoker = true) as
  select id, nom, nom_produit, categorie, univers, statut, image_url, tailles, composition, usage_conseils, entretien,
         notes, prix_vente, statut_commercial, created_at
  from public.catalogue_public_stocks;
create view public.v_catalogue_food_public with (security_invoker = true) as
  select id, nom, categorie_slug, sous_categorie, description_courte, prix, prix_promotion, tags, galerie_photos, allergenes, ordre, business_unit,
         public.food_produit_commandable(id, allergenes, recette_id) as commandable,
         case when public.food_produit_commandable(id, allergenes, recette_id) then null::text else 'Fiche produit en cours de finalisation'::text end as mention
  from public.catalogue_public_food;
create view public.v_variantes_food_public with (security_invoker = true) as
  select id, produit_id, nom, prix, disponible from public.catalogue_public_variantes;
grant select on public.v_catalogue_public, public.v_catalogue_food_public, public.v_variantes_food_public to anon, authenticated;
comment on view public.v_catalogue_public is 'Catalogue public BSH/Odyssée : statut commercial (disponible, epuise, sur_commande, precommande), jamais de quantité (0164).';
