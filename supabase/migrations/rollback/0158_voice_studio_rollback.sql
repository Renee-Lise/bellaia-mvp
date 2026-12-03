-- Retour arrière de 0158 (Bellaïa Voice Studio). Ne détruit AUCUNE donnée :
--  • les sessions sont conservées dans la table, mais l'accès est fermé (politiques et droits retirés, garde retirée) ;
--  • le compartiment voix-prive et ses fichiers sont conservés, ses règles d'accès retirées (accès fondatrice via le service seulement).
-- Une base sans aucune session revient exactement à l'état d'avant (table supprimée si vide).
do $$ begin
  drop policy if exists voix_prive_deposer on storage.objects;
  drop policy if exists voix_prive_lire on storage.objects;
  drop policy if exists voix_prive_supprimer on storage.objects;
  if to_regclass('public.editorial_sessions_voix') is not null then
    drop policy if exists voix_lire on public.editorial_sessions_voix;
    drop policy if exists voix_creer on public.editorial_sessions_voix;
    drop policy if exists voix_modifier on public.editorial_sessions_voix;
    drop policy if exists voix_supprimer on public.editorial_sessions_voix;
    revoke all on public.editorial_sessions_voix from anon, authenticated;
    drop trigger if exists editorial_voix_garde on public.editorial_sessions_voix;
    if not exists (select 1 from public.editorial_sessions_voix) then drop table public.editorial_sessions_voix; end if;
  end if;
  -- Compartiment vide : retiré. Si l'hébergeur interdit la suppression directe, il reste PRIVÉ et sans règle d'accès.
  begin
    if not exists (select 1 from storage.objects where bucket_id = 'voix-prive') then delete from storage.buckets where id = 'voix-prive'; end if;
  exception when others then raise notice 'compartiment voix-prive conservé (privé, sans règle d''accès) : %', sqlerrm;
  end;
end $$;
drop function if exists public.editorial_voix_garde();
