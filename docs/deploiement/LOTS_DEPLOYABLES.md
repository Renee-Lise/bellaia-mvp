# Lots déployables sans migration — préparés le 30/11/2026 (AUCUN déploiement sans accord de la fondatrice)

Production : `main` = **0b3c20a** (25/11). Branche de travail : `claude/session-sdcuy0` (112 commits et plus d'écart, environ 460 fichiers).

## 1. Méthode (déterministe, répétable)

1. Liste des tables, vues et fonctions **réellement présentes en production** (lecture seule, 30/11).
2. Pour chaque fichier source modifié par la branche, extraction des tables, vues et fonctions appelées, puis comparaison avec la production.
3. Résultat : **166 fichiers modifiés n'appellent que des objets existants** ; **24 fichiers** appellent au moins un objet absent (migrations en attente). Chacun de ces 24 a été vérifié : ils sont **fermés par un interrupteur** (réponse 503) ou **dégradés proprement** (mode préparation, repli sur l'ancienne table, simulation locale signalée).
4. Compilation de production de toute la branche (`next build`, environnement « production », vérification des types incluse) : **réussie**, 79 pages générées. Les pages `/apercu/*` affichent « Aperçu indisponible » en production.

## 2. Objets absents et comportement en production sans migration

| Migration manquante | Fichiers | Comportement sans la migration |
|---|---|---|
| 0149 (paiements par entreprise) | `lib/paiementsOrganisation/*`, `paiements/MoyensPaiementEntreprise.tsx` | Routes fermées (`PAIEMENTS_ORGANISATION_ACTIF` absent → 503) ; écran en mode préparation ; assistant SumUp : étape « base » bloquée |
| 0148 (boutique numérique) | `api/boutique/*`, `boutique/BoutiqueClient.tsx` | Routes fermées (`BOUTIQUE_ACTIVE` absent → 503) |
| 0151 (atelier Vil'Dor) | `vildor/AtelierVildor.tsx` | Onglets en mode préparation ; jamais « 0 » |
| 0129 + 0152 (Secret Stories, arbitrages) | `secretStories/*` | Simulation locale signalée, rien n'est enregistré |
| 0150 (centre de missions) | `core/ValidationRapports.tsx` (`bellaia_rapports`) | Fonctionne : décisions inscrites dans l'historique des actions ; conservation du rapport indisponible (message clair) |
| 0141 (BSH agenda et studio) | `bshAgenda/*`, `bshHotes/EspaceHoteBSH.tsx` | Écrans en préparation (tests du lot BSH) |
| 0135, 0137 (candidatures, invitations) | `equipe/Candidatures.tsx`, `portails/InvitationAccepter.tsx` | Écran de préparation / message d'erreur clair |
| 0139 (demandes clientes) | `portails/CompteClient.tsx` | Rubrique en préparation |
| 0130 (versions des scènes) | `editionsPedagogiques/TiColibriEditions.tsx` | Historique des versions indisponible, édition inchangée |
| — (appel nouveau, avec repli) | `BellaiaApp.tsx` (`bsh_annonces`) | Repli automatique sur la table existante `bsh_communications` |

## 3. Lots proposés

### Lot S — sécurité seule (le plus petit, recommandé en premier)
- Contenu : `src/lib/securiteCompte.ts` + `src/app/api/auth/signup/route.ts` (refus des mots de passe divulgués, robustesse, à l'inscription).
- Préparé : `git diff origin/main..claude/session-sdcuy0 -- src/lib/securiteCompte.ts src/app/api/auth/signup/route.ts` ; **s'applique sans conflit sur 0b3c20a** et n'ajoute aucune erreur TypeScript (1 418 avant et après).
- Tests : `tests/unit/t_securite_compte.js` 18/18.
- Retour arrière : revenir au déploiement précédent dans Vercel (voir §4).

### Lot A — branche complète, fonctions dépendantes fermées
- Contenu : fusion de la branche dans `main`.
- Apporte sans migration : 0 erreur TypeScript ; mots de passe divulgués refusés ; badge et compteur d'actions résistants aux coupures ; Core › Rapports et tâches ; Documents (53 modèles, export Word, brouillons à vérifier) ; Library ; accueil Vil'Dor ; assistant SumUp (affiche honnêtement « en attente ») ; centre de direction (seulement si `PREMIUM_PRODUCTION` passe à `true`, décision de la fondatrice).
- Conditions avant déploiement : variables **non définies** en production : `PAIEMENTS_ORGANISATION_ACTIF`, `BOUTIQUE_ACTIVE`, `STRIPE_ACTIF` ; `PREMIUM_PRODUCTION` laissé à `false` sauf décision contraire.
- Tests de non-régression à relancer juste avant : TypeScript 0 ; unitaires (documents 64, sécurité 18, rapprochement 19, centre de direction 12, Vil'Dor 38, paiements 61 + 56 + 21, arbitrages 12) ; simulateurs (navigation 4 rôles 12/12, compteur 12/12, Vil'Dor 34 + 52, Core 39, centre 33, paiements 64, Documents 38, arbitrages 24).
- Risque : taille du lot (environ 460 fichiers). C'est pourquoi le lot S est proposé d'abord.

## 4. Retour arrière (aucune donnée touchée, aucune migration)
1. Vercel → projet Bellaïa → **Deployments** → le déploiement de production précédent (0b3c20a) → **Promote to Production** (bascule immédiate, sans recompilation).
2. Dans le dépôt : `git revert -m 1 <commit de fusion>` sur `main` (l'historique n'est pas réécrit).

## 5. Contrôles après déploiement (depuis le téléphone)
1. Connexion fondatrice, accueil, badge d'actions (59 attendu au 30/11).
2. Inscription avec un mot de passe très répandu mais conforme aux règles de longueur : refusée avec le message « figure dans des fuites de données publiques » ; mot de passe solide et unique : accepté.
3. Ouvrir Documents, Library, Core › Rapports et tâches, Vil'Dor › Moyens de paiement (état « en attente » attendu).
4. Journaux Vercel des 30 minutes suivantes : aucune erreur nouvelle.

## 6. Contrôle automatique du lot A (30/11, mis à jour à chaque sprint)

Commande : `node scripts/controle_lot_A.js` (lecture seule ; aucune écriture, aucun déploiement). Elle recalcule à partir du code :
1. les fichiers modifiés depuis la production qui appellent un objet absent de la production (liste `docs/deploiement/objets_production_2026-11-30.txt`, relevée en lecture seule), et pour chacun la présence d'une garde (interrupteur, mode préparation, repli, gestion d'erreur) ; garde indirecte prouvée pour l'adaptateur des paiements par entreprise (10/10 points d'entrée du service fermés) ;
2. l'état des interrupteurs ;
3. tous les tests unitaires ;
4. TypeScript.

