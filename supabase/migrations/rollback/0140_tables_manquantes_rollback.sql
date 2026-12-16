-- Retour arrière de 0140 : supprime les trois tables créées (et leurs données). À n'exécuter qu'après export.
drop table if exists public.pre_comptabilite;
drop table if exists public.webhook_logs;
drop table if exists public.notifications;
-- Correspondances du verrou de maintenance (0178) ajoutées par 0140
do $$ begin if to_regclass('public.bellaia_disponibilite_tables') is not null then delete from public.bellaia_disponibilite_tables where table_name in ('notifications', 'webhook_logs', 'pre_comptabilite'); end if; end $$;
