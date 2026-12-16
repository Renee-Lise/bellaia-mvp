-- Retour arrière de 0131 (sur décision de la fondatrice) : supprime les disponibilités enregistrées.
drop table if exists public.agenda_disponibilites, public.agenda_indisponibilites;
-- Correspondances du verrou de maintenance (0178) ajoutées par 0131
do $$ begin if to_regclass('public.bellaia_disponibilite_tables') is not null then delete from public.bellaia_disponibilite_tables where table_name in ('agenda_disponibilites', 'agenda_indisponibilites'); end if; end $$;
