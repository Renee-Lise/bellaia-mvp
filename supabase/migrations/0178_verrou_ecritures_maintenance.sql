-- ═══════════════════════════════════════════════════════════
-- 0178 — Verrou des écritures en base pendant une maintenance (Bellaïa One). PRÉPARÉE le 16/12/2026, NON APPLIQUÉE.
-- Demande de la fondatrice du 16/12 : une vraie fermeture technique, pas seulement une restriction de navigation.
-- Application : GO spécifique obligatoire. Retour arrière : rollback/0178_verrou_ecritures_maintenance_rollback.sql
--
-- Principe : un déclencheur (par instruction, avant écriture) sur chaque table publique refuse toute écriture
-- issue d'une requête NAVIGATEUR (jeton de rôle « anon » ou « authenticated ») lorsque la configuration de
-- disponibilité (0177) ferme ce que la table concerne — y compris quand l'écriture passe par une fonction de la base.
--  • Fondatrice : jamais bloquée.
--  • Traitements serveur (clé de service : confirmations de paiement SumUp/Stripe, vérification d'un paiement en cours,
--    tâches planifiées) et opérations techniques sans jeton (sauvegardes, migrations) : jamais bloqués.
--  • Configuration ouverte, absente ou illisible : rien n'est bloqué (une panne ne ferme jamais).
--  • Lecture seule : les lectures restent permises, les écritures sont refusées.
--  • Un compte à plusieurs rôles : une fermeture générale, de pôle ou de fonctionnalité s'applique à TOUS ses rôles ;
--    une fermeture de profil ne le bloque que si tous ses profils sont fermés (même règle que le contrôle serveur).
--  • Ne modifie aucun rôle, aucune permission, aucune donnée.
-- ═══════════════════════════════════════════════════════════
begin;

-- Interrupteur du verrou : DÉSACTIVÉ par défaut. Seule la fondatrice peut l'activer (politique de 0177), et seulement
-- avec son autorisation spécifique d'activer la maintenance. Tant qu'il est désactivé, rien n'est jamais bloqué en base,
-- même si des fermetures sont enregistrées dans le panneau.
alter table public.bellaia_disponibilite add column if not exists verrou_actif boolean not null default false;

-- Correspondance table → pôle / fonctionnalité (déduite du nom ; modifiable par la fondatrice seule)
create table if not exists public.bellaia_disponibilite_tables (
  table_name text primary key, pole text, fonction text, maj_le timestamptz not null default now()
);
alter table public.bellaia_disponibilite_tables enable row level security;
revoke all on public.bellaia_disponibilite_tables from anon;
drop policy if exists disponibilite_tables_fondatrice on public.bellaia_disponibilite_tables;
create policy disponibilite_tables_fondatrice on public.bellaia_disponibilite_tables for all to authenticated using (public.is_fondatrice()) with check (public.is_fondatrice());

-- Règle active (début passé, fin future ou absente)
create or replace function public.disponibilite_regle_active(r jsonb) returns boolean language sql stable as $$
  select r is not null and jsonb_typeof(r) = 'object'
     and (coalesce(r->>'debut','') = '' or (r->>'debut')::timestamptz <= now())
     and (coalesce(r->>'fin','') = '' or now() < (r->>'fin')::timestamptz)
$$;

-- Motif du refus d'écriture pour l'appelant, ou null si l'écriture est permise.
create or replace function public.disponibilite_ecriture_refusee(p_pole text, p_fonction text) returns text
language plpgsql stable security definer set search_path = public as $$
declare c jsonb; actif boolean; g jsonb; profs jsonb; p text; tous_fermes boolean := true;
begin
  select config, verrou_actif into c, actif from public.bellaia_disponibilite where id = 1;
  if c is null or not coalesce(actif, false) then return null; end if;
  -- chemin rapide : aucune règle
  if (c->'general' is null or jsonb_typeof(c->'general') = 'null') and coalesce(c->'profils','{}'::jsonb) = '{}'::jsonb
     and coalesce(c->'poles','{}'::jsonb) = '{}'::jsonb and coalesce(c->'fonctions','{}'::jsonb) = '{}'::jsonb then return null; end if;
  if public.is_fondatrice() then return null; end if;
  g := c->'general';
  if public.disponibilite_regle_active(g) then
    if not (coalesce((g->>'reserve')::boolean, false) and auth.uid() is not null and coalesce(c->'autorises','[]'::jsonb) ? auth.uid()::text) then
      return 'maintenance_generale';
    end if;
  end if;
  if p_pole is not null and public.disponibilite_regle_active(c->'poles'->p_pole) then return 'pole_ferme'; end if;
  if p_fonction is not null and public.disponibilite_regle_active(c->'fonctions'->p_fonction) then return 'fonctionnalite_fermee'; end if;
  if coalesce(c->'profils','{}'::jsonb) <> '{}'::jsonb then
    profs := public.disponibilite_mes_profils()->'profils';
    for p in select jsonb_array_elements_text(coalesce(profs, '["visiteur"]'::jsonb)) loop
      if not public.disponibilite_regle_active(c->'profils'->p) then tous_fermes := false; end if;
    end loop;
    if tous_fermes then return 'profil_ferme'; end if;
  end if;
  return null;
