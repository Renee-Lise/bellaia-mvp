-- ═══════════════════════════════════════════════════════════
-- 0151 — Atelier d'une ENTREPRISE partenaire (Vil'Dor Pâtisse d'abord) : fournisseurs, ingrédients, recettes,
-- mouvements de stock, achats, clients directs, préparations d'atelier.
-- PRÉPARÉE, NON APPLIQUÉE. Application après sauvegarde restaurée (« COMPLET ») et accord explicite de la fondatrice.
-- Principes :
--  • Séparation stricte : chaque ligne porte organisation_id ; les références entre tables passent par des clés
--    étrangères COMPOSÉES (id, organisation_id) : un ingrédient de Vil'Dor ne peut pas désigner un fournisseur,
--    un achat ou un mouvement d'une autre entreprise. Les tables food_* de Bella'Studio ne sont ni lues ni modifiées.
--  • Droits : atelier_peut(org, action) = dirigeante de l'organisation (fonction « fondatrice_pole » sur cette
--    organisation, comme 0149) OU permission explicite « atelier.<action> » pour « ORG:<id> », accordée par la
--    dirigeante seulement (atelier_accorder). La fondatrice générale N'A PAS d'accès automatique (ni is_fondatrice,
--    ni acces_complet) et ne peut pas s'accorder ces permissions.
--  • Stock jamais négatif en silence : une sortie ou une perte supérieure au stock est refusée ; une correction passe
--    par un inventaire (quantité comptée), tracé. Les mouvements ne se modifient ni ne se suppriment.
--  • Prix fournisseurs jamais inventés : un prix n'est accepté qu'avec sa source (facture, devis, ticket, catalogue).
--  • Exclusions maison refusées à la saisie : porc, alcool, canard, foie gras.
-- Dépend de : bellaia_organisations, bellaia_roles, bellaia_permissions (0112, en production) ; 0136 (est_suspendu,
-- statut des permissions). Indépendante de 0149 et 0150. Ordre : après 0150. Idempotente.
-- Retour arrière : rollback/0151_atelier_entreprise_rollback.sql
-- ═══════════════════════════════════════════════════════════

-- 1. Droits
create or replace function public.atelier_peut(org uuid, action text) returns boolean
language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and action in ('consulter','gerer','achats')
    and not public.est_suspendu(auth.uid()) and (
    exists (select 1 from public.bellaia_roles r where r.user_id = auth.uid() and r.organisation_id = org
              and r.role = 'fondatrice_pole' and r.statut = 'actif')
    or exists (select 1 from public.bellaia_permissions bp
               where bp.user_id = auth.uid() and bp.permission = 'atelier.' || action and bp.univers = 'ORG:' || org::text
                 and bp.statut = 'active' and (bp.expire_le is null or bp.expire_le > now())));
$$;
comment on function public.atelier_peut(uuid, text) is 'Droit sur l''atelier d''une entreprise : dirigeante (fondatrice_pole) ou permission explicite. Aucun accès automatique de la fondatrice générale.';
revoke execute on function public.atelier_peut(uuid, text) from public, anon;
grant execute on function public.atelier_peut(uuid, text) to authenticated;

-- Exclusions maison (porc, alcool, canard, foie gras) : refus à la saisie d'un ingrédient ou d'une recette.
create or replace function public.atelier_exclusion(t text) returns text
language sql immutable set search_path = public as $$
  select case
    when n ~ '\m(porc|cochon|jambon|lard|lardons|bacon|saindoux|chorizo|saucisson|rillettes|andouille|boudin)\M' and n !~ '\m(volaille|dinde|poulet|halal)\M' then 'porc'
    when n ~ '\m(alcool|rhum|vin|vins|biere|bieres|liqueur|cognac|whisky|vodka|kirsch|calvados|cointreau|amaretto|champagne|armagnac|grand marnier|marsala|porto|cidre|punch|ti punch|gin)\M' and n !~ '\msans alcool\M' and n !~ '\mvinaigre\M' then 'alcool'
    when n ~ '\mfoie gras\M' then 'foie gras'
    when n ~ '\m(canard|magret|confit de canard)\M' then 'canard'
    else null end
  from (select lower(translate(coalesce(t, ''), 'ÀÂÄÉÈÊËÎÏÔÖÙÛÜÇàâäéèêëîïôöùûüç''’-', 'AAAEEEEIIOOUUUCaaaeeeeiioouuuc   ')) as n) x;
