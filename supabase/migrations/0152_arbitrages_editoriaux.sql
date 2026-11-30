-- ═══════════════════════════════════════════════════════════
-- 0152 — Arbitrages éditoriaux (Writing Studio, univers adulte Secret Stories).
-- PRÉPARÉE, NON APPLIQUÉE. Dépend de 0129 (ss_oeuvres, ss_chapitres, ss_studio). Strictement additive, idempotente.
-- Une question éditoriale (incohérence de structure, scène concurrente, choix de continuité) garde TOUTES ses versions
-- concurrentes ; la décision désigne l'une d'elles sans jamais effacer les autres. Historique jamais effacé.
-- Accès : studio uniquement (fondatrice ou permission « secret_stories.studio ») ; aucun accès client, aucun anonyme.
-- Les textes restent en base privée : jamais dans le dépôt public.
-- Retour arrière : rollback/0152_arbitrages_editoriaux_rollback.sql
-- ═══════════════════════════════════════════════════════════
create table if not exists public.ss_arbitrages (
  id uuid primary key default gen_random_uuid(),
  oeuvre_id uuid references public.ss_oeuvres(id) on delete cascade,
  collection_id uuid references public.ss_collections(id) on delete cascade,
  chapitre_id uuid references public.ss_chapitres(id) on delete set null,
  sujet text not null,
  contexte text,
  -- [{ cle, libelle, texte, source, chapitre_version }] : au moins deux versions concurrentes
  options jsonb not null default '[]'::jsonb,
  statut text not null default 'ouvert' check (statut in ('ouvert', 'tranche', 'reporte')),
  decision text,                 -- clé de l'option retenue
  justification text,
  decide_par uuid references auth.users(id) on delete set null,
  decide_le timestamptz,
  historique jsonb not null default '[]'::jsonb,
  priorite smallint not null default 2 check (priorite between 1 and 3),
  cree_par uuid default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (oeuvre_id is not null or collection_id is not null),
  check (jsonb_typeof(options) = 'array'),
  check (statut <> 'tranche' or (decision is not null and decide_le is not null))
);
create index if not exists ss_arbitrages_oeuvre_idx on public.ss_arbitrages (oeuvre_id, statut);

-- Garde : options jamais supprimées (on peut en ajouter), décision = une option existante, historique ajouté à chaque changement.
create or replace function public.ss_arbitrages_garde() returns trigger
language plpgsql security invoker set search_path = public as $$
declare cles text[];
begin
  if jsonb_array_length(new.options) < 2 and new.statut = 'tranche' then raise exception 'Un arbitrage exige au moins deux versions concurrentes'; end if;
  select coalesce(array_agg(o->>'cle'), '{}') into cles from jsonb_array_elements(new.options) o;
  if new.decision is not null and not (new.decision = any (cles)) then raise exception 'La décision doit désigner une version existante'; end if;
  if tg_op = 'UPDATE' then
    if exists (select 1 from jsonb_array_elements(old.options) o where not ((o->>'cle') = any (cles))) then
      raise exception 'Une version concurrente ne peut pas être supprimée (elle reste comparable)';
    end if;
    if new.statut is distinct from old.statut or new.decision is distinct from old.decision then
      new.historique := coalesce(old.historique, '[]'::jsonb) || jsonb_build_array(jsonb_strip_nulls(jsonb_build_object(
        'le', now(), 'par', auth.uid(), 'statut_avant', old.statut, 'statut', new.statut, 'decision_avant', old.decision, 'decision', new.decision, 'justification', new.justification)));
    end if;
    if new.statut = 'tranche' and old.statut <> 'tranche' then new.decide_le := coalesce(new.decide_le, now()); new.decide_par := coalesce(new.decide_par, auth.uid()); end if;
  end if;
  new.updated_at := now();
  return new;
end $$;
do $$ begin
  if not exists (select 1 from pg_trigger where tgname = 'trg_ss_arbitrages_garde') then
    create trigger trg_ss_arbitrages_garde before insert or update on public.ss_arbitrages for each row execute function public.ss_arbitrages_garde();
  end if;
end $$;

alter table public.ss_arbitrages enable row level security;
revoke all on public.ss_arbitrages from anon;
do $$ begin
  if not exists (select 1 from pg_policies where tablename = 'ss_arbitrages' and policyname = 'ss_arbitrages_studio') then
    create policy ss_arbitrages_studio on public.ss_arbitrages for all to authenticated using (public.ss_studio()) with check (public.ss_studio());
  end if;
end $$;
comment on table public.ss_arbitrages is 'Arbitrages éditoriaux : versions concurrentes conservées et comparables ; décision réservée au studio';
