do $ESSAI$
declare r text[] := '{}'; n int; ok boolean; j jsonb;
begin
  execute $MIG$
-- ═══════════════════════════════════════════════════════════
-- 0177 — Disponibilité et maintenance (Bellaïa One). Préparée le 15/12/2026, révisée le 16/12/2026 (GO conditionnel :
-- profils partenaires, comptes à plusieurs rôles, identification par le serveur). GO spécifique requis.
-- Retour arrière : rollback/0177_disponibilite_maintenance_rollback.sql
--  • une seule configuration (ligne id = 1), modifiable par la fondatrice uniquement, versionnée ;
--  • journal des interventions en ajout seul ;
--  • disponibilite_publique() : configuration SANS la liste des comptes autorisés (lisible par tous, y compris anon) ;
--  • disponibilite_compte_autorise() : vrai seulement pour le compte appelant s'il figure dans la liste (accès réservé) ;
--  • disponibilite_mes_profils() : TOUS les profils du compte appelant, calculés par la base (fondatrice, rôles actifs,
--    hôte BSH, profil « partenaire » ou « cliente » de profiles) ; lecture seule ;
--  • ne touche à aucun rôle ni aucune permission (aucune écriture hors de ses deux tables).
-- ═══════════════════════════════════════════════════════════

create table if not exists public.bellaia_disponibilite (
  id int primary key default 1 check (id = 1),
  config jsonb not null default '{"version":0,"general":null,"autorises":[],"profils":{},"poles":{},"fonctions":{},"signature":"Bella''Studio — L''excellence se construit."}',
  version int not null default 0,
  maj_par uuid, maj_le timestamptz not null default now()
);
insert into public.bellaia_disponibilite (id) values (1) on conflict (id) do nothing;
create table if not exists public.bellaia_disponibilite_journal (
  id bigint generated always as identity primary key, version int not null, resume text not null, config jsonb not null,
  par uuid default auth.uid(), le timestamptz not null default now()
);

create or replace function public.bellaia_disponibilite_garde() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'DELETE' then raise exception 'La configuration de disponibilité ne se supprime pas.'; end if;
  if not public.is_fondatrice() then raise exception 'Seule la fondatrice modifie la disponibilité.'; end if;
  if coalesce(new.config->'profils', '{}'::jsonb) ? 'fondatrice' then raise exception 'Le profil fondatrice ne peut pas être fermé.'; end if;
  new.version := old.version + 1; new.maj_par := auth.uid(); new.maj_le := now();
  new.config := jsonb_set(new.config, '{version}', to_jsonb(new.version));
  insert into public.bellaia_disponibilite_journal(version, resume, config) values (new.version, coalesce(new.config->>'resume', 'modification'), new.config - 'resume');
  new.config := new.config - 'resume';
  return new;
end $$;
drop trigger if exists bellaia_disponibilite_garde on public.bellaia_disponibilite;
create trigger bellaia_disponibilite_garde before update or delete on public.bellaia_disponibilite for each row execute function public.bellaia_disponibilite_garde();
create or replace function public.bellaia_disponibilite_journal_garde() returns trigger language plpgsql as $$ begin raise exception 'Journal en ajout seul.'; end $$;
drop trigger if exists bellaia_disponibilite_journal_garde on public.bellaia_disponibilite_journal;
create trigger bellaia_disponibilite_journal_garde before update or delete on public.bellaia_disponibilite_journal for each row execute function public.bellaia_disponibilite_journal_garde();

create or replace function public.disponibilite_publique() returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce((select config - 'autorises' || jsonb_build_object('autorises', '[]'::jsonb) from public.bellaia_disponibilite where id = 1), '{}'::jsonb)
$$;
create or replace function public.disponibilite_compte_autorise() returns boolean language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and exists (select 1 from public.bellaia_disponibilite d where d.id = 1 and d.config->'autorises' ? auth.uid()::text)
$$;
-- Profils du compte appelant, pour le contrôle serveur de la maintenance. Lecture seule.
-- Rôles qualite / autre / fondatrice_pole = « collaborateur » (personnel, jamais « cliente »). Rôles révoqués ignorés.
create or replace function public.disponibilite_mes_profils() returns jsonb language sql stable security definer set search_path = public as $$
  select case
    when auth.uid() is null then jsonb_build_object('profils', jsonb_build_array('visiteur'), 'compte', null)
    when public.is_fondatrice() then jsonb_build_object('profils', jsonb_build_array('fondatrice'), 'compte', auth.uid())
    else jsonb_build_object('compte', auth.uid(), 'profils', coalesce((
      select jsonb_agg(distinct p order by p) from (
        select case when r.role in ('qualite','autre','fondatrice_pole') then 'collaborateur' else r.role end as p
          from public.bellaia_roles r where r.user_id = auth.uid() and r.statut = 'actif'
        union select 'hote' where public.est_hote_bsh()
        union select case when pr.role in ('client','cliente') then 'cliente' else pr.role end
          from public.profiles pr where pr.id = auth.uid()
      ) s where p in ('cliente','prestataire','partenaire','hote','assistante','collaborateur','fournisseur')
    ), '["cliente"]'::jsonb))
  end
