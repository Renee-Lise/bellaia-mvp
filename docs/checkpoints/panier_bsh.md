# Checkpoint : panier BSH (12/12/2026)

## Fichiers
- `src/app/bsh/espace/panier/PanierClient.tsx` (refonte), `src/app/bsh/espace/catalogueEspace.ts`, `src/app/bsh/espace/favoris/FavorisClient.tsx`.
- `src/app/bsh/espace/commandes/CommandesClient.tsx` : historique enrichi avec `bellaia_commandes`.
- `src/modules/boutique/commandeBsh.ts` (règles), `src/app/api/bsh/commandes/create/route.ts` (route serveur).
- `src/app/bsh/ProductCardActions.tsx` : un article épuisé n'est pas commandable.

## Tests
- Règles : `tests/unit/t_commande_bsh.js`, 17/17.
- Simulateur : `tests/iphone/t_panier_bsh.js`, 27/27, avec la base simulée `tests/iphone/mock_panier_bsh.js` (`MOCK_PANIER_BSH=1`).
- bellaia-test : isolement entre clientes vérifié (lecture, écriture, modification).

## État
Testé. **Non déployé** : sous-lot A2-8, en attente du GO.

## Prochaine action
Recette sur iPhone réel après le GO, puis validation du premier numéro de commande BSH.