end $$;
revoke all on function public.disponibilite_ecriture_refusee(text, text) from public, anon;
grant execute on function public.disponibilite_ecriture_refusee(text, text) to authenticated;

-- Déclencheur générique : ne vise que les requêtes navigateur (rôle du jeton anon / authenticated)
create or replace function public.bellaia_verrou_maintenance() returns trigger language plpgsql security definer set search_path = public as $$
declare role_jeton text; m text; t record;
begin
  role_jeton := coalesce(nullif(current_setting('request.jwt.claim.role', true), ''), nullif(current_setting('request.jwt.claims', true), '')::jsonb->>'role');
  if role_jeton is null or role_jeton not in ('anon', 'authenticated') then return null; end if;
  select pole, fonction into t from public.bellaia_disponibilite_tables where table_name = tg_table_name;
  m := public.disponibilite_ecriture_refusee(t.pole, t.fonction);
  if m is not null then
    raise exception 'Bellaïa est temporairement en maintenance : cette opération n''est pas disponible pour le moment.'
      using errcode = 'P0001', detail = 'BELLAIA_MAINTENANCE:' || m, hint = 'Réessayez à la réouverture.';
  end if;
  return null;
end $$;
revoke all on function public.bellaia_verrou_maintenance() from public, anon, authenticated;

-- Correspondance initiale + pose du déclencheur sur toutes les tables publiques (sauf celles de la disponibilité)
do $$
declare t text; pole text; fn text;
begin
  for t in select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
           where n.nspname = 'public' and c.relkind in ('r','p')
             and c.relname not in ('bellaia_disponibilite','bellaia_disponibilite_journal','bellaia_disponibilite_tables') loop
    pole := case
      when t ~ '^(bsh_|bo_bsh)' then 'BSH'
      when t ~ '^(food_|catalogue_food)' then 'FOOD'
      when t ~ '^(odyssee_|bo_)' then 'ODYSSEE'
      when t ~ '^(editions_|bellaia_illustration|gscp_|livre)' then 'EDITIONS'
      when t ~ '^events_' then 'EVENTS'
      when t ~ '^vilo_' then 'VILO'
      when t ~ '^(vildor_|atelier_)' then 'VILDOR'
      when t ~ '^(mtp_|motipy_)' then 'MTP'
      else null end;
    fn := case
      when t ~ '(paiement|payment|stripe|sumup|transaction|remboursement|versement)' then 'paiements'
      when t ~ '(commande|panier|order)' then 'commandes'
      when t ~ '(reservation|rdv|rendez|billet|creneau)' then 'reservations'
      when t ~ '(message|conversation)' then 'messagerie'
      when t ~ '(preinscription|inscription|candidature)' then 'inscriptions'
      when t ~ '(jeu|jeux|partie|salon)' then 'jeux'
      when t ~ '(publication|communication)' then 'publications'
      when t ~ '(ebook|boutique_droit)' then 'livres'
      when t ~ '(club|communaute|membre)' then 'communaute'
      else null end;
    insert into public.bellaia_disponibilite_tables(table_name, pole, fonction) values (t, pole, fn) on conflict (table_name) do nothing;
    execute format('drop trigger if exists bellaia_verrou_maintenance on public.%I', t);
    execute format('create trigger bellaia_verrou_maintenance before insert or update or delete on public.%I for each statement execute function public.bellaia_verrou_maintenance()', t);
  end loop;
end $$;

commit;