$$;
revoke all on function public.disponibilite_mes_profils() from public;
grant execute on function public.disponibilite_mes_profils() to anon, authenticated;
revoke all on function public.bellaia_disponibilite_garde() from public, anon, authenticated;
grant execute on function public.disponibilite_publique() to anon, authenticated;
grant execute on function public.disponibilite_compte_autorise() to authenticated;

alter table public.bellaia_disponibilite enable row level security;
alter table public.bellaia_disponibilite_journal enable row level security;
revoke all on public.bellaia_disponibilite, public.bellaia_disponibilite_journal from anon;
drop policy if exists disponibilite_lire on public.bellaia_disponibilite;
create policy disponibilite_lire on public.bellaia_disponibilite for select to authenticated using (public.is_fondatrice());
drop policy if exists disponibilite_modifier on public.bellaia_disponibilite;
create policy disponibilite_modifier on public.bellaia_disponibilite for update to authenticated using (public.is_fondatrice()) with check (public.is_fondatrice());
drop policy if exists disponibilite_journal_lire on public.bellaia_disponibilite_journal;
create policy disponibilite_journal_lire on public.bellaia_disponibilite_journal for select to authenticated using (public.is_fondatrice());

$MIG$;
  execute $PRE$
create table public.essai_commandes(x int); create table public.bsh_essai_salons(x int); create table public.essai_libre(x int);
alter table public.essai_commandes enable row level security; alter table public.bsh_essai_salons enable row level security; alter table public.essai_libre enable row level security;
create policy p on public.essai_commandes for all to authenticated, anon, service_role using (true) with check (true);
create policy p on public.bsh_essai_salons for all to authenticated, anon, service_role using (true) with check (true);
create policy p on public.essai_libre for all to authenticated, anon, service_role using (true) with check (true);
grant all on public.essai_commandes, public.bsh_essai_salons, public.essai_libre to authenticated, anon, service_role;
create function public.essai_ecrire_definer() returns void language sql security definer set search_path = public as 'insert into public.essai_commandes(x) values (99)';
grant execute on function public.essai_ecrire_definer() to authenticated;
$PRE$;
  execute $MIG$
-- ═══════════════════════════════════════════════════════════
-- 0178 — Verrou des écritures en base pendant une maintenance (Bellaïa One). PRÉPARÉE le 16/12/2026, NON APPLIQUÉE.
-- Demande de la fondatrice du 16/12 : une vraie fermeture technique, pas seulement une restriction de navigation.
-- Application : GO spécifique obligatoire. Retour arrière : rollback/0178_verrou_ecritures_maintenance_rollback.sql
--
-- Principe : un déclencheur (par instruction, avant écriture) sur chaque table publique refuse toute écriture
-- issue d'une requête NAVIGATEUR (jeton de rôle « anon » ou « authenticated ») lorsque la configuration de
-- disponibilité (0177) ferme ce que la table concerne — y compris quand l'écriture passe par une fonction de la base.
--  • Fondatrice : jamais bloquée.
--  • Traitements serveur (clé de service : confirmations de paiement SumUp/Stripe, vérification d'un paiement en cours,
--    tâches planifiées) et opérations techniques sans jeton (sauvegardes, migrations) : jamais bloqués.
--  • Configuration ouverte, absente ou illisible : rien n'est bloqué (une panne ne ferme jamais).
--  • Lecture seule : les lectures restent permises, les écritures sont refusées.
--  • Un compte à plusieurs rôles : une fermeture générale, de pôle ou de fonctionnalité s'applique à TOUS ses rôles ;
--    une fermeture de profil ne le bloque que si tous ses profils sont fermés (même règle que le contrôle serveur).
--  • Ne modifie aucun rôle, aucune permission, aucune donnée.
-- ═══════════════════════════════════════════════════════════

