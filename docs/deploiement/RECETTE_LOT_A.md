# Lot A — état de préparation et protocole de recette iPhone / Android (03/12/2026)

**Non déployé.** Le déploiement attend « GO lot A ».

## 1. Candidat figé
- **Code du lot A : identique au commit `4a91257`** (dernière modification de `src/`, 30/11). Les commits suivants de la branche ne touchent que la documentation, les tests et les scripts de sauvegarde.
- **Séparation des développements** : tout nouveau développement est fait **après** ce point et n'entre pas dans le lot A. Si du code de `src/` change avant le déploiement, le candidat est refigé et tous les contrôles ci-dessous sont relancés.

## 2. Contrôles du candidat (03/12)
| Contrôle | Résultat |
|---|---|
| Compilation de production (`next build`) | **réussie**, 79 pages |
| TypeScript | 0 erreur |
| Tests unitaires | 34/34 fichiers |
| Fonctions dépendant de migrations non appliquées | 24 fichiers, **0 sans garde** (interrupteur, préparation, repli) |
| Interrupteurs à laisser non définis en production | `PAIEMENTS_ORGANISATION_ACTIF`, `BOUTIQUE_ACTIVE`, `STRIPE_ACTIF`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY` ; `PREMIUM_PRODUCTION` = false |
| Compatibilité avec 0134a (en production depuis le 02/12) | aucun code ne lit le rôle saisi à l'inscription |

## 3. Déploiement (après « GO lot A »)
1. Sauvegarde vérifiée de la nuit : COMPLET.
2. Fusion de la branche dans `main` (sans réécriture d'historique) ; Vercel construit la production.
3. Contrôles automatiques : page d'accueil 200, journaux Vercel sans erreur nouvelle pendant 30 min.
4. Retour arrière : Vercel → Deployments → déploiement précédent → **Promote to Production** (immédiat) ; puis `git revert -m 1` de la fusion.

## 4. Recette sur appareils réels (vous ; environ 30 min)
Avec votre compte, puis avec un compte cliente de test et, si possible, un compte partenaire.
| Parcours | iPhone | Android | Attendu |
|---|---|---|---|
| Connexion, déconnexion | ☐ | ☐ | sans erreur |
| Inscription d'un compte de test | ☐ | ☐ | compte « cliente » ; mot de passe très répandu refusé |
| Mot de passe oublié | ☐ | ☐ | e-mail reçu, changement réussi |
| Accueil fondatrice et badge d'actions | ☐ | ☐ | nombre exact ; en mode avion : dernières données datées, jamais « 0 » |
| Core › Rapports et tâches | ☐ | ☐ | rien n'est modifié sans votre geste |
| Documents | ☐ | ☐ | export Word ouvert dans Pages / Word |
| Library | ☐ | ☐ | aucune œuvre adulte visible sans accès studio |
| Espace partenaire / Vil'Dor | ☐ | ☐ | mode préparation tant que les migrations manquent ; aucune donnée d'une autre entreprise |
| Moyens de paiement | ☐ | ☐ | état « en attente » |
| BSH (annonces, Secret Games, Secret Agenda) | ☐ | ☐ | identique à avant |
| Bella'Food (catalogue, commande d'essai sans encaissement) | ☐ | ☐ | identique à avant |
| Affichage | ☐ | ☐ | pas de chevauchement de titre ; pas de défilement horizontal |

Un parcours en échec → retour arrière immédiat (§3.4), puis analyse.
