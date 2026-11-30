-- ═══════════════════════════════════════════════════════════
-- 0150 — Centre de missions complet (actions requises) + rapports de développement analysés par Bellaïa Core.
-- PRÉPARÉE, NON APPLIQUÉE. Application après sauvegarde restaurée (« COMPLET ») et accord explicite de la fondatrice.
-- Strictement ADDITIVE : aucune colonne supprimée, aucune donnée modifiée hormis l'identifiant attribué aux lignes existantes.
-- Chaque action reçoit : identifiant unique, pôle, projet, responsable, priorité (existante), statut (étendu),
-- étape de livraison (cahier des charges → développé → testé → validé → déployé → opérationnel) et pourcentage CALCULÉ,
-- échéance (existante), dépendances (existantes), preuves, prochaine action, origine, récurrence, archivage, vérification.
-- Statuts ajoutés : « sans_objet » (doublons, actions devenues inutiles) et « archive ». Les anciens restent valides.
-- Rapports de développement : table privée (fondatrice) ; Core propose des rapprochements, la fondatrice les valide.
-- Dépend de : bellaia_actions (production), is_fondatrice() (production). Idempotente.
-- Retour arrière : rollback/0150_centre_missions_rollback.sql
-- ═══════════════════════════════════════════════════════════

alter table public.bellaia_actions add column if not exists identifiant text;
alter table public.bellaia_actions add column if not exists pole text;
alter table public.bellaia_actions add column if not exists projet text;
alter table public.bellaia_actions add column if not exists responsable uuid references auth.users(id) on delete set null;
alter table public.bellaia_actions add column if not exists origine text not null default 'fondatrice';
alter table public.bellaia_actions add column if not exists etape_livraison text not null default 'cahier_des_charges';
alter table public.bellaia_actions add column if not exists preuves jsonb not null default '[]'::jsonb;
alter table public.bellaia_actions add column if not exists prochaine_action text;
alter table public.bellaia_actions add column if not exists recurrence text;
alter table public.bellaia_actions add column if not exists archive_le timestamptz;
alter table public.bellaia_actions add column if not exists verifie_par uuid references auth.users(id) on delete set null;
alter table public.bellaia_actions add column if not exists verifie_le timestamptz;

-- Pourcentage calculé depuis l'étape de livraison (jamais saisi à la main).
do $$ begin
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'bellaia_actions' and column_name = 'avancement') then
    alter table public.bellaia_actions add column avancement smallint generated always as (case etape_livraison
      when 'cahier_des_charges' then 0 when 'developpe' then 40 when 'teste' then 60 when 'valide' then 75 when 'deploye' then 90 when 'operationnel' then 100 else 0 end) stored;
  end if;
end $$;

do $$ begin
  alter table public.bellaia_actions add constraint bellaia_actions_origine_check check (origine in ('fondatrice','collaborateur','claude','core','systeme'));
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.bellaia_actions add constraint bellaia_actions_etape_check check (etape_livraison in ('cahier_des_charges','developpe','teste','valide','deploye','operationnel'));
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.bellaia_actions add constraint bellaia_actions_recurrence_check check (recurrence is null or recurrence in ('quotidienne','hebdomadaire','mensuelle','annuelle'));
exception when duplicate_object then null; end $$;
-- Statuts étendus (les quatre statuts existants restent valides).
alter table public.bellaia_actions drop constraint if exists bellaia_actions_statut_check;
alter table public.bellaia_actions add constraint bellaia_actions_statut_check check (statut = any (array['a_faire','en_cours','fait','reporte','sans_objet','archive']));
-- « Opérationnel » exige au moins une preuve ; une clôture « fait » vérifiée est datée et attribuée.
do $$ begin
  alter table public.bellaia_actions add constraint bellaia_actions_operationnel_preuve check (etape_livraison <> 'operationnel' or jsonb_array_length(preuves) > 0);
exception when duplicate_object then null; end $$;

