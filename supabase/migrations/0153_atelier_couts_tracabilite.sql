-- ═══════════════════════════════════════════════════════════
-- 0153 — Atelier d'une entreprise (Vil'Dor Pâtisse) : coûts complets et marges, traçabilité sanitaire,
-- lignes des commandes directes (SumUp, 0149), entrée de stock automatique à la réception d'un achat.
-- PRÉPARÉE, NON APPLIQUÉE. Application après sauvegarde restaurée (« COMPLET ») et accord explicite de la fondatrice.
-- Principes (identiques à 0151) :
--  • Chaque ligne porte organisation_id ; références par clés COMPOSÉES (id, organisation_id) : aucune donnée ne peut
--    désigner celle d'une autre entreprise. Aucune table de Bella'Studio n'est lue ni modifiée.
--  • Droits : atelier_peut(org, action) (dirigeante « fondatrice_pole » de l'organisation ou permission « atelier.* »
--    accordée par elle). La fondatrice générale N'A PAS d'accès automatique. Suspension (0136) = perte d'accès.
--  • Paramètres financiers (taux horaire) et validation des prix de vente : DIRIGEANTE seulement.
--  • Coûts inconnus = null (jamais 0 inventé) ; prix de vente non validés = propositions.
--  • Journaux non modifiables : relevés de température, mouvements de stock (0151).
--  • Relevé hors seuil : action corrective obligatoire.
-- Dépend de : 0151 (tables atelier_*), 0149 (paiement_commandes), 0136 (est_suspendu). Ordre : après 0151. Idempotente.
-- Retour arrière : rollback/0153_atelier_couts_tracabilite_rollback.sql
-- ═══════════════════════════════════════════════════════════

-- 1. Dirigeante de l'entreprise (fonction « fondatrice_pole » active, non suspendue)
create or replace function public.atelier_est_dirigeante(org uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and not public.est_suspendu(auth.uid())
     and exists (select 1 from public.bellaia_roles r where r.user_id = auth.uid() and r.organisation_id = org and r.role = 'fondatrice_pole' and r.statut = 'actif');
$$;
revoke execute on function public.atelier_est_dirigeante(uuid) from public, anon;
grant execute on function public.atelier_est_dirigeante(uuid) to authenticated;

-- 2. Coûts : paramètres de l'entreprise et composantes de chaque recette
create table if not exists public.atelier_parametres (
  organisation_id uuid primary key references public.bellaia_organisations(id) on delete cascade,
  taux_horaire_centimes integer check (taux_horaire_centimes is null or taux_horaire_centimes >= 0), -- saisi par la dirigeante ; inconnu = null
  alerte_dlc_jours smallint not null default 3 check (alerte_dlc_jours between 0 and 30),
  maj_par uuid default auth.uid(), updated_at timestamptz not null default now()
);
alter table public.atelier_recettes add column if not exists temps_minutes numeric check (temps_minutes is null or temps_minutes >= 0);
alter table public.atelier_recettes add column if not exists emballage_centimes_par_unite integer check (emballage_centimes_par_unite is null or emballage_centimes_par_unite >= 0);
alter table public.atelier_recettes add column if not exists energie_centimes_par_fournee integer check (energie_centimes_par_fournee is null or energie_centimes_par_fournee >= 0);
alter table public.atelier_recettes add column if not exists prix_vente_centimes integer check (prix_vente_centimes is null or prix_vente_centimes > 0);
alter table public.atelier_recettes add column if not exists prix_vente_valide boolean not null default false;
alter table public.atelier_recettes add column if not exists prix_vente_valide_le timestamptz;
alter table public.atelier_recettes add column if not exists prix_vente_valide_par uuid;

-- Validation d'un prix de vente : dirigeante seulement ; tout changement de prix le repasse en « proposition ».
create or replace function public.atelier_controle_prix() returns trigger
language plpgsql security invoker set search_path = public as $$
begin
  if tg_op = 'UPDATE' and new.prix_vente_centimes is distinct from old.prix_vente_centimes and new.prix_vente_valide is not distinct from old.prix_vente_valide then
    new.prix_vente_valide := false; -- nouveau prix = nouvelle proposition
  end if;
  if new.prix_vente_valide and (tg_op = 'INSERT' or not old.prix_vente_valide or new.prix_vente_centimes is distinct from old.prix_vente_centimes) then
    if new.prix_vente_centimes is null then raise exception 'Aucun prix de vente à valider'; end if;
    if auth.uid() is not null and not public.atelier_est_dirigeante(new.organisation_id) then raise exception 'Validation du prix réservée à la dirigeante de l''entreprise'; end if;
    new.prix_vente_valide_le := now(); new.prix_vente_valide_par := auth.uid();
  end if;
  if not new.prix_vente_valide then new.prix_vente_valide_le := null; new.prix_vente_valide_par := null; end if;
  return new;
end $$;

-- 3. Traçabilité : lots d'ingrédients, lots de production et leur composition, relevés de température
create table if not exists public.atelier_lots (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.bellaia_organisations(id) on delete cascade,
  ingredient_id uuid not null,
  achat_id uuid,
  numero_lot text not null check (length(btrim(numero_lot)) between 1 and 80), -- numéro du fournisseur
  dlc date, ddm date,
  date_reception date not null default current_date,
  quantite numeric check (quantite is null or quantite > 0),
  created_at timestamptz not null default now(),
  unique (id, organisation_id), unique (organisation_id, ingredient_id, numero_lot),
  constraint atelier_lots_ingredient_fk foreign key (ingredient_id, organisation_id) references public.atelier_ingredients (id, organisation_id),
  constraint atelier_lots_achat_fk foreign key (achat_id, organisation_id) references public.atelier_achats (id, organisation_id)
);
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'atelier_preparations_id_org_unique') then
    alter table public.atelier_preparations add constraint atelier_preparations_id_org_unique unique (id, organisation_id);
  end if;
