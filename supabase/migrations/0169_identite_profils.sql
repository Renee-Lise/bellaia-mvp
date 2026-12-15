-- 0169 — Bellaïa Identity : création de profil fidèle aux informations saisies (14/12/2026).
-- PRÉPARÉE, NON APPLIQUÉE EN PRODUCTION (GO de la fondatrice requis ; sauvegarde COMPLET avant application).
-- Constat (lecture seule, 14/12) : 14 profils ; 5 sans prénom, 6 sans nom, 13 sans date de naissance alors que
-- 8 d'entre eux l'avaient saisie à l'inscription (métadonnées du compte). Cause : le déclencheur ne recopiait pas
-- la date de naissance et l'insertion de la route d'inscription entrait en conflit avec lui (perte silencieuse).
-- Effets :
--   1. handle_new_user recopie prénom, nom, téléphone (espaces retirés) ET date de naissance déclarée.
--      age_verifi reste FALSE : une date déclarée n'est jamais une preuve de majorité.
--   2. Rattrapage : la date de naissance déclarée à l'inscription est reportée dans les profils qui ne l'ont pas
--      (aucune valeur inventée ; seulement les métadonnées existantes, format AAAA-MM-JJ valide). Aucun profil
--      supprimé ni recréé ; identifiants inchangés ; prénoms et noms vides non modifiés (complétés par l'intéressé).
--   3. (ajout du 15/12/2026, condition « âge déclaré ≠ majorité vérifiée ») : une fois l'âge VÉRIFIÉ, la date de naissance
--      ne peut plus être modifiée que par la fondatrice (refus explicite, jamais de remise à zéro silencieuse) ;
--      une date déclarée seule n'ouvre toujours aucun accès adulte (ss_est_adulte exige age_verifi, verrouillé par 0134).
-- Retour arrière : rollback/0169_identite_profils_rollback.sql (fonction d'origine ; dates rattrapées remises à NULL
-- grâce à la table de trace).

begin;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path to 'public' as $$
declare dn date;
begin
  begin
    dn := nullif(trim(coalesce(new.raw_user_meta_data->>'date_naissance', '')), '')::date;
  exception when others then dn := null;
  end;
  insert into public.profiles (id, prenom, nom, telephone, date_naissance, role, statut, age_verifi, created_at, updated_at)
  values (new.id,
          trim(coalesce(new.raw_user_meta_data->>'prenom', '')),
          trim(coalesce(new.raw_user_meta_data->>'nom', '')),
          trim(coalesce(new.raw_user_meta_data->>'telephone', '')),
          dn,
          'cliente', 'actif', false, now(), now())
  on conflict (id) do nothing;
  return new;
end $$;

-- Trace du rattrapage (permet un retour arrière exact)
create table if not exists public.zz_trace_0169_dates (id uuid primary key, date_avant date, date_reportee date, le timestamptz not null default now());
alter table public.zz_trace_0169_dates enable row level security;
revoke all on public.zz_trace_0169_dates from anon, authenticated;

with candidats as (
  select p.id, (u.raw_user_meta_data->>'date_naissance') as d
  from public.profiles p join auth.users u on u.id = p.id
  where p.date_naissance is null
    and coalesce(u.raw_user_meta_data->>'date_naissance', '') ~ '^\d{4}-\d{2}-\d{2}$'
), ins as (
  insert into public.zz_trace_0169_dates (id, date_avant, date_reportee)
  select id, null, d::date from candidats
  on conflict (id) do nothing
  returning id, date_reportee
)
update public.profiles p set date_naissance = ins.date_reportee, updated_at = now()
from ins where ins.id = p.id and p.date_naissance is null;

-- 3. Date de naissance d'un profil dont l'âge est vérifié : modifiable par la fondatrice seule.
create or replace function public.profiles_garde_date_verifiee()
returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if auth.uid() is null or public.is_fondatrice() then return new; end if;
  if old.age_verifi is true and new.date_naissance is distinct from old.date_naissance then
    raise exception 'Âge vérifié : la date de naissance ne peut être modifiée que par la fondatrice (nouvelle vérification nécessaire).';
  end if;
  return new;
end $$;
drop trigger if exists profiles_garde_date_verifiee on public.profiles;
create trigger profiles_garde_date_verifiee before update on public.profiles
  for each row execute function public.profiles_garde_date_verifiee();

commit;
