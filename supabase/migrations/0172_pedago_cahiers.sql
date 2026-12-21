-- ═══════════════════════════════════════════════════════════════════════════════
-- 0172 — Cahiers pédagogiques (Bella'Studio Éditions › Pédagogie) : « Mon grand cahier GS-CP » et suivants.
-- PRÉPARÉE. Testée sur bellaia-test ; en production uniquement sur autorisation de la fondatrice,
-- après une sauvegarde COMPLET. Retour arrière : rollback/0172_pedago_cahiers_rollback.sql
-- Principes :
--  • AJOUTS seulement (5 tables, 1 compartiment privé) ; aucune table existante modifiée ;
--  • données PUBLIQUES (fiche, consigne, données d'exercice filtrées par liste blanche) séparées des données
--    PRIVÉES (corrigés, listes de dictée, mots révélant la réponse) : pedago_corriges n'est accessible à AUCUN rôle
--    du navigateur (ni anon, ni authenticated) ; seules les routes serveur la lisent, après contrôle du rôle ;
--  • import en brouillon invisible ; lecture par les comptes connectés seulement si la collection ET la fiche
--    sont publiées ; publication manuelle réservée à la fondatrice (vérifiée en base) ;
--  • progression : chaque compte ne voit que ses propres résultats (aucun classement, aucune donnée superflue).
-- Le dépôt est public : AUCUN contenu de cahier dans ce fichier.
-- ═══════════════════════════════════════════════════════════════════════════════
begin;

create table if not exists public.pedago_collections (
  id text primary key check (id ~ '^[a-z0-9-]{3,60}$'),
  titre text not null, version text not null, langue text not null default 'fr-FR',
  statut text not null default 'brouillon' check (statut in ('brouillon', 'publie', 'archive')),
  nb_fiches int not null default 0,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

create table if not exists public.pedago_fiches (
  id uuid primary key default gen_random_uuid(),
  collection_id text not null references public.pedago_collections(id) on delete cascade,
  id_fiche text not null check (id_fiche ~ '^[0-9]{3}$'),
  niveau text not null check (niveau in ('GS', 'GS-CP', 'CP')),
  titre text not null, domaine_editorial text, domaines text[] not null default '{}',
  competence text,                                   -- à compléter (programmes en vigueur) : jamais inventée à l'import
  ordre int not null, pdf_page int not null,
  statut text not null default 'brouillon' check (statut in ('brouillon', 'a_controler', 'a_corriger', 'valide', 'publie', 'archive')),
  version int not null default 1,
  fichier_pdf text,                                  -- chemin dans le compartiment privé pedago-cahiers
  sha256 text check (sha256 is null or sha256 ~ '^[0-9a-f]{64}$'),
  controle jsonb not null default '[]'::jsonb,       -- constats du contrôle pédagogique
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (collection_id, id_fiche), unique (collection_id, pdf_page)
);

create table if not exists public.pedago_exercices (
  id uuid primary key default gen_random_uuid(),
  fiche_id uuid not null references public.pedago_fiches(id) on delete cascade,
  numero int not null, type text not null, consigne text not null,
  mode text not null check (mode in ('interactif', 'adulte', 'observation', 'pdf')),
  donnees_publiques jsonb,
  unique (fiche_id, numero)
);

create table if not exists public.pedago_corriges (
  exercice_id uuid primary key references public.pedago_exercices(id) on delete cascade,
  corrige jsonb, donnees_adulte jsonb, regle text
);

create table if not exists public.pedago_progressions (
  id uuid primary key default gen_random_uuid(),
  profil_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  exercice_id uuid not null references public.pedago_exercices(id) on delete cascade,
  resultat jsonb,                                    -- vrai/faux par élément, jamais la réponse attendue
  etat text not null check (etat in ('en_cours', 'reussi', 'a_revoir', 'observe')),
  created_at timestamptz not null default now()
);
create index if not exists pedago_progressions_profil on public.pedago_progressions(profil_id, exercice_id);

-- Circuit éditorial : transitions permises, toutes réservées à la fondatrice (l'import serveur passe par la clé de service).
create or replace function public.pedago_fiche_circuit() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and new.statut is distinct from old.statut then
    if not (new.statut = any (case old.statut
        when 'brouillon' then array['a_controler','archive'] when 'a_controler' then array['a_corriger','valide']
        when 'a_corriger' then array['a_controler'] when 'valide' then array['publie','a_corriger']
        when 'publie' then array['archive','a_corriger'] when 'archive' then array['brouillon'] else array[]::text[] end)) then
      raise exception 'Transition non permise : % → %', old.statut, new.statut;
    end if;
    if auth.uid() is not null and not public.is_fondatrice() then raise exception 'Publication réservée à la fondatrice.'; end if;
    if new.statut = 'publie' and (new.competence is null or new.fichier_pdf is null) then
      raise exception 'Publication impossible : compétence ou fichier PDF manquant.';
    end if;
  end if;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists pedago_fiche_circuit on public.pedago_fiches;
create trigger pedago_fiche_circuit before update on public.pedago_fiches for each row execute function public.pedago_fiche_circuit();

-- Droits : rien pour anon ; lecture publiée pour les comptes connectés ; tout pour la fondatrice ; corrigés : serveur seul.
alter table public.pedago_collections enable row level security;
alter table public.pedago_fiches enable row level security;
alter table public.pedago_exercices enable row level security;
alter table public.pedago_corriges enable row level security;
alter table public.pedago_progressions enable row level security;
revoke all on public.pedago_collections, public.pedago_fiches, public.pedago_exercices, public.pedago_corriges, public.pedago_progressions from anon;
revoke all on public.pedago_corriges from authenticated;
grant select, insert, update, delete on public.pedago_collections, public.pedago_fiches, public.pedago_exercices to authenticated;
grant select, insert on public.pedago_progressions to authenticated;

drop policy if exists pedago_collections_lecture on public.pedago_collections;
create policy pedago_collections_lecture on public.pedago_collections for select to authenticated using (statut = 'publie' or public.is_fondatrice());
drop policy if exists pedago_collections_fondatrice on public.pedago_collections;
create policy pedago_collections_fondatrice on public.pedago_collections for all to authenticated using (public.is_fondatrice()) with check (public.is_fondatrice());

drop policy if exists pedago_fiches_lecture on public.pedago_fiches;
create policy pedago_fiches_lecture on public.pedago_fiches for select to authenticated using (
  public.is_fondatrice() or (statut = 'publie' and exists (select 1 from public.pedago_collections c where c.id = collection_id and c.statut = 'publie')));
drop policy if exists pedago_fiches_fondatrice on public.pedago_fiches;
create policy pedago_fiches_fondatrice on public.pedago_fiches for all to authenticated using (public.is_fondatrice()) with check (public.is_fondatrice());

drop policy if exists pedago_exercices_lecture on public.pedago_exercices;
create policy pedago_exercices_lecture on public.pedago_exercices for select to authenticated using (
  exists (select 1 from public.pedago_fiches f where f.id = fiche_id));   -- hérite de la visibilité de la fiche (RLS appliquée)
drop policy if exists pedago_exercices_fondatrice on public.pedago_exercices;
create policy pedago_exercices_fondatrice on public.pedago_exercices for all to authenticated using (public.is_fondatrice()) with check (public.is_fondatrice());

drop policy if exists pedago_progressions_soi on public.pedago_progressions;
create policy pedago_progressions_soi on public.pedago_progressions for select to authenticated using (profil_id = auth.uid());
drop policy if exists pedago_progressions_ajout on public.pedago_progressions;
create policy pedago_progressions_ajout on public.pedago_progressions for insert to authenticated with check (profil_id = auth.uid());
-- pedago_corriges : RLS active, AUCUNE règle, aucun droit pour anon/authenticated → inaccessible depuis le navigateur.

-- Compartiment PRIVÉ des fichiers (PDF complets, fiches A4, corrigés) : fondatrice seule ; les autres reçoivent
-- un lien signé de courte durée émis par le serveur, après contrôle de publication et du rôle.
insert into storage.buckets (id, name, public) values ('pedago-cahiers', 'pedago-cahiers', false) on conflict (id) do update set public = false;
drop policy if exists pedago_cahiers_fondatrice on storage.objects;
create policy pedago_cahiers_fondatrice on storage.objects for all to authenticated
  using (bucket_id = 'pedago-cahiers' and public.is_fondatrice()) with check (bucket_id = 'pedago-cahiers' and public.is_fondatrice());

-- Interrupteur de maintenance (0178) : les nouvelles tables reçoivent le verrou et leur correspondance, si 0178 est présente.
do $VERROU$
declare r record;
begin
  if to_regprocedure('public.bellaia_verrou_maintenance()') is null then return; end if;
  for r in select * from (values ('pedago_collections', null, null), ('pedago_fiches', null, null), ('pedago_exercices', null, null), ('pedago_corriges', null, null), ('pedago_progressions', null, null)) as x(t, pole, fonction) loop
    insert into public.bellaia_disponibilite_tables(table_name, pole, fonction) values (r.t, r.pole, r.fonction) on conflict (table_name) do nothing;
    execute format('drop trigger if exists bellaia_verrou_maintenance on public.%I', r.t);
    execute format('create trigger bellaia_verrou_maintenance before insert or update or delete on public.%I for each statement execute function public.bellaia_verrou_maintenance()', r.t);
  end loop;
end $VERROU$;

commit;