-- Identifiant unique et stable : ACT-0001… (lignes existantes numérotées par date de création).
create sequence if not exists public.bellaia_actions_numero;
do $$ declare r record; begin
  for r in select id from public.bellaia_actions where identifiant is null order by created_at, id loop
    update public.bellaia_actions set identifiant = 'ACT-' || lpad(nextval('public.bellaia_actions_numero')::text, 4, '0') where id = r.id;
  end loop;
end $$;
alter table public.bellaia_actions alter column identifiant set default ('ACT-' || lpad(nextval('public.bellaia_actions_numero')::text, 4, '0'));
create unique index if not exists bellaia_actions_identifiant_unique on public.bellaia_actions (identifiant);
create index if not exists bellaia_actions_responsable_idx on public.bellaia_actions (responsable) where responsable is not null;

-- Une personne responsable d'une action peut la LIRE (jamais celles des autres) ; la fondatrice garde la gestion complète.
do $$ begin
  if not exists (select 1 from pg_policies where tablename = 'bellaia_actions' and policyname = 'actions_responsable_lecture') then
    create policy actions_responsable_lecture on public.bellaia_actions for select to authenticated using (responsable = auth.uid());
  end if;
end $$;

-- Historique automatique des changements de statut, d'étape et de responsable (l'historique n'est jamais effacé).
create or replace function public.bellaia_actions_historiser() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.statut is distinct from old.statut or new.etape_livraison is distinct from old.etape_livraison or new.responsable is distinct from old.responsable then
    new.historique := coalesce(old.historique, '[]'::jsonb) || jsonb_build_array(jsonb_strip_nulls(jsonb_build_object(
      'le', now(), 'par', auth.uid(),
      'statut_avant', case when new.statut is distinct from old.statut then old.statut end, 'statut', case when new.statut is distinct from old.statut then new.statut end,
      'etape_avant', case when new.etape_livraison is distinct from old.etape_livraison then old.etape_livraison end, 'etape', case when new.etape_livraison is distinct from old.etape_livraison then new.etape_livraison end,
      'responsable', case when new.responsable is distinct from old.responsable then new.responsable end)));
  end if;
  if new.statut = 'archive' and old.statut <> 'archive' then new.archive_le := coalesce(new.archive_le, now()); end if;
  return new;
end $$;
do $$ begin
  if not exists (select 1 from pg_trigger where tgname = 'trg_bellaia_actions_historiser') then
    create trigger trg_bellaia_actions_historiser before update on public.bellaia_actions for each row execute function public.bellaia_actions_historiser();
  end if;
end $$;
revoke execute on function public.bellaia_actions_historiser() from public, anon, authenticated;

-- Rapports de développement transmis par la fondatrice ; Core y rapproche les actions (propositions à valider).
create table if not exists public.bellaia_rapports (
  id uuid primary key default gen_random_uuid(),
  recu_le timestamptz not null default now(),
  source text not null default 'fondatrice',
  titre text, texte text not null,
  extraction jsonb not null default '{}'::jsonb,        -- éléments extraits : commits, tests, statuts déclarés
  rapprochements jsonb not null default '[]'::jsonb,    -- [{action, proposition, preuve, decision}]
  statut text not null default 'a_analyser' check (statut in ('a_analyser','analyse','valide','rejete')),
  valide_par uuid references auth.users(id), valide_le timestamptz
);
alter table public.bellaia_rapports enable row level security;
revoke all on public.bellaia_rapports from anon;
do $$ begin
  if not exists (select 1 from pg_policies where tablename = 'bellaia_rapports' and policyname = 'rapports_fondatrice') then
    create policy rapports_fondatrice on public.bellaia_rapports for all to authenticated using (public.is_fondatrice()) with check (public.is_fondatrice());
  end if;
end $$;

comment on column public.bellaia_actions.etape_livraison is 'cahier_des_charges → developpe → teste → valide → deploye → operationnel (ne pas confondre)';
comment on column public.bellaia_actions.avancement is 'Pourcentage calculé depuis etape_livraison';
