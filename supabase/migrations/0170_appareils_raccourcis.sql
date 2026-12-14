-- 0170 — Appareils associés aux Raccourcis iOS / Siri (14/12/2026). Lot L6 (GO recette limitée de la fondatrice).
-- Un appareil = un jeton aléatoire montré UNE fois à la fondatrice ; seule son empreinte SHA-256 est stockée.
-- Portées en lecture seule, expiration (90 jours max), révocation, limitation du débit ; aucune portée « détail » (v3, 14/12). Aucune politique d'accès pour anon/authenticated :
-- les routes serveur (/api/assistant/appareils et /api/assistant/raccourci) contrôlent d'abord l'identité de la
-- fondatrice ou l'empreinte, puis lisent avec la clé de service ; la table n'est jamais exposée au navigateur.
begin;
create table if not exists public.bellaia_appareils (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  libelle text not null check (char_length(libelle) between 1 and 60),
  jeton_empreinte text not null unique check (jeton_empreinte ~ '^[0-9a-f]{64}$'),
  portees text[] not null default array['brief'] check (portees <@ array['brief','notifications','actions','commandes','devis','rendez_vous','missions']::text[] and cardinality(portees) >= 1),
  cree_le timestamptz not null default now(),
  expire_le timestamptz not null check (expire_le <= cree_le + interval '90 days'),
  revoque_le timestamptz,
  dernier_usage timestamptz,
  nb_usages int not null default 0,
  -- Limitation du débit (15/12/2026) : fenêtre glissante simple, 30 lectures par tranche de 10 minutes et par appareil.
  fenetre_debut timestamptz,
  fenetre_nb int not null default 0
);
-- Le jeton est enregistré dans le raccourci de l'iPhone : il prouve la possession de l'appareil, pas l'identité.
-- La lecture par raccourci est donc toujours discrète (nombres et pôles) ; les détails exigent la connexion à Bellaïa.
create index if not exists bellaia_appareils_user on public.bellaia_appareils(user_id);
alter table public.bellaia_appareils enable row level security;
revoke all on public.bellaia_appareils from anon, authenticated;
comment on table public.bellaia_appareils is 'Raccourcis iOS : empreintes de jetons d''appareil (jamais le jeton), portées en lecture, révocables. Accès serveur uniquement.';
commit;