end $$;
create table if not exists public.atelier_lots_production (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.bellaia_organisations(id) on delete cascade,
  numero text not null check (length(btrim(numero)) between 1 and 80),
  recette_id uuid, preparation_id uuid,
  produit text not null, quantite numeric not null check (quantite > 0),
  fabrique_le date not null default current_date, dlc date,
  par uuid default auth.uid(), created_at timestamptz not null default now(),
  unique (id, organisation_id), unique (organisation_id, numero),
  constraint atelier_lots_production_dlc check (dlc is null or dlc >= fabrique_le),
  constraint atelier_lots_production_recette_fk foreign key (recette_id, organisation_id) references public.atelier_recettes (id, organisation_id),
  constraint atelier_lots_production_preparation_fk foreign key (preparation_id, organisation_id) references public.atelier_preparations (id, organisation_id)
);
create table if not exists public.atelier_lots_composition (
  organisation_id uuid not null references public.bellaia_organisations(id) on delete cascade,
  lot_production_id uuid not null, lot_ingredient_id uuid not null,
  quantite numeric check (quantite is null or quantite > 0),
  primary key (lot_production_id, lot_ingredient_id),
  constraint atelier_lots_composition_prod_fk foreign key (lot_production_id, organisation_id) references public.atelier_lots_production (id, organisation_id) on delete cascade,
  constraint atelier_lots_composition_ing_fk foreign key (lot_ingredient_id, organisation_id) references public.atelier_lots (id, organisation_id)
);
create table if not exists public.atelier_temperatures (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.bellaia_organisations(id) on delete cascade,
  enceinte text not null check (length(btrim(enceinte)) between 1 and 80),
  valeur numeric not null check (valeur between -60 and 120),
  seuil_min numeric, seuil_max numeric,
  action_corrective text,
  releve_le timestamptz not null default now(),
  par uuid default auth.uid(),
  constraint atelier_temperatures_seuils check (seuil_min is null or seuil_max is null or seuil_min <= seuil_max),
  constraint atelier_temperatures_action check (not ((seuil_min is not null and valeur < seuil_min) or (seuil_max is not null and valeur > seuil_max))
                                                 or length(btrim(coalesce(action_corrective, ''))) > 0)
);
create index if not exists atelier_temperatures_idx on public.atelier_temperatures (organisation_id, releve_le desc);

