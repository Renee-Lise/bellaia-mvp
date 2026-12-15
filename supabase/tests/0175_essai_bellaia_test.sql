create or replace function pg_temp.essai_0175() returns text language plpgsql as $f$
declare m text; r text := ''; u1 uuid; u2 uuid; n uuid; ok boolean; v text; nb int;
begin
  select p.id into u1 from profiles p join auth.users a on a.id = p.id where p.role <> 'fondatrice' order by p.created_at limit 1;
  select p.id into u2 from profiles p join auth.users a on a.id = p.id where p.role <> 'fondatrice' and p.id <> u1 order by p.created_at limit 1;
  insert into bellaia_notifications (user_id, type, titre, lu) values (u1, 'test', 'ancienne lue', true), (u1, 'test', 'ancienne non lue', false);
  m := $mig$
alter table public.bellaia_notifications
  add column if not exists etat text not null default 'creee',
  add column if not exists priorite text not null default 'normale',
  add column if not exists pole text,
  add column if not exists canal text not null default 'interne',
  add column if not exists envoyee_le timestamptz,
  add column if not exists recue_le timestamptz,
  add column if not exists lue_le timestamptz,
  add column if not exists traitee_le timestamptz,
  add column if not exists traitee_par uuid,
  add column if not exists rappel_le timestamptz,
  add column if not exists source_table text,
  add column if not exists source_id text;
do $$ begin
  alter table public.bellaia_notifications add constraint bellaia_notifications_etat_chk check (etat in ('creee','envoyee','recue','lue','traitee','echec'));
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.bellaia_notifications add constraint bellaia_notifications_priorite_chk check (priorite in ('urgente','importante','normale'));
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.bellaia_notifications add constraint bellaia_notifications_canal_chk check (canal in ('interne','push','email','sms','whatsapp','voix'));
exception when duplicate_object then null; end $$;
update public.bellaia_notifications set etat = 'lue' where lu is true and etat = 'creee';
create or replace function public.bellaia_notifications_cycle()
returns trigger language plpgsql set search_path to 'public' as $$
declare rang_ancien int; rang_nouveau int;
  rangs constant jsonb := '{"creee":0,"envoyee":1,"echec":1,"recue":2,"lue":3,"traitee":4}';
begin
  if tg_op = 'UPDATE' and new.lu is true and old.lu is distinct from true and new.etat = old.etat and old.etat in ('creee','envoyee','recue') then
    new.etat := 'lue';
  end if;
  if tg_op = 'UPDATE' then
    rang_ancien := (rangs->>old.etat)::int; rang_nouveau := (rangs->>new.etat)::int;
    if rang_nouveau < rang_ancien then
      raise exception 'Notification : passage de « % » à « % » refusé (une étape ne recule jamais).', old.etat, new.etat;
    end if;
    if new.etat = 'traitee' and old.etat <> 'traitee' then new.traitee_le := coalesce(new.traitee_le, now()); new.traitee_par := coalesce(new.traitee_par, auth.uid()); end if;
    if new.etat in ('lue','traitee') and old.etat not in ('lue','traitee') then new.lue_le := coalesce(new.lue_le, now()); end if;
    if new.etat = 'envoyee' and old.etat = 'creee' then new.envoyee_le := coalesce(new.envoyee_le, now()); end if;
    if new.etat = 'recue' and old.etat in ('creee','envoyee') then new.recue_le := coalesce(new.recue_le, now()); end if;
  end if;
  new.lu := new.etat in ('lue','traitee');
  return new;
end $$;
drop trigger if exists bellaia_notifications_cycle on public.bellaia_notifications;
create trigger bellaia_notifications_cycle before insert or update on public.bellaia_notifications
  for each row execute function public.bellaia_notifications_cycle();
