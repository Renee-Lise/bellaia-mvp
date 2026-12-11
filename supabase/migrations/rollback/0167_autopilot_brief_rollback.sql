-- Retour arrière de 0167. ATTENTION : supprime l'historique des briefs et les réglages ; exporter avant si nécessaire :
--   select * from public.bellaia_briefs;  select * from public.bellaia_brief_reglages;
drop table if exists public.bellaia_briefs;
drop table if exists public.bellaia_brief_reglages;
