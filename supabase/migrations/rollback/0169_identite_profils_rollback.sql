-- Retour arrière de 0169 : fonction d'origine (copie exacte relevée en production le 14/12/2026) et
-- annulation du seul rattrapage tracé (les dates modifiées depuis par l'intéressé ne sont pas touchées).
begin;
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path to 'public' as $function$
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
update public.profiles p set date_naissance = null, updated_at = now()
from public.zz_trace_0169_dates t where t.id = p.id and p.date_naissance = t.date_reportee;
drop table if exists public.zz_trace_0169_dates;
drop trigger if exists profiles_garde_date_verifiee on public.profiles;
drop function if exists public.profiles_garde_date_verifiee();
commit;
