do $ESSAI$
declare r text[] := '{}'; n int; ok boolean; x text;
begin
  execute $MIG$
-- ═══════════════════════════════════════════════════════════════════════════════
-- 0140 — Tables utilisées par l'application mais jamais créées en base (constat du 23/11/2026)
-- PRÉPARÉE, NON APPLIQUÉE. Prérequis : sauvegarde dont la restauration réelle conclut « COMPLET », puis
-- accord écrit de la fondatrice. Idempotente. Retour arrière : rollback/0140_tables_manquantes_rollback.sql
--  • notifications     : file des notifications et envois préparés par la fondatrice (centre « Notifications ») ;
--  • webhook_logs      : journal et anti-doublon des événements de paiement (SumUp) ;
--  • pre_comptabilite  : écritures automatiques de vente et d'encaissement.
-- Droits : lecture et écriture réservées à la fondatrice et aux comptes « accès complet » (est_staff_bellaia) ;
-- le serveur écrit avec sa clé de service. Aucun accès client ni anonyme.
-- Non couvertes, par choix : missions_hote, contrats, collaborations_partenaire, factures_partenaire
-- (écrans remplacés par l'espace professionnel commun ; contrats Vilo'Assistance à concevoir).
-- ═══════════════════════════════════════════════════════════════════════════════

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  reference text,
  user_id uuid references auth.users(id) on delete set null,
  client_id uuid,
  client_email text check (length(client_email) <= 200),
  client_tel text check (length(client_tel) <= 30),
  pole text,
  type_notification text not null default 'autre',
  titre text not null check (length(titre) <= 200),
  message text check (length(message) <= 4000),
  canal text not null default 'interne' check (canal in ('interne','email','whatsapp','sms')),
  statut text not null default 'a_envoyer' check (statut in ('brouillon','a_envoyer','envoye','echoue','lu')),
  date_prevue timestamptz,
  date_envoi timestamptz,
  source_table text,
  source_id text,
  created_at timestamptz not null default now()
);
create index if not exists notifications_statut_idx on public.notifications(statut, created_at desc);

create table if not exists public.webhook_logs (
  id bigint generated always as identity primary key,
  provider text not null,
  event_type text,
  event_id text not null,
  payload jsonb not null default '{}'::jsonb,
  statut text not null default 'recu' check (statut in ('recu','traite','anomalie','erreur')),
  erreur text,
  recu_le timestamptz not null default now(),
  traite_le timestamptz
);
create index if not exists webhook_logs_event_idx on public.webhook_logs(event_id, statut);

create table if not exists public.pre_comptabilite (
  id uuid primary key default gen_random_uuid(),
  date date not null default current_date,
  libelle text not null,
  type_operation text,
  journal text check (journal in ('ventes','banque','achats','caisse','od')),
  pole text,
  mode_paiement text,
  montant_ht numeric(12,2),
  tva numeric(12,2),
  montant_ttc numeric(12,2) not null,
  statut text not null default 'a_valider',
  facture_id uuid,
  paiement_id uuid,
  client_nom text,
  categorie_compta text,
  source text not null default 'manuel',
  cree_le timestamptz not null default now(),
  valide_le timestamptz
);
create index if not exists pre_comptabilite_date_idx on public.pre_comptabilite(date desc, journal);

alter table public.notifications enable row level security;
alter table public.webhook_logs enable row level security;
alter table public.pre_comptabilite enable row level security;
do $$ begin
  if not exists (select 1 from pg_policies where tablename='notifications' and policyname='notifications_staff') then
    create policy notifications_staff on public.notifications for all to authenticated using (public.est_staff_bellaia()) with check (public.est_staff_bellaia());
  end if;
  if not exists (select 1 from pg_policies where tablename='webhook_logs' and policyname='webhook_logs_staff_lecture') then
    create policy webhook_logs_staff_lecture on public.webhook_logs for select to authenticated using (public.est_staff_bellaia());
  end if;
  if not exists (select 1 from pg_policies where tablename='pre_comptabilite' and policyname='pre_comptabilite_staff') then
    create policy pre_comptabilite_staff on public.pre_comptabilite for all to authenticated using (public.est_staff_bellaia()) with check (public.est_staff_bellaia());
  end if;
end $$;
revoke all on public.notifications, public.webhook_logs, public.pre_comptabilite from anon;

