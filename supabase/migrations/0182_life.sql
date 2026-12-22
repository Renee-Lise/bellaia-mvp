-- 0182 : Bellaïa Life (vie personnelle et familiale de la fondatrice). PRÉPARÉE, NON APPLIQUÉE (autorisation requise).
-- Une table unique, privée : lecture et écriture réservées à la propriétaire, et seulement si elle est fondatrice.
-- Aucun accès anonyme ; aucune autre personne (assistante, partenaire, Elsa) ne voit ces lignes. Budget PERSONNEL :
-- aucun lien avec la comptabilité professionnelle. Idempotente. Retour arrière : rollback/0182_life_rollback.sql.
begin;
create table if not exists public.life_elements (
  id uuid primary key default gen_random_uuid(),
  proprietaire uuid not null default auth.uid() references auth.users(id) on delete cascade,
  espace text not null check (espace in ('famille', 'budget', 'courses', 'routines', 'demarches')),
  titre text not null check (char_length(btrim(titre)) between 1 and 200),
  donnees jsonb not null default '{}'::jsonb check (jsonb_typeof(donnees) = 'object' and pg_column_size(donnees) <= 32768),
  echeance date,
  statut text not null default 'actif' check (statut in ('actif', 'fait', 'archive')),
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);
create index if not exists life_elements_proprietaire_idx on public.life_elements (proprietaire, espace, statut);
alter table public.life_elements enable row level security;
alter table public.life_elements force row level security;
drop policy if exists life_elements_proprietaire on public.life_elements;
create policy life_elements_proprietaire on public.life_elements for all to authenticated
  using (proprietaire = auth.uid() and public.is_fondatrice())
  with check (proprietaire = auth.uid() and public.is_fondatrice());
revoke all on public.life_elements from public, anon;
grant select, insert, update, delete on public.life_elements to authenticated;
-- la propriétaire ne peut pas être changée après coup
create or replace function public.life_elements_garde() returns trigger language plpgsql set search_path = public as $$
begin
  if tg_op = 'UPDATE' and new.proprietaire is distinct from old.proprietaire then raise exception 'Propriétaire non modifiable'; end if;
  new.modifie_le := now(); return new;
end $$;
drop trigger if exists life_elements_garde on public.life_elements;
create trigger life_elements_garde before update on public.life_elements for each row execute function public.life_elements_garde();
commit;