create index if not exists bellaia_notifications_a_traiter on public.bellaia_notifications (user_id, etat, priorite) where etat not in ('traitee');
create table if not exists public.bellaia_notifications_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  canaux jsonb not null default '{"interne": true, "push": false, "email": false, "sms": false, "whatsapp": false, "voix": false}',
  poles_coupes text[] not null default '{}',
  silence_debut time,
  silence_fin time,
  lecture_vocale boolean not null default false,
  modifie_le timestamptz not null default now()
);
alter table public.bellaia_notifications_preferences enable row level security;
drop policy if exists "preferences : chacun les siennes" on public.bellaia_notifications_preferences;
create policy "preferences : chacun les siennes" on public.bellaia_notifications_preferences
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke all on public.bellaia_notifications_preferences from anon;
create table if not exists public.bellaia_consentements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  finalite text not null check (finalite in ('notifications_service','informations_commerciales','newsletter','partage_partenaires','publication_photos','mesure_audience')),
  canal text not null check (canal in ('interne','push','email','sms','whatsapp','courrier','aucun')),
  accorde boolean not null,
  version_texte text not null check (length(trim(version_texte)) > 0),
  source text not null default 'application' check (source in ('application','formulaire','oral_confirme_ecrit','import')),
  cree_le timestamptz not null default clock_timestamp()   -- heure réelle de chaque ligne (ordre sûr même dans une transaction)
);
create index if not exists bellaia_consentements_courant on public.bellaia_consentements (user_id, finalite, canal, cree_le desc);
alter table public.bellaia_consentements enable row level security;
drop policy if exists "consentements : lire les siens" on public.bellaia_consentements;
create policy "consentements : lire les siens" on public.bellaia_consentements
  for select to authenticated using (user_id = auth.uid() or public.is_fondatrice());
drop policy if exists "consentements : enregistrer les siens" on public.bellaia_consentements;
create policy "consentements : enregistrer les siens" on public.bellaia_consentements
  for insert to authenticated with check (user_id = auth.uid());
revoke all on public.bellaia_consentements from anon;
revoke update, delete on public.bellaia_consentements from authenticated;
create or replace function public.bellaia_consentement_actif(p_user uuid, p_finalite text, p_canal text)
returns boolean language sql stable security definer set search_path to 'public' as $$
  select coalesce((select c.accorde from public.bellaia_consentements c
    where c.user_id = p_user and c.finalite = p_finalite and c.canal = p_canal
    order by c.cree_le desc, c.id desc limit 1), false)
  where p_user = auth.uid() or public.is_fondatrice() or auth.uid() is null;
$$;
revoke all on function public.bellaia_consentement_actif(uuid, text, text) from public, anon;
grant execute on function public.bellaia_consentement_actif(uuid, text, text) to authenticated;
alter table public.bellaia_notifications add column if not exists nature text not null default 'service';
do $$ begin
  alter table public.bellaia_notifications add constraint bellaia_notifications_nature_chk check (nature in ('service','commerciale'));
exception when duplicate_object then null; end $$;
create or replace function public.bellaia_notifications_garde_commerciale()
returns trigger language plpgsql security definer set search_path to 'public' as $$
declare verifier boolean := false; accorde boolean;
begin
  if new.nature = 'commerciale' then
    if tg_op = 'INSERT' then verifier := true;
    elsif old.nature is distinct from 'commerciale' or new.canal is distinct from old.canal or (new.etat = 'envoyee' and old.etat is distinct from 'envoyee') then verifier := true;
    end if;
  end if;
  if verifier then
    select c.accorde into accorde from public.bellaia_consentements c
      where c.user_id = new.user_id and c.finalite = 'informations_commerciales' and c.canal = new.canal
      order by c.cree_le desc, c.id desc limit 1;
    if not coalesce(accorde, false) then
      raise exception 'Communication commerciale refusée : aucun consentement en vigueur pour le canal « % ».', new.canal;
    end if;
  end if;
  return new;
end $$;
revoke all on function public.bellaia_notifications_garde_commerciale() from public, anon, authenticated;
drop trigger if exists bellaia_notifications_garde_commerciale on public.bellaia_notifications;
create trigger bellaia_notifications_garde_commerciale before insert or update on public.bellaia_notifications
  for each row execute function public.bellaia_notifications_garde_commerciale();
