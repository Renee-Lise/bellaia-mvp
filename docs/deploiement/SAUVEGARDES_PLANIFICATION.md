# Sauvegardes : état de la planification automatique (03/12/2026, 22 h UTC)

**Règle** : une sauvegarde déclenchée à la main ne prouve pas que la planification fonctionne.

## Constat vérifié

| Point | Valeur |
|---|---|
| État du workflow « Sauvegarde Bellaïa » | `active` |
| Dernière modification du workflow | 02/12 à 03 h 09 UTC : **pas encore désactivé puis réactivé** |
| Branche par défaut du dépôt privé | `main` ; le fichier planifié y est bien présent |
| Créneaux planifiés | 02 h 17, 05 h 43 et 09 h 19 UTC, plus un job « garde » qui évite les doublons |
| 8 dernières exécutions | **toutes manuelles** (`workflow_dispatch`) ; **aucune exécution planifiée** depuis la création |
| Dernière sauvegarde réussie (manuelle) | 03/12 à 05 h 06 UTC (quotidienne). Restaurée et utilisée ce jour pour la répétition PostgreSQL 17 (28/28) |
| Auteur de toutes les modifications du workflow | l’identité automatique « Claude » |

## Cause la plus probable (non confirmée)

GitHub associe une tâche planifiée au **dernier compte qui a modifié la planification** du workflow (c’est notamment ce compte qui reçoit ses notifications). Toutes les modifications viennent de l’identité automatique utilisée par Claude, et aucune exécution planifiée n’a jamais eu lieu.
- Hypothèse : GitHub ne déclenche pas la planification au nom de cette identité.
- La cause n’est pas confirmée par GitHub. La vérification consiste à faire prendre la planification par **votre** compte.

## Actions (fondatrice, 2 minutes ; l’une ou l’autre)

1. Dépôt `bellaia-sauvegardes`, onglet **Actions**, « Sauvegarde Bellaïa », menu « … » : **Disable workflow**, puis **Enable workflow**.
2. Ou, dans le navigateur : ouvrir `.github/workflows/sauvegarde.yml`, crayon, changer `17 2 * * *` en `16 2 * * *`, puis **Commit**. Votre compte devient alors l’auteur de la planification.

**Preuve attendue** : une exécution dont l’événement est **`schedule`** au créneau suivant. Je vérifierai cet événement, pas une exécution manuelle.

## Alerte en cas d’échec ou d’absence

| Cas | Alerte actuelle | Limite |
|---|---|---|
| Échec, écart ou accès refusé | Ticket automatique dans le dépôt privé, refermé à la sauvegarde COMPLET suivante | Fonctionne aussi pour les exécutions manuelles |
| **Absence** de sauvegarde | Le job « garde » vérifie qu’une sauvegarde a abouti dans la journée | **Il dépend de la planification elle-même** : si elle ne se déclenche jamais, aucune alerte d’absence ne part |

**Proposition, à valider** : une vérification **indépendante** quotidienne qui contrôle la date de la dernière archive publiée et vous prévient si elle a plus de 26 h. Elle prendrait la forme d’une tâche planifiée Claude, sans coût supplémentaire en euros. Je ne la crée pas sans votre accord.
