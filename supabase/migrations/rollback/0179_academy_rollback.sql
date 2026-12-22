-- Retour arrière de 0179 : supprime les tables Academy et leurs règles.
-- ATTENTION : tentatives, évaluations, planning et actions sont supprimés avec les tables (exporter avant) ;
-- les fichiers du compartiment privé ne sont PAS supprimés (le compartiment n'est retiré que s'il est vide).
begin;
do $$ begin if to_regclass('public.bellaia_disponibilite_tables') is not null then delete from public.bellaia_disponibilite_tables where table_name like 'academy\_%'; end if; end $$;
drop policy if exists academy_supports_fondatrice on storage.objects;
delete from storage.buckets b where b.id = 'academy-supports' and not exists (select 1 from storage.objects o where o.bucket_id = b.id);
drop table if exists public.academy_actions;
drop table if exists public.academy_planning;
drop table if exists public.academy_evaluations;
drop table if exists public.academy_tentatives;
drop table if exists public.academy_quiz_reponses;
drop table if exists public.academy_quiz;
drop table if exists public.academy_lecon_competences;
drop table if exists public.academy_competences;
drop table if exists public.academy_supports;
drop table if exists public.academy_lecons;
drop table if exists public.academy_programmes;
drop function if exists public.academy_evaluation_controle();
commit;
