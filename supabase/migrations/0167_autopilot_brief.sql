-- ═══════════════════════════════════════════════════════════
-- 0167 — Bellaïa Autopilot : brief quotidien préparé côté serveur (12/12/2026). PRÉPARÉE : bellaia-test seulement.
-- • bellaia_brief_reglages : une ligne (heure du brief du matin, récapitulatif du soir facultatif, notification,
--   jours de fermeture par activité, objectif de chiffre d'affaires mensuel facultatif). Valeurs par défaut :
--   8 h (heure de Guyane), pas de récapitulatif du soir, notification active, aucune fermeture, aucun objectif.
-- • bellaia_briefs : historique (un brief par jour et par type : la contrainte d'unicité empêche toute
--   préparation ou notification en double, même si la tâche planifiée est relancée).
-- Accès : fondatrice seule (lecture des briefs, lecture et modification des réglages). La préparation se fait
-- côté serveur (clé de service). Aucune donnée existante modifiée. Retour arrière : rollback/0167_autopilot_brief_rollback.sql.
-- ═══════════════════════════════════════════════════════════
create table if not exists public.bellaia_brief_reglages (
  id boolean primary key default true check (id),
  heure_matin smallint not null default 8 check (heure_matin between 5 and 11),
  soir_actif boolean not null default false,
  heure_soir smallint not null default 19 check (heure_soir between 17 and 22),
  notification boolean not null default true,
  jours_fermes jsonb not null default '{}'::jsonb,
  objectif_ca_mensuel numeric(12,2) check (objectif_ca_mensuel is null or objectif_ca_mensuel > 0),
  modifie_le timestamptz not null default now()
);
insert into public.bellaia_brief_reglages (id) values (true) on conflict (id) do nothing;
comment on table public.bellaia_brief_reglages is 'Réglages du brief Autopilot (0167). jours_fermes : {"FOOD":[0,1],"BSH":[]} — 0 = dimanche. Aucun objectif inventé : null tant que non saisi.';

create table if not exists public.bellaia_briefs (
  id uuid primary key default gen_random_uuid(),
  jour date not null,
  type text not null check (type in ('matin', 'soir')),
  genere_le timestamptz not null default now(),
  resume text not null,
  texte text not null,
  contenu jsonb not null,
  tables_illisibles text[] not null default '{}',
  notifie_le timestamptz,
  unique (jour, type)
);
create index if not exists bellaia_briefs_jour_idx on public.bellaia_briefs (jour desc);
comment on table public.bellaia_briefs is 'Historique des briefs Autopilot (0167), préparés côté serveur ; un par jour et par type.';

alter table public.bellaia_brief_reglages enable row level security;
alter table public.bellaia_briefs enable row level security;
revoke all on public.bellaia_brief_reglages, public.bellaia_briefs from anon, authenticated;
grant select, update on public.bellaia_brief_reglages to authenticated;
grant select on public.bellaia_briefs to authenticated;
drop policy if exists brief_reglages_fondatrice on public.bellaia_brief_reglages;
create policy brief_reglages_fondatrice on public.bellaia_brief_reglages for all to authenticated using (public.is_fondatrice()) with check (public.is_fondatrice());
drop policy if exists briefs_fondatrice on public.bellaia_briefs;
create policy briefs_fondatrice on public.bellaia_briefs for select to authenticated using (public.is_fondatrice());
