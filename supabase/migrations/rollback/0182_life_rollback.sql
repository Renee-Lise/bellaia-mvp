-- Retour arrière 0182 : supprime la table Life (et ses données). À n'exécuter qu'après export si des données existent.
begin;
drop trigger if exists life_elements_garde on public.life_elements;
drop table if exists public.life_elements;
drop function if exists public.life_elements_garde();
commit;