$$;

-- 2. Fournisseurs de l'entreprise
create table if not exists public.atelier_fournisseurs (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.bellaia_organisations(id) on delete cascade,
  nom text not null check (length(btrim(nom)) between 1 and 160),
  contact text, telephone text, email text, notes text,
  actif boolean not null default true,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (id, organisation_id)
);

-- 3. Ingrédients (unités de base : g, ml, pièce)
create table if not exists public.atelier_ingredients (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.bellaia_organisations(id) on delete cascade,
  nom text not null check (length(btrim(nom)) between 1 and 160),
  unite text not null default 'g' check (unite in ('g','ml','piece')),
  allergenes text[] not null default '{}',
  fournisseur_id uuid,
  -- Prix réel : prix_centimes pour prix_pour_quantite unités de base, avec sa source. Inconnu = null (jamais 0 inventé).
  prix_centimes integer check (prix_centimes is null or prix_centimes >= 0),
  prix_pour_quantite numeric check (prix_pour_quantite is null or prix_pour_quantite > 0),
  prix_source text check (prix_source is null or prix_source in ('facture','devis','ticket','catalogue_fournisseur')),
  prix_date date,
  seuil_alerte numeric check (seuil_alerte is null or seuil_alerte >= 0),
  actif boolean not null default true,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (id, organisation_id),
  constraint atelier_ingredients_prix_complet check ((prix_centimes is null) = (prix_pour_quantite is null) and (prix_centimes is null or prix_source is not null)),
  constraint atelier_ingredients_fournisseur_fk foreign key (fournisseur_id, organisation_id) references public.atelier_fournisseurs (id, organisation_id)
);
create unique index if not exists atelier_ingredients_nom_unique on public.atelier_ingredients (organisation_id, lower(btrim(nom)));

-- 4. Recettes (composition : lignes [{ingredient_id, quantite}] en unités de base, pour « rendement » unités produites)
create table if not exists public.atelier_recettes (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.bellaia_organisations(id) on delete cascade,
  nom text not null check (length(btrim(nom)) between 1 and 160),
  produit text, -- nom du produit vendu correspondant (rapprochement avec les commandes)
  rendement numeric not null default 1 check (rendement > 0),
  delai_jours smallint not null default 1 check (delai_jours between 0 and 30),
  lignes jsonb not null default '[]'::jsonb check (jsonb_typeof(lignes) = 'array'),
  etapes text, conservation text,
  actif boolean not null default true,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (id, organisation_id)
);

-- 5. Achats
create table if not exists public.atelier_achats (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.bellaia_organisations(id) on delete cascade,
  fournisseur_id uuid,
  reference text,
  statut text not null default 'a_commander' check (statut in ('a_commander','commande','recu','annule')),
  lignes jsonb not null default '[]'::jsonb check (jsonb_typeof(lignes) = 'array'),
  total_centimes integer check (total_centimes is null or total_centimes >= 0), -- montant du justificatif, sinon inconnu
  justificatif text, -- chemin privé de la facture ou du ticket
  date_commande date, date_reception date,
  cree_par uuid default auth.uid(),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (id, organisation_id),
  constraint atelier_achats_fournisseur_fk foreign key (fournisseur_id, organisation_id) references public.atelier_fournisseurs (id, organisation_id)
);

-- 6. Mouvements de stock (journal non modifiable)
create table if not exists public.atelier_mouvements (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.bellaia_organisations(id) on delete cascade,
  ingredient_id uuid not null,
  type text not null check (type in ('entree','sortie','perte','inventaire')),
  quantite numeric not null check (quantite >= 0 and (type = 'inventaire' or quantite > 0)),
  motif text,
  achat_id uuid,
  lot text, dlc date,
  le timestamptz not null default now(),
  par uuid default auth.uid(),
  constraint atelier_mouvements_ingredient_fk foreign key (ingredient_id, organisation_id) references public.atelier_ingredients (id, organisation_id),
  constraint atelier_mouvements_achat_fk foreign key (achat_id, organisation_id) references public.atelier_achats (id, organisation_id),
  constraint atelier_mouvements_perte_motif check (type <> 'perte' or length(btrim(coalesce(motif, ''))) > 0)
);
create index if not exists atelier_mouvements_ingredient_idx on public.atelier_mouvements (ingredient_id, le);

