do $ESSAI$
declare r text[] := '{}'; n int; ok boolean; j jsonb;
begin
  execute $MIG$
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
  perform set_config('request.jwt.claims', json_build_object('sub','00000000-0000-0000-0000-00000000abcd','role','authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000abcd', true);
  execute 'set local role authenticated';
  update public.bellaia_disponibilite set config = jsonb_set(config,'{general}','{"mode":"ferme"}') where id = 1; get diagnostics n = row_count;
  r := r || ('A compte sans droit modifie : ' || case when n = 0 then 'refusé (0 ligne) OK' else 'ÉCHEC' end);
  perform set_config('request.jwt.claims', json_build_object('sub','cddc9e66-6e0f-4cd9-b7ba-b7d2b4c823d7','role','authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', 'cddc9e66-6e0f-4cd9-b7ba-b7d2b4c823d7', true);
  update public.bellaia_disponibilite set config = config || jsonb_build_object('poles', jsonb_build_object('BSH', jsonb_build_object('mode','ferme')), 'autorises', jsonb_build_array('00000000-0000-0000-0000-00000000abcd'), 'resume', 'fermeture pôle BSH') where id = 1;
  select version into n from public.bellaia_disponibilite; r := r || text ('B fondatrice ferme BSH : version ' || n);
  begin update public.bellaia_disponibilite set config = config || '{"profils":{"fondatrice":{"mode":"ferme"}}}' where id = 1; r := r || text 'C fermer la fondatrice : ÉCHEC'; exception when others then r := r || text 'C fermer la fondatrice refusé : OK'; end;
  select count(*) into n from public.bellaia_disponibilite_journal; r := r || text ('D journal : ' || n || ' entrée(s)');
  begin update public.bellaia_disponibilite_journal set resume='x'; get diagnostics n = row_count; r := r || text ('E journal : ' || n || ' ligne modifiée ' || case when n = 0 then 'OK' else 'ÉCHEC' end); exception when others then r := r || text 'E journal en ajout seul : OK'; end;
  begin delete from public.bellaia_disponibilite where id = 1; get diagnostics n = row_count; r := r || text ('F suppression : ' || n || ' ligne supprimée ' || case when n = 0 then 'OK' else 'ÉCHEC' end); exception when others then r := r || text 'F suppression refusée : OK'; end;
  execute 'reset role';
  execute 'set local role anon';
  select public.disponibilite_publique() into j;
  r := r || text ('G lecture publique (anon) : pôle BSH ' || coalesce(j#>>'{poles,BSH,mode}','?') || ', comptes autorisés masqués : ' || case when jsonb_array_length(j->'autorises') = 0 then 'OK' else 'ÉCHEC' end);
  begin perform 1 from public.bellaia_disponibilite; r := r || text 'H anon lit la table : ÉCHEC'; exception when others then r := r || text 'H anon sans accès direct à la table : OK'; end;
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub','00000000-0000-0000-0000-00000000abcd','role','authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000abcd', true);
  execute 'set local role authenticated';
  select public.disponibilite_compte_autorise() into ok; r := r || text ('I compte listé reconnu autorisé : ' || case when ok then 'OK' else 'ÉCHEC' end);
  perform set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000ee', true);
  select public.disponibilite_compte_autorise() into ok; r := r || text ('J autre compte non autorisé : ' || case when not ok then 'OK' else 'ÉCHEC' end);
  execute 'reset role';
  raise exception 'ESSAI_0177_ANNULE %', array_to_string(r, ' | ');
end $ESSAI$;