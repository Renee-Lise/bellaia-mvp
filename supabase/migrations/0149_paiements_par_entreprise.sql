-- ═══════════════════════════════════════════════════════════
-- 0149 — Paiements PAR ENTREPRISE (SumUp d'abord, Stripe ensuite) : chaque organisation relie SON compte marchand.
-- PRÉPARÉE, NON APPLIQUÉE. Application après sauvegarde restaurée (« COMPLET ») et accord explicite de la fondatrice.
-- Besoin (30/11) : le compte SumUp professionnel de Vil'Dor Pâtisse, indépendant de celui de Bella'Studio.
-- Principes :
--  • Isolation en base : chaque opération, transaction, versement et remboursement porte (compte_id, organisation_id)
--    avec une clé étrangère composée : une ligne ne peut pas désigner le compte d'une autre entreprise.
--  • Aucun secret lisible : les jetons OAuth chiffrés sont dans paiement_secrets, table SANS politique
--    (seul le rôle serveur y accède) ; les états OAuth n'y sont qu'en empreinte.
--  • Droits : paiement_peut(org, action) = dirigeante de l'organisation (fonction « fondatrice_pole », 0147)
--    OU permission explicite « paiements.<action> » pour « ORG:<id> ». La fondatrice générale N'A PAS d'accès
--    automatique (pas de raccourci is_fondatrice ni acces_complet) : elle ne voit que ce que l'entreprise partage
--    (paiement_partages), sous forme agrégée.
--  • Statuts des paiements écrits par le serveur seulement, après relecture chez SumUp (jamais sur simple redirection).
--  • Encaissements réels : compte.encaissements_actifs (dirigeante) ET organisation.ventes_actives (validation des
--    autorisations) ; sinon mode préparation ou bac à sable.
--  • Aucune commission ni prélèvement automatique.
-- Dépend de : bellaia_organisations, bellaia_roles, bellaia_permissions (0112, en production) ; 0136 (statut des
-- permissions, suspensions) ; 0147 (fonction fondatrice_pole). Ordre : après 0148. Idempotente. Retour arrière : rollback/0149_paiements_par_entreprise_rollback.sql
-- ═══════════════════════════════════════════════════════════

-- 1. Droits
create or replace function public.dirige_organisation(org uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and exists (select 1 from public.bellaia_roles
    where user_id = auth.uid() and organisation_id = org and role = 'fondatrice_pole' and statut = 'actif')
    and not public.est_suspendu(auth.uid());
$$;

create or replace function public.paiement_peut(org uuid, action text) returns boolean
language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and action in ('consulter','configurer','encaisser','rembourser','exporter')
    and not public.est_suspendu(auth.uid()) and (
    public.dirige_organisation(org)
    or exists (select 1 from public.bellaia_permissions bp
               where bp.user_id = auth.uid() and bp.permission = 'paiements.' || action and bp.univers = 'ORG:' || org::text
                 and bp.statut = 'active' and (bp.expire_le is null or bp.expire_le > now())));
$$;
comment on function public.paiement_peut(uuid, text) is 'Droit sur les paiements d''une entreprise : dirigeante ou permission explicite. Aucun accès automatique de la fondatrice générale.';

-- 2. Comptes marchands (aucune donnée secrète)
create table if not exists public.paiement_comptes (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.bellaia_organisations(id) on delete restrict,
  prestataire text not null check (prestataire in ('sumup','stripe')),
  mode text not null default 'preparation' check (mode in ('preparation','sandbox','production')),
  statut text not null default 'non_connecte' check (statut in ('non_connecte','connecte','expire','erreur','deconnecte')),
  merchant_code text, nom_marchand text, devise text not null default 'EUR', pays text,
  portees text[] not null default '{}',
  encaissements_actifs boolean not null default false,
  connecte_par uuid references auth.users(id), connecte_le timestamptz,
  derniere_verification timestamptz, derniere_synchro timestamptz, derniere_erreur text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (organisation_id, prestataire),
  unique (id, organisation_id)
);
-- Un même compte marchand ne peut pas être relié à deux entreprises.
create unique index if not exists paiement_comptes_marchand_unique on public.paiement_comptes (prestataire, merchant_code) where merchant_code is not null;

create table if not exists public.paiement_secrets (
  compte_id uuid primary key references public.paiement_comptes(id) on delete cascade,
  jeton_acces_chiffre text, jeton_rafraichissement_chiffre text, expire_le timestamptz,
  version_cle text not null default 'v1', updated_at timestamptz not null default now()
);
create table if not exists public.paiement_oauth_etats (
  empreinte_etat text primary key,
  compte_id uuid not null references public.paiement_comptes(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  expire_le timestamptz not null default now() + interval '10 minutes',
  utilise boolean not null default false, created_at timestamptz not null default now()
);

-- 3. Commandes de l'entreprise (ventes directes, commandes pour Bella'Studio, collaborations)
create table if not exists public.paiement_commandes (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.bellaia_organisations(id) on delete restrict,
  reference text not null check (reference ~ '^[A-Za-z0-9-]{3,40}$'),
  nature text not null default 'vente_directe' check (nature in ('vente_directe','commande_bella_studio','collaboration')),
  client_nom text, total_centimes integer not null check (total_centimes > 0 and total_centimes <= 1000000),
  acompte_centimes integer not null default 0 check (acompte_centimes >= 0),
  cout_production_centimes integer check (cout_production_centimes is null or cout_production_centimes >= 0),
  statut_paiement text not null default 'en_attente' check (statut_paiement in ('en_attente','acompte_recu','partiellement_paye','integralement_paye','echoue','annule','partiellement_rembourse','integralement_rembourse')),
  documents jsonb not null default '[]'::jsonb, notes text, date_prevue date,
  cree_par uuid default auth.uid() references auth.users(id),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (organisation_id, reference), unique (id, organisation_id),
  check (acompte_centimes < total_centimes)
);

-- 4. Opérations de paiement (un checkout = une opération ; acompte et solde = deux opérations)
create table if not exists public.paiement_operations (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null,
  compte_id uuid not null,
  commande_id uuid not null,
  type text not null check (type in ('total','acompte','solde')),
  montant_centimes integer not null check (montant_centimes > 0 and montant_centimes <= 1000000),
  devise text not null default 'EUR',
  statut text not null default 'en_attente' check (statut in ('en_attente','paye','echoue','annule','expire')),
  simulation boolean not null default false,
  checkout_reference text not null unique check (length(checkout_reference) <= 64),
  checkout_id text unique, transaction_id text, transaction_code text,
  montant_rembourse_centimes integer not null default 0 check (montant_rembourse_centimes >= 0),
  verifie_serveur boolean not null default false, verifie_le timestamptz,
  cle_idempotence text not null unique,
  cree_par uuid references auth.users(id),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  foreign key (compte_id, organisation_id) references public.paiement_comptes(id, organisation_id),
  foreign key (commande_id, organisation_id) references public.paiement_commandes(id, organisation_id),
  check (montant_rembourse_centimes <= montant_centimes),
  check (statut <> 'paye' or verifie_serveur or simulation)
);
-- Un seul paiement en attente à la fois par commande (anti double encaissement).
create unique index if not exists paiement_operations_une_en_attente on public.paiement_operations (commande_id) where statut = 'en_attente';

-- 5. Données synchronisées depuis le prestataire
create table if not exists public.paiement_transactions (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null, compte_id uuid not null,
  id_prestataire text not null, transaction_code text,
  montant_centimes integer not null, devise text not null default 'EUR',
  statut text not null, type text, moyen text,
  montant_rembourse_centimes integer not null default 0,
  horodatage timestamptz not null, date_versement date,
  operation_id uuid references public.paiement_operations(id) on delete set null,
  synchronise_le timestamptz not null default now(),
  unique (compte_id, id_prestataire),
  foreign key (compte_id, organisation_id) references public.paiement_comptes(id, organisation_id)
);
create table if not exists public.paiement_versements (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null, compte_id uuid not null,
  id_prestataire text not null, type text not null,
  montant_centimes integer not null, frais_centimes integer not null default 0, devise text not null default 'EUR',
  date_versement date not null, statut text not null, reference text, transaction_code text,
  synchronise_le timestamptz not null default now(),
  unique (compte_id, id_prestataire),
  foreign key (compte_id, organisation_id) references public.paiement_comptes(id, organisation_id)
);

-- 6. Notifications reçues (une transition d'état n'est appliquée qu'une fois)
create table if not exists public.paiement_notifications (
  id bigint generated always as identity primary key,
  compte_id uuid not null references public.paiement_comptes(id) on delete cascade,
  type_evenement text not null, objet_id text not null,
  empreinte_transition text unique,
  resultat text not null default 'recue', recue_le timestamptz not null default now()
);

-- 7. Remboursements : demande, puis confirmation explicite
create table if not exists public.paiement_remboursements (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null, compte_id uuid not null,
  operation_id uuid not null references public.paiement_operations(id) on delete restrict,
  montant_centimes integer not null check (montant_centimes > 0),
  motif text,
  statut text not null default 'demande' check (statut in ('demande','confirme','envoye','refuse_prestataire','annule','expire')),
  demande_par uuid not null references auth.users(id), confirme_par uuid references auth.users(id),
  cle_idempotence text not null unique,
  cree_le timestamptz not null default now(), traite_le timestamptz,
  foreign key (compte_id, organisation_id) references public.paiement_comptes(id, organisation_id)
);

-- 8. Partages explicites (ex. avec Bella'Studio pour les collaborations) et journal propre à l'entreprise
create table if not exists public.paiement_partages (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.bellaia_organisations(id) on delete cascade,
  beneficiaire uuid not null references auth.users(id) on delete cascade,
  perimetre text[] not null check (perimetre <@ array['commandes_collaboration','chiffre_affaires_agrege','statut_connexion']::text[] and cardinality(perimetre) > 0),
  accorde_par uuid not null default auth.uid() references auth.users(id),
  expire_le timestamptz, created_at timestamptz not null default now(),
  unique (organisation_id, beneficiaire)
);
create table if not exists public.paiement_journal (
  id bigint generated always as identity primary key,
  organisation_id uuid not null references public.bellaia_organisations(id) on delete cascade,
  compte_id uuid references public.paiement_comptes(id) on delete set null,
  user_id uuid, action text not null, niveau text not null default 'info' check (niveau in ('info','alerte','erreur')),
  details jsonb not null default '{}'::jsonb, created_at timestamptz not null default now()
);

-- 9. Sécurité des lignes
alter table public.paiement_comptes enable row level security;
alter table public.paiement_secrets enable row level security;
alter table public.paiement_oauth_etats enable row level security;
alter table public.paiement_commandes enable row level security;
alter table public.paiement_operations enable row level security;
alter table public.paiement_transactions enable row level security;
alter table public.paiement_versements enable row level security;
alter table public.paiement_notifications enable row level security;
alter table public.paiement_remboursements enable row level security;
alter table public.paiement_partages enable row level security;
alter table public.paiement_journal enable row level security;

revoke all on public.paiement_secrets, public.paiement_oauth_etats, public.paiement_notifications from anon, authenticated;
revoke all on public.paiement_comptes, public.paiement_operations, public.paiement_transactions, public.paiement_versements,
              public.paiement_remboursements, public.paiement_journal, public.paiement_commandes, public.paiement_partages from anon;
-- Les statuts financiers ne s'écrivent que par le serveur : lecture seule pour les comptes connectés.
revoke insert, update, delete on public.paiement_comptes, public.paiement_operations, public.paiement_transactions,
              public.paiement_versements, public.paiement_remboursements, public.paiement_journal from authenticated;
grant select on public.paiement_comptes, public.paiement_operations, public.paiement_transactions, public.paiement_versements,
              public.paiement_remboursements, public.paiement_journal to authenticated;
-- Commandes : création et modification des seules informations commerciales (jamais du statut de paiement).
revoke insert, update, delete on public.paiement_commandes from authenticated;
grant select on public.paiement_commandes to authenticated;
grant insert (organisation_id, reference, nature, client_nom, total_centimes, acompte_centimes, cout_production_centimes, documents, notes, date_prevue) on public.paiement_commandes to authenticated;
grant update (nature, client_nom, total_centimes, acompte_centimes, cout_production_centimes, documents, notes, date_prevue, updated_at) on public.paiement_commandes to authenticated;
grant select, insert, delete on public.paiement_partages to authenticated;

do $$ begin
  if not exists (select 1 from pg_policies where tablename = 'paiement_comptes' and policyname = 'paiement_comptes_lecture') then
    create policy paiement_comptes_lecture on public.paiement_comptes for select to authenticated using (public.paiement_peut(organisation_id, 'consulter'));
    create policy paiement_operations_lecture on public.paiement_operations for select to authenticated using (public.paiement_peut(organisation_id, 'consulter'));
    create policy paiement_transactions_lecture on public.paiement_transactions for select to authenticated using (public.paiement_peut(organisation_id, 'consulter'));
    create policy paiement_versements_lecture on public.paiement_versements for select to authenticated using (public.paiement_peut(organisation_id, 'consulter'));
    create policy paiement_remboursements_lecture on public.paiement_remboursements for select to authenticated using (public.paiement_peut(organisation_id, 'consulter'));
    create policy paiement_journal_lecture on public.paiement_journal for select to authenticated using (public.paiement_peut(organisation_id, 'consulter'));
    create policy paiement_commandes_lecture on public.paiement_commandes for select to authenticated using (public.paiement_peut(organisation_id, 'consulter'));
    create policy paiement_commandes_creation on public.paiement_commandes for insert to authenticated with check (public.paiement_peut(organisation_id, 'encaisser'));
    create policy paiement_commandes_modification on public.paiement_commandes for update to authenticated using (public.paiement_peut(organisation_id, 'encaisser')) with check (public.paiement_peut(organisation_id, 'encaisser'));
    create policy paiement_partages_dirigeante on public.paiement_partages for all to authenticated using (public.dirige_organisation(organisation_id)) with check (public.dirige_organisation(organisation_id) and accorde_par = auth.uid());
    create policy paiement_partages_beneficiaire on public.paiement_partages for select to authenticated using (beneficiaire = auth.uid());
  end if;
end $$;

-- Montant d'une commande non modifiable sous ce qui est déjà encaissé.
create or replace function public.paiement_commandes_controle() returns trigger
language plpgsql security definer set search_path = public as $$
declare encaisse integer;
begin
  select coalesce(sum(montant_centimes - montant_rembourse_centimes), 0) into encaisse from public.paiement_operations where commande_id = new.id and statut = 'paye';
  if tg_op = 'UPDATE' and new.total_centimes < encaisse then raise exception 'Le total ne peut pas être inférieur aux sommes déjà encaissées'; end if;
  if tg_op = 'UPDATE' and new.organisation_id <> old.organisation_id then raise exception 'Une commande ne change pas d''entreprise'; end if;
  new.updated_at := now(); return new;
end $$;
do $$ begin
  if not exists (select 1 from pg_trigger where tgname = 'trg_paiement_commandes_controle') then
    create trigger trg_paiement_commandes_controle before update on public.paiement_commandes for each row execute function public.paiement_commandes_controle();
  end if;
end $$;

-- 10. Permissions accordées par la DIRIGEANTE de l'entreprise (et non par la fondatrice générale)
create or replace function public.paiement_accorder(p_org uuid, p_user uuid, p_action text, p_expire timestamptz default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.dirige_organisation(p_org) then raise exception 'Réservé à la dirigeante de l''entreprise'; end if;
  if p_action not in ('consulter','configurer','encaisser','rembourser','exporter') then raise exception 'Action inconnue'; end if;
  if p_user = auth.uid() then raise exception 'Inutile : la dirigeante a déjà tous les droits'; end if;
  perform set_config('bellaia.paiement_accord', 'oui', true);
  update public.bellaia_permissions set expire_le = p_expire, accorde_par = auth.uid()
   where user_id = p_user and permission = 'paiements.' || p_action and univers = 'ORG:' || p_org::text and statut = 'active';
  if not found then
    insert into public.bellaia_permissions (user_id, permission, univers, accorde_par, expire_le)
    values (p_user, 'paiements.' || p_action, 'ORG:' || p_org::text, auth.uid(), p_expire);
  end if;
  insert into public.paiement_journal (organisation_id, user_id, action, details) values (p_org, auth.uid(), 'permission.accordee', jsonb_build_object('a', p_user, 'action', p_action, 'expire_le', p_expire));
end $$;
create or replace function public.paiement_retirer(p_org uuid, p_user uuid, p_action text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.dirige_organisation(p_org) then raise exception 'Réservé à la dirigeante de l''entreprise'; end if;
  perform set_config('bellaia.paiement_accord', 'oui', true);
  delete from public.bellaia_permissions where user_id = p_user and permission = 'paiements.' || p_action and univers = 'ORG:' || p_org::text;
  insert into public.paiement_journal (organisation_id, user_id, action, details) values (p_org, auth.uid(), 'permission.retiree', jsonb_build_object('a', p_user, 'action', p_action));
end $$;

-- Les permissions de paiement d'une entreprise ne s'écrivent QUE par paiement_accorder / paiement_retirer
-- (la politique « fondatrice » de bellaia_permissions ne suffit pas) ; le rôle serveur reste autorisé.
-- SECURITY INVOKER indispensable : current_user vaut « authenticated » pour un appel direct de l'application,
-- et le propriétaire pour un appel passant par paiement_accorder / paiement_retirer (fonctions contrôlées).
create or replace function public.paiement_permissions_garde() returns trigger
language plpgsql security invoker set search_path = public as $$
declare l record;
begin
  l := case when tg_op = 'DELETE' then old else new end;
  if (l.permission like 'paiements.%' or (tg_op = 'UPDATE' and old.permission like 'paiements.%'))
     and current_setting('bellaia.paiement_accord', true) is distinct from 'oui'
     and current_user in ('authenticated', 'anon') then
    raise exception 'Permission de paiement : accordée uniquement par la dirigeante de l''entreprise';
  end if;
  return l;
end $$;
do $$ begin
  if not exists (select 1 from pg_trigger where tgname = 'trg_paiement_permissions_garde') then
    create trigger trg_paiement_permissions_garde before insert or update or delete on public.bellaia_permissions for each row execute function public.paiement_permissions_garde();
  end if;
end $$;

-- 11. Vue partagée, agrégée, limitée au périmètre accordé
create or replace function public.paiement_vue_partagee(p_org uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare per text[]; r jsonb := '{}'::jsonb;
begin
  select perimetre into per from public.paiement_partages where organisation_id = p_org and beneficiaire = auth.uid() and (expire_le is null or expire_le > now());
  if per is null then raise exception 'Aucun partage accordé par cette entreprise'; end if;
  if 'statut_connexion' = any(per) then
    r := r || jsonb_build_object('connexions', (select coalesce(jsonb_agg(jsonb_build_object('prestataire', prestataire, 'statut', statut, 'mode', mode)), '[]'::jsonb) from public.paiement_comptes where organisation_id = p_org));
  end if;
  if 'chiffre_affaires_agrege' = any(per) then
    r := r || jsonb_build_object('chiffre_affaires_mois_centimes', (select coalesce(sum(montant_centimes - montant_rembourse_centimes), 0) from public.paiement_transactions
      where organisation_id = p_org and statut in ('SUCCESSFUL','REFUNDED') and horodatage >= date_trunc('month', now())));
  end if;
  if 'commandes_collaboration' = any(per) then
    r := r || jsonb_build_object('commandes', (select coalesce(jsonb_agg(jsonb_build_object('reference', reference, 'nature', nature, 'total_centimes', total_centimes, 'statut_paiement', statut_paiement, 'date_prevue', date_prevue) order by created_at desc), '[]'::jsonb)
      from public.paiement_commandes where organisation_id = p_org and nature in ('commande_bella_studio','collaboration')));
  end if;
  return r;
end $$;

revoke execute on function public.paiement_accorder(uuid, uuid, text, timestamptz), public.paiement_retirer(uuid, uuid, text), public.paiement_vue_partagee(uuid) from public, anon;
grant execute on function public.paiement_accorder(uuid, uuid, text, timestamptz), public.paiement_retirer(uuid, uuid, text), public.paiement_vue_partagee(uuid) to authenticated;
revoke execute on function public.paiement_commandes_controle() from public, anon, authenticated;

comment on table public.paiement_secrets is 'Jetons OAuth chiffrés par entreprise. Aucune politique : accessible au seul rôle serveur.';
comment on table public.paiement_comptes is 'Compte marchand d''UNE entreprise. Jamais de repli vers le compte d''une autre entreprise.';

-- Verrou de maintenance (0178, en production depuis le 16/12/2026) : les nouvelles tables le reçoivent aussi.
-- Sans effet si 0178 est absente (base de test) ; idempotent.
do $VERROU$
declare r record;
begin
  if to_regprocedure('public.bellaia_verrou_maintenance()') is null then return; end if;
  for r in select * from (values ('paiement_comptes', null, 'paiements'), ('paiement_secrets', null, 'paiements'), ('paiement_oauth_etats', null, 'paiements'), ('paiement_commandes', null, 'paiements'), ('paiement_operations', null, 'paiements'), ('paiement_transactions', null, 'paiements'), ('paiement_versements', null, 'paiements'), ('paiement_notifications', null, 'paiements'), ('paiement_remboursements', null, 'paiements'), ('paiement_partages', null, 'paiements'), ('paiement_journal', null, 'paiements')) as x(t, pole, fonction) loop
    insert into public.bellaia_disponibilite_tables(table_name, pole, fonction) values (r.t, r.pole, r.fonction) on conflict (table_name) do nothing;
    execute format('drop trigger if exists bellaia_verrou_maintenance on public.%I', r.t);
    execute format('create trigger bellaia_verrou_maintenance before insert or update or delete on public.%I for each statement execute function public.bellaia_verrou_maintenance()', r.t);
  end loop;
end $VERROU$;