$mig$;
  execute m;
  execute m;
  select count(*) into nb from bellaia_notifications where titre = 'ancienne lue' and etat = 'lue' and lue_le is null;
  r := r || '1 reprise lue (date inconnue laissee vide)=' || nb || '; ';
  select count(*) into nb from bellaia_notifications where titre = 'ancienne non lue' and etat = 'creee' and lu = false;
  r := r || '2 reprise non lue=' || nb || '; ';
  select count(*) into nb from bellaia_notifications where titre in ('ancienne lue','ancienne non lue') and nature = 'service';
  r := r || '24 existantes = service=' || nb || '; ';
  select count(*) into nb from bellaia_consentements; r := r || '25 aucun consentement deduit (lignes avant tout geste)=' || nb || '; ';
  perform set_config('request.jwt.claims', json_build_object('sub', u1, 'role','authenticated')::text, true); perform set_config('request.jwt.claim.sub', u1::text, true);
  set local role authenticated;
  insert into bellaia_notifications (user_id, type, titre, priorite, pole) values (u1, 'commande', 'Nouvelle commande', 'importante', 'FOOD') returning id into n;
  select format('%s/%s', etat, lu) into v from bellaia_notifications where id = n; r := r || '3 creation=' || v || '; ';
  update bellaia_notifications set lu = true where id = n;
  select format('%s/%s/%s', etat, lu, lue_le is not null) into v from bellaia_notifications where id = n; r := r || '4 ancien lu=true=' || v || '; ';
  ok := true; begin update bellaia_notifications set etat = 'creee' where id = n; exception when others then ok := false; end;
  r := r || '5 recul refuse=' || case when ok then 'NON(KO)' else 'OUI(OK)' end || '; ';
  update bellaia_notifications set etat = 'traitee' where id = n;
  select format('%s/%s/%s', etat, traitee_le is not null, traitee_par = u1) into v from bellaia_notifications where id = n; r := r || '6 traitee=' || v || '; ';
  ok := true; begin insert into bellaia_notifications (user_id, type, titre, etat) values (u1, 't', 'x', 'inventee'); exception when others then ok := false; end;
  r := r || '7 etat invalide refuse=' || case when ok then 'NON(KO)' else 'OUI(OK)' end || '; ';
  ok := true; begin insert into bellaia_notifications (user_id, type, titre) values (u2, 't', 'pour autrui'); exception when others then ok := false; end;
  r := r || '8 notification pour autrui refusee=' || case when ok then 'NON(KO)' else 'OUI(OK)' end || '; ';
  insert into bellaia_notifications_preferences (user_id, lecture_vocale) values (u1, true);
  ok := true; begin insert into bellaia_notifications_preferences (user_id) values (u2); exception when others then ok := false; end;
  r := r || '9 preferences d autrui refusees=' || case when ok then 'NON(KO)' else 'OUI(OK)' end || '; ';
  select format('%s', canaux->>'push') into v from bellaia_notifications_preferences where user_id = u1; r := r || '10 push par defaut=' || v || '; ';
  insert into bellaia_consentements (user_id, finalite, canal, accorde, version_texte) values (u1, 'informations_commerciales', 'email', true, 'v1-15/12/2026');
  r := r || '11 actif apres accord=' || coalesce(bellaia_consentement_actif(u1, 'informations_commerciales', 'email')::text, 'null') || '; ';
  r := r || '12 sms sans ligne=' || coalesce(bellaia_consentement_actif(u1, 'informations_commerciales', 'sms')::text, 'null') || '; ';
  insert into bellaia_consentements (user_id, finalite, canal, accorde, version_texte) values (u1, 'informations_commerciales', 'email', false, 'v1-15/12/2026');
  r := r || '13 apres retrait=' || coalesce(bellaia_consentement_actif(u1, 'informations_commerciales', 'email')::text, 'null') || '; ';
  ok := true; begin update bellaia_consentements set accorde = true where user_id = u1; exception when others then ok := false; end;
  r := r || '14 reecriture refusee=' || case when ok then 'NON(KO)' else 'OUI(OK)' end || '; ';
  ok := true; begin delete from bellaia_consentements where user_id = u1; exception when others then ok := false; end;
  r := r || '15 suppression refusee=' || case when ok then 'NON(KO)' else 'OUI(OK)' end || '; ';
  ok := true; begin insert into bellaia_consentements (user_id, finalite, canal, accorde, version_texte) values (u2, 'newsletter', 'email', true, 'v1'); exception when others then ok := false; end;
  r := r || '16 consentement pour autrui refuse=' || case when ok then 'NON(KO)' else 'OUI(OK)' end || '; ';
  ok := true; begin insert into bellaia_consentements (user_id, finalite, canal, accorde, version_texte) values (u1, 'newsletter', 'email', true, ' '); exception when others then ok := false; end;
  r := r || '17 sans version de texte refuse=' || case when ok then 'NON(KO)' else 'OUI(OK)' end || '; ';
  r := r || '18 controle sur autrui=' || coalesce(bellaia_consentement_actif(u2, 'newsletter', 'email')::text, 'null (refuse)') || '; ';
  ok := true; begin insert into bellaia_notifications (user_id, type, titre, nature, canal) values (u1, 'promo', 'Offre', 'commerciale', 'email'); exception when others then ok := false; end;
  r := r || '26 commerciale apres retrait refusee=' || case when ok then 'NON(KO)' else 'OUI(OK)' end || '; ';
  ok := true; begin insert into bellaia_notifications (user_id, type, titre, nature, canal) values (u1, 'promo', 'Offre', 'commerciale', 'sms'); exception when others then ok := false; end;
  r := r || '27 commerciale sans consentement du canal refusee=' || case when ok then 'NON(KO)' else 'OUI(OK)' end || '; ';
  insert into bellaia_consentements (user_id, finalite, canal, accorde, version_texte) values (u1, 'informations_commerciales', 'email', true, 'v1-15/12/2026');
  insert into bellaia_notifications (user_id, type, titre, nature, canal) values (u1, 'promo', 'Offre accordee', 'commerciale', 'email') returning id into n;
  r := r || '28 commerciale avec consentement creee=OK; ';
  insert into bellaia_consentements (user_id, finalite, canal, accorde, version_texte) values (u1, 'informations_commerciales', 'email', false, 'v1-15/12/2026');
  ok := true; begin update bellaia_notifications set etat = 'envoyee' where id = n; exception when others then ok := false; end;
  r := r || '29 envoi apres retrait immediatement refuse=' || case when ok then 'NON(KO)' else 'OUI(OK)' end || '; ';
  ok := true; begin insert into bellaia_notifications (user_id, type, titre, nature) values (u1, 't', 'x', 'publicite'); exception when others then ok := false; end;
  r := r || '30 nature invalide refusee=' || case when ok then 'NON(KO)' else 'OUI(OK)' end || '; ';
  insert into bellaia_notifications (user_id, type, titre, canal) values (u1, 'commande', 'Service sans consentement', 'email');
  r := r || '31 notification de service sans consentement commercial=OK; ';
  select count(*) into nb from bellaia_consentements where user_id = u1 and finalite = 'informations_commerciales';
  r := r || '32 historique accords et retraits conserve=' || nb || '; ';
  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub','cddc9e66-6e0f-4cd9-b7ba-b7d2b4c823d7','role','authenticated')::text, true); perform set_config('request.jwt.claim.sub', 'cddc9e66-6e0f-4cd9-b7ba-b7d2b4c823d7', true);
  set local role authenticated;
  select count(*) into nb from bellaia_consentements where user_id = u1; r := r || '19 fondatrice lit le journal=' || nb || '; ';
  select count(*) into nb from bellaia_notifications_preferences where user_id = u1; r := r || '20 fondatrice ne lit pas les preferences privees=' || nb || '; ';
  reset role; perform set_config('request.jwt.claims', '', true); perform set_config('request.jwt.claim.sub', '', true);
  set local role anon;
  ok := true; begin select count(*) into nb from bellaia_consentements; exception when others then ok := false; end;
  r := r || '21 anonyme bloque=' || case when ok then 'NON(KO)' else 'OUI(OK)' end || '; ';
  reset role;
  execute $rb$
