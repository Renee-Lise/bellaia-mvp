# Mise en service progressive — plan unique (mis à jour le 02/12/2026)

Chaque étape exige l'accord indiqué ; aucune ne dépense d'argent. « Testé » = simulateur ou base isolée ; les tests **réels** se font sur vos appareils. Production = `main` **0b3c20a** (25/11) ; aucune migration depuis 0128.

| N° | Étape | État au 02/12 | Accord | Retour arrière | Fiche |
|---|---|---|---|---|---|
| 1 | Sauvegarde + restauration **COMPLET** | **Fait** ; quotidienne vérifiée (déchiffrement + restauration) en service depuis le 02/12 | — | sans objet | `../sauvegarde/POLITIQUE_SAUVEGARDE.md` |
| 2 | **0134a** | **Appliqué le 02/12/2026** : contrôles conformes ; surveillance automatique jusqu'au 10/12 | « GO 0134a » reçu | retour sûr prêt (Drive privé) | Drive privé, fiche d'exécution |
| 3 | **Lot S** (sécurité Auth, code seul) | Prêt (facultatif si le lot A suit) | « GO lot S » | Vercel : promouvoir le déploiement précédent | `lot_S/LISEZMOI.md` |
| 4 | **Lot A** (branche complète, fonctions dépendantes fermées) | Prêt : 0 fichier sans garde, unitaires 34/34, TypeScript 0 (02/12) ; **préalable de la vague 1 (0142)** | « GO lot A » | Vercel + `git revert` | `LOTS_DEPLOYABLES.md` |
| 5 | **Turnstile** | Prêt (inactif sans clé) | création du widget (vous) | désactiver le CAPTCHA dans Supabase | ci-dessous |
| 5 bis | Test des éléments privés dans la chaîne complète | **Conforme** (02/12) : 27/27 migrations, 551/551 contrôles, 27 retours arrière | — | sans objet | `VAGUES_MIGRATIONS.md` §1 |
| 6 | Migrations par vagues V1 à V12 (26 après 0134a) | Plan définitif prêt | « GO vague n » | fichiers `rollback/` testés | `VAGUES_MIGRATIONS.md` |
| 7 | Rôle limité d'Elsa sur Vil'Dor | Script prêt, non exécuté | « GO rôle Elsa » | script de retrait (tracé) | `docs/vildor/COUTS_TRACABILITE_ENCAISSEMENTS.md` |
| 8 | SumUp Vil'Dor (compte de test d'abord) | Code prêt ; application OAuth à enregistrer | vous (SumUp) + accord | déconnecter dans Bellaïa | ci-dessous |

## Calendrier prévisionnel (indicatif, chaque date suppose l'accord de la veille)
| Date | Étape | Durée de votre côté |
|---|---|---|
| ~~J~~ 02/12 | 0134a + contrôles : **fait** | — |
| J+1 | Lot A déployé ; tests réels iPhone et Android (grille ci-dessous) | 30 min |
| J+2 | V1 (0142) | 5 min de contrôle (annonces BSH) |
| J+3 | V2 (0134, 0133, 0138) | 5 min (messagerie, profil) |
| J+4 | V3 (0140, 0141) | 5 min (Secret Agenda) |
| J+5 | V4 (0143) **avec publication d'une offre Bella'Food du jour** | 10 min |
| J+6 à J+7 | V5 (accès, missions) puis V6 (répertoire, fonctions par pôle) | 10 min |
| J+8 à J+9 | V7 (boutique, fermée) puis V8 (paiements et atelier, fermés) | 5 min |
| J+10 à J+13 | V9 (Documents), V10 (BSH Club/World), V11, V12 (Secret Stories 18+) | 10 min chacune |
| ensuite | Turnstile ; rôle d'Elsa ; SumUp en compte de test | selon vos créations de comptes |

0134a faite le 02/12. Avec « GO lot A » le 04/12, l'ensemble se termine vers le **21-22/12/2026** (une vague par jour ouvré, 24 h d'observation, sauvegarde vérifiée chaque nuit). Recette du lot A : `RECETTE_LOT_A.md` ; offre Bella'Food : `../food/OFFRE_BROUILLON_APRES_0143.md`.

## État par pôle (02/12/2026)
Développé = code écrit ; Testé = simulateur ou base isolée ; Déployé = présent dans `main` (0b3c20a) ; Opérationnel = utilisé en production avec des données réelles (relevé en lecture seule le 02/12) ; aucune case « validé sur appareil réel » n'est cochée sans votre test.