-- 4. Lignes des commandes directes (SumUp, 0149) : produit, quantité, prix, client et lot livré (rappel)
create table if not exists public.atelier_commande_lignes (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.bellaia_organisations(id) on delete cascade,
  paiement_commande_id uuid not null,
  atelier_client_id uuid, recette_id uuid, lot_production_id uuid,
  produit text not null check (length(btrim(produit)) between 1 and 160),
  quantite numeric not null check (quantite > 0),
  prix_unitaire_centimes integer check (prix_unitaire_centimes is null or prix_unitaire_centimes >= 0),
  created_at timestamptz not null default now(),
  constraint atelier_commande_lignes_cmd_fk foreign key (paiement_commande_id, organisation_id) references public.paiement_commandes (id, organisation_id),
  constraint atelier_commande_lignes_client_fk foreign key (atelier_client_id, organisation_id) references public.atelier_clients (id, organisation_id),
  constraint atelier_commande_lignes_recette_fk foreign key (recette_id, organisation_id) references public.atelier_recettes (id, organisation_id),
  constraint atelier_commande_lignes_lot_fk foreign key (lot_production_id, organisation_id) references public.atelier_lots_production (id, organisation_id)
);
create index if not exists atelier_commande_lignes_lot_idx on public.atelier_commande_lignes (lot_production_id) where lot_production_id is not null;

-- Rappel : lot d'ingrédient (ou de production) → lots fabriqués → commandes et clients (RLS de l'appelante)
create or replace function public.atelier_rappel_lot(p_lot_ingredient uuid default null, p_lot_production uuid default null)
returns table (lot_production text, produit text, commande text, client text, quantite numeric)
language sql stable security invoker set search_path = public as $$
  select lp.numero, l.produit, pc.reference, coalesce(ac.nom, pc.client_nom), l.quantite
    from public.atelier_lots_production lp
    join public.atelier_commande_lignes l on l.lot_production_id = lp.id
    join public.paiement_commandes pc on pc.id = l.paiement_commande_id and pc.organisation_id = l.organisation_id
    left join public.atelier_clients ac on ac.id = l.atelier_client_id
   where (p_lot_production is not null and lp.id = p_lot_production)
      or (p_lot_ingredient is not null and exists (select 1 from public.atelier_lots_composition c where c.lot_production_id = lp.id and c.lot_ingredient_id = p_lot_ingredient))
   order by pc.reference;
$$;
revoke execute on function public.atelier_rappel_lot(uuid, uuid) from public, anon;
grant execute on function public.atelier_rappel_lot(uuid, uuid) to authenticated;

