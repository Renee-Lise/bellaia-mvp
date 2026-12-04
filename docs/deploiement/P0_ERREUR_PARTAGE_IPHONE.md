# P0 : « Erreur capturée — Script error. (fichier: ?:?) » en appuyant sur Partager (iPhone, 04/12/2026)

## Cause (prouvée)
- Le composant de la production `src/components/ClientWrapper.tsx` remplaçait **toute l'application** par un écran « Erreur capturée » dès qu'**une** erreur quelconque était signalée par le navigateur.
- « Script error. » sans fichier ni ligne est une erreur **opaque** : le navigateur masque son contenu parce qu'elle ne vient pas du code de Bellaïa. À l'ouverture du menu Partager, Safari et ses extensions exécutent leurs propres scripts dans la page (titre, aperçu, traduction, mots de passe, bloqueurs) ; une erreur dans ces scripts remonte sous cette forme.
- Vérifications : aucune balise de script externe dans la production, aucun service worker de mise en cache (`sw.js` ne gère que les notifications). Le gestionnaire `visibilitychange` de la production pouvait en outre produire un rejet réseau (« Load failed ») au retour du menu, qui affichait le même écran.
- **Reproduction** (simulateur iPhone 13) sur le code exact de la production : un script d'une autre origine qui lève une erreur produit **exactement** l'écran signalé (« Erreur capturée », « Script error. », « (fichier: ?:?) »), et l'écran de connexion disparaît.

## Correctif
- `src/lib/erreursClient.ts` (règles pures, autonome) : classement de chaque erreur (extérieure opaque, script extérieur, version obsolète, réseau, sans gravité, erreur de Bellaïa) ; décision (ignorer, bandeau, mise à jour) ; anonymisation (courriels, jetons, clés, mots de passe, identifiants, numéros, paramètres d'adresse) ; contexte « autour du partage » (page masquée ou moins de 5 s après `visibilitychange`, `pagehide` ou `pageshow`) ; anti-doublons.
- `src/components/SurveillanceErreurs.tsx` : remplace l'écran plein.
  - Les erreurs extérieures, réseau et sans gravité sont seulement notées.
  - Une erreur de Bellaïa affiche un bandeau discret (Actualiser / Fermer) et l'application reste utilisable.
  - Une version obsolète propose la mise à jour.
  - Les erreurs d'affichage React restent gérées par `error.tsx` et `global-error.tsx`.
- Journal local `bellaia-erreurs` (30 lignes) et transmission technique à `/api/diagnostic`, en liste blanche et sans donnée personnelle ; ligne `[diagnostic-client]` dans les journaux Vercel.
- Rubrique « Diagnostic de Bellaïa » (branche) : « Erreurs récentes (anonymisées) », expliquées en clair.
- Manifeste : retrait d'une capture d'écran référencée mais absente (404 pendant l'installation) et portée « / » explicite. L'`id` reste « / », donc les installations existantes sont conservées.

## Tests
| Test | Résultat |
|---|---|
| `tests/unit/t_erreurs_client.js` | 36/36 |
| `tests/iphone/t_erreurs_partage.js` sur la branche (simulateur iPhone 13, production simulée) | 19/19 |
| Même test sur le **paquet de production compilé** (`next start`) | 18/18 (la rubrique Diagnostic n'existe pas dans ce paquet) |
| Contre-épreuve : production actuelle, code non modifié | Anomalie reproduite à l'identique (capture `0_production_actuelle_anomalie.png`) |
| TypeScript du paquet | Aucune erreur nouvelle dans `src/` |
| t_pwa | 52/52 |

Limite : la feuille de partage d'iOS n'existe pas dans Chromium. La cause est reproduite fidèlement (vraie erreur opaque d'une autre origine, passages masqué → visible), mais la validation finale se fait sur votre iPhone après déploiement.

## Déploiement proposé (en attente d'autorisation)
- **Paquet P0 indépendant** : `docs/deploiement/paquets/correctif_p0_erreurs_partage_sur_0b3c20a.patch`, 2 commits sur la production 0b3c20a.
  - Fichiers : `ClientWrapper.tsx`, `SurveillanceErreurs.tsx`, `erreursClient.ts`, `/api/diagnostic` (nouvelle route), `next.config.js` (numéro de version), `manifest.json`.
  - Aucune migration, aucune variable, aucune autre fonctionnalité.
- Retour arrière : 0b3c20a (déploiement ax0qte76t).
- Ordre conseillé : 1) ce paquet P0 ; 2) le paquet ciblé PWA + garde IA + SumUp, à **reconstruire par-dessus** ce paquet (les deux modifient `ClientWrapper.tsx`).
- Recette sur iPhone après déploiement : ouvrir https://bellaia-11-azure.vercel.app, se connecter, Partager → Sur l'écran d'accueil, ouvrir l'icône, se connecter, puis répéter Partager depuis l'application installée. Aucun écran « Erreur capturée » ne doit apparaître.
