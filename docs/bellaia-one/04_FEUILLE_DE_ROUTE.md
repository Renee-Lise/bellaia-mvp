# 4. Feuille de route, dépendances, fonctionnalités restantes

| Phase | Contenu | État | Condition de passage |
|---|---|---|---|
| 0 | Audit, cartographie, doublons | **Fait** | — |
| 1 | Aperçu privé `/apercu/one` : 4 entrées, modes, recherche, demande écrite, Reprendre, briefing, micro, clair et sombre | **Développé, testé sur simulateur** | Recette de la fondatrice sur iPhone |
| 2 | Accueil One disponible **en option** dans l'application (bascule « Essayer Bellaïa One »), Cormorant Garamond chargée, choix des raccourcis épinglés | À faire | Validation de la phase 1 |
| 3 | Dossiers projet 360° : projet → documents, missions, clientes, éditions liés ; « Reprendre » par projet | À concevoir | Modèle de données à valider, **migration avec GO spécifique** |
| 4 | Cerveau central : recherche dans les **données** (clientes, pièces, ouvrages), pas seulement dans les fonctions, avec respect des droits côté base | À concevoir | Vues ou fonctions RPC filtrées par RLS ; GO migration |
| 5 | Arbitrage des doublons (CRM, stocks, documents, bibliothèque, planning) | À décider | Décision de la fondatrice écran par écran |
| 6 | Remplacement de l'accueil de production | **Interdit sans validation** | GO PRODUCTION explicite + fiche de lot |
| M | Mode maintenance et disponibilité (fiche 07) | **Développé, testé** (unitaires 35/35, simulateur 43/43, 0177 répétée 10/10 sur `bellaia-test`) ; contrôle serveur inactif | Trois GO distincts : migration 0177, déploiement, activation (`BELLAIA_DISPONIBILITE_ACTIVE=1`) |

## Dépendances

| Dépendance | État |
|---|---|
| `signature/navigation.ts` (catalogue) | En production, inchangé |
| `assistant/intentions.ts` (`comprendre`) | En production |
| `autopilot/brief.ts` | En production |
| `GardeApercu` + `mes_acces` | En production ; les aperçus sont désactivés en production |
| Migration | **Aucune** pour les phases 0 à 2 |

## Fonctionnalités restantes (cahier des charges Bellaïa One)

- Dossiers projet 360° (phase 3).
- Recherche universelle dans les données (phase 4).
- Interconnexion progressive : liens entre modules depuis une fiche.
- Personnalisation des raccourcis par la fondatrice.
- Mode assistante : même accueil, droits de l'assistante, aucun accès à Core ni aux finances.
- Recette sur iPhone physique, puis sur l'application de l'écran d'accueil.
