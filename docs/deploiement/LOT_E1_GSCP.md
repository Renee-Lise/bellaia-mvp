# Lot E1 : écrans du cahier GS-CP (préparé, testé, NON déployé : GO requis)

| Élément | Valeur |
|---|---|
| Base | production a5f6fd7 |
| Commit du lot | 44f7d76 (branche locale `lot-e1`) |
| Migration | aucune (0172 appliquée le 21/12, données en brouillon privé) |
| Coût | aucun |

## Contenu

**Fichiers nouveaux**
- `src/modules/editions/gscp/` (CahierGSCP, regles) ;
- `src/app/api/pedago/gscp/*` (liste, fichier, vérification) ;
- `src/lib/pedagoServeur.ts`.

**Branchements minimaux**
- `BellaiaApp.tsx` : chargement de CahierGSCP et page `cahier_gscp` ;
- `navigation.ts` : lien « Pédagogie GS-CP » dans Éditions, et ajout dans PAGES_SIGNATURE.

## Protections

- Les corrigés ne sont lus que par le serveur, après contrôle du rôle. Aucune règle navigateur : f/f vérifié en production.
- Les fiches en brouillon ne sont visibles que par la fondatrice. Aucune publication.
- Les PDF ne sont pas encore déposés (secret manquant). L'écran indique « fichier indisponible » au lieu d'une erreur.

## Tests (simulateur iPhone 13)

- t_gscp 22/22, t_signature 23/23, t_voix_ios 12/12.
- Unitaires gscp 24/24. tsc 0, build OK.
- t_atelier_pedagogique : 5 échecs, **identiques sur la production seule (a5f6fd7)**. Ils sont antérieurs au lot, sans lien avec E1, et à traiter à part.

## Retour arrière

Redéployer a5f6fd7. Les données 0172 restent en place, sans écran.
