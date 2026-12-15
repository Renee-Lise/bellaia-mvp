-- Retour arrière de 0174 : retire uniquement la garde de statut. Aucune donnée modifiée.
-- Les protections de 0108 (contenu verrouillé) et de 0173 (numéro attribué par le moteur) restent en place.
begin;
drop trigger if exists bellaia_pieces_garde_statut on public.bellaia_pieces;
drop function if exists public.bellaia_pieces_garde_statut();
commit;
