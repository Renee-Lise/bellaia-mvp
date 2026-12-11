-- ═══════════════════════════════════════════════════════════
-- 0165 — Bellaïa Caisse : sessions (fond, comptage, écart) et journal des ventes INALTÉRABLE (ajout seul, chaînage SHA-256).
-- PRÉPARÉE, NON APPLIQUÉE EN PRODUCTION (bellaia-test d'abord ; production sur GO de la fondatrice).
-- Logiciel NON CERTIFIÉ (pas d'attestation NF525) : le ticket le mentionne ; avis de l'expert-comptable avant tout usage
-- fiscal. Une vente ne se modifie ni ne se supprime : une annulation est une vente inverse liée (annule_vente_id).
-- Accès : fondatrice, ou personne ayant la permission « caisse.utiliser » (accordée par la fondatrice). Montants en centimes.
-- Strictement additive, idempotente. Retour arrière : rollback/0165_bellaia_caisse_rollback.sql
-- ═══════════════════════════════════════════════════════════
create table if not exists public.caisse_sessions (
  id uuid primary key default gen_random_uuid(),
  pole text not null check (pole ~ '^[A-Z_]{2,20}$'),
  ouverte_par uuid not null default auth.uid(),
  ouverte_le timestamptz not null default now(),
  fond_centimes integer not null check (fond_centimes >= 0),
  fermee_par uuid, fermee_le timestamptz,
  compte_centimes integer check (compte_centimes is null or compte_centimes >= 0),
  attendu_centimes integer, ecart_centimes integer,
  commentaire text check (commentaire is null or char_length(commentaire) <= 500),
  statut text not null default 'ouverte' check (statut in ('ouverte', 'fermee'))
);
create unique index if not exists caisse_une_session_ouverte_par_pole on public.caisse_sessions (pole) where statut = 'ouverte';

create table if not exists public.caisse_ventes (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.caisse_sessions(id),
  numero text not null unique check (numero ~ '^C-[0-9]{8}-[0-9]{4}$'),
  pole text not null,
  cree_par uuid not null default auth.uid(),
  cree_le timestamptz not null default now(),
  total_centimes integer not null,
  rendu_centimes integer not null default 0 check (rendu_centimes >= 0),
  lignes jsonb not null check (jsonb_typeof(lignes) = 'array' and jsonb_array_length(lignes) > 0),
  paiements jsonb not null check (jsonb_typeof(paiements) = 'array'),
  annule_vente_id uuid references public.caisse_ventes(id),
  empreinte_precedente text,
  empreinte text not null default ''
);
create unique index if not exists caisse_une_annulation_par_vente on public.caisse_ventes (annule_vente_id) where annule_vente_id is not null;

-- Droit vérifié POUR LE PÔLE de la caisse (permission « caisse.utiliser » accordée pour ce pôle, ou pour « * »).
create or replace function public.caisse_peut(p_pole text) returns boolean
language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and (public.is_fondatrice() or public.a_permission('caisse.utiliser', p_pole));
$$;
revoke execute on function public.caisse_peut(text) from public, anon;
grant execute on function public.caisse_peut(text) to authenticated;

-- Chaînage : chaque vente porte l'empreinte de la précédente (même pôle) ; toute altération du journal devient détectable.
create or replace function public.caisse_ventes_chainer() returns trigger
language plpgsql security definer set search_path = public as $$
declare prec text; s public.caisse_sessions%rowtype;
begin
  select * into s from public.caisse_sessions where id = new.session_id;
  if not found or s.statut <> 'ouverte' then raise exception 'Caisse fermée : ouvrir une session'; end if;
  if s.pole <> new.pole then raise exception 'Vente et session de pôles différents'; end if;
  if new.annule_vente_id is not null and new.total_centimes >= 0 then raise exception 'Une annulation est une vente négative'; end if;
  if new.annule_vente_id is null and new.total_centimes <= 0 then raise exception 'Une vente est positive'; end if;
  new.cree_le := now(); new.cree_par := auth.uid();
  perform pg_advisory_xact_lock(hashtext('caisse:' || new.pole));
  select empreinte into prec from public.caisse_ventes where pole = new.pole order by cree_le desc, numero desc limit 1;
  new.empreinte_precedente := prec;
  new.empreinte := encode(sha256(convert_to(coalesce(prec, '') || '|' || new.numero || '|' || new.total_centimes || '|' || new.rendu_centimes || '|' || new.lignes::text || '|' || new.paiements::text || '|' || coalesce(new.annule_vente_id::text, ''), 'UTF8')), 'hex');
  return new;
end $$;
drop trigger if exists trg_caisse_ventes_chainer on public.caisse_ventes;
create trigger trg_caisse_ventes_chainer before insert on public.caisse_ventes for each row execute function public.caisse_ventes_chainer();
create or replace function public.caisse_ventes_inalterables() returns trigger
language plpgsql set search_path = public as $$ begin raise exception 'Journal de caisse : ni modification ni suppression (annuler par une vente inverse)'; end $$;
drop trigger if exists trg_caisse_ventes_inalterables on public.caisse_ventes;
create trigger trg_caisse_ventes_inalterables before update or delete on public.caisse_ventes for each row execute function public.caisse_ventes_inalterables();

-- Clôture : calculée par la base (espèces nettes), jamais saisie ; une session fermée ne se rouvre pas.
create or replace function public.caisse_cloturer(p_session uuid, p_compte integer, p_commentaire text default null) returns public.caisse_sessions
language plpgsql security definer set search_path = public as $$
declare s public.caisse_sessions%rowtype; esp bigint;
begin
  select * into s from public.caisse_sessions where id = p_session for update;
  if not found or s.statut <> 'ouverte' then raise exception 'Session introuvable ou déjà fermée'; end if;
  if not public.caisse_peut(s.pole) then raise exception 'Accès refusé'; end if;
  if p_compte is null or p_compte < 0 then raise exception 'Montant compté obligatoire'; end if;
  select coalesce(sum((p->>'montant_centimes')::bigint) filter (where p->>'mode' = 'especes'), 0) - coalesce((select sum(rendu_centimes) from public.caisse_ventes where session_id = s.id), 0)
    into esp from public.caisse_ventes v, jsonb_array_elements(v.paiements) p where v.session_id = s.id;
  update public.caisse_sessions set statut = 'fermee', fermee_le = now(), fermee_par = auth.uid(), compte_centimes = p_compte,
    attendu_centimes = s.fond_centimes + esp, ecart_centimes = p_compte - (s.fond_centimes + esp), commentaire = nullif(btrim(coalesce(p_commentaire, '')), '')
    where id = s.id returning * into s;
  return s;
end $$;
revoke execute on function public.caisse_cloturer(uuid, integer, text) from public, anon;
grant execute on function public.caisse_cloturer(uuid, integer, text) to authenticated;
create or replace function public.caisse_sessions_garde() returns trigger
language plpgsql set search_path = public as $$
begin
  if tg_op = 'DELETE' then raise exception 'Session de caisse : suppression interdite'; end if;
  if old.statut = 'fermee' then raise exception 'Session fermée : non modifiable'; end if;
  if current_user in ('authenticated', 'anon') then raise exception 'Clôture uniquement par caisse_cloturer'; end if;
  return new;
end $$;
drop trigger if exists trg_caisse_sessions_garde on public.caisse_sessions;
create trigger trg_caisse_sessions_garde before update or delete on public.caisse_sessions for each row execute function public.caisse_sessions_garde();

alter table public.caisse_sessions enable row level security;
alter table public.caisse_ventes enable row level security;
revoke all on public.caisse_sessions, public.caisse_ventes from anon;
revoke update, delete, truncate on public.caisse_sessions, public.caisse_ventes from authenticated;
grant select, insert on public.caisse_sessions, public.caisse_ventes to authenticated;
drop policy if exists caisse_sessions_acces on public.caisse_sessions;
drop policy if exists caisse_ventes_acces on public.caisse_ventes;
create policy caisse_sessions_acces on public.caisse_sessions for all to authenticated using (public.caisse_peut(pole)) with check (public.caisse_peut(pole) and ouverte_par = auth.uid());
create policy caisse_ventes_acces on public.caisse_ventes for all to authenticated using (public.caisse_peut(pole)) with check (public.caisse_peut(pole));
drop function if exists public.caisse_peut();  -- ancienne version sans pôle (bellaia-test du 11/12)
comment on table public.caisse_ventes is 'Journal de caisse inaltérable (ajout seul, chaînage SHA-256). Logiciel non certifié NF525.';
