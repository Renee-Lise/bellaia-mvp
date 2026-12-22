-- Retour arrière de 0180 : supprime les 6 tables de la vague 2 (0179 reste intacte).
-- ATTENTION : préférences et livrables sont supprimés avec les tables (exporter avant).
begin;
do $$ begin if to_regclass('public.bellaia_disponibilite_tables') is not null then delete from public.bellaia_disponibilite_tables where table_name in ('academy_preferences','academy_livrables','academy_exercices','academy_exercices_corriges','academy_lecon_contenus','academy_criteres'); end if; end $$;
drop table if exists public.academy_exercices_corriges;
drop table if exists public.academy_criteres;
drop table if exists public.academy_lecon_contenus;
drop table if exists public.academy_exercices;
drop table if exists public.academy_livrables;
drop table if exists public.academy_preferences;
commit;
