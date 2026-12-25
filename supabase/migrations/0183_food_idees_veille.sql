-- 0183 : Atelier culinaire — idées à développer et veille commerciale. PRÉPARÉE, NON APPLIQUÉE (GO distinct requis).
-- Deux tables privées, séparées des recettes (food_recettes) et des tarifs : lecture et écriture réservées à la fondatrice.
--  • food_idees : idées SANS formule (génoises, briochettes, salades de fruits, menus…). Une idée ne devient une fiche
--    qu'à la création explicite d'un brouillon food_recettes (lien recette_id) ; aucune formule stockée ici.
--  • food_veille : prix et intitulés de tiers. Jamais un tarif Bella'Studio : aucun lien vers les tarifs ou le catalogue,
--    devise d'origine conservée telle quelle (aucune conversion automatique), jamais publiable.
-- Aucun accès anonyme, aucun accès partenaire (Elsa) ni assistante. Idempotente. Retour arrière : rollback/0183_food_idees_veille_rollback.sql.
begin;
create table if not exists public.food_idees (
  ref text primary key check (char_length(ref) between 1 and 40),
  lot text not null,
  titre text not null check (char_length(btrim(titre)) between 1 and 200),
  famille text not null default 'autre' check (famille in ('genoise','briochette','salade_fruits','menu_evenementiel','boisson','autre')),
  categorie text,
  poles text[] not null default '{}' check (poles <@ array['bellafood','vildor','bellaevents']::text[]),
  composants_cites text[] not null default '{}',
  sources text[] not null default '{}',
  note text,
  eligibilite text not null default 'a_etudier' check (eligibilite in ('a_etudier','a_verifier','non_eligible')),
  motifs text[] not null default '{}',
  etat text not null default 'a_developper' check (etat in ('a_developper','fiche_creee','ecartee')),
  recette_id uuid references public.food_recettes(id) on delete set null,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);
create table if not exists public.food_veille (
  ref text primary key check (char_length(ref) between 1 and 40),
  lot text not null,
  titre text not null check (char_length(btrim(titre)) between 1 and 200),
  famille text not null default 'autre' check (famille in ('genoise','briochette','salade_fruits','menu_evenementiel','boisson','autre')),
  categorie text,
  poles text[] not null default '{}' check (poles <@ array['bellafood','vildor','bellaevents']::text[]),
  prix_eur numeric check (prix_eur is null or prix_eur >= 0),          -- seulement si la source l'exprime en euros
  prix_source numeric check (prix_source is null or prix_source >= 0), -- montant d'origine (ex. « frs »)
  unite_source text, devise_iso text,
  conditionnement text, date_tarif date, historique boolean not null default false, forfait boolean not null default false,
  source text,
  eligibilite text not null default 'a_etudier' check (eligibilite in ('a_etudier','a_verifier','non_eligible')),
  motifs text[] not null default '{}',
  publication_autorisee boolean not null default false check (publication_autorisee = false),
  cree_le timestamptz not null default now()
);
create index if not exists food_idees_famille_idx on public.food_idees (famille, etat);
create index if not exists food_veille_famille_idx on public.food_veille (famille, lot);
alter table public.food_idees enable row level security;  alter table public.food_idees force row level security;
alter table public.food_veille enable row level security; alter table public.food_veille force row level security;
drop policy if exists food_idees_fondatrice on public.food_idees;
create policy food_idees_fondatrice on public.food_idees for all to authenticated using (public.is_fondatrice()) with check (public.is_fondatrice());
drop policy if exists food_veille_fondatrice on public.food_veille;
create policy food_veille_fondatrice on public.food_veille for all to authenticated using (public.is_fondatrice()) with check (public.is_fondatrice());
revoke all on public.food_idees, public.food_veille from public, anon;
grant select, insert, update, delete on public.food_idees, public.food_veille to authenticated;
create or replace function public.food_idees_garde() returns trigger language plpgsql set search_path = public as $$
begin new.modifie_le := now(); return new; end $$;
drop trigger if exists food_idees_garde on public.food_idees;
create trigger food_idees_garde before update on public.food_idees for each row execute function public.food_idees_garde();
commit;
