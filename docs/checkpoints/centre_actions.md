# Checkpoint : Centre des actions (12/12/2026)

## Fichiers modifiés
- `src/lib/actionsRequises.ts` : revue du 12/12 ; `a_cloturer` est rangé dans « Terminées et vérifiées » ; 3 nouvelles clés.
- `src/lib/moteurInterne.ts` : statuts réels ; réponse limitée aux interventions de la fondatrice, plus les compteurs par catégorie.
- `src/modules/assistant/intentions.ts` : phrase « traite toutes les tâches… » envoyée vers le Centre des actions.
- `src/modules/autopilot/brief.ts` : rubrique `claude` ; décisions issues du centre.

## Base de production (`bellaia_actions`)
- `typescript_lots` passé à `fait`, avec la preuve inscrite dans l'historique.
- 3 actions ajoutées : `a2_11_droits_dangereux`, `vercel_usage_commercial`, `bsh_carte_sumup`.

## Tests
- Unitaires : t_centre_actions 21/21, t_moteur_interne 73/73, t_assistant_intentions 32/32, t_brief 25/25.
- Simulateur : t_brief 14/14.

## Prochaine action
- Revue des actions « claude » encore ouvertes :
  - aperçus remplacés par Signature : préparer la recette groupée ;
  - fichiers inutilisés : archivage ;
  - vitrine premium : raccordement au panier.
- Écran Actions requises : afficher la preuve dans « Terminées et vérifiées ».

## Mise à jour 12/12/2026, 23 h UTC
- Déploiement 3922135 READY et vérifié : version, route planifiée en 401, aucune erreur.
- Écran Actions requises : chaque action de « Terminées et vérifiées » affiche sa trace de clôture (`preuveDeCloture`).
  - Ordre de lecture : réponse de clôture, puis note de preuve de l'historique.
  - Sans aucune trace, l'action est signalée en rouge.
- Constat : un déclencheur de `bellaia_actions` réécrit l'historique à chaque mise à jour. La preuve de `typescript_lots` a donc été replacée dans `reponse`.
- Production : 23 actions fermées. Une seule n'a aucune trace : `go_lot_packs_allergenes`, clôturée le 19/11 avec une réponse vide. Elle sera signalée à l'écran, elle n'est pas rouverte.
- Tests : t_centre_actions 25/25 ; TypeScript 0.
- Pas encore déployé : modification d'affichage seulement, à grouper avec le prochain lot après test sur simulateur.