-- Interrupteur du verrou : DÉSACTIVÉ par défaut. Seule la fondatrice peut l'activer (politique de 0177), et seulement
-- avec son autorisation spécifique d'activer la maintenance. Tant qu'il est désactivé, rien n'est jamais bloqué en base,
-- même si des fermetures sont enregistrées dans le panneau.
alter table public.bellaia_disponibilite add column if not exists verrou_actif boolean not null default false;

-- Correspondance table → pôle / fonctionnalité (déduite du nom ; modifiable par la fondatrice seule)
create table if not exists public.bellaia_disponibilite_tables (
  table_name text primary key, pole text, fonction text, maj_le timestamptz not null default now()
);
alter table public.bellaia_disponibilite_tables enable row level security;
revoke all on public.bellaia_disponibilite_tables from anon;
drop policy if exists disponibilite_tables_fondatrice on public.bellaia_disponibilite_tables;
create policy disponibilite_tables_fondatrice on public.bellaia_disponibilite_tables for all to authenticated using (public.is_fondatrice()) with check (public.is_fondatrice());

-- Règle active (début passé, fin future ou absente)
create or replace function public.disponibilite_regle_active(r jsonb) returns boolean language sql stable as $$
  select r is not null and jsonb_typeof(r) = 'object'
     and (coalesce(r->>'debut','') = '' or (r->>'debut')::timestamptz <= now())
     and (coalesce(r->>'fin','') = '' or now() < (r->>'fin')::timestamptz)
$$;

-- Motif du refus d'écriture pour l'appelant, ou null si l'écriture est permise.
create or replace function public.disponibilite_ecriture_refusee(p_pole text, p_fonction text) returns text
language plpgsql stable security definer set search_path = public as $$
declare c jsonb; actif boolean; g jsonb; profs jsonb; p text; tous_fermes boolean := true;
begin
  select config, verrou_actif into c, actif from public.bellaia_disponibilite where id = 1;
  if c is null or not coalesce(actif, false) then return null; end if;
  -- chemin rapide : aucune règle
  if (c->'general' is null or jsonb_typeof(c->'general') = 'null') and coalesce(c->'profils','{}'::jsonb) = '{}'::jsonb
     and coalesce(c->'poles','{}'::jsonb) = '{}'::jsonb and coalesce(c->'fonctions','{}'::jsonb) = '{}'::jsonb then return null; end if;
  if public.is_fondatrice() then return null; end if;
  g := c->'general';
  if public.disponibilite_regle_active(g) then
    if not (coalesce((g->>'reserve')::boolean, false) and auth.uid() is not null and coalesce(c->'autorises','[]'::jsonb) ? auth.uid()::text) then
      return 'maintenance_generale';
    end if;
  end if;
  if p_pole is not null and public.disponibilite_regle_active(c->'poles'->p_pole) then return 'pole_ferme'; end if;
  if p_fonction is not null and public.disponibilite_regle_active(c->'fonctions'->p_fonction) then return 'fonctionnalite_fermee'; end if;
  if coalesce(c->'profils','{}'::jsonb) <> '{}'::jsonb then
    profs := public.disponibilite_mes_profils()->'profils';
    for p in select jsonb_array_elements_text(coalesce(profs, '["visiteur"]'::jsonb)) loop
      if not public.disponibilite_regle_active(c->'profils'->p) then tous_fermes := false; end if;
    end loop;
    if tous_fermes then return 'profil_ferme'; end if;
  end if;
  return null;
end $$;
revoke all on function public.disponibilite_ecriture_refusee(text, text) from public, anon;
grant execute on function public.disponibilite_ecriture_refusee(text, text) to authenticated;

-- Déclencheur générique : ne vise que les requêtes navigateur (rôle du jeton anon / authenticated)
create or replace function public.bellaia_verrou_maintenance() returns trigger language plpgsql security definer set search_path = public as $$
declare role_jeton text; m text; t record;
begin
  role_jeton := coalesce(nullif(current_setting('request.jwt.claim.role', true), ''), nullif(current_setting('request.jwt.claims', true), '')::jsonb->>'role');
  if role_jeton is null or role_jeton not in ('anon', 'authenticated') then return null; end if;
  select pole, fonction into t from public.bellaia_disponibilite_tables where table_name = tg_table_name;
  m := public.disponibilite_ecriture_refusee(t.pole, t.fonction);
  if m is not null then
    raise exception 'Bellaïa est temporairement en maintenance : cette opération n''est pas disponible pour le moment.'
      using errcode = 'P0001', detail = 'BELLAIA_MAINTENANCE:' || m, hint = 'Réessayez à la réouverture.';
  end if;
  return null;
