-- 0175 — Notifications V2 et registre des consentements (15/12/2026).
-- PRÉPARÉE, NON APPLIQUÉE EN PRODUCTION (autorisation spécifique de la fondatrice requise ; sauvegarde COMPLET avant/après).
-- Uniquement des AJOUTS : aucune colonne ni ligne supprimée ; la règle d'accès existante (« user gère ses notifs ») est conservée.
--
-- 1. Notifications : cycle de vie distinct « créée → envoyée → reçue → lue → traitée » (+ « échec »), priorité, pôle, canal,
--    rappel, horodatage de chaque étape, lien vers la source. La colonne historique `lu` reste synchronisée (compatibilité :
--    l'application actuelle qui écrit `lu = true` fait passer la notification à « lue »). Une étape ne recule jamais.
--    Données existantes (lecture du 15/12) : 3 notifications, toutes lues → état « lue », date de lecture INCONNUE (laissée vide,
--    jamais inventée).
-- 2. Préférences individuelles : canaux, pôles coupés, plage de silence, lecture vocale. Chacun ne voit et ne modifie que les siennes.
-- 3. Registre des consentements : par finalité ET par canal, version du texte présenté, source ; JOURNAL EN AJOUT SEUL
--    (un retrait = une nouvelle ligne « refusé » ; aucune modification ni suppression par l'application). Absence de ligne =
--    pas de consentement (cases décochées par défaut). Fonction de contrôle `bellaia_consentement_actif`.
-- Retour arrière : rollback/0175_notifications_v2_consentements_rollback.sql
begin;

-- ── 1. Notifications V2 ──
alter table public.bellaia_notifications
  add column if not exists etat text not null default 'creee',
  add column if not exists priorite text not null default 'normale',
  add column if not exists pole text,
  add column if not exists canal text not null default 'interne',
  add column if not exists envoyee_le timestamptz,
  add column if not exists recue_le timestamptz,
  add column if not exists lue_le timestamptz,
  add column if not exists traitee_le timestamptz,
  add column if not exists traitee_par uuid,
  add column if not exists rappel_le timestamptz,
  add column if not exists source_table text,
  add column if not exists source_id text;

do $$ begin
  alter table public.bellaia_notifications add constraint bellaia_notifications_etat_chk check (etat in ('creee','envoyee','recue','lue','traitee','echec'));
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.bellaia_notifications add constraint bellaia_notifications_priorite_chk check (priorite in ('urgente','importante','normale'));
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.bellaia_notifications add constraint bellaia_notifications_canal_chk check (canal in ('interne','push','email','sms','whatsapp','voix'));
exception when duplicate_object then null; end $$;

-- Reprise des lignes existantes : lues → « lue » (date de lecture inconnue, laissée vide)
update public.bellaia_notifications set etat = 'lue' where lu is true and etat = 'creee';

create or replace function public.bellaia_notifications_cycle()
returns trigger language plpgsql set search_path to 'public' as $$
declare rang_ancien int; rang_nouveau int;
  rangs constant jsonb := '{"creee":0,"envoyee":1,"echec":1,"recue":2,"lue":3,"traitee":4}';
begin
  -- Compatibilité : l'ancienne écriture `lu = true` vaut « lue »
  if tg_op = 'UPDATE' and new.lu is true and old.lu is distinct from true and new.etat = old.etat and old.etat in ('creee','envoyee','recue') then
    new.etat := 'lue';
  end if;
  if tg_op = 'UPDATE' then
    rang_ancien := (rangs->>old.etat)::int; rang_nouveau := (rangs->>new.etat)::int;
    if rang_nouveau < rang_ancien then
      raise exception 'Notification : passage de « % » à « % » refusé (une étape ne recule jamais).', old.etat, new.etat;
    end if;
    if new.etat = 'traitee' and old.etat <> 'traitee' then new.traitee_le := coalesce(new.traitee_le, now()); new.traitee_par := coalesce(new.traitee_par, auth.uid()); end if;
    if new.etat in ('lue','traitee') and old.etat not in ('lue','traitee') then new.lue_le := coalesce(new.lue_le, now()); end if;
    if new.etat = 'envoyee' and old.etat = 'creee' then new.envoyee_le := coalesce(new.envoyee_le, now()); end if;
    if new.etat = 'recue' and old.etat in ('creee','envoyee') then new.recue_le := coalesce(new.recue_le, now()); end if;
  end if;
  new.lu := new.etat in ('lue','traitee');
  return new;
end $$;
drop trigger if exists bellaia_notifications_cycle on public.bellaia_notifications;
create trigger bellaia_notifications_cycle before insert or update on public.bellaia_notifications
  for each row execute function public.bellaia_notifications_cycle();

create index if not exists bellaia_notifications_a_traiter on public.bellaia_notifications (user_id, etat, priorite) where etat not in ('traitee');

-- ── 2. Préférences individuelles ──
create table if not exists public.bellaia_notifications_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  canaux jsonb not null default '{"interne": true, "push": false, "email": false, "sms": false, "whatsapp": false, "voix": false}',
  poles_coupes text[] not null default '{}',
  silence_debut time,
  silence_fin time,
  lecture_vocale boolean not null default false,
  modifie_le timestamptz not null default now()
);
alter table public.bellaia_notifications_preferences enable row level security;
drop policy if exists "preferences : chacun les siennes" on public.bellaia_notifications_preferences;
create policy "preferences : chacun les siennes" on public.bellaia_notifications_preferences
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke all on public.bellaia_notifications_preferences from anon;

-- ── 3. Registre des consentements (journal en ajout seul) ──
create table if not exists public.bellaia_consentements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  finalite text not null check (finalite in ('notifications_service','informations_commerciales','newsletter','partage_partenaires','publication_photos','mesure_audience')),
  canal text not null check (canal in ('interne','push','email','sms','whatsapp','courrier','aucun')),
  accorde boolean not null,
  version_texte text not null check (length(trim(version_texte)) > 0),
  source text not null default 'application' check (source in ('application','formulaire','oral_confirme_ecrit','import')),
  cree_le timestamptz not null default clock_timestamp()   -- heure réelle de chaque ligne (ordre sûr même dans une transaction)
);
create index if not exists bellaia_consentements_courant on public.bellaia_consentements (user_id, finalite, canal, cree_le desc);
alter table public.bellaia_consentements enable row level security;
drop policy if exists "consentements : lire les siens" on public.bellaia_consentements;
create policy "consentements : lire les siens" on public.bellaia_consentements
  for select to authenticated using (user_id = auth.uid() or public.is_fondatrice());
