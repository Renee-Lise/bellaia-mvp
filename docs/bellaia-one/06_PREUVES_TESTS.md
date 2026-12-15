# 6. Preuves de tests, captures, versions

## Tests (15/12/2026, branche `claude/session-sdcuy0`)

| Niveau | Test | Résultat |
|---|---|---|
| Unitaire | `node tests/unit/t_bellaia_one.js` | **24/24** |
| Non-régression unitaire | t_signature_navigation 12/12 · t_notifications_preferences 19/19 · t_motipy_jeu 31/31 | OK |
| TypeScript | `npx tsc --noEmit -p .` | **0 erreur** |
| Construction | `next build` (production, base simulée) | OK ; `/apercu/one` 45,5 kB |
| Simulateur | `node tests/iphone/t_bellaia_one.js` : iPhone 13 sombre, iPhone 13 clair + Reprendre, Pixel 7 hors ligne, 320 px | **76/76** |
| iPhone physique | — | **Non fait** (recette de la fondatrice) |

Contrôles du simulateur, pour chaque appareil :
- briefing réel, ou dernière donnée datée quand l'appareil est hors ligne ;
- badge d'aperçu, salutation, thème de l'appareil ;
- 4 entrées ; aucun émoji ; aucun débordement ;
- Reprendre ;
- modes Essentiel (4) puis Expert (15 et plus), mode mémorisé, mention « droits inchangés » ;
- cibles d'au moins 44 px ; micro sans recouvrement ;
- recherche (« factu » → Documents & factures) ;
- demande (« ouvre le calendrier » → proposition ; demande inconnue → « Rien n'a été exécuté ») ;
- bascule clair/sombre ;
- ouverture de Mo Ti-Péyi : écran mémorisé puis retour à l'application ;
- 0 erreur JavaScript.

## Captures sur simulateur (`docs/bellaia-one/captures/`)

| Fichier | Contenu |
|---|---|
| `iphone13_sombre_01_accueil.png` | Accueil, mode sombre |
| `iphone13_sombre_02_gerer_essentiel.png` | Entrée Gérer en mode Essentiel (page entière) |
| `iphone13_sombre_03_recherche.png` | Recherche « factu » |
| `iphone13_sombre_04_theme_inverse.png` | Bascule en mode clair |
| `iphone13_clair_0*.png` | Mêmes vues en mode clair, avec « Reprendre » |
| `pixel7_horsligne_0*.png` | Pixel 7 hors ligne : dernière donnée connue datée |

## Versions

| Élément | Version servie en production |
|---|---|
| Application | `5b8f037` (Lot N2). **Bellaïa One n'y figure pas.** |
| Aperçu `/apercu/one` | Branche uniquement ; désactivé en production par `GardeApercu` même s'il était fusionné |