end $$;
revoke all on function public.bellaia_verrou_maintenance() from public, anon, authenticated;

-- Correspondance initiale + pose du déclencheur sur toutes les tables publiques (sauf celles de la disponibilité)
do $$
declare t text; pole text; fn text;
begin
  for t in select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
           where n.nspname = 'public' and c.relkind in ('r','p')
             and c.relname not in ('bellaia_disponibilite','bellaia_disponibilite_journal','bellaia_disponibilite_tables') loop
    pole := case
      when t ~ '^(bsh_|bo_bsh)' then 'BSH'
      when t ~ '^(food_|catalogue_food)' then 'FOOD'
      when t ~ '^(odyssee_|bo_)' then 'ODYSSEE'
      when t ~ '^(editions_|bellaia_illustration|gscp_|livre)' then 'EDITIONS'
      when t ~ '^events_' then 'EVENTS'
      when t ~ '^vilo_' then 'VILO'
      when t ~ '^(vildor_|atelier_)' then 'VILDOR'
      when t ~ '^(mtp_|motipy_)' then 'MTP'
      else null end;
    fn := case
      when t ~ '(paiement|payment|stripe|sumup|transaction|remboursement|versement)' then 'paiements'
      when t ~ '(commande|panier|order)' then 'commandes'
      when t ~ '(reservation|rdv|rendez|billet|creneau)' then 'reservations'
      when t ~ '(message|conversation)' then 'messagerie'
      when t ~ '(preinscription|inscription|candidature)' then 'inscriptions'
      when t ~ '(jeu|jeux|partie|salon)' then 'jeux'
      when t ~ '(publication|communication)' then 'publications'
      when t ~ '(ebook|boutique_droit)' then 'livres'
      when t ~ '(club|communaute|membre)' then 'communaute'
      else null end;
    insert into public.bellaia_disponibilite_tables(table_name, pole, fonction) values (t, pole, fn) on conflict (table_name) do nothing;
    execute format('drop trigger if exists bellaia_verrou_maintenance on public.%I', t);
    execute format('create trigger bellaia_verrou_maintenance before insert or update or delete on public.%I for each statement execute function public.bellaia_verrou_maintenance()', t);
  end loop;
end $$;

