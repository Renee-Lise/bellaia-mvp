# Inventaire de finalisation et de mise en service (16/12/2026)

Généré depuis `src/modules/pilotage/registreFinalisation.ts` (`node scripts/pilotage/generer_inventaire.js`). Ne pas modifier à la main.

Avancement = étapes **prouvées et consécutives** sur 6. Aucun pourcentage. Une preuve isolée est signalée, jamais comptée.

1. **Développé** : Code ou contenu présent dans le dépôt (commit).
2. **Testé** : Tests automatisés verts enregistrés (unitaires, simulateur, base jetable ou bellaia-test).
3. **Déployé** : Sur main et servi en production (version vérifiée) ; migrations nécessaires appliquées.
4. **Vérifié en production** : Contrôle fait en production après déploiement (base, version servie, données réelles).
5. **Validé sur iPhone physique** : Recette de la fondatrice sur son iPhone physique, consignée au registre.
6. **Prêt à commercialiser** : Parcours client payant confirmé de bout en bout et accord écrit de la fondatrice.

**Synthèse** : 36 projets ; 0 terminés, 34 en cours, 2 non commencés.
Étapes atteintes : Développé 34 · Testé 29 · Déployé 18 · Vérifié en production 16 · Validé sur iPhone physique 1 · Prêt à commercialiser 0. Anomalies ouvertes : 36.

**Migrations** (mesurées en production le 16/12/2026) : 24 appliquées depuis 0125, 28 préparées et non appliquées, 1 privée.

## V1

| Projet | Pôle | Avancement | Lot | Migrations | Anomalies | Autorisations manquantes | Prochaine action |
|---|---|---|---|---|---|---|---|
| Sécurité des comptes et des rôles | Commun | 4 étapes sur 6 · Vérifié en production | — | 0134, 0134a, 0168, 0169, 0171 | Sécurité restante (lot S1) non appliquée : 0133, 0138, 0142, 0156 | GO lot S1 | Demander le GO du lot S1 (0142 puis 0133, 0138, 0156) |
| Disponibilité et maintenance | Commun | 4 étapes sur 6 · Vérifié en production | B1 | 0176, 0177 | Contrôle serveur inactif par choix (variable non définie) : activation seulement sur autorisation | Autorisation d'activer une maintenance réelle | Recette iPhone du panneau (Compte → Administration) |
| Verrou des écritures en base (maintenance) | Commun | 2 étapes sur 6 · Testé | M2 | 0178 | — | GO 0178 | GO de la fondatrice, puis application avec sauvegardes avant/après |
| Bibliothèque d'illustrations | Bella'Studio Éditions | 4 étapes sur 6 · Vérifié en production | B1 | 0176 | Registre vide en production (0 fiche mesurée le 16/12) ; Images réalistes ChatGPT pas encore livrées | — | Initialiser le registre (26 fiches) puis importer les images livrées |
| Documents, devis, factures, signature | Commun | 4 étapes sur 6 · Vérifié en production | — | 0155, 0157, 0173, 0174 | 25 modèles « à compléter » ; Recette iPhone de la version actuelle à refaire | — | Recette iPhone : créer un devis, le signer, le partager |
| CRM 360°, Identity, notifications | Commun | 4 étapes sur 6 · Vérifié en production | — | 0169, 0175 | Appel réel authentifié de /api/admin/clients : en attente de la première utilisation | — | Recette iPhone : ouvrir une fiche CRM 360° |
| Centre des actions (5 catégories) | Commun | 4 étapes sur 6 · Vérifié en production | — | 0150 | Version complète (identifiant, pôle, preuves) attend 0150 (lot Q1) | GO 0150 | Inclure 0150 au lot Q1 |
| Brief du jour, brief vocal, raccourcis iOS | Commun | 4 étapes sur 6 · Vérifié en production | — | 0167, 0170 | Raccourci iOS jamais testé sur iPhone physique | — | Recette iPhone du raccourci « Brief » |
| Bellaïa Guardian et sauvegardes | Commun | 4 étapes sur 6 · Vérifié en production | — | 0171 | — | — | Aucune action bloquante |
| Application installée sur l'iPhone | Commun | 5 étapes sur 6 · Validé sur iPhone physique | — | — | — | — | Refaire la recette après chaque lot visible |
| Bellaïa One (accueil intelligent) | Commun | 2 étapes sur 6 · Testé | O1 | — | Non branché sur l'accueil : aperçu privé seulement | Validation de l'aperçu ; GO code O1 | Faire valider l'aperçu, puis préparer le lot O1 |
| Pilotage → Finalisation et mise en service | Commun | 2 étapes sur 6 · Testé | P1 | — | — | GO code P1 | GO code P1 |
| Paiements SumUp par entreprise | Commun | 2 étapes sur 6 · Testé | C1 | 0140, 0149 | Aucun encaissement réel ; Application OAuth SumUp à enregistrer | GO 0140 et 0149 ; Enregistrement de l'application SumUp (fondatrice) | Préparer le parcours de paiement de test sur données isolées |
| Caisse | Commun | 2 étapes sur 6 · Testé | C2 | 0165 | Masquée en production ; Réponse fiscale (SIE ou comptable) attendue | Réponse fiscale ; GO 0165 | Attendre la réponse fiscale |
| BSH : boutique, panier, commandes, stock | Bella'Secret Home | 1 étape sur 6 · Développé | — | 0148 | Utilisé en production, mais aucune preuve de test du parcours complet enregistrée ; 30 produits masqués (réversible) ; Boutique numérique : 0148 non appliquée | — | Test de bout en bout du parcours sur bellaia-test |
| BSH Edit | Bella'Secret Home | 4 étapes sur 6 · Vérifié en production | — | 0129 | Recette iPhone de la version déployée à confirmer | — | Recette iPhone BSH Edit |
| Bella'Odyssée : prestations et réservations | Bella'Odyssée | 1 étape sur 6 · Développé | C1 | 0131 | Fonctionnement non vérifié depuis le 25/11 ; 0131 (disponibilités) non appliquée | — | Test de bout en bout de la réservation sur bellaia-test |
| Bella'Food : catalogue, recettes, commandes, allergènes | Bella'Food | 1 étape sur 6 · Développé | — | 0125, 0126 | Utilisé en production, mais aucune preuve de test du parcours de commande enregistrée | — | Test de bout en bout de la commande sur bellaia-test |
| Offre du jour | Bella'Food | 2 étapes sur 6 · Testé | C1 | 0143 | — | GO 0143 | Inclure au lot C1 |
| Bellaïa Library | Bella'Studio Éditions | 4 étapes sur 6 · Vérifié en production | — | — | — | — | Recette iPhone |