Dernier résultat : 193 fichiers modifiés, 24 concernés, **0 sans garde** ; tests unitaires 32/32 fichiers ; TypeScript 0. Compilation de production : voir §1 (à relancer juste avant tout déploiement).

### Interrupteurs à laisser NON définis en production avec le lot A (sauf décision)
| Variable | Effet si définie |
|---|---|
| `PAIEMENTS_ORGANISATION_ACTIF` | ouvre les paiements SumUp par entreprise (exige 0149 et l'application OAuth) |
| `BOUTIQUE_ACTIVE` | ouvre la boutique numérique (exige 0148) |
| `STRIPE_ACTIF` | réactive l'ancienne route Stripe (neutralisée) |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | affiche l'anti-robot ; à définir **avant** d'activer le CAPTCHA dans Supabase (voir `docs/securite/PROTECTIONS_AUTH_GRATUITES.md`) |
| `PREMIUM_PRODUCTION` (code) | visuels premium et centre de direction en production |

### Permissions
Le lot A ne modifie aucune politique de base (aucune migration). Les écrans réservés (Core, Documents, Library, aperçus) restent derrière les contrôles existants (`mes_acces`, `GardeApercu` désactivée en production). Les migrations 0129 à 0155 et leurs politiques restent soumises à la règle « sauvegarde COMPLET + accord ».