-- 5. Réception d'un achat → entrées de stock automatiques (une seule fois par ingrédient et par achat)
create unique index if not exists atelier_mouvements_entree_achat_unique on public.atelier_mouvements (achat_id, ingredient_id) where type = 'entree' and achat_id is not null;
create or replace function public.atelier_reception_achat() returns trigger
language plpgsql security definer set search_path = public as $$
declare l jsonb; q numeric; ing uuid;
begin
  if new.statut <> 'recu' or (tg_op = 'UPDATE' and old.statut = 'recu') then return new; end if;
  if auth.uid() is not null and not public.atelier_peut(new.organisation_id, 'achats') then raise exception 'Réception réservée aux personnes autorisées pour les achats'; end if;
  for l in select * from jsonb_array_elements(new.lignes) loop
    continue when coalesce(l->>'ingredient_id', '') !~ '^[0-9a-fA-F-]{36}$' or coalesce(l->>'quantite_base', '') !~ '^[0-9]+(\.[0-9]+)?$';
    q := (l->>'quantite_base')::numeric; ing := (l->>'ingredient_id')::uuid;
    continue when q <= 0;
    insert into public.atelier_mouvements (organisation_id, ingredient_id, type, quantite, motif, achat_id, lot, dlc)
    values (new.organisation_id, ing, 'entree', q, 'Réception de l''achat ' || coalesce(new.reference, ''), new.id,
            nullif(btrim(l->>'lot'), ''), case when coalesce(l->>'dlc', '') ~ '^\d{4}-\d{2}-\d{2}$' then (l->>'dlc')::date end)
    on conflict (achat_id, ingredient_id) where type = 'entree' and achat_id is not null do nothing;
    if nullif(btrim(l->>'lot'), '') is not null then
      insert into public.atelier_lots (organisation_id, ingredient_id, achat_id, numero_lot, dlc, ddm, date_reception, quantite)
      values (new.organisation_id, ing, new.id, btrim(l->>'lot'),
              case when coalesce(l->>'dlc', '') ~ '^\d{4}-\d{2}-\d{2}$' then (l->>'dlc')::date end,
              case when coalesce(l->>'ddm', '') ~ '^\d{4}-\d{2}-\d{2}$' then (l->>'ddm')::date end,
              coalesce(new.date_reception, current_date), q)
      on conflict (organisation_id, ingredient_id, numero_lot) do nothing;
    end if;
  end loop;
  return new;
end $$;
revoke execute on function public.atelier_reception_achat() from public, anon, authenticated;

do $$ declare d text[]; begin
  foreach d slice 1 in array array[
    ['trg_atelier_recettes_prix', 'before insert or update on public.atelier_recettes for each row execute function public.atelier_controle_prix()'],
    ['trg_atelier_achats_reception', 'after insert or update of statut on public.atelier_achats for each row execute function public.atelier_reception_achat()'],
    ['trg_atelier_lots_org', 'before update on public.atelier_lots for each row execute function public.atelier_meme_entreprise()'],
    ['trg_atelier_lots_production_org', 'before update on public.atelier_lots_production for each row execute function public.atelier_meme_entreprise()'],
    ['trg_atelier_commande_lignes_org', 'before update on public.atelier_commande_lignes for each row execute function public.atelier_meme_entreprise()']] loop
    if not exists (select 1 from pg_trigger where tgname = d[1]) then execute format('create trigger %I %s', d[1], d[2]); end if;
  end loop;
end $$;

-- 6. Sécurité des lignes (modèle 0151)
alter table public.atelier_parametres enable row level security;
alter table public.atelier_lots enable row level security;
alter table public.atelier_lots_production enable row level security;
alter table public.atelier_lots_composition enable row level security;
alter table public.atelier_temperatures enable row level security;
alter table public.atelier_commande_lignes enable row level security;
revoke all on public.atelier_parametres, public.atelier_lots, public.atelier_lots_production, public.atelier_lots_composition,
              public.atelier_temperatures, public.atelier_commande_lignes from anon;
grant select, insert, update on public.atelier_parametres to authenticated;
grant select, insert, update, delete on public.atelier_lots, public.atelier_lots_production, public.atelier_lots_composition, public.atelier_commande_lignes to authenticated;
-- Relevés de température : journal (ajout et lecture seulement).
revoke update, delete on public.atelier_temperatures from authenticated;
grant select, insert on public.atelier_temperatures to authenticated;

