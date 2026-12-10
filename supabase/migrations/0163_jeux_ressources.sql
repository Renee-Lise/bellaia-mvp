-- 0163 — Bellaïa Play : jeux récupérés hébergés de façon PRIVÉE (Ti-Code Guyane V3, L'Odyssée guyanaise V7).
-- Le code des jeux contient des textes et illustrations non encore validés pour publication : il n'est pas mis dans le
-- dépôt public. Il est chargé dans cette table par le dépôt privé de sauvegarde (rôle de service) ; lecture réservée à la
-- fondatrice tant qu'elle n'a pas décidé d'une ouverture (jeunesse : jamais de données personnelles ; adultes : BSH).
-- Idempotente. Retour arrière : rollback/0163_jeux_ressources_rollback.sql
create table if not exists public.jeux_ressources (
  id text primary key check (id ~ '^[a-z0-9_]{3,40}$'),
  nom text not null,
  version text not null,
  public text not null check (public in ('jeunesse','adulte')),
  contenu text not null,
  empreinte text not null check (empreinte ~ '^[0-9a-f]{64}$'),
  taille integer not null check (taille > 0),
  source text null,
  cree_le timestamptz not null default now()
);
alter table public.jeux_ressources enable row level security;
drop policy if exists jeux_ressources_lire on public.jeux_ressources;
create policy jeux_ressources_lire on public.jeux_ressources for select to authenticated using (public.is_fondatrice());
revoke all on public.jeux_ressources from anon, authenticated;
grant select on public.jeux_ressources to authenticated;
