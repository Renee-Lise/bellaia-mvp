-- Retour arrière de 0162 (supprime la mémoire de Bellaïa : à n'exécuter qu'après export si des souvenirs existent).
drop trigger if exists bellaia_memoire_horodater on public.bellaia_memoire;
drop function if exists public.bellaia_memoire_horodater();
drop table if exists public.bellaia_memoire;