## V2

| Projet | Pôle | Avancement | Lot | Migrations | Anomalies | Autorisations manquantes | Prochaine action |
|---|---|---|---|---|---|---|---|
| Fidélité | Commun | 2 étapes sur 6 · Testé | C2 | 0161 | — | GO 0161 | Recette sur bellaia-test |
| BSH : Secret Agenda, Private Club, hôtes | Bella'Secret Home | 2 étapes sur 6 · Testé | B3 | 0141, 0144, 0132, 0152 | — | GO lot B3 | Préparer le lot B3 |
| BSH Secret Games | Bella'Secret Home | 1 étape sur 6 · Développé | — | — | En production sans preuve de test enregistrée | — | Enregistrer une suite de tests des tirages |
| BSH World, Secret World, Moovii | Bella'Secret Home | 0 étape sur 6 | — | — | Phase 1 : maquette seulement ; Multijoueur non opérationnel | — | Gel du périmètre : terminer la phase 1 avant toute extension |
| L'Odyssée guyanaise V7 | Bella'Odyssée | 4 étapes sur 6 · Vérifié en production | — | — | — | — | Recette iPhone |
| Vil'Dor : atelier et stocks | Vil'Dor Pâtisse | 2 étapes sur 6 · Testé | V1 | 0151, 0153 | — | GO 0151 et 0153 (après Q1) | Après le lot Q1 |
| Atelier pédagogique | Bella'Studio Éditions | 4 étapes sur 6 · Vérifié en production | — | 0159 | — | — | Recette iPhone |
| Cahier GS-CP (117 fiches) | Bella'Studio Éditions | 2 étapes sur 6 · Testé | E1 | 0172 | Images à agrandir de 21 mm à 35–45 mm (300 dpi) ; Alphabet : 6 illustrations sur 26 | GO 0172 + code E1 | Mise en page 35–45 mm, puis demande de GO E1 |
| Mo Ti-Péyi : cartes et atelier | Bella'Studio Éditions | 2 étapes sur 6 · Testé | E2 | — | Série 3 non déployée ; Licence de la police cursive ; 960 Mo de cartes à intégrer | GO code E2 | Préparer le lot E2 |
| Ti-Code Guyane V3 et Ti-Code Péyi | Bella'Studio Éditions | 4 étapes sur 6 · Vérifié en production | — | — | Ti-Code Péyi : déploiement à vérifier | — | Vérifier Ti-Code Péyi en production |
| Voice Studio | Bella'Studio Éditions | 3 étapes sur 6 · Déployé | E3 | 0158 | Enregistrement serveur attend 0158 ; Vérification en production non consignée | GO 0158 | Inclure au lot E3 |
| Print Studio | Bella'Studio Éditions | 4 étapes sur 6 · Vérifié en production | — | — | V3 Luxe non commencée | — | Recette iPhone ; V3 Luxe après le gel |
| Livres et ebooks (Ti-Colibri, P'tit Lion, coloriage) | Bella'Studio Éditions | 1 étape sur 6 · Développé | — | — | Coloriage : 19 pages après validation du style | — | Validation du style de coloriage |

## V3

| Projet | Pôle | Avancement | Lot | Migrations | Anomalies | Autorisations manquantes | Prochaine action |
|---|---|---|---|---|---|---|---|
| Bellaïa Voice | Commun | 4 étapes sur 6 · Vérifié en production | — | — | — | — | Recette iPhone de la voix |
| Mémoire | Commun | 3 étapes sur 6 · Déployé | — | 0162 | Vérification d'usage en production non consignée | — | Contrôle en production |
| Intelligence centrale (Executive, Learning, Creative, Research, Vision/OCR, automatisations) | Commun | 0 étape sur 6 | — | — | Non commencé (gel du périmètre jusqu'à la V1) | — | Après la V1 |

## Lots

| Lot | Nom | Contenu | Migrations | État | Décision |
|---|---|---|---|---|---|
| M2 | Verrou de maintenance en base | 0178 (interrupteur désactivé) ; puis bouton « Verrouiller aussi la base » dans le panneau | 0178 | Testé (bellaia-test 24/24, copie réelle OK) | GO 0178 demandé (fiche MIGRATION_0178_FICHE.md) |
| P1 | Tableau Finalisation et mise en service | Ce registre, l'écran Pilotage → Bellaïa, l'inventaire généré | aucune | Testé (unitaires, simulateur) | GO code demandé |
| E1 | Cahier GS-CP | Écrans fondatrice / famille / enfant, routes serveur, corrigés réservés aux adultes | 0172 | Testé (bellaia-test : 117 fiches) | GO 0172 + code en attente depuis le 14/12 |
| E2 | Mo Ti-Péyi série 3 | Cartes série 3, jeu de cartes, catalogue des jeux | aucune | Testé (unitaires) | GO code à demander |
| O1 | Bellaïa One phase 2 | Accueil intelligent, 4 verbes, 3 modes, recherche universelle (aperçu privé → accueil) | aucune | Testé (aperçu /apercu/one) | Validation de l'aperçu par la fondatrice, puis GO code |
| C1 | Commerce V1 : réservations, paiements, demandes | Tables de paiement et notifications, SumUp par entreprise, disponibilités, offre du jour, demandes clients | 0140, 0149, 0131, 0143, 0139 | Testé (bases jetables) | GO par migration ; application SumUp à enregistrer |
| C2 | Commerce V1 : boutique, caisse, fidélité | Boutique numérique, caisse, fidélité | 0148, 0165, 0161 | Testé | GO par migration ; caisse : réponse fiscale attendue |
| S1 | Sécurité restante | Messagerie, droits par permission, fonctions durcies, correctif privé | 0142, 0133, 0138, 0156 | Testé (chaîne complète) | GO par migration |
| Q1 | Équipe et missions | Candidatures, suspensions, missions, répertoire, fonctions par pôle, centre de missions | 0135, 0136, 0137, 0146, 0145, 0147, 0150 | Testé (chaîne complète) | GO par migration, dans l'ordre du plan |
| B3 | BSH : agenda, club, hôtes, arbitrages | Secret Agenda continuité, Private Club, documents des hôtes, arbitrages adultes | 0141, 0144, 0132, 0152 | Testé | GO par migration |
| E3 | Éditions : créole, Voice Studio serveur | Texte créole des scènes, enregistrement des sessions vocales | 0130, 0158 | Testé | GO par migration |
| V1 | Vil'Dor : atelier entreprise | Ingrédients, recettes, achats, coûts, lots | 0151, 0153 | Testé | GO ; dépend de Q1 (0136, 0147) |

## Migrations préparées, non appliquées

| Migration | Objet | Lot |
|---|---|---|
| 0130 | Éditions pédagogiques (texte créole des scènes) | E3 |
| 0131 | Agenda : disponibilités et réservations | C1 |
| 0132 | Documents des hôtes BSH | B3 |
| 0133 | Messagerie : sécurité | S1 |
| 0135 | Candidatures | Q1 |
| 0136 | Suspensions d'accès | Q1 |
| 0137 | Missions et invitations | Q1 |
| 0138 | Droits par permission (paiements, réservations BSH) | S1 |
| 0139 | Demandes clients (dont RGPD) | C1 |
| 0140 | Tables notifications, journaux de paiement, précomptabilité | C1 |
| 0141 | BSH Secret Agenda : continuité, studio | B3 |
| 0142 | Sécurité (fichier privé) | S1 |
| 0143 | Bella'Food : offre du jour | C1 |
| 0144 | BSH Private Club, nominations | B3 |
| 0145 | Répertoire central | Q1 |
| 0146 | Missions cloisonnées par pôle | Q1 |
| 0147 | Fonctions rattachées à un pôle | Q1 |
| 0148 | Boutique numérique | C2 |
| 0149 | Paiements par entreprise (SumUp) | C1 |
| 0150 | Centre de missions complet | Q1 |
| 0151 | Atelier Vil'Dor par entreprise | V1 |
| 0152 | Arbitrages éditoriaux (adulte, studio seul) | B3 |
| 0153 | Atelier Vil'Dor : coûts, lots, rappel | V1 |
| 0156 | Chemin de recherche figé de 16 fonctions | S1 |
| 0158 | Voice Studio : sessions et stockage privé | E3 |
| 0161 | Fidélité (Loyalty) | C2 |
| 0165 | Caisse | C2 |
| 0172 | Cahiers pédagogiques GS-CP | E1 |
| 0178 | Verrou des écritures pendant une maintenance | M2 |
