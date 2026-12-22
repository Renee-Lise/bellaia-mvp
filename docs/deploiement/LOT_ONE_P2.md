# Lot ONE-P2 : Bellaïa One phase 2 (fiche de mise en production)

État : **prêt, non déployé**. Il faut un GO explicite de la fondatrice pour le pousser sur main.

## Contenu
- Commit de lot : `3d43d23`, construit depuis la production `1b689a7`. Correctif : `docs/deploiement/lots/LOT_ONE_P2.patch`.
- Fichiers (8) :
  - `src/modules/one/one.ts`, `AccueilOne.tsx`, `interpreter.ts` ;
  - `IconeSignature.tsx` : icônes soleil et lune ;
  - `BellaiaApp.tsx` : page `one` dans l'espace fondatrice seulement ;
  - `navigation.ts` : lien Pilotage → Bellaïa → « Bellaïa One (essai) » ;
  - les tests.
- **Aucune migration.**
- **L'accueil actuel ne change pas.** One reste une page d'essai, à comparer avec l'accueil actuel avant toute bascule.
- Neuf espaces reliés aux écrans réels :
  - Business, Life, Academy (en production depuis le 22/12), Finance, Projects, Drive, Voice ;
  - Memory : partiel ;
  - Automations.

## Dépendances
- Academy (lot `1b689a7`, 0179 appliquée) : présente en production.
- La voix (O2/O3) et le brief : déjà en production.

## Tests (simulateur, pas un iPhone réel)
| Test | Résultat |
|---|---|
| TypeScript | 0 |
| Build de production | OK |
| One (unitaires) | 29/29 |
| Navigation | 12/12 |
| `t_one_page` | 6/6 : page ouverte, 9 espaces, Academy → écran réel, aucun débordement, aucune erreur, accueil actuel inchangé |
| `t_signature` | 23/23 |
| `t_academy` | 21/21 |

## Risques et retour arrière
- Risque faible : l'ajout est isolé et l'accueil n'est pas modifié.
- Retour arrière : `git revert` du commit de lot, ou redéploiement de `1b689a7` dans Vercel.

## Décision demandée
GO PRODUCTION du lot ONE-P2, puis recette physique iPhone (Safari et application sur l'écran d'accueil) avant toute bascule de l'accueil.
