-- 0162 — Bellaïa Personal Intelligence : mémoire structurée (préparée ; base de test d'abord, production sur GO).
-- Chaque souvenir appartient à UNE personne (auth.uid()) ; personne d'autre ne peut le lire ni le modifier, pas même la fondatrice
-- pour la mémoire d'une autre personne. La nature est obligatoire : une proposition n'est jamais une décision.
-- Idempotente. Retour arrière : rollback/0162_bellaia_memoire_rollback.sql
create table if not exists public.bellaia_memoire (
  id uuid primary key default gen_random_uuid(),
  proprietaire uuid not null default auth.uid(),
  nature text not null check (nature in ('fait','preference','consigne','decision','proposition','hypothese','objectif','projet')),
  texte text not null check (char_length(btrim(texte)) between 1 and 2000),
  pole text null check (pole is null or pole ~ '^[A-Z_]{2,20}$'),
  source text not null default 'voix' check (source in ('voix','ecrit','import')),
  cree_le timestamptz not null default now(),
  modifie_le timestamptz null
);
create index if not exists bellaia_memoire_proprietaire_idx on public.bellaia_memoire (proprietaire, cree_le desc);
alter table public.bellaia_memoire enable row level security;

drop policy if exists memoire_lire on public.bellaia_memoire;
drop policy if exists memoire_creer on public.bellaia_memoire;
drop policy if exists memoire_modifier on public.bellaia_memoire;
drop policy if exists memoire_supprimer on public.bellaia_memoire;
create policy memoire_lire on public.bellaia_memoire for select to authenticated using (proprietaire = auth.uid());
create policy memoire_creer on public.bellaia_memoire for insert to authenticated with check (proprietaire = auth.uid());
create policy memoire_modifier on public.bellaia_memoire for update to authenticated using (proprietaire = auth.uid()) with check (proprietaire = auth.uid());
create policy memoire_supprimer on public.bellaia_memoire for delete to authenticated using (proprietaire = auth.uid());

create or replace function public.bellaia_memoire_horodater() returns trigger language plpgsql set search_path = public as $$
begin new.modifie_le := now(); new.proprietaire := old.proprietaire; new.cree_le := old.cree_le; return new; end $$;
drop trigger if exists bellaia_memoire_horodater on public.bellaia_memoire;
create trigger bellaia_memoire_horodater before update on public.bellaia_memoire for each row execute function public.bellaia_memoire_horodater();

revoke all on public.bellaia_memoire from anon;
grant select, insert, update, delete on public.bellaia_memoire to authenticated;
