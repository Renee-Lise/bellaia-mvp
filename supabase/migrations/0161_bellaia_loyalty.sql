-- ═══════════════════════════════════════════════════════════
-- 0161_bellaia_loyalty.sql — Bellaïa Loyalty (« Le privilège d'être fidèle »)
-- STATUT : PRÉPARÉE — NON APPLIQUÉE (testée sur base jetable ; bellaia-test puis production sur accord de la fondatrice)
-- Additive et réversible (rollback/0161_bellaia_loyalty_rollback.sql). Ne modifie aucune table existante ; réutilise
-- is_fondatrice(), a_permission(), profiles. Règles métier : src/lib/loyalty/fidelite.ts (testées).
-- Sécurité :
--  • programmes en brouillon ; validation et activation par la fondatrice seule (déclencheur) ;
--  • gestion par entreprise/pôle : fondatrice ou permission « fidelite.gerer » sur le pôle (univers) ;
--  • une seule carte par cliente et par programme (pas de doublon) ; QR individuel = empreinte d'un jeton opaque ;
--  • journal en ajout seul (aucune modification ni suppression, même par la fondatrice : corrections par mouvement) ;
--  • idempotence : un mouvement par (programme, type, référence) — webhook + caisse = un seul gain ;
--  • une cliente ne voit que ses cartes et ses mouvements ; aucun accès anonyme ;
--  • consentements par cliente, entreprise et canal.
-- ═══════════════════════════════════════════════════════════

create table if not exists public.fidelite_programmes (
  id uuid primary key default gen_random_uuid(),
  entreprise text not null, pole text not null, nom text not null,
  type text not null check (type in ('tampons', 'points', 'niveaux', 'avantages', 'abonnement')),
  statut text not null default 'brouillon' check (statut in ('brouillon', 'valide', 'actif', 'suspendu', 'archive')),
  public text not null default 'tout_public' check (public in ('adulte', 'tout_public', 'jeunesse_parents')),
  regles jsonb not null default '{}'::jsonb,       -- points par euro, tampons requis, catégories éligibles, niveaux, bienvenue…
  apparence jsonb not null default '{}'::jsonb,    -- logo, couleurs, typographie, arrière-plan
  conditions text,
  valide_par uuid, valide_le timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

create or replace function public.fidelite_garde_programme() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.statut in ('valide', 'actif') and (tg_op = 'INSERT' or old.statut is distinct from new.statut) then
    if not public.is_fondatrice() then raise exception 'Validation et activation réservées à la fondatrice'; end if;
    new.valide_par := auth.uid(); new.valide_le := now();
  end if;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists fidelite_garde_programme on public.fidelite_programmes;
create trigger fidelite_garde_programme before insert or update on public.fidelite_programmes for each row execute function public.fidelite_garde_programme();

create table if not exists public.fidelite_cartes (
  id uuid primary key default gen_random_uuid(),
  programme_id uuid not null references public.fidelite_programmes(id),
  client_id uuid not null,
  jeton_empreinte text not null unique check (jeton_empreinte ~ '^[0-9a-f]{64}$'),   -- sha256 du jeton du QR individuel
  statut text not null default 'active' check (statut in ('active', 'revoquee')),
  inscrite_par text not null default 'cliente' check (inscrite_par in ('cliente', 'qr', 'lien', 'site', 'caisse', 'invitation')),
  created_at timestamptz not null default now()
);
create unique index if not exists fidelite_cartes_une_par_cliente on public.fidelite_cartes (programme_id, client_id) where statut = 'active';

create table if not exists public.fidelite_mouvements (
  id uuid primary key default gen_random_uuid(),
  carte_id uuid not null references public.fidelite_cartes(id),
  programme_id uuid not null references public.fidelite_programmes(id),
  type text not null check (type in ('bienvenue', 'gain', 'annulation', 'utilisation', 'ajustement', 'expiration', 'parrainage')),
  valeur int not null,
  reference text not null,                      -- référence du paiement, de l'inscription, du parrainage…
  source text not null default 'manuel' check (source in ('caisse', 'webhook', 'manuel', 'automatisation', 'inscription')),
  motif text, auteur uuid default auth.uid(),
  created_at timestamptz not null default now(),
  unique (programme_id, type, reference),
  check ((type in ('bienvenue', 'gain', 'parrainage') and valeur > 0) or (type in ('annulation', 'utilisation', 'expiration') and valeur < 0) or (type = 'ajustement' and valeur <> 0 and length(coalesce(motif, '')) >= 5))
);

create or replace function public.fidelite_journal_immuable() returns trigger
language plpgsql as $$ begin raise exception 'Journal de fidélité : ajout seul (corriger par un nouveau mouvement)'; end $$;
drop trigger if exists fidelite_journal_immuable on public.fidelite_mouvements;
create trigger fidelite_journal_immuable before update or delete on public.fidelite_mouvements for each row execute function public.fidelite_journal_immuable();

create table if not exists public.fidelite_scans (
  id uuid primary key default gen_random_uuid(),
  carte_id uuid not null references public.fidelite_cartes(id),
  operateur uuid not null default auth.uid(),
  transaction_reference text,
  created_at timestamptz not null default now()
);

create table if not exists public.fidelite_consentements (
  client_id uuid not null, entreprise text not null,
  canal text not null check (canal in ('notification', 'email', 'sms')),
  accorde boolean not null, le timestamptz not null default now(),
  primary key (client_id, entreprise, canal)
);

create or replace function public.fidelite_gestion(p_pole text) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_fondatrice() or public.a_permission('fidelite.gerer', p_pole);
$$;

alter table public.fidelite_programmes enable row level security;
alter table public.fidelite_cartes enable row level security;
alter table public.fidelite_mouvements enable row level security;
alter table public.fidelite_scans enable row level security;
alter table public.fidelite_consentements enable row level security;

drop policy if exists fidelite_programmes_gestion on public.fidelite_programmes;
create policy fidelite_programmes_gestion on public.fidelite_programmes for all to authenticated using (public.fidelite_gestion(pole)) with check (public.fidelite_gestion(pole));
drop policy if exists fidelite_programmes_actifs on public.fidelite_programmes;
create policy fidelite_programmes_actifs on public.fidelite_programmes for select to authenticated using (statut = 'actif' and public <> 'adulte');

drop policy if exists fidelite_cartes_gestion on public.fidelite_cartes;
create policy fidelite_cartes_gestion on public.fidelite_cartes for all to authenticated
  using (exists (select 1 from public.fidelite_programmes p where p.id = programme_id and public.fidelite_gestion(p.pole)))
  with check (exists (select 1 from public.fidelite_programmes p where p.id = programme_id and public.fidelite_gestion(p.pole)));
drop policy if exists fidelite_cartes_moi on public.fidelite_cartes;
create policy fidelite_cartes_moi on public.fidelite_cartes for select to authenticated using (client_id = auth.uid());

-- Mouvements : lecture et AJOUT par la gestion ; la cliente lit les siens ; aucune politique UPDATE/DELETE.
drop policy if exists fidelite_mouvements_lecture_gestion on public.fidelite_mouvements;
create policy fidelite_mouvements_lecture_gestion on public.fidelite_mouvements for select to authenticated
  using (exists (select 1 from public.fidelite_programmes p where p.id = programme_id and public.fidelite_gestion(p.pole)));
drop policy if exists fidelite_mouvements_ajout_gestion on public.fidelite_mouvements;
create policy fidelite_mouvements_ajout_gestion on public.fidelite_mouvements for insert to authenticated
  with check (auteur = auth.uid() and exists (select 1 from public.fidelite_programmes p where p.id = programme_id and p.statut = 'actif' and public.fidelite_gestion(p.pole))
    and exists (select 1 from public.fidelite_cartes c where c.id = fidelite_mouvements.carte_id and c.programme_id = fidelite_mouvements.programme_id and c.statut = 'active')
    and (type <> 'ajustement' or public.is_fondatrice() or public.a_permission('fidelite.ajuster', (select pole from public.fidelite_programmes where id = programme_id))));
drop policy if exists fidelite_mouvements_moi on public.fidelite_mouvements;
create policy fidelite_mouvements_moi on public.fidelite_mouvements for select to authenticated
  using (exists (select 1 from public.fidelite_cartes c where c.id = carte_id and c.client_id = auth.uid()));

drop policy if exists fidelite_scans_gestion on public.fidelite_scans;
create policy fidelite_scans_gestion on public.fidelite_scans for all to authenticated
  using (exists (select 1 from public.fidelite_cartes c join public.fidelite_programmes p on p.id = c.programme_id where c.id = carte_id and public.fidelite_gestion(p.pole)))
  with check (operateur = auth.uid() and exists (select 1 from public.fidelite_cartes c join public.fidelite_programmes p on p.id = c.programme_id where c.id = carte_id and public.fidelite_gestion(p.pole)));

drop policy if exists fidelite_consentements_moi on public.fidelite_consentements;
create policy fidelite_consentements_moi on public.fidelite_consentements for all to authenticated using (client_id = auth.uid()) with check (client_id = auth.uid());
drop policy if exists fidelite_consentements_lecture_fondatrice on public.fidelite_consentements;
create policy fidelite_consentements_lecture_fondatrice on public.fidelite_consentements for select to authenticated using (public.is_fondatrice());

-- Scanner : retrouve une carte par l'empreinte de son jeton, réservé à la gestion du pôle ; ne renvoie aucune donnée personnelle.
create or replace function public.fidelite_carte_par_jeton(p_empreinte text)
returns table (carte_id uuid, programme_id uuid, programme text, statut text, solde bigint)
language sql stable security definer set search_path = public as $$
  select c.id, p.id, p.nom, c.statut, coalesce((select sum(m.valeur) from public.fidelite_mouvements m where m.carte_id = c.id), 0)
    from public.fidelite_cartes c join public.fidelite_programmes p on p.id = c.programme_id
   where c.jeton_empreinte = p_empreinte and public.fidelite_gestion(p.pole);
$$;

revoke all on public.fidelite_programmes, public.fidelite_cartes, public.fidelite_mouvements, public.fidelite_scans, public.fidelite_consentements from anon;
revoke all on function public.fidelite_carte_par_jeton(text), public.fidelite_gestion(text) from public, anon;
grant execute on function public.fidelite_carte_par_jeton(text), public.fidelite_gestion(text) to authenticated;
