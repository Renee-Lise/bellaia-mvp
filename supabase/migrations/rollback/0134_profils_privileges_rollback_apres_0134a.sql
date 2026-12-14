-- Retour arrière de 0134 À UTILISER EN PRODUCTION (14/12/2026) : rétablit EXACTEMENT l'état relevé le 14/12/2026,
-- c'est-à-dire APRÈS 0134a (rôle « cliente » forcé à l'inscription). Ne réintroduit donc PAS la faille d'inscription.
-- (L'ancien fichier 0134_profils_privileges_rollback.sql rétablit l'état du 23/11, antérieur à 0134a : ne pas l'utiliser en production.)
begin;
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path to 'public' as $function$
begin
  insert into public.profiles (id, prenom, nom, telephone, role, statut, age_verifi, created_at, updated_at)
  values (new.id,
          coalesce(new.raw_user_meta_data->>'prenom', ''),
          coalesce(new.raw_user_meta_data->>'nom', ''),
          coalesce(new.raw_user_meta_data->>'telephone', ''),
          'cliente', 'actif', false, now(), now())
  on conflict (id) do nothing;
  return new;
end $function$;

create or replace function public.profiles_verrou_champs_sensibles() returns trigger
language plpgsql security definer set search_path to 'public' as $function$
begin
  if not public.est_staff_bellaia() then
    new.role       := old.role;
    new.statut     := old.statut;
    new.age_verifi := old.age_verifi;
    if new.membership_status is distinct from old.membership_status then
      if coalesce(old.membership_status, 'customer') = 'customer'
         and new.membership_status = 'member_pending' then
        null;
      else
        new.membership_status := old.membership_status;
      end if;
    end if;
  end if;
  return new;
end;
$function$;
drop trigger if exists verrouiller_champs_sensibles_profiles on public.profiles;
create trigger verrouiller_champs_sensibles_profiles before update on public.profiles
  for each row execute function public.profiles_verrou_champs_sensibles();

drop policy if exists profiles_staff_lecture on public.profiles;
drop policy if exists profiles_staff_maj on public.profiles;
drop policy if exists profiles_fondatrice_tout on public.profiles;
drop policy if exists profiles_staff_all on public.profiles;
create policy profiles_staff_all on public.profiles for all using (public.est_staff_bellaia()) with check (public.est_staff_bellaia());
commit;