-- Verrou de maintenance (0178, en production depuis le 16/12/2026) : les nouvelles tables le reçoivent aussi.
-- Sans effet si 0178 est absente (base de test) ; idempotent.
do $VERROU$
declare r record;
begin
  if to_regprocedure('public.bellaia_verrou_maintenance()') is null then return; end if;
  for r in select * from (values ('notifications', null, null), ('webhook_logs', null, 'paiements'), ('pre_comptabilite', null, 'paiements')) as x(t, pole, fonction) loop
    insert into public.bellaia_disponibilite_tables(table_name, pole, fonction) values (r.t, r.pole, r.fonction) on conflict (table_name) do nothing;
    execute format('drop trigger if exists bellaia_verrou_maintenance on public.%I', r.t);
    execute format('create trigger bellaia_verrou_maintenance before insert or update or delete on public.%I for each statement execute function public.bellaia_verrou_maintenance()', r.t);
  end loop;
end $VERROU$;
-- ═══════════════════════════════════════════════════════════════════════════════
-- 0139 — Demandes des clientes : aide et contact, droits RGPD (accès, rectification, effacement,
--        portabilité, opposition), avec suivi et réponse dans l'application.
-- PRÉPARÉE, NON APPLIQUÉE. Prérequis : sauvegarde vérifiée.
-- • Une personne connectée dépose et lit SES demandes ; elle ne modifie ni le statut ni la réponse.
-- • La fondatrice (ou « acces_complet ») lit, répond, change le statut ; chaque dépôt la notifie.
-- • Délai légal de réponse aux demandes RGPD : 1 mois (échéance calculée et affichée).
-- • Une demande d'effacement n'efface rien automatiquement : la fondatrice vérifie l'identité et
--   les obligations de conservation (factures, comptabilité) avant d'agir.
-- Idempotente. Retour arrière : rollback/0139_demandes_clients_rollback.sql
-- ═══════════════════════════════════════════════════════════════════════════════
create table if not exists public.bellaia_demandes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  type text not null check (type in ('aide','contact','rgpd_acces','rgpd_rectification','rgpd_effacement','rgpd_portabilite','rgpd_opposition')),
  objet text not null check (length(btrim(objet)) between 3 and 150),
  message text not null check (length(btrim(message)) between 3 and 3000),
  statut text not null default 'recue' check (statut in ('recue','en_cours','repondue','close')),
  reponse text check (length(reponse) <= 5000),
  repondu_le timestamptz,
  repondu_par uuid,
  echeance date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists demandes_user_idx on public.bellaia_demandes(user_id, created_at desc);

create or replace function public.demande_controle() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    if not public.est_staff_bellaia() then
      new.user_id := auth.uid(); new.statut := 'recue'; new.reponse := null; new.repondu_le := null; new.repondu_par := null;
    end if;
    new.echeance := case when new.type like 'rgpd_%' then (now() + interval '1 month')::date end;
    new.created_at := now(); new.updated_at := now();
    return new;
  end if;
  -- Mise à jour : réservée à l'équipe (règle d'accès) ; champs d'origine figés
  new.id := old.id; new.user_id := old.user_id; new.type := old.type; new.objet := old.objet; new.message := old.message;
  new.created_at := old.created_at; new.echeance := old.echeance; new.updated_at := now();
  if new.reponse is distinct from old.reponse then new.repondu_le := now(); new.repondu_par := auth.uid(); end if;
  return new;
end $$;
drop trigger if exists trg_demande_controle on public.bellaia_demandes;
create trigger trg_demande_controle before insert or update on public.bellaia_demandes for each row execute function public.demande_controle();

-- Notification à la fondatrice (titre générique : le contenu reste dans la demande)
create or replace function public.demande_notifier() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.bellaia_notifications(user_id, type, titre, contenu, lu)
  select p.id, 'demande_client', case when new.type like 'rgpd_%' then 'Nouvelle demande RGPD (délai : 1 mois)' else 'Nouvelle demande d''aide' end,
         'À traiter dans Administration générale', false
  from public.profiles p where p.role = 'fondatrice';
  -- Accusé de réception pour la personne
  insert into public.bellaia_notifications(user_id, type, titre, contenu, lu)
  values (new.user_id, 'demande_client', 'Votre demande a bien été reçue', new.objet, false);
  return new;
end $$;
drop trigger if exists trg_demande_notifier on public.bellaia_demandes;
create trigger trg_demande_notifier after insert on public.bellaia_demandes for each row execute function public.demande_notifier();

alter table public.bellaia_demandes enable row level security;
drop policy if exists demandes_depot on public.bellaia_demandes;
create policy demandes_depot on public.bellaia_demandes for insert to authenticated with check (user_id = auth.uid());
drop policy if exists demandes_lecture on public.bellaia_demandes;
create policy demandes_lecture on public.bellaia_demandes for select to authenticated using (user_id = auth.uid() or public.est_staff_bellaia());
drop policy if exists demandes_equipe on public.bellaia_demandes;
create policy demandes_equipe on public.bellaia_demandes for update to authenticated using (public.est_staff_bellaia()) with check (public.est_staff_bellaia());
revoke all on public.bellaia_demandes from anon;
grant select, insert, update on public.bellaia_demandes to authenticated;

