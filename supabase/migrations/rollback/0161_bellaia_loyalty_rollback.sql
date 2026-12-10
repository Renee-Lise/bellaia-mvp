-- Retour arrière de 0161 (Bellaïa Loyalty). À n'exécuter qu'après export des tables fidelite_* si elles contiennent des données.
drop function if exists public.fidelite_carte_par_jeton(text);
drop table if exists public.fidelite_consentements, public.fidelite_scans, public.fidelite_mouvements, public.fidelite_cartes, public.fidelite_programmes;
drop function if exists public.fidelite_gestion(text);
drop function if exists public.fidelite_journal_immuable();
drop function if exists public.fidelite_garde_programme();