-- 7. Clients directs de l'entreprise (données personnelles : accès dirigeante / permission seulement)
create table if not exists public.atelier_clients (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.bellaia_organisations(id) on delete cascade,
  nom text not null check (length(btrim(nom)) between 1 and 160),
  telephone text, email text, notes text,
  allergies text, -- déclarées par le client
  consentement_contact boolean not null default false,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (id, organisation_id)
);

-- 8. Préparations d'atelier (planning du jour)
create table if not exists public.atelier_preparations (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.bellaia_organisations(id) on delete cascade,
  commande_ref text, client_id uuid, recette_id uuid,
  produit text not null, quantite numeric not null check (quantite > 0),
  echeance date not null, a_faire_le date not null,
  statut text not null default 'a_faire' check (statut in ('a_faire','en_cours','fait','annule')),
  fait_le timestamptz, par uuid,
  created_at timestamptz not null default now(),
  constraint atelier_preparations_dates check (a_faire_le <= echeance),
  constraint atelier_preparations_client_fk foreign key (client_id, organisation_id) references public.atelier_clients (id, organisation_id),
  constraint atelier_preparations_recette_fk foreign key (recette_id, organisation_id) references public.atelier_recettes (id, organisation_id)
);
create index if not exists atelier_preparations_jour_idx on public.atelier_preparations (organisation_id, a_faire_le);

