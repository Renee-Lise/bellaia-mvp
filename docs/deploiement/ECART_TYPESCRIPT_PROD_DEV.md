# Écart TypeScript : production (`main` 0b3c20a) / branche de travail — mesuré le 30/11/2026

Mesure : `npx tsc --noEmit -p .` sur une copie de `main` (worktree détaché) et sur la branche `claude/session-sdcuy0`.

| | Production `main` | Branche de travail |
|---|---|---|
| Erreurs TypeScript | **1 418** | **0** |
| Commits d'écart | — | 112 (460 fichiers) |

## Répartition des 1 418 erreurs de production

| Fichier | Erreurs | Nature | Risque à l'exécution |
|---|---|---|---|
| `src/components/BellaiaApp.tsx` | 1 001 | Typage (propriétés absentes du type, objets incomplets, affectations) : aucun nom introuvable | Faible : le code JavaScript s'exécute ; erreurs de typage seulement |
| `src/modules/events/ClientEvents.tsx`, `EventsCatalogue.tsx`, `EventsCommandesF.tsx`, `EventsDocumentsF.tsx` (+ `index.ts`, `eventsConsts.ts`) | 375 | 351 noms introuvables (`EV`, `Fld`, `B`, `Btn`, `useState`…) | **Aucun aujourd'hui** : fichiers d'extraction jamais affichés (l'écran Bella'Events utilisé est celui de `BellaiaApp.tsx`). Planteraient s'ils étaient branchés. Supprimés ou corrigés sur la branche |
| `src/app/api/paiement/stripe/route.ts` | 1 | `stripe` introuvable | **Aucun** : route neutralisée (réponse 503 avant cette ligne tant que `STRIPE_ACTIF` ≠ `true`) |
| `assistant/*`, `food/importLib.ts`, autres | 41 | Typage | Faible |

## Conclusion

- Les 1 418 erreurs de production ne correspondent à aucun plantage identifié dans le code réellement exécuté ; ce sont des erreurs de typage et du code mort.
- La correction est sur la branche (0 erreur), **non déployée**. Elle partira avec le premier lot déployé : voir `LOTS_DEPLOYABLES.md`.
- L'action « TypeScript » du centre de missions reste donc ouverte tant que ce lot n'est pas en production.
