-- Retour arrière de 0177. Exporter d'abord bellaia_disponibilite_journal (historique des interventions).
-- Sans la table, le middleware lit une configuration absente et laisse l'application OUVERTE.
begin;
drop function if exists public.disponibilite_publique();
drop function if exists public.disponibilite_compte_autorise();
drop function if exists public.disponibilite_mes_profils();
drop table if exists public.bellaia_disponibilite_journal;
drop table if exists public.bellaia_disponibilite;
drop function if exists public.bellaia_disponibilite_garde();
drop function if exists public.bellaia_disponibilite_journal_garde();
commit;
