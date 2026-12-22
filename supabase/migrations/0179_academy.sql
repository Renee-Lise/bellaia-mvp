-- ═══════════════════════════════════════════════════════════════════════════════
-- 0179 — Bellaïa Academy : formations, leçons, supports privés, quiz, évaluations, compétences,
--        planning et actions professionnelles issues des apprentissages.
-- PRÉPARÉE, NON APPLIQUÉE (GO du 22/12 : préparer et tester, sans application en production).
-- Retour arrière : rollback/0179_academy_rollback.sql
-- Principes :
--  • AJOUTS seulement (11 tables, 1 compartiment privé) ; aucune table existante modifiée ;
--  • catalogue (programmes, leçons, supports, quiz, compétences) réservé à la fondatrice tant qu'il n'est pas ouvert ;
--  • RÉPONSES des quiz : table sans aucune règle navigateur (serveur seul) → jamais visibles avant soumission ;
--  • ESPACE CONFIDENTIEL DE LA FONDATRICE (GO du 22/12) : formations, évaluations, compétences, planning et actions
--    sont réservés à la fondatrice (aucun autre compte, même authentifié, ne lit ni n'écrit) ;
--    les tentatives ne sont jamais modifiées ni effacées (historique de preuve) ; aucune fausse validation :
--    une évaluation reste « brouillon » tant que la fondatrice ne l'a pas validée ;
--  • aucun contenu de cours dans ce dépôt public : les supports restent dans le compartiment privé.
-- ═══════════════════════════════════════════════════════════════════════════════
begin;

create table if not exists public.academy_programmes (
  id text primary key check (id ~ '^[a-z0-9-]{3,60}$'),
  titre text not null check (length(titre) between 2 and 200),
  source_ref text,                                   -- référence privée (bibliothèque, Drive) : jamais le contenu
  statut_source text not null default 'declare' check (statut_source in ('declare', 'support_manquant', 'verifie')),
  statut text not null default 'brouillon' check (statut in ('brouillon', 'ouvert', 'archive')),
  created_at timestamptz not null default now()
);
create table if not exists public.academy_lecons (
  id uuid primary key default gen_random_uuid(),
  programme_id text not null references public.academy_programmes(id) on delete cascade,
  code text not null check (code ~ '^[A-Za-z0-9-]{1,30}$'),
  titre text not null check (length(titre) between 2 and 200),
  ordre int not null default 1,
  pages_source text,                                 -- ex. « manuel p. 2-3 » (repère, pas de contenu)
  duree_min int check (duree_min is null or duree_min between 1 and 600),
  unique (programme_id, code)
);
create table if not exists public.academy_supports (
  id uuid primary key default gen_random_uuid(),
  lecon_id uuid references public.academy_lecons(id) on delete cascade,
  programme_id text references public.academy_programmes(id) on delete cascade,
  titre text not null, type text not null default 'pdf' check (type in ('pdf', 'audio', 'video', 'image', 'lien', 'texte')),
  chemin text,                                       -- chemin dans le compartiment privé academy-supports
  sha256 text check (sha256 is null or sha256 ~ '^[0-9a-f]{64}$'),
  check (lecon_id is not null or programme_id is not null)
);
create table if not exists public.academy_competences (
  id uuid primary key default gen_random_uuid(),
  programme_id text not null references public.academy_programmes(id) on delete cascade,
  code text not null, libelle text not null,
  unique (programme_id, code)
);
create table if not exists public.academy_lecon_competences (
  lecon_id uuid not null references public.academy_lecons(id) on delete cascade,
  competence_id uuid not null references public.academy_competences(id) on delete cascade,
  primary key (lecon_id, competence_id)
);
create table if not exists public.academy_quiz (
  id uuid primary key default gen_random_uuid(),
  lecon_id uuid not null references public.academy_lecons(id) on delete cascade,
  numero int not null, question text not null, choix jsonb,     -- choix proposés : jamais la réponse
  unique (lecon_id, numero)
);
create table if not exists public.academy_quiz_reponses (
  quiz_id uuid primary key references public.academy_quiz(id) on delete cascade,
  reponse jsonb not null, explication text
);
create table if not exists public.academy_tentatives (
  id uuid primary key default gen_random_uuid(),
  profil_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  quiz_id uuid not null references public.academy_quiz(id) on delete cascade,
  reponse jsonb, correcte boolean,                   -- « correcte » est fixée par le serveur après soumission
  created_at timestamptz not null default now()
);
create index if not exists academy_tentatives_profil on public.academy_tentatives(profil_id, quiz_id);
create table if not exists public.academy_evaluations (
  id uuid primary key default gen_random_uuid(),
  profil_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  lecon_id uuid not null references public.academy_lecons(id) on delete cascade,
  nature text not null check (nature in ('quiz', 'pratique', 'projet')),
  score numeric check (score is null or score >= 0), sur numeric check (sur is null or sur > 0),
  preuve text check (preuve is null or length(preuve) <= 2000),
  statut text not null default 'brouillon' check (statut in ('brouillon', 'soumise', 'validee', 'a_reprendre')),
  created_at timestamptz not null default now(),
  check (score is null or sur is null or score <= sur)
);
create table if not exists public.academy_planning (
  id uuid primary key default gen_random_uuid(),
  profil_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  lecon_id uuid references public.academy_lecons(id) on delete set null,
  titre text not null, prevu_le date not null, duree_min int not null default 20 check (duree_min between 5 and 240),
  fait boolean not null default false,
  created_at timestamptz not null default now()
);
create table if not exists public.academy_actions (
  id uuid primary key default gen_random_uuid(),
  profil_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  lecon_id uuid references public.academy_lecons(id) on delete set null,
  titre text not null check (length(titre) between 3 and 200),
  pole text, echeance date,
  statut text not null default 'proposee' check (statut in ('proposee', 'en_cours', 'faite', 'abandonnee')),
  created_at timestamptz not null default now()
);

-- Une évaluation ne passe à « validée » que par la fondatrice (aucune auto-validation).
create or replace function public.academy_evaluation_controle() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.statut = 'validee' and (tg_op = 'INSERT' or old.statut is distinct from 'validee')
     and auth.uid() is not null and not public.is_fondatrice() then
    raise exception 'Validation réservée à la fondatrice.';
  end if;
  return new;
end $$;
drop trigger if exists academy_evaluation_controle on public.academy_evaluations;
create trigger academy_evaluation_controle before insert or update on public.academy_evaluations for each row execute function public.academy_evaluation_controle();

-- Droits
do $$ declare t text; begin
  foreach t in array array['academy_programmes','academy_lecons','academy_supports','academy_competences','academy_lecon_competences','academy_quiz','academy_quiz_reponses','academy_tentatives','academy_evaluations','academy_planning','academy_actions'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon', t);
  end loop;
  -- Catalogue : fondatrice seule (lecture et écriture) tant que le programme n'est pas ouvert.
  foreach t in array array['academy_programmes','academy_lecons','academy_supports','academy_competences','academy_lecon_competences','academy_quiz'] loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('drop policy if exists %I on public.%I', t || '_fondatrice', t);
    execute format('create policy %I on public.%I for all to authenticated using (public.is_fondatrice()) with check (public.is_fondatrice())', t || '_fondatrice', t);
  end loop;
  -- Données d'apprentissage : espace confidentiel de la fondatrice (ses propres lignes, et elle seule).
  foreach t in array array['academy_evaluations','academy_planning','academy_actions'] loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('drop policy if exists %I on public.%I', t || '_fondatrice', t);
    execute format('create policy %I on public.%I for all to authenticated using (public.is_fondatrice() and profil_id = auth.uid()) with check (public.is_fondatrice() and profil_id = auth.uid())', t || '_fondatrice', t);
  end loop;
end $$;
revoke all on public.academy_quiz_reponses from authenticated;          -- réponses : serveur seul, aucune règle
grant select, insert on public.academy_tentatives to authenticated;      -- tentatives : ajout et lecture, jamais modifiées
drop policy if exists academy_tentatives_lecture on public.academy_tentatives;
create policy academy_tentatives_lecture on public.academy_tentatives for select to authenticated using (public.is_fondatrice() and profil_id = auth.uid());
drop policy if exists academy_tentatives_ajout on public.academy_tentatives;
create policy academy_tentatives_ajout on public.academy_tentatives for insert to authenticated with check (public.is_fondatrice() and profil_id = auth.uid() and correcte is null);

-- Compartiment PRIVÉ des supports : fondatrice seule (liens signés courts émis par le serveur pour les autres).
insert into storage.buckets (id, name, public) values ('academy-supports', 'academy-supports', false) on conflict (id) do update set public = false;
drop policy if exists academy_supports_fondatrice on storage.objects;
create policy academy_supports_fondatrice on storage.objects for all to authenticated
  using (bucket_id = 'academy-supports' and public.is_fondatrice()) with check (bucket_id = 'academy-supports' and public.is_fondatrice());

-- Interrupteur de maintenance (0178) : les nouvelles tables reçoivent le verrou, si 0178 est présente.
do $VERROU$
declare r record;
begin
  if to_regprocedure('public.bellaia_verrou_maintenance()') is null then return; end if;
  for r in select x as t from unnest(array['academy_programmes','academy_lecons','academy_supports','academy_competences','academy_lecon_competences','academy_quiz','academy_quiz_reponses','academy_tentatives','academy_evaluations','academy_planning','academy_actions']) x loop
    insert into public.bellaia_disponibilite_tables(table_name, pole, fonction) values (r.t, null, null) on conflict (table_name) do nothing;
    execute format('drop trigger if exists bellaia_verrou_maintenance on public.%I', r.t);
    execute format('create trigger bellaia_verrou_maintenance before insert or update or delete on public.%I for each statement execute function public.bellaia_verrou_maintenance()', r.t);
  end loop;
end $VERROU$;

commit;