drop trigger if exists bellaia_notifications_garde_commerciale on public.bellaia_notifications;
drop function if exists public.bellaia_notifications_garde_commerciale();
drop function if exists public.bellaia_consentement_actif(uuid, text, text);
drop table if exists public.bellaia_consentements;
drop table if exists public.bellaia_notifications_preferences;
drop trigger if exists bellaia_notifications_cycle on public.bellaia_notifications;
drop function if exists public.bellaia_notifications_cycle();
drop index if exists public.bellaia_notifications_a_traiter;
alter table public.bellaia_notifications
  drop constraint if exists bellaia_notifications_etat_chk,
  drop constraint if exists bellaia_notifications_priorite_chk,
  drop constraint if exists bellaia_notifications_canal_chk,
  drop constraint if exists bellaia_notifications_nature_chk,
  drop column if exists etat, drop column if exists priorite, drop column if exists pole, drop column if exists canal,
  drop column if exists envoyee_le, drop column if exists recue_le, drop column if exists lue_le, drop column if exists traitee_le,
  drop column if exists traitee_par, drop column if exists rappel_le, drop column if exists source_table, drop column if exists source_id, drop column if exists nature;
$rb$;
  select count(*) into nb from information_schema.columns where table_name = 'bellaia_notifications' and column_name = 'etat';
  r := r || '22 retour arriere colonnes=' || nb || ' tables=' || (select count(*) from pg_tables where tablename in ('bellaia_consentements','bellaia_notifications_preferences')) || ' lu conserve=' || (select count(*) from bellaia_notifications where titre = 'Nouvelle commande' and lu) || '; ';
  r := r || '23 double application initiale sans erreur=OK';
  raise exception 'ESSAI_ANNULE %', r;
end $f$;
select pg_temp.essai_0175();