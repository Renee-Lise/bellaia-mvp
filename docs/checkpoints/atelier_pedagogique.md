# Point de reprise : atelier pédagogique (09/12/2026)

## Fichiers modifiés
- **Code** : `src/modules/editions/atelier/{regles,importLib,donnees}.ts`, `AtelierPedagogique.tsx`, `src/components/BellaiaApp.tsx`, `src/modules/portails/PortailAssistante.tsx`, `public/pdfjs/pdf.worker.min.mjs`.
- **Base** : `supabase/migrations/0159_atelier_pedagogique.sql` et son retour arrière.
- **Tests** : `tests/unit/t_atelier_{pedagogique,import}.js`, `tests/iphone/{t_atelier_pedagogique,mock_atelier}.js`, `tests/iphone/mockapp.js` (option `MOCK_ATELIER=1`).

## Tests
- Unitaires : 47/47 et 41/41.
- Simulateur : 59/59.
- bellaia-test : 18/18 pour les droits et 4/4 pour le passage idée → mission.
- TypeScript : 0 erreur.

## Progression
- **Développé** : écran, import, circuit, automatisations, branchements.
- **Non fait** :
  - générateurs de création hors GS ;
  - rejeu du retour arrière 0159 sur une base jetable ;
  - recette sur iPhone physique ;
  - essai de dépôt réel sur bellaia-test.

## Blocages
Aucun blocage technique. Restent :
- l'accord de la fondatrice pour un essai d'import réel sur bellaia-test ;
- le référentiel des pôles (`business_units`), vide dans bellaia-test.

## Prochaine action
1. Rejouer le retour arrière 0159 dans la chaîne complète.
2. Préparer un lot de prévisualisation pointant vers bellaia-test, pour la recette sur iPhone.
3. Créer les générateurs pour les autres matières : lecture, logique, Guyane.