do $$ begin
  if not exists (select 1 from pg_policies where tablename = 'atelier_parametres' and policyname = 'atelier_parametres_lecture') then
    create policy atelier_parametres_lecture on public.atelier_parametres for select to authenticated using (public.atelier_peut(organisation_id, 'consulter'));
  end if;
  if not exists (select 1 from pg_policies where tablename = 'atelier_parametres' and policyname = 'atelier_parametres_dirigeante') then
    create policy atelier_parametres_dirigeante on public.atelier_parametres for insert to authenticated with check (public.atelier_est_dirigeante(organisation_id));
  end if;
  if not exists (select 1 from pg_policies where tablename = 'atelier_parametres' and policyname = 'atelier_parametres_dirigeante_maj') then
    create policy atelier_parametres_dirigeante_maj on public.atelier_parametres for update to authenticated using (public.atelier_est_dirigeante(organisation_id)) with check (public.atelier_est_dirigeante(organisation_id));
  end if;
  if not exists (select 1 from pg_policies where tablename = 'atelier_lots' and policyname = 'atelier_lots_lecture') then
    create policy atelier_lots_lecture on public.atelier_lots for select to authenticated using (public.atelier_peut(organisation_id, 'consulter'));
  end if;
  if not exists (select 1 from pg_policies where tablename = 'atelier_lots' and policyname = 'atelier_lots_gestion') then
    create policy atelier_lots_gestion on public.atelier_lots for all to authenticated using (public.atelier_peut(organisation_id, 'gerer')) with check (public.atelier_peut(organisation_id, 'gerer'));
  end if;
  if not exists (select 1 from pg_policies where tablename = 'atelier_lots_production' and policyname = 'atelier_lots_production_lecture') then
    create policy atelier_lots_production_lecture on public.atelier_lots_production for select to authenticated using (public.atelier_peut(organisation_id, 'consulter'));
  end if;
  if not exists (select 1 from pg_policies where tablename = 'atelier_lots_production' and policyname = 'atelier_lots_production_gestion') then
    create policy atelier_lots_production_gestion on public.atelier_lots_production for all to authenticated using (public.atelier_peut(organisation_id, 'gerer')) with check (public.atelier_peut(organisation_id, 'gerer'));
  end if;
  if not exists (select 1 from pg_policies where tablename = 'atelier_lots_composition' and policyname = 'atelier_lots_composition_lecture') then
    create policy atelier_lots_composition_lecture on public.atelier_lots_composition for select to authenticated using (public.atelier_peut(organisation_id, 'consulter'));
  end if;
  if not exists (select 1 from pg_policies where tablename = 'atelier_lots_composition' and policyname = 'atelier_lots_composition_gestion') then
    create policy atelier_lots_composition_gestion on public.atelier_lots_composition for all to authenticated using (public.atelier_peut(organisation_id, 'gerer')) with check (public.atelier_peut(organisation_id, 'gerer'));
  end if;
  if not exists (select 1 from pg_policies where tablename = 'atelier_temperatures' and policyname = 'atelier_temperatures_lecture') then
    create policy atelier_temperatures_lecture on public.atelier_temperatures for select to authenticated using (public.atelier_peut(organisation_id, 'consulter'));
  end if;
  if not exists (select 1 from pg_policies where tablename = 'atelier_temperatures' and policyname = 'atelier_temperatures_ajout') then
    create policy atelier_temperatures_ajout on public.atelier_temperatures for insert to authenticated with check (public.atelier_peut(organisation_id, 'gerer'));
  end if;
  if not exists (select 1 from pg_policies where tablename = 'atelier_commande_lignes' and policyname = 'atelier_commande_lignes_lecture') then
    create policy atelier_commande_lignes_lecture on public.atelier_commande_lignes for select to authenticated using (public.atelier_peut(organisation_id, 'consulter'));
  end if;
  if not exists (select 1 from pg_policies where tablename = 'atelier_commande_lignes' and policyname = 'atelier_commande_lignes_gestion') then
    create policy atelier_commande_lignes_gestion on public.atelier_commande_lignes for all to authenticated using (public.atelier_peut(organisation_id, 'gerer')) with check (public.atelier_peut(organisation_id, 'gerer'));
  end if;
end $$;

comment on table public.atelier_temperatures is 'Relevés de température d''une entreprise : journal non modifiable ; hors seuil = action corrective obligatoire.';
comment on column public.atelier_recettes.prix_vente_valide is 'Prix validé par la dirigeante ; sinon proposition. Tout changement de prix repasse en proposition.';
