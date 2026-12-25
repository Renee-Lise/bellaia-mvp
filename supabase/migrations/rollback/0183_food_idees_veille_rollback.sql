-- Retour arrière 0183 : supprime les deux tables privées (idées, veille) et leur fonction. Aucune autre table touchée.
-- Avant exécution : exporter les lignes (copie privée) si elles doivent être conservées.
begin;
drop trigger if exists food_idees_garde on public.food_idees;
drop function if exists public.food_idees_garde();
drop table if exists public.food_veille;
drop table if exists public.food_idees;
commit;
