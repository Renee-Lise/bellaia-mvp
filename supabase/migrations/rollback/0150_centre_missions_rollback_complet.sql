-- Retour arrière COMPLET (facultatif) de 0150, à exécuter APRÈS 0150_centre_missions_rollback.sql.
-- Le retour arrière standard conserve volontairement 20 objets (13 colonnes, 2 index, 3 contraintes de contrôle,
-- 2 clés étrangères) pour ne perdre aucune donnée saisie. Ce fichier les supprime, mais REFUSE de s'exécuter
-- si une seule action porte une donnée saisie (pôle, projet, responsable, preuve, étape, prochaine action,
-- récurrence, archivage, vérification, origine autre que la valeur par défaut). L'identifiant ACT-xxxx est
-- dérivé automatiquement : il est supprimé sans perte d'information saisie.
-- Test : schéma identique à l'état d'avant 0150 (docs/deploiement/REVERSIBILITE_0150.md).
do $$ begin
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'bellaia_actions' and column_name = 'etape_livraison')
     and exists (select 1 from public.bellaia_actions where pole is not null or projet is not null or responsable is not null
        or prochaine_action is not null or recurrence is not null or archive_le is not null or verifie_par is not null or verifie_le is not null
        or preuves <> '[]'::jsonb or origine <> 'fondatrice' or etape_livraison <> 'cahier_des_charges') then
    raise exception 'Retour arrière complet refusé : des données ont été saisies dans les colonnes de 0150 (conserver le retour arrière standard).';
  end if;
end $$;
alter table public.bellaia_actions
  drop column if exists avancement, drop column if exists identifiant, drop column if exists pole, drop column if exists projet,
  drop column if exists responsable, drop column if exists origine, drop column if exists etape_livraison, drop column if exists preuves,
  drop column if exists prochaine_action, drop column if exists recurrence, drop column if exists archive_le,
  drop column if exists verifie_par, drop column if exists verifie_le;
drop sequence if exists public.bellaia_actions_numero;
