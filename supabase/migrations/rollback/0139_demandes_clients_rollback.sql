-- Retour arrière de 0139. ATTENTION : supprime les demandes déposées (les exporter avant : rapport privé).
drop table if exists public.bellaia_demandes;
drop function if exists public.demande_notifier();
drop function if exists public.demande_controle();
-- Correspondances du verrou de maintenance (0178) ajoutées par 0139
do $$ begin if to_regclass('public.bellaia_disponibilite_tables') is not null then delete from public.bellaia_disponibilite_tables where table_name in ('bellaia_demandes'); end if; end $$;
