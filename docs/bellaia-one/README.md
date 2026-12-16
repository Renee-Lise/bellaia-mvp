# Bellaïa One : dossier de pilotage

**État au 15/12/2026 : développé et testé sur simulateur. C'est un aperçu privé (`/apercu/one`, réservé à la fondatrice, désactivé en production). Il n'est pas déployé.**

Bellaïa One est une évolution de l'accueil, pas une reconstruction. Aucune fonction n'est retirée, aucun identifiant d'écran ne change et les droits d'accès ne sont pas touchés.

## Sommaire

| N° | Pièce | Fichier |
|---|---|---|
| 1 | Audit et cartographie de l'architecture actuelle ; doublons | [01_AUDIT_CARTOGRAPHIE.md](01_AUDIT_CARTOGRAPHIE.md) |
| 2 | Simplifications possibles ; parcours avant / après | [02_PARCOURS_AVANT_APRES.md](02_PARCOURS_AVANT_APRES.md) |
| 3 | Références graphiques (maquette fidèle à l'identité) | [03_REFERENCES_GRAPHIQUES.md](03_REFERENCES_GRAPHIQUES.md) |
| 4 | Feuille de route, dépendances, fonctionnalités restantes | [04_FEUILLE_DE_ROUTE.md](04_FEUILLE_DE_ROUTE.md) |
| 5 | Registre des décisions, risques, anomalies | [05_DECISIONS_RISQUES.md](05_DECISIONS_RISQUES.md) |
| 6 | Preuves de tests, captures, versions déployées | [06_PREUVES_TESTS.md](06_PREUVES_TESTS.md) |
| 7 | Mode maintenance et gestion de la disponibilité (cahier des charges, garanties, activation, preuves) | [07_MAINTENANCE_DISPONIBILITE.md](07_MAINTENANCE_DISPONIBILITE.md) |

## Fichiers de code (branche de travail uniquement)

| Fichier | Rôle |
|---|---|
| `src/modules/one/one.ts` | Règles pures : 4 entrées, modes, recherche, reprise, cartographie |
| `src/modules/one/interpreter.ts` | Demande écrite : moteur de **règles**, réutilise `comprendre()` de Bellaïa Voice |
| `src/modules/one/AccueilOne.tsx` | Accueil interactif, en mode clair et en mode sombre |
| `src/app/apercu/one/page.tsx` | Page d'aperçu protégée par `GardeApercu` |
| `src/modules/signature/IconeSignature.tsx` | Deux icônes vectorielles ajoutées : soleil et lune |
| `tests/unit/t_bellaia_one.js` | 24 tests unitaires |
| `tests/iphone/t_bellaia_one.js` | 76 contrôles sur simulateur : iPhone 13 (clair et sombre), Pixel 7 hors ligne, 320 px |