$MIG$;
  -- Les tables d'essai sont créées AVANT 0178 (voir préambule) et reçoivent donc le déclencheur.
  -- Comptes fictifs de bellaia-test : fondatrice cddc…, cliente 7174…, partenaire b0a4…, assistante 9eb6…
  insert into public.bellaia_roles(user_id, role, statut) values ('717451c1-4d2b-41a7-a5ea-f8f25b53d3b4', 'prestataire', 'actif');  -- cliente + prestataire
  -- A. configuration ouverte : une cliente écrit partout
  perform set_config('request.jwt.claims', json_build_object('sub','c1b65cc2-53e8-4c31-86f6-c0e4285a469b','role','authenticated')::text, true); perform set_config('request.jwt.claim.role', 'authenticated', true); perform set_config('request.jwt.claim.sub', 'c1b65cc2-53e8-4c31-86f6-c0e4285a469b', true);
  execute 'set local role authenticated';
  insert into public.essai_commandes(x) values (1); insert into public.bsh_essai_salons(x) values (1); insert into public.essai_libre(x) values (1);
  r := r || text 'A ouvert : écritures permises OK';
  execute 'reset role';
  -- B. fonctionnalité « commandes » fermée
  perform set_config('request.jwt.claims', json_build_object('sub','cddc9e66-6e0f-4cd9-b7ba-b7d2b4c823d7','role','authenticated')::text, true); perform set_config('request.jwt.claim.sub', 'cddc9e66-6e0f-4cd9-b7ba-b7d2b4c823d7', true);
  update public.bellaia_disponibilite set config = config || '{"fonctions":{"commandes":{"mode":"ferme"}}}' where id = 1;
  perform set_config('request.jwt.claims', json_build_object('sub','c1b65cc2-53e8-4c31-86f6-c0e4285a469b','role','authenticated')::text, true); perform set_config('request.jwt.claim.sub', 'c1b65cc2-53e8-4c31-86f6-c0e4285a469b', true);
  execute 'set local role authenticated';
  insert into public.essai_commandes(x) values (11); r := r || text 'A2 fermeture enregistrée mais verrou désactivé : rien n''est bloqué OK';
  begin update public.bellaia_disponibilite set verrou_actif = true where id = 1; get diagnostics n = row_count; r := r || ('A3 une cliente active le verrou : ' || case when n = 0 then 'refusé (0 ligne) OK' else 'ÉCHEC' end); exception when others then r := r || text 'A3 une cliente active le verrou : refusé OK'; end;
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub','cddc9e66-6e0f-4cd9-b7ba-b7d2b4c823d7','role','authenticated')::text, true); perform set_config('request.jwt.claim.sub', 'cddc9e66-6e0f-4cd9-b7ba-b7d2b4c823d7', true);
  execute 'set local role authenticated';
  update public.bellaia_disponibilite set verrou_actif = true where id = 1;
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub','c1b65cc2-53e8-4c31-86f6-c0e4285a469b','role','authenticated')::text, true); perform set_config('request.jwt.claim.sub', 'c1b65cc2-53e8-4c31-86f6-c0e4285a469b', true);
  execute 'set local role authenticated';
  begin insert into public.essai_commandes(x) values (2); r := r || text 'B1 cliente commande pendant fermeture : ÉCHEC'; exception when others then r := r || ('B1 cliente commande refusée : OK (' || sqlerrm || ')'); end;
  begin update public.essai_commandes set x = 9; r := r || text 'B2 modification depuis un onglet ouvert : ÉCHEC'; exception when others then r := r || text 'B2 modification refusée : OK'; end;
  begin delete from public.essai_commandes; r := r || text 'B3 suppression : ÉCHEC'; exception when others then r := r || text 'B3 suppression refusée : OK'; end;
  insert into public.essai_libre(x) values (2); r := r || text 'B4 table non concernée : permise OK';
  begin perform public.essai_ecrire_definer(); r := r || text 'B5 écriture via fonction de la base : ÉCHEC'; exception when others then r := r || text 'B5 écriture via fonction de la base refusée : OK'; end;
  perform set_config('request.jwt.claims', json_build_object('sub','717451c1-4d2b-41a7-a5ea-f8f25b53d3b4','role','authenticated')::text, true); perform set_config('request.jwt.claim.sub', '717451c1-4d2b-41a7-a5ea-f8f25b53d3b4', true);
  begin insert into public.essai_commandes(x) values (3); r := r || text 'B6 compte cliente+prestataire contourne la fonctionnalité fermée : ÉCHEC'; exception when others then r := r || text 'B6 compte à plusieurs rôles bloqué sur la fonctionnalité fermée : OK'; end;
  perform set_config('request.jwt.claims', json_build_object('sub','cddc9e66-6e0f-4cd9-b7ba-b7d2b4c823d7','role','authenticated')::text, true); perform set_config('request.jwt.claim.sub', 'cddc9e66-6e0f-4cd9-b7ba-b7d2b4c823d7', true);
  insert into public.essai_commandes(x) values (4); r := r || text 'B7 fondatrice : permise OK';
  execute 'reset role';
  perform set_config('request.jwt.claims', '{"role":"service_role"}', true); perform set_config('request.jwt.claim.role', 'service_role', true); perform set_config('request.jwt.claim.sub', '', true);
  execute 'set local role service_role';
  insert into public.essai_commandes(x) values (5); r := r || text 'B8 serveur (confirmation de paiement, clé de service) : permis OK';
  execute 'reset role';
  perform set_config('request.jwt.claims', '', true); perform set_config('request.jwt.claim.role', '', true);
  insert into public.essai_commandes(x) values (6); r := r || text 'B9 opération technique sans jeton (sauvegarde, migration) : permise OK';
  -- C. pôle BSH fermé : partenaire et visiteur bloqués sur une table BSH
  perform set_config('request.jwt.claims', json_build_object('sub','cddc9e66-6e0f-4cd9-b7ba-b7d2b4c823d7','role','authenticated')::text, true); perform set_config('request.jwt.claim.role', 'authenticated', true); perform set_config('request.jwt.claim.sub', 'cddc9e66-6e0f-4cd9-b7ba-b7d2b4c823d7', true);
  update public.bellaia_disponibilite set config = config || '{"fonctions":{},"poles":{"BSH":{"mode":"ferme"}}}' where id = 1;
  perform set_config('request.jwt.claims', json_build_object('sub','b0a44c68-29ba-49df-9139-5643aba04950','role','authenticated')::text, true); perform set_config('request.jwt.claim.sub', 'b0a44c68-29ba-49df-9139-5643aba04950', true);
  execute 'set local role authenticated';
  begin insert into public.bsh_essai_salons(x) values (2); r := r || text 'C1 partenaire sur pôle fermé : ÉCHEC'; exception when others then r := r || text 'C1 partenaire bloquée sur le pôle fermé : OK'; end;
  insert into public.essai_commandes(x) values (7); r := r || text 'C2 autre pôle : permis OK';
  execute 'reset role';
  perform set_config('request.jwt.claims', '{"role":"anon"}', true); perform set_config('request.jwt.claim.role', 'anon', true); perform set_config('request.jwt.claim.sub', '', true);
  execute 'set local role anon';
  begin insert into public.bsh_essai_salons(x) values (3); r := r || text 'C3 visiteur sur pôle fermé : ÉCHEC'; exception when others then r := r || text 'C3 visiteur bloqué sur le pôle fermé : OK'; end;
  execute 'reset role';
  -- D. profil « cliente » fermé : cliente seule bloquée ; cliente+prestataire et partenaire non concernés
  perform set_config('request.jwt.claims', json_build_object('sub','cddc9e66-6e0f-4cd9-b7ba-b7d2b4c823d7','role','authenticated')::text, true); perform set_config('request.jwt.claim.role', 'authenticated', true); perform set_config('request.jwt.claim.sub', 'cddc9e66-6e0f-4cd9-b7ba-b7d2b4c823d7', true);
  update public.bellaia_disponibilite set config = config || '{"poles":{},"profils":{"cliente":{"mode":"ferme"}}}' where id = 1;
  perform set_config('request.jwt.claims', json_build_object('sub','c1b65cc2-53e8-4c31-86f6-c0e4285a469b','role','authenticated')::text, true); perform set_config('request.jwt.claim.sub', 'c1b65cc2-53e8-4c31-86f6-c0e4285a469b', true);
  execute 'set local role authenticated';
  begin insert into public.essai_libre(x) values (3); r := r || text 'D1 cliente (profil fermé) : ÉCHEC'; exception when others then r := r || text 'D1 cliente bloquée (profil fermé) : OK'; end;
  perform set_config('request.jwt.claims', json_build_object('sub','717451c1-4d2b-41a7-a5ea-f8f25b53d3b4','role','authenticated')::text, true); perform set_config('request.jwt.claim.sub', '717451c1-4d2b-41a7-a5ea-f8f25b53d3b4', true);
  insert into public.essai_libre(x) values (4); r := r || text 'D2 cliente+prestataire : profil prestataire ouvert, permise OK';
  perform set_config('request.jwt.claims', json_build_object('sub','b0a44c68-29ba-49df-9139-5643aba04950','role','authenticated')::text, true); perform set_config('request.jwt.claim.sub', 'b0a44c68-29ba-49df-9139-5643aba04950', true);
  insert into public.essai_libre(x) values (5); r := r || text 'D3 partenaire non concernée : permise OK';
  execute 'reset role';
  -- E. lecture seule générale : lecture permise, écriture refusée (assistante), fondatrice permise
  perform set_config('request.jwt.claims', json_build_object('sub','cddc9e66-6e0f-4cd9-b7ba-b7d2b4c823d7','role','authenticated')::text, true); perform set_config('request.jwt.claim.sub', 'cddc9e66-6e0f-4cd9-b7ba-b7d2b4c823d7', true);
  update public.bellaia_disponibilite set config = config || '{"profils":{},"general":{"mode":"lecture_seule"}}' where id = 1;
  perform set_config('request.jwt.claims', json_build_object('sub','9eb6d024-477a-4e41-8ffc-dd8879fd46e9','role','authenticated')::text, true); perform set_config('request.jwt.claim.sub', '9eb6d024-477a-4e41-8ffc-dd8879fd46e9', true);
  execute 'set local role authenticated';
  select count(*) into n from public.essai_libre; r := r || ('E1 lecture seule : lecture permise (' || n || ' lignes) OK');
  begin insert into public.essai_libre(x) values (6); r := r || text 'E2 écriture en lecture seule : ÉCHEC'; exception when others then r := r || text 'E2 écriture refusée en lecture seule : OK'; end;
  execute 'reset role';
  -- F. accès réservé : compte autorisé permis, autre compte refusé
  perform set_config('request.jwt.claims', json_build_object('sub','cddc9e66-6e0f-4cd9-b7ba-b7d2b4c823d7','role','authenticated')::text, true); perform set_config('request.jwt.claim.sub', 'cddc9e66-6e0f-4cd9-b7ba-b7d2b4c823d7', true);
  update public.bellaia_disponibilite set config = config || '{"general":{"mode":"ferme","reserve":true},"autorises":["b0a44c68-29ba-49df-9139-5643aba04950"]}' where id = 1;
  perform set_config('request.jwt.claims', json_build_object('sub','b0a44c68-29ba-49df-9139-5643aba04950','role','authenticated')::text, true); perform set_config('request.jwt.claim.sub', 'b0a44c68-29ba-49df-9139-5643aba04950', true);
  execute 'set local role authenticated';
  insert into public.essai_libre(x) values (7); r := r || text 'F1 accès réservé : compte autorisé permis OK';
  perform set_config('request.jwt.claims', json_build_object('sub','c1b65cc2-53e8-4c31-86f6-c0e4285a469b','role','authenticated')::text, true); perform set_config('request.jwt.claim.sub', 'c1b65cc2-53e8-4c31-86f6-c0e4285a469b', true);
  begin insert into public.essai_libre(x) values (8); r := r || text 'F2 compte non autorisé : ÉCHEC'; exception when others then r := r || text 'F2 compte non autorisé refusé : OK'; end;
  execute 'reset role';
  -- G. maintenance programmée dans le futur : rien n'est encore bloqué
  perform set_config('request.jwt.claims', json_build_object('sub','cddc9e66-6e0f-4cd9-b7ba-b7d2b4c823d7','role','authenticated')::text, true); perform set_config('request.jwt.claim.sub', 'cddc9e66-6e0f-4cd9-b7ba-b7d2b4c823d7', true);
  update public.bellaia_disponibilite set config = config || jsonb_build_object('general', jsonb_build_object('mode','ferme','debut', (now() + interval '1 hour')::text), 'autorises', '[]'::jsonb) where id = 1;
  perform set_config('request.jwt.claims', json_build_object('sub','c1b65cc2-53e8-4c31-86f6-c0e4285a469b','role','authenticated')::text, true); perform set_config('request.jwt.claim.sub', 'c1b65cc2-53e8-4c31-86f6-c0e4285a469b', true);
  execute 'set local role authenticated';
  insert into public.essai_libre(x) values (9); r := r || text 'G maintenance programmée (future) : écriture encore permise OK';
  execute 'reset role';
  -- H. réouverture : tout redevient permis
  perform set_config('request.jwt.claims', json_build_object('sub','cddc9e66-6e0f-4cd9-b7ba-b7d2b4c823d7','role','authenticated')::text, true); perform set_config('request.jwt.claim.sub', 'cddc9e66-6e0f-4cd9-b7ba-b7d2b4c823d7', true);
  update public.bellaia_disponibilite set config = config || '{"general":null,"profils":{},"poles":{},"fonctions":{}}' where id = 1;
  perform set_config('request.jwt.claims', json_build_object('sub','c1b65cc2-53e8-4c31-86f6-c0e4285a469b','role','authenticated')::text, true); perform set_config('request.jwt.claim.sub', 'c1b65cc2-53e8-4c31-86f6-c0e4285a469b', true);
  execute 'set local role authenticated';
  insert into public.essai_commandes(x) values (10); r := r || text 'H réouverture : écritures permises OK';
  execute 'reset role';
  select count(*) into n from information_schema.triggers where trigger_name = 'bellaia_verrou_maintenance' and event_manipulation = 'INSERT';
  r := r || ('I déclencheur posé sur ' || n || ' tables');
  select count(*) into n from public.bellaia_disponibilite_tables where pole is not null or fonction is not null; r := r || ('J tables rattachées à un pôle ou une fonctionnalité : ' || n);
  raise exception 'ESSAI_0178_ANNULE %', array_to_string(r, ' | ');

end $ESSAI$;
