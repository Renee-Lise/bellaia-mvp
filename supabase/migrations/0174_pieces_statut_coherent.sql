-- 0174 — Documents comptables : statut cohérent avec la numérotation (15/12/2026).
-- PRÉPARÉE, NON APPLIQUÉE EN PRODUCTION (validation distincte de la fondatrice requise).
-- Constat (recette iPhone du 15/12) : l'écran permettait de choisir « Validé » (ou « Payé ») pour une facture non numérotée ;
-- un simple enregistrement contournait alors la validation serveur de 0173 (le numéro restait protégé, pas le statut).
-- Règle ajoutée (déclencheur, avant écriture) :
--   • facture, facture d'acompte, avoir SANS numéro → statut « brouillon » ou « annule » uniquement ;
--   • AVEC numéro → jamais « brouillon » (retour arrière interdit).
-- Le moteur de numérotation (0173) attribue numéro ET statut « valide » dans la même écriture : non concerné.
-- Données existantes (lecture du 15/12) : 4 pièces, toutes « brouillon » et non numérotées → 0 ligne en infraction.
-- Retour arrière : rollback/0174_pieces_statut_coherent_rollback.sql (retire le déclencheur et la fonction).
begin;

create or replace function public.bellaia_pieces_garde_statut()
returns trigger language plpgsql set search_path to 'public' as $$
begin
  if new.type in ('facture', 'facture_acompte', 'avoir') then
    if new.numero is null and coalesce(new.statut, 'brouillon') not in ('brouillon', 'annule') then
      raise exception 'Statut « % » refusé : un document comptable non numéroté reste « brouillon ». La validation passe par « Valider et numéroter ».', new.statut;
    end if;
    if new.numero is not null and new.statut = 'brouillon' then
      raise exception 'Document numéroté (%) : retour au statut « brouillon » interdit.', new.numero;
    end if;
  end if;
  return new;
end $$;

drop trigger if exists bellaia_pieces_garde_statut on public.bellaia_pieces;
create trigger bellaia_pieces_garde_statut before insert or update on public.bellaia_pieces
  for each row execute function public.bellaia_pieces_garde_statut();

commit;
