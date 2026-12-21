# Checkpoint du 21/12/2026 : voix (O2, O3) et lot commerce C1

## Fait
- **O2** déployé : `main` 9cb3b9b, version servie vérifiée, 0 erreur.
- **O3** (branche) : `syntheseVocale.ts` (`normaliserOral`, `PRONONCIATIONS`), nouveau `syncIdentite.ts`, filtre dans `memoire.ts`, réglages (sauvegarde après chargement, état de synchronisation), route des raccourcis normalisée.
- **0143 v2** : essai bellaia-test 8/8 (annulé).
- **Fiche C1** : `docs/deploiement/LOT_C1_COMMERCE.md`.
- Registre à jour (O2 livré, O3 prêt).

## Tests
- Unitaires : voix 36/36, pilotage 35/35, mémoire 14/14, conversation 42/42, intentions 46/46, raccourcis 29/29.
- Simulateur (build de la branche) : voix 13/13, réglages 15/15, Bellaïa Voice 21/21, conversation 11/11, brief 14/14.
- TypeScript : 0 erreur.

## Blocages
- **Academy** : le pack v11 cité dans la mission n'a pas été transmis (le dernier reçu est la v10).
- Les PDF des semaines DSA ne sont pas tous fournis.
- **0149** dépend du lot Q1 (0136, 0147).

## Prochaine action
- GO code O3 à demander, regroupé avec le prochain lot.
- Essais fonctionnels bellaia-test de 0140 et 0139.
- Puis Bellaïa One phase 2 (recette comparative) et import de l'Academy (dernier pack disponible).
