# Mise en service progressive — plan unique (30/11/2026)

Chaque étape exige l'accord indiqué ; aucune ne dépense d'argent. « Testé » = simulateur ou base isolée ; les tests **réels** ci-dessous se font sur vos appareils.

| N° | Étape | Prérequis | Accord | Retour arrière | Fiche |
|---|---|---|---|---|---|
| 1 | Sauvegarde + restauration **COMPLET** — **obtenu le 02/12/2026** | dépôt privé + 4 secrets | — | sans objet | `../checkpoints/sauvegarde.md` |
| 2 | **0134a** (une fonction, inscription) | aucun (exception décidée : peut précéder la sauvegarde) | « GO 0134a » | une instruction | Drive privé, fiche d'exécution |
| 3 | **Lot S** (sécurité Auth, code seul) | — | « GO lot S » | Vercel : promouvoir le déploiement précédent | `lot_S/LISEZMOI.md` |
| 4 | **Lot A** (branche complète, fonctions dépendantes fermées) | 3 conseillé avant | « GO lot A » | Vercel + `git revert` | `LOTS_DEPLOYABLES.md` |
| 5 | **Turnstile** | lot A en production | création du widget (vous) | désactiver le CAPTCHA dans Supabase | ci-dessous |
| 5 bis | **Test des 3 éléments privés avec la chaîne complète** : 0142, 0134a et retour arrière privé de 0138 (base jetable, fichiers du Drive privé, résultats au Drive privé) | — | à lancer sur votre demande | sans objet | non fait à ce jour |
| 6 | Migrations par vagues (27) | **COMPLET** obtenu **et** étape 5 bis conforme | « GO vague n » | fichiers `rollback/` testés | `PLAN_MIGRATIONS_CONSOLIDE.md`, `RAPPROCHEMENT_MIGRATIONS.md` |
| 7 | Rôle limité d'Elsa sur Vil'Dor | 0136, 0147, 0149, 0151, 0153 appliquées | « GO rôle Elsa » | script de retrait (tracé) | `docs/vildor/COUTS_TRACABILITE_ENCAISSEMENTS.md` |
| 8 | SumUp Vil'Dor (compte de test d'abord) | 0149 + étape 7 | application OAuth enregistrée (vous) | déconnecter dans Bellaïa et retirer l'accès dans SumUp | ci-dessous |

## Étape 5 — Turnstile, dans cet ordre uniquement
1. Cloudflare → Turnstile → **Add widget** (gratuit) : domaines de production et de prévisualisation ; noter la clé de site (publique) et la clé secrète.
2. Vercel → variable `NEXT_PUBLIC_TURNSTILE_SITE_KEY` = clé de site, en **Preview** d'abord ; redéployer la prévisualisation.
3. Tests réels (iPhone **et** Android) sur la prévisualisation, CAPTCHA **non** activé dans Supabase : le widget s'affiche ; connexion, inscription, mot de passe oublié, changement de mot de passe fonctionnent.
4. Même variable en **Production**, redéploiement, mêmes tests.
5. Seulement alors : Supabase → Authentication → Attack Protection → CAPTCHA → Turnstile → coller la **clé secrète**. Refaire les 4 parcours. Retour : désactiver ce réglage.

## Étape 8 — SumUp de Vil'Dor
1. developer.sumup.com (compte de l'entreprise) : créer l'application OAuth ; adresse de retour : `https://<domaine>/api/paiements/organisation/sumup-retour` ; demander la portée `payments` (vérification manuelle par SumUp).
2. Vercel (Preview) : `SUMUP_OAUTH_CLIENT_ID`, `SUMUP_OAUTH_CLIENT_SECRET`, `PAIEMENTS_CLE_CHIFFREMENT` (saisis par vous dans Vercel, jamais dans une conversation), puis `PAIEMENTS_ORGANISATION_ACTIF=true` en Preview seulement.
3. Elsa suit l'assistant « Configuration guidée » avec un **compte de test** SumUp ; aucun encaissement réel.
4. Production et encaissements réels : décision séparée, après essais réussis.

## Tests réels sur appareils (à cocher par vous, par module, après chaque étape)
| Module | iPhone | Android | Points à vérifier |
|---|---|---|---|
| Connexion / inscription / mot de passe | ☐ | ☐ | refus d'un mot de passe divulgué ; widget (étape 5) |
| Accueil fondatrice + badge d'actions | ☐ | ☐ | nombre exact ; mode avion : dernières données datées, jamais « 0 » |
| Core › Rapports et tâches | ☐ | ☐ | analyse automatique ; aucune modification sans votre geste |
| Documents | ☐ | ☐ | export Word ouvert dans Pages / Word ; statuts de conformité visibles |
| Library | ☐ | ☐ | aucune œuvre adulte visible sans accès studio |
| Vil'Dor (Elsa) | ☐ | ☐ | mode préparation tant que les migrations manquent ; aucune donnée de Bella'Studio |
| Moyens de paiement | ☐ | ☐ | état « en attente » honnête |
