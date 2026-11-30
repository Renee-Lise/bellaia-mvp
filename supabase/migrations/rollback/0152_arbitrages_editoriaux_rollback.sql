-- Retour arrière de 0152 : la table n'est supprimée que si elle est vide ; sinon accès fermé, données conservées.
do $$ begin
  if to_regclass('public.ss_arbitrages') is not null then
    if exists (select 1 from public.ss_arbitrages) then
      raise notice 'ss_arbitrages conservée (données présentes), accès fermé';
      execute 'drop policy if exists ss_arbitrages_studio on public.ss_arbitrages';
      execute 'revoke all on public.ss_arbitrages from anon, authenticated';
    else
      drop table public.ss_arbitrages;
    end if;
  end if;
end $$;
drop function if exists public.ss_arbitrages_garde() cascade;