drop policy if exists "consentements : enregistrer les siens" on public.bellaia_consentements;
create policy "consentements : enregistrer les siens" on public.bellaia_consentements
  for insert to authenticated with check (user_id = auth.uid());
-- Aucune règle UPDATE/DELETE : le journal ne se réécrit pas depuis l'application.
revoke all on public.bellaia_consentements from anon;
revoke update, delete on public.bellaia_consentements from authenticated;

-- Consentement en vigueur : la dernière ligne pour (personne, finalité, canal) ; aucune ligne = non.
create or replace function public.bellaia_consentement_actif(p_user uuid, p_finalite text, p_canal text)
returns boolean language sql stable security definer set search_path to 'public' as $$
  select coalesce((select c.accorde from public.bellaia_consentements c
    where c.user_id = p_user and c.finalite = p_finalite and c.canal = p_canal
    order by c.cree_le desc, c.id desc limit 1), false)
  where p_user = auth.uid() or public.is_fondatrice() or auth.uid() is null;
$$;
revoke all on function public.bellaia_consentement_actif(uuid, text, text) from public, anon;
grant execute on function public.bellaia_consentement_actif(uuid, text, text) to authenticated;


-- Nature (GO du 15/12/2026) : notification de SERVICE (par défaut, y compris toutes les notifications existantes)
-- ou communication COMMERCIALE. Une communication commerciale exige un consentement en vigueur pour la finalité
-- « informations_commerciales » et le MÊME canal, vérifié à la création ET au moment de l'envoi (retrait immédiat).
alter table public.bellaia_notifications add column if not exists nature text not null default 'service';
do $$ begin
  alter table public.bellaia_notifications add constraint bellaia_notifications_nature_chk check (nature in ('service','commerciale'));
exception when duplicate_object then null; end $$;

create or replace function public.bellaia_notifications_garde_commerciale()
returns trigger language plpgsql security definer set search_path to 'public' as $$
declare verifier boolean := false; accorde boolean;
begin
  if new.nature = 'commerciale' then
    if tg_op = 'INSERT' then verifier := true;
    elsif old.nature is distinct from 'commerciale' or new.canal is distinct from old.canal or (new.etat = 'envoyee' and old.etat is distinct from 'envoyee') then verifier := true;
    end if;
  end if;
  if verifier then
    select c.accorde into accorde from public.bellaia_consentements c
      where c.user_id = new.user_id and c.finalite = 'informations_commerciales' and c.canal = new.canal
      order by c.cree_le desc, c.id desc limit 1;
    if not coalesce(accorde, false) then
      raise exception 'Communication commerciale refusée : aucun consentement en vigueur pour le canal « % ».', new.canal;
    end if;
  end if;
  return new;
end $$;
revoke all on function public.bellaia_notifications_garde_commerciale() from public, anon, authenticated;
drop trigger if exists bellaia_notifications_garde_commerciale on public.bellaia_notifications;
create trigger bellaia_notifications_garde_commerciale before insert or update on public.bellaia_notifications
  for each row execute function public.bellaia_notifications_garde_commerciale();

commit;