| Pôle | Développé | Testé | Déployé | Opérationnel | Reste à produire | Migrations (vague) | Blocage |
|---|---|---|---|---|---|---|---|
| Bellaïa Core et espace Fondatrice | Oui (Core, rapports et tâches, centre de direction) | Unitaires 19 + 24 + 12 ; simulateurs 39 + 51 + 33 | Partiel (`core/` ancien) | Oui : 76 actions, compteur | Briefing quotidien, centre de pilotage | 0150 (V8) | Lot A ; `PREMIUM_PRODUCTION` (décision) |
| Bella'Secret Home (BSH) | Oui | 0141 44/44, 0142 22/22, 0144 117/117 | Partiel (`bshAgenda`, `bshExperiences`) | Oui : 3 hôtes, 5 campagnes, 2 préinscriptions | Textes et photos BSH à recevoir | 0142 (V1), 0141 (V3), 0144 (V10), 0132 (V11) | Lot A avant 0142 |
| BSH Secret Games | Oui | Simulateurs (lots BSH) | Oui | Oui : 8 jeux, 93 cartes, 13 tirages | — | — | — |
| BSH Secret World | Phase 1 (maquette) | 0144 | Non | Non | Fondatrice joueuse, collections, multijoueur | 0144 (V10) | Suite de conception |
| BSH Private Club | Oui | 0144 117/117 | Non | Non | Contenus | 0144 (V10) | — |
| BSH Secret Agenda | Oui | 44/44 ; simulateurs | Partiel | Oui : programmation (7 jours), réglages | Continuité et studio | 0141 (V3) | — |
| Bella'Odyssée | Module `odyssee` | Non vérifié depuis le 25/11 | Oui | Non mesuré | État à faire vérifier par vous sur appareil | — | — |
| Bella'Food | Oui (offre du jour, pilotage, conformité) | Unitaires ; simulateurs ; 0143 8/8 | Partiel | Oui : 306 recettes, 2 commandes, 2 menus du jour | Consolidation des recettes, coûts et marges | 0143 (V4) | Offre du jour à publier à l'application |
| Bella'Events | Oui (58 événements) | 17/17 | Oui | Oui : 68 au catalogue, 719 médias, 87 papeteries | Liens devis, planning, budget, fournisseurs | — | — |
| Bella'Structure | Oui | Antérieurs | Oui | Oui : 25 modèles | — | — | — |
| Bella'Studio Éditions | Oui | Antérieurs ; 0130 20/20 | Oui (éditions, histoires) | Oui : 35 tomes, 47 scènes, 94 ressources | Livre de coloriage (19 pages après validation du pilote) | 0130 (V11) | Votre validation du pilote |
| Mo Ti-Péyi | Oui (atelier GS, cartes) | Unitaires et simulateurs | Partiel (`motipy`) | Non mesuré | Lot pilote GS (20 fiches) | 0130 (V11) | Licence de la police cursive |
| Vil'Dor Pâtisse | Oui (accueil, atelier, coûts) | 38 + 26 unitaires ; base 42 + 44 ; simulateurs 34 + 52 + 40 | Non | Non | Cartes, planning, statistiques | 0149, 0151, 0153 (V8) | Rôle d'Elsa ; SumUp |
| Diamond B | Partiel (BSH Expériences, animations) | Lots BSH | Oui (mentions dans BSH) | Non mesuré | Bilan antérieur (Studio BSH) à reprendre avec vous | — | — |
| Vilo'Assistance | Module `vilo` | Non vérifié | Oui | Non mesuré | État à faire vérifier par vous | — | — |
| Bibliothèque et Writing Studio | Oui (Library 35 ouvrages, arbitrages) | 23 + 24 + 12 unitaires ; simulateurs 30 + 40 + 24 | Non | Non | Lien du studio dans la navigation | 0129, 0152 (V12) | Séparation 18+ à contrôler |
| Documents administratifs | Oui (53 modèles, export Word) | 90/90 ; simulateurs 54/54 ; 0155 59/59 | Non (ancien module `docs`) | 17 documents en base | 25 modèles « à compléter », relecture juridique | 0155 (V9) | Vérification juridique (vous) |
| Paiements Stripe et SumUp | Oui (par entreprise, assistant) | 61 + 56 + 21 ; base 40 ; simulateurs 64 | Partiel (`payments`, route Stripe neutralisée) | Non (aucun encaissement) | Clés Stripe de test ; application SumUp | 0148 (V7), 0149 (V8) | Vos comptes Stripe et SumUp |
| Organisation, permissions, collaborateurs | Oui | 0134 13, 0135-0137 65, accès 11, 0145 20, 0147 10 | Partiel (`equipe`) ; **0134a en production (02/12)** | Oui : 6 fonctions, 11 permissions, 1 organisation | Candidatures en ligne | 0134a (V0), 0134/0138 (V2), V5, V6 | Accords des vagues |
| Tâches et notifications | Oui (centre de missions, badge résistant) | 19/19 ; compteur 12/12 | Partiel | Oui : 76 actions | Centre de notifications | 0140 (V3), 0150 (V8) | — |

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