-- 9. Stock courant (vue en security_invoker : la RLS des mouvements s'applique)
create or replace view public.atelier_stocks with (security_invoker = true) as
  select i.organisation_id, i.id as ingredient_id, i.nom, i.unite, i.seuil_alerte,
         coalesce(inv.quantite, 0) + coalesce(sum(case m.type when 'entree' then m.quantite when 'sortie' then -m.quantite when 'perte' then -m.quantite else 0 end)
           filter (where inv.le is null or m.le > inv.le), 0) as stock,
         inv.le as dernier_inventaire, max(m.le) as dernier_mouvement
    from public.atelier_ingredients i
    left join lateral (select x.quantite, x.le from public.atelier_mouvements x where x.ingredient_id = i.id and x.type = 'inventaire' order by x.le desc limit 1) inv on true
    left join public.atelier_mouvements m on m.ingredient_id = i.id and m.type <> 'inventaire'
   group by i.organisation_id, i.id, i.nom, i.unite, i.seuil_alerte, inv.quantite, inv.le;

-- 10. Contrôles
-- Exclusions maison à la saisie (ingrédients et recettes).
create or replace function public.atelier_controle_exclusions() returns trigger
language plpgsql security invoker set search_path = public as $$
declare e text;
begin
  e := public.atelier_exclusion(new.nom);
  if e is null and tg_table_name = 'atelier_recettes' then e := public.atelier_exclusion(coalesce(new.produit, '')); end if;
  if e is not null then raise exception 'Exclusion maison (%) : « % » refusé', e, new.nom; end if;
  new.updated_at := now();
  return new;
end $$;
-- Stock jamais négatif en silence : sortie ou perte supérieure au stock refusée.
create or replace function public.atelier_controle_mouvement() returns trigger
language plpgsql security definer set search_path = public as $$
declare s numeric;
begin
  perform pg_advisory_xact_lock(hashtext(new.ingredient_id::text));
  if new.type in ('sortie','perte') then
    select coalesce(inv.quantite, 0) + coalesce((select sum(case m.type when 'entree' then m.quantite else -m.quantite end) from public.atelier_mouvements m
             where m.ingredient_id = new.ingredient_id and m.type <> 'inventaire' and (inv.le is null or m.le > inv.le)), 0)
      into s
      from (select null::numeric as quantite, null::timestamptz as le) d
      left join lateral (select x.quantite, x.le from public.atelier_mouvements x where x.ingredient_id = new.ingredient_id and x.type = 'inventaire' order by x.le desc limit 1) inv on true;
    if new.quantite > s then raise exception 'Stock insuffisant (% disponible) : faites un inventaire pour corriger', s; end if;
  end if;
  new.le := greatest(new.le, now() - interval '1 day'); -- pas d'antidatage au-delà de 24 h
  new.par := coalesce(auth.uid(), new.par);
  return new;
end $$;
-- Une ligne ne change jamais d'entreprise.
create or replace function public.atelier_meme_entreprise() returns trigger
language plpgsql security invoker set search_path = public as $$
begin
  if new.organisation_id <> old.organisation_id then raise exception 'Une donnée d''atelier ne change pas d''entreprise'; end if;
  return new;
end $$;
do $$ begin
  if not exists (select 1 from pg_trigger where tgname = 'trg_atelier_ingredients_exclusions') then
    create trigger trg_atelier_ingredients_exclusions before insert or update on public.atelier_ingredients for each row execute function public.atelier_controle_exclusions();
    create trigger trg_atelier_recettes_exclusions before insert or update on public.atelier_recettes for each row execute function public.atelier_controle_exclusions();
    create trigger trg_atelier_mouvements_controle before insert on public.atelier_mouvements for each row execute function public.atelier_controle_mouvement();
    create trigger trg_atelier_fournisseurs_org before update on public.atelier_fournisseurs for each row execute function public.atelier_meme_entreprise();
    create trigger trg_atelier_ingredients_org before update on public.atelier_ingredients for each row execute function public.atelier_meme_entreprise();
    create trigger trg_atelier_recettes_org before update on public.atelier_recettes for each row execute function public.atelier_meme_entreprise();
    create trigger trg_atelier_achats_org before update on public.atelier_achats for each row execute function public.atelier_meme_entreprise();
    create trigger trg_atelier_clients_org before update on public.atelier_clients for each row execute function public.atelier_meme_entreprise();
    create trigger trg_atelier_preparations_org before update on public.atelier_preparations for each row execute function public.atelier_meme_entreprise();
  end if;
end $$;
revoke execute on function public.atelier_controle_mouvement() from public, anon, authenticated;

-- 11. Sécurité des lignes
alter table public.atelier_fournisseurs enable row level security;
alter table public.atelier_ingredients enable row level security;
alter table public.atelier_recettes enable row level security;
alter table public.atelier_achats enable row level security;
alter table public.atelier_mouvements enable row level security;
alter table public.atelier_clients enable row level security;
alter table public.atelier_preparations enable row level security;
revoke all on public.atelier_fournisseurs, public.atelier_ingredients, public.atelier_recettes, public.atelier_achats,
              public.atelier_mouvements, public.atelier_clients, public.atelier_preparations, public.atelier_stocks from anon;
grant select, insert, update, delete on public.atelier_fournisseurs, public.atelier_ingredients, public.atelier_recettes,
              public.atelier_achats, public.atelier_clients, public.atelier_preparations to authenticated;
-- Journal des mouvements : ajout et lecture seulement.
revoke update, delete on public.atelier_mouvements from authenticated;
grant select, insert on public.atelier_mouvements to authenticated;
grant select on public.atelier_stocks to authenticated;

do $$ begin
  if not exists (select 1 from pg_policies where tablename = 'atelier_ingredients' and policyname = 'atelier_ingredients_lecture') then
    create policy atelier_fournisseurs_lecture on public.atelier_fournisseurs for select to authenticated using (public.atelier_peut(organisation_id, 'consulter'));
    create policy atelier_fournisseurs_gestion on public.atelier_fournisseurs for all to authenticated using (public.atelier_peut(organisation_id, 'achats')) with check (public.atelier_peut(organisation_id, 'achats'));
    create policy atelier_ingredients_lecture on public.atelier_ingredients for select to authenticated using (public.atelier_peut(organisation_id, 'consulter'));
    create policy atelier_ingredients_gestion on public.atelier_ingredients for all to authenticated using (public.atelier_peut(organisation_id, 'gerer')) with check (public.atelier_peut(organisation_id, 'gerer'));
    create policy atelier_recettes_lecture on public.atelier_recettes for select to authenticated using (public.atelier_peut(organisation_id, 'consulter'));
    create policy atelier_recettes_gestion on public.atelier_recettes for all to authenticated using (public.atelier_peut(organisation_id, 'gerer')) with check (public.atelier_peut(organisation_id, 'gerer'));
    create policy atelier_achats_lecture on public.atelier_achats for select to authenticated using (public.atelier_peut(organisation_id, 'consulter'));
    create policy atelier_achats_gestion on public.atelier_achats for all to authenticated using (public.atelier_peut(organisation_id, 'achats')) with check (public.atelier_peut(organisation_id, 'achats'));
    create policy atelier_mouvements_lecture on public.atelier_mouvements for select to authenticated using (public.atelier_peut(organisation_id, 'consulter'));
    create policy atelier_mouvements_ajout on public.atelier_mouvements for insert to authenticated with check (public.atelier_peut(organisation_id, 'gerer'));
    create policy atelier_clients_lecture on public.atelier_clients for select to authenticated using (public.atelier_peut(organisation_id, 'consulter'));
    create policy atelier_clients_gestion on public.atelier_clients for all to authenticated using (public.atelier_peut(organisation_id, 'gerer')) with check (public.atelier_peut(organisation_id, 'gerer'));
    create policy atelier_preparations_lecture on public.atelier_preparations for select to authenticated using (public.atelier_peut(organisation_id, 'consulter'));
    create policy atelier_preparations_gestion on public.atelier_preparations for all to authenticated using (public.atelier_peut(organisation_id, 'gerer')) with check (public.atelier_peut(organisation_id, 'gerer'));
  end if;
end $$;

-- 12. Permissions « atelier.* » accordées par la DIRIGEANTE seulement (jamais par la fondatrice générale)
create or replace function public.atelier_accorder(p_org uuid, p_user uuid, p_action text, p_expire timestamptz default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.bellaia_roles where user_id = auth.uid() and organisation_id = p_org and role = 'fondatrice_pole' and statut = 'actif')
     or public.est_suspendu(auth.uid()) then raise exception 'Réservé à la dirigeante de l''entreprise'; end if;
  if p_action not in ('consulter','gerer','achats') then raise exception 'Action inconnue'; end if;
  if p_user = auth.uid() then raise exception 'Inutile : la dirigeante a déjà tous les droits'; end if;
  perform set_config('bellaia.atelier_accord', 'oui', true);
  update public.bellaia_permissions set expire_le = p_expire, accorde_par = auth.uid()
   where user_id = p_user and permission = 'atelier.' || p_action and univers = 'ORG:' || p_org::text and statut = 'active';
  if not found then
    insert into public.bellaia_permissions (user_id, permission, univers, accorde_par, expire_le)
    values (p_user, 'atelier.' || p_action, 'ORG:' || p_org::text, auth.uid(), p_expire);
  end if;
end $$;
create or replace function public.atelier_retirer(p_org uuid, p_user uuid, p_action text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.bellaia_roles where user_id = auth.uid() and organisation_id = p_org and role = 'fondatrice_pole' and statut = 'actif')
     then raise exception 'Réservé à la dirigeante de l''entreprise'; end if;
  perform set_config('bellaia.atelier_accord', 'oui', true);
  delete from public.bellaia_permissions where user_id = p_user and permission = 'atelier.' || p_action and univers = 'ORG:' || p_org::text;
end $$;
revoke execute on function public.atelier_accorder(uuid, uuid, text, timestamptz), public.atelier_retirer(uuid, uuid, text) from public, anon;
grant execute on function public.atelier_accorder(uuid, uuid, text, timestamptz), public.atelier_retirer(uuid, uuid, text) to authenticated;

-- SECURITY INVOKER indispensable (même raison que 0149) : current_user = « authenticated » pour un appel direct.
create or replace function public.atelier_permissions_garde() returns trigger
language plpgsql security invoker set search_path = public as $$
declare l record;
begin
  l := case when tg_op = 'DELETE' then old else new end;
  if (l.permission like 'atelier.%' or (tg_op = 'UPDATE' and old.permission like 'atelier.%'))
     and current_setting('bellaia.atelier_accord', true) is distinct from 'oui'
     and current_user in ('authenticated', 'anon') then
    raise exception 'Permission d''atelier : accordée uniquement par la dirigeante de l''entreprise';
  end if;
  return l;
end $$;
do $$ begin
  if not exists (select 1 from pg_trigger where tgname = 'trg_atelier_permissions_garde') then
    create trigger trg_atelier_permissions_garde before insert or update or delete on public.bellaia_permissions for each row execute function public.atelier_permissions_garde();
  end if;
end $$;

comment on table public.atelier_mouvements is 'Journal de stock d''une entreprise : ajout seulement ; sortie/perte > stock refusée (inventaire pour corriger).';
comment on column public.atelier_ingredients.prix_centimes is 'Prix réel avec sa source (prix_source) ; inconnu = null, jamais 0 inventé.';
