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
begin;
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
commit;
