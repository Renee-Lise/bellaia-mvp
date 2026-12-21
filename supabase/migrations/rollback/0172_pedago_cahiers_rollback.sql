-- Retour arrière de 0172 : supprime les tables des cahiers pédagogiques et leurs règles.
-- ATTENTION : les fiches importées, corrigés et progressions sont supprimés avec les tables ; les fichiers du compartiment
-- privé ne sont PAS supprimés (le compartiment n'est retiré que s'il est vide). Faire une sauvegarde avant.
begin;
drop policy if exists pedago_cahiers_fondatrice on storage.objects;
do $$ begin if to_regclass('public.bellaia_disponibilite_tables') is not null then delete from public.bellaia_disponibilite_tables where table_name in ('pedago_collections', 'pedago_fiches', 'pedago_exercices', 'pedago_corriges', 'pedago_progressions'); end if; end $$;
delete from storage.buckets b where b.id = 'pedago-cahiers' and not exists (select 1 from storage.objects o where o.bucket_id = b.id);
drop table if exists public.pedago_progressions;
drop table if exists public.pedago_corriges;
drop table if exists public.pedago_exercices;
drop table if exists public.pedago_fiches;
drop table if exists public.pedago_collections;
drop function if exists public.pedago_fiche_circuit();
commit;