-- Verrou de maintenance (0178, en production depuis le 16/12/2026) : les nouvelles tables le reçoivent aussi.
-- Sans effet si 0178 est absente (base de test) ; idempotent.
do $VERROU$
declare r record;
begin
  if to_regprocedure('public.bellaia_verrou_maintenance()') is null then return; end if;
  for r in select * from (values ('bellaia_demandes', null, null)) as x(t, pole, fonction) loop
    insert into public.bellaia_disponibilite_tables(table_name, pole, fonction) values (r.t, r.pole, r.fonction) on conflict (table_name) do nothing;
    execute format('drop trigger if exists bellaia_verrou_maintenance on public.%I', r.t);
    execute format('create trigger bellaia_verrou_maintenance before insert or update or delete on public.%I for each statement execute function public.bellaia_verrou_maintenance()', r.t);
  end loop;
end $VERROU$;

$MIG$;
  -- Contrôles C1 (0140 puis 0139) sur bellaia-test, transaction ANNULÉE. Comptes de test : fondatrice cddc9e66…, client c1b65cc2….
  select count(*) into n from pg_tables where schemaname = 'public' and tablename in ('notifications','webhook_logs','pre_comptabilite','bellaia_demandes');
  r := r || ('A tables présentes : ' || n || '/4');
  select count(*) into n from pg_class where relnamespace = 'public'::regnamespace and relname in ('notifications','webhook_logs','pre_comptabilite','bellaia_demandes') and relrowsecurity;
  r := r || ('B RLS active : ' || n || '/4');
  select count(*) into n from unnest(array['notifications','webhook_logs','pre_comptabilite','bellaia_demandes']) t where has_table_privilege('anon', 'public.' || t, 'select');
  r := r || ('C lecture anonyme possible : ' || n || ' (attendu 0)');
  perform set_config('request.jwt.claims', json_build_object('sub','c1b65cc2-53e8-4c31-86f6-c0e4285a469b','role','authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', 'c1b65cc2-53e8-4c31-86f6-c0e4285a469b', true); perform set_config('request.jwt.claim.role', 'authenticated', true);
  execute 'set local role authenticated';
  insert into public.bellaia_demandes(type, objet, message) values ('aide', 'Essai C1', 'Demande fictive annulée');
  r := r || text 'D client : dépôt de sa propre demande OK';
  begin insert into public.bellaia_demandes(user_id, type, objet, message) values ('cddc9e66-6e0f-4cd9-b7ba-b7d2b4c823d7', 'aide', 'Usurpation', 'Doit être rattachée au client');
    select count(*) into n from public.bellaia_demandes where objet = 'Usurpation' and user_id = 'c1b65cc2-53e8-4c31-86f6-c0e4285a469b'; r := r || ('E dépôt au nom d''autrui : rattaché au déposant (attendu 1) : ' || n);
  exception when others then r := r || text 'E dépôt au nom d''autrui refusé OK'; end;
  select count(*) into n from public.bellaia_demandes where user_id <> 'c1b65cc2-53e8-4c31-86f6-c0e4285a469b';
  r := r || ('F client voit les demandes d''autrui : ' || n || ' (attendu 0)');
  select count(*) into n from public.pre_comptabilite; r := r || ('G client voit la pré-comptabilité : ' || n || ' (attendu 0)');
  begin update public.bellaia_demandes set statut = 'close'; get diagnostics n = row_count; r := r || ('H client clôt une demande : ' || n || ' ligne(s) (attendu 0)');
  exception when others then r := r || text 'H clôture par le client refusée OK'; end;
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub','cddc9e66-6e0f-4cd9-b7ba-b7d2b4c823d7','role','authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', 'cddc9e66-6e0f-4cd9-b7ba-b7d2b4c823d7', true);
  execute 'set local role authenticated';
  select count(*) into n from public.bellaia_demandes where objet = 'Essai C1'; r := r || ('I fondatrice voit la demande du client : ' || n || ' (attendu 1)');
  update public.bellaia_demandes set statut = 'en_cours' where objet = 'Essai C1'; get diagnostics n = row_count; r := r || ('J fondatrice prend en charge : ' || n || ' (attendu 1)');
  execute 'reset role';
  select count(*) into n from information_schema.triggers where trigger_name = 'bellaia_verrou_maintenance' and event_manipulation = 'INSERT' and event_object_table in ('notifications','webhook_logs','pre_comptabilite','bellaia_demandes');
  r := r || ('K verrou de maintenance posé : ' || n || '/4 (0 si 0178 absente de la base)');
  raise exception 'ESSAI_C1_ANNULE %', array_to_string(r, ' | ');

end $ESSAI$;
