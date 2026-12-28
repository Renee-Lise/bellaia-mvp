# Inventaire de finalisation et de mise en service (28/12/2026)

Généré depuis `src/modules/pilotage/registreFinalisation.ts` (`node scripts/pilotage/generer_inventaire.js`). Ne pas modifier à la main.

Avancement = étapes **prouvées et consécutives** sur 6. Aucun pourcentage. Une preuve isolée est signalée, jamais comptée.

1. **Développé** : Code ou contenu présent dans le dépôt (commit).
2. **Testé** : Tests automatisés verts enregistrés (unitaires, simulateur, base jetable ou bellaia-test).
3. **Déployé** : Sur main et servi en production (version vérifiée) ; migrations nécessaires appliquées.
4. **Vérifié en production** : Contrôle fait en production après déploiement (base, version servie, données réelles).
5. **Validé sur iPhone physique** : Recette de la fondatrice sur son iPhone physique, consignée au registre.
6. **Prêt à commercialiser** : Parcours client payant confirmé de bout en bout et accord écrit de la fondatrice.

**Synthèse** : 42 projets ; 0 terminés, 40 en cours, 2 non commencés.
Étapes atteintes : Développé 40 · Testé 36 · Déployé 27 · Vérifié en production 22 · Validé sur iPhone physique 1 · Prêt à commercialiser 0. Anomalies ouvertes : 44.

**Migrations** (mesurées en production le 28/12/2026) : 34 appliquées depuis 0125, 23 préparées et non appliquées, 1 privée.

## En bref

- **Terminé (6 étapes)** : aucun projet.
- **En service (vérifié en production)** : Sécurité des comptes et des rôles, Disponibilité et maintenance, Verrou des écritures en base (maintenance), Bibliothèque d'illustrations, Documents, devis, factures, signature, CRM 360°, Identity, notifications, Centre des actions (5 catégories), Brief du jour, brief vocal, raccourcis iOS, Bellaïa Guardian et sauvegardes, Application installée sur l'iPhone, Voix unique de Bellaïa, BSH Edit, L'Odyssée guyanaise V7, Atelier recettes : lots structurés (Bella'Food et Vil'Dor), Atelier culinaire : idées et veille commerciale, Atelier prestations : menus, buffets, coffrets gourmands, Bellaïa Library, Atelier pédagogique, Ti-Code Guyane V3 et Ti-Code Péyi, Print Studio, Bellaïa Academy (DSA, Mini-DSA BV, BellaInvest, Maman Femme Cheffe…), Bellaïa Voice.
- **Reste à terminer** : 42 projets.
- **Prêt à déployer (testé, non déployé)** : Bellaïa One (accueil intelligent), Pilotage → Finalisation et mise en service, Paiements SumUp par entreprise, Caisse, Fidélité, BSH : Secret Agenda, Private Club, hôtes, BSH Secret Games, Offre du jour, Vil'Dor : atelier et stocks.
- **Blocages** : Bibliothèque d'illustrations (6 pilotes à valider (A, B, C, I, T, Z, récupérés en 1080 px) ; 20 sujets à générer après validation (consignes prêtes)) ; Bellaïa One (accueil intelligent) (Phase 2 sur la branche (9 espaces sur les écrans existants, simulateur 88/88) ; Academy à créer ; validation de l'aperçu par la fondatrice) ; Voix unique de Bellaïa (P0 ouvert : recette iPhone 4/8 ; P0-VOIX-2 en production (2d959e0, 22/12) : transcription, contexte, interruption, diagnostic Safari ; recette des 8 critères attendue) ; Paiements SumUp par entreprise (Application SumUp à enregistrer par la fondatrice ; 0149 dépend de 0136 et 0147) ; Caisse (Réponse fiscale (SIE ou comptable) attendue) ; BSH : boutique, panier, commandes, stock (Parcours complet non testé de bout en bout) ; Bella'Odyssée : prestations et réservations (Parcours de réservation non vérifié depuis le 25/11) ; Bella'Food : catalogue, recettes, commandes, allergènes (Parcours de commande non testé de bout en bout) ; Offre du jour (0143 antérieure à 0164 : à réviser avant tout GO) ; Cahier GS-CP (117 fiches) (Images à agrandir à 35–45 mm avant toute publication).
- **Prochaines livraisons** : P1 Tableau Finalisation et mise en service ; C1 Commerce V1 : réservations, paiements, demandes ; A1 Bellaïa Academy ; ONE-P2 Bellaïa One phase 2.
- **Commercialisable** : aucune fonctionnalité à ce jour (critère : parcours payant confirmé et accord écrit).
- **Décisions en attente** : lues en direct dans le centre des actions (écran).

## V1

| Projet | Pôle | Avancement | Lot | Migrations | Anomalies | Autorisations manquantes | Prochaine action |
|---|---|---|---|---|---|---|---|
| Sécurité des comptes et des rôles | Commun | 4 étapes sur 6 · Vérifié en production | — | 0134, 0134a, 0168, 0169, 0171 | Sécurité restante (lot S1) non appliquée : 0133, 0138, 0142, 0156 | GO lot S1 | Demander le GO du lot S1 (0142 puis 0133, 0138, 0156) |
| Disponibilité et maintenance | Commun | 4 étapes sur 6 · Vérifié en production | B1 | 0176, 0177 | Contrôle serveur inactif par choix (variable non définie) : activation seulement sur autorisation | Autorisation d'activer une maintenance réelle | Recette iPhone du panneau (Compte → Administration) |
| Verrou des écritures en base (maintenance) | Commun | 4 étapes sur 6 · Vérifié en production | M2 | 0178 | — | Autorisation d'activer le verrou lors d'une maintenance réelle | Bouton « Verrouiller aussi la base » dans le panneau (lot de code) |
| Bibliothèque d'illustrations | Bella'Studio Éditions | 4 étapes sur 6 · Vérifié en production | B1 | 0176 | Images réalistes ChatGPT pas encore livrées | — | Importer les images livrées (origine, date, consigne, conditions), puis validation graphique par la fondatrice |
| Documents, devis, factures, signature | Commun | 4 étapes sur 6 · Vérifié en production | — | 0155, 0157, 0173, 0174 | 25 modèles « à compléter » ; Recette iPhone de la version actuelle à refaire | — | Recette iPhone : créer un devis, le signer, le partager |
| CRM 360°, Identity, notifications | Commun | 4 étapes sur 6 · Vérifié en production | — | 0169, 0175 | Appel réel authentifié de /api/admin/clients : en attente de la première utilisation | — | Recette iPhone : ouvrir une fiche CRM 360° |
| Centre des actions (5 catégories) | Commun | 4 étapes sur 6 · Vérifié en production | — | 0150 | Version complète (identifiant, pôle, preuves) attend 0150 (lot Q1) | GO 0150 | Inclure 0150 au lot Q1 |
| Brief du jour, brief vocal, raccourcis iOS | Commun | 4 étapes sur 6 · Vérifié en production | — | 0167, 0170 | Raccourci iOS jamais testé sur iPhone physique | — | Recette iPhone du raccourci « Brief » |
| Bellaïa Guardian et sauvegardes | Commun | 4 étapes sur 6 · Vérifié en production | — | 0171 | — | — | Aucune action bloquante |
| Application installée sur l'iPhone | Commun | 5 étapes sur 6 · Validé sur iPhone physique | — | — | — | — | Refaire la recette après chaque lot visible |
| Bellaïa One (accueil intelligent) | Commun | 2 étapes sur 6 · Testé | O1 | — | Non branché sur l'accueil : aperçu privé seulement | Validation de l'aperçu ; GO code O1 | Faire valider l'aperçu, puis préparer le lot O1 |
| Voix unique de Bellaïa | Commun | 4 étapes sur 6 · Vérifié en production | O3 | — | Raccourcis iOS : lus par iOS ; même voix seulement si elle est choisie dans le raccourci ; Interruption à la voix pendant que Bellaïa parle : non prise en charge (micro coupé pour éviter l'auto-déclenchement) ; interruption au toucher disponible | GO code O3 (lecture naturelle, synchronisation) | Écouter les 3 voix dans Réglages → Bellaïa Voice, choisir et verrouiller, puis recette iPhone |
| Pilotage → Finalisation et mise en service | Commun | 2 étapes sur 6 · Testé | P1 | — | — | — | Mise en production, puis actualisation après chaque livraison |
| Paiements SumUp par entreprise | Commun | 2 étapes sur 6 · Testé | C1 | 0140, 0149 | Aucun encaissement réel ; Application OAuth SumUp à enregistrer | GO 0140 et 0149 ; Enregistrement de l'application SumUp (fondatrice) | Préparer le parcours de paiement de test sur données isolées |
| Caisse | Commun | 2 étapes sur 6 · Testé | C2 | 0165 | Masquée en production ; Réponse fiscale (SIE ou comptable) attendue | Réponse fiscale ; GO 0165 | Attendre la réponse fiscale |
| BSH : boutique, panier, commandes, stock | Bella'Secret Home | 1 étape sur 6 · Développé | — | 0148 | Utilisé en production, mais aucune preuve de test du parcours complet enregistrée ; 30 produits masqués (réversible) ; Boutique numérique : 0148 non appliquée | — | Test de bout en bout du parcours sur bellaia-test |
| BSH Edit | Bella'Secret Home | 4 étapes sur 6 · Vérifié en production | — | 0129 | Recette iPhone de la version déployée à confirmer | — | Recette iPhone BSH Edit |
| Bella'Odyssée : prestations et réservations | Bella'Odyssée | 1 étape sur 6 · Développé | C1 | 0131 | Fonctionnement non vérifié depuis le 25/11 ; 0131 (disponibilités) non appliquée | — | Test de bout en bout de la réservation sur bellaia-test |
| Bella'Food : catalogue, recettes, commandes, allergènes | Bella'Food | 1 étape sur 6 · Développé | — | 0125, 0126 | Utilisé en production, mais aucune preuve de test du parcours de commande enregistrée | — | Test de bout en bout de la commande sur bellaia-test |
| Offre du jour | Bella'Food | 2 étapes sur 6 · Testé | C1 | 0143 | — | GO 0143 | Inclure au lot C1 |
| Atelier recettes : lots structurés (Bella'Food et Vil'Dor) | Bella'Food | 4 étapes sur 6 · Vérifié en production | F-BIBLIO | — | 9 mayonnaises : fiches existantes sans quantités ; rattachement = notes et tags ajoutés, quantités source NON appliquées avant validation ; « Mayonnaise classique » existante sans huile ; Photos et PDF : transcription manuelle (aucune IA payante) ; 12 fiches à crustacés ou mollusques : brouillon « en attente de validation fondatrice » | Import réel : geste de la fondatrice (Food › Import › Import global, un fichier, une confirmation) | Importer le paquet global depuis l'iPhone, puis valider fiche par fiche (crustacés, adaptations, sanitaire) |
| Atelier culinaire : idées et veille commerciale | Bella'Food | 4 étapes sur 6 · Vérifié en production | F-IDEES | 0183 | Prix concurrents jamais copiés dans un tarif ; forfaits en « frs » non convertis tant que la devise n'est pas confirmée | Import global à lancer par la fondatrice (49 idées et 69 veilles enregistrées sur l'espace privé serveur 0183, copie de l'appareil conservée) | Import global, puis validations |
| Atelier prestations : menus, buffets, coffrets gourmands | Bella'Food | 4 étapes sur 6 · Vérifié en production | F-PRESTA | — | Les fiches sans coût matière, rendement ou conservation donnent un coût partiel ou un planning « à valider » (jamais de valeur inventée) | Recette iPhone physique ; Prix proposés et supports à valider par la fondatrice avant toute diffusion | Composer une première prestation réelle depuis l'iPhone (Food › Prestations) |
| Bellaïa Library | Bella'Studio Éditions | 4 étapes sur 6 · Vérifié en production | — | — | — | — | Recette iPhone |

## V2

| Projet | Pôle | Avancement | Lot | Migrations | Anomalies | Autorisations manquantes | Prochaine action |
|---|---|---|---|---|---|---|---|
| Fidélité | Commun | 2 étapes sur 6 · Testé | C2 | 0161 | — | GO 0161 | Recette sur bellaia-test |
| BSH : Secret Agenda, Private Club, hôtes | Bella'Secret Home | 2 étapes sur 6 · Testé | B3 | 0141, 0144, 0132, 0152 | — | GO lot B3 | Préparer le lot B3 |
| BSH Secret Games | Bella'Secret Home | 2 étapes sur 6 · Testé | — | — | Deux tirages simultanés peuvent porter le même numéro de tour (aucune contrainte d'unicité ; correctif = migration, GO requis) | — | Recette iPhone (adulte) ; contrainte d'unicité des tours à préparer |
| BSH World, Secret World, Moovii | Bella'Secret Home | 0 étape sur 6 | — | — | Phase 1 : maquette seulement ; Multijoueur non opérationnel | — | Gel du périmètre : terminer la phase 1 avant toute extension |
| L'Odyssée guyanaise V7 | Bella'Odyssée | 4 étapes sur 6 · Vérifié en production | — | — | — | — | Recette iPhone |
| Vil'Dor : atelier et stocks | Vil'Dor Pâtisse | 2 étapes sur 6 · Testé | V1 | 0151, 0153 | — | GO 0151 et 0153 (après Q1) | Après le lot Q1 |
| Atelier pédagogique | Bella'Studio Éditions | 4 étapes sur 6 · Vérifié en production | E-V4 | 0159 | Créole guyanais du lexique non vérifié : relecture créolophone obligatoire ; Tracés cursifs (points de départ, liaisons) à vérifier sur épreuve imprimée ; Images de référence non versées au compartiment privé de production (import par l'atelier) | Validation des 18 fiches V4 par la fondatrice | Relire les PDF V4 (dépôt privé) puis recette iPhone de l'onglet Gabarits |
| Cahier GS-CP (117 fiches) | Bella'Studio Éditions | 3 étapes sur 6 · Déployé | E1 | 0172 | Images à agrandir de 21 mm à 35–45 mm (300 dpi) ; Alphabet : 6 illustrations sur 26 ; PDF du cahier non déposés : secret SUPABASE_SERVICE_KEY absent du dépôt privé | Secret SUPABASE_SERVICE_KEY dans le dépôt privé ; Code E1 (écrans) en lot séparé | Relancer le workflow de production GS-CP (dépôt des PDF), puis livrer le lot E1 |
| Mo Ti-Péyi : cartes et atelier | Bella'Studio Éditions | 3 étapes sur 6 · Déployé | E2 | — | 960 = objectif de cartes (8 familles × 120), 22 créées ; pas un import de fichiers ; Agouti et crique encore vectoriels (charte réaliste) | — | Produire les familles suivantes (vers 960 cartes) ; police cursive vérifiée (Playwrite FR Trad, OFL 1.1) |
| Ti-Code Guyane V3 et Ti-Code Péyi | Bella'Studio Éditions | 4 étapes sur 6 · Vérifié en production | — | — | — | — | Ti-Code Péyi servi en production (vérifié le 23/12, 5 niveaux) ; recette iPhone ; fusion avec Guyane V3 |
| Voice Studio | Bella'Studio Éditions | 3 étapes sur 6 · Déployé | E3 | 0158 | Enregistrement serveur attend 0158 ; Vérification en production non consignée | GO 0158 (fiche prête ; copie restaurée : répétition concluante, scénarios 39/39) | Sur GO : sauvegarde COMPLET, application 0158, contrôles annulés, sauvegarde après |
| Print Studio | Bella'Studio Éditions | 4 étapes sur 6 · Vérifié en production | — | — | V3 Luxe non commencée | — | Recette iPhone ; V3 Luxe après le gel |
| Livres et ebooks (Ti-Colibri, P'tit Lion, coloriage) | Bella'Studio Éditions | 1 étape sur 6 · Développé | — | — | Coloriage : 19 pages après validation du style | — | Validation du style de coloriage |
| Bellaïa Academy (DSA, Mini-DSA BV, BellaInvest, Maman Femme Cheffe…) | Bella'Studio Éditions | 4 étapes sur 6 · Vérifié en production | — | 0179, 0180 | — | Recette iPhone physique ; IA du tuteur : désactivée, attend l'accord de la fondatrice sur la consommation ; Support S4 Digital School introuvable ; Seuils 21/27 et 15/20 et contenus rédigés à relire par la fondatrice | Recette iPhone physique (parcours, voix, questions orales) ; Academy opérationnelle, priorité au commerce |
| Bellaïa Life (vie personnelle et familiale) | Commun | 3 étapes sur 6 · Déployé | L1-LIFE | 0182 | — | Recette iPhone physique (Life et voix) ; Transfert des saisies locales : bouton « Les transférer sur mon compte » à toucher sur chaque appareil utilisé | Recette iPhone : ouvrir Life, transférer les saisies locales, dicter « ajoute du riz à la liste de courses » puis « oui » |

## V3

| Projet | Pôle | Avancement | Lot | Migrations | Anomalies | Autorisations manquantes | Prochaine action |
|---|---|---|---|---|---|---|---|
| Bellaïa Voice | Commun | 4 étapes sur 6 · Vérifié en production | — | — | — | — | Recette iPhone de la voix |
| Mémoire | Commun | 3 étapes sur 6 · Déployé | — | 0162 | Vérification d'usage en production non consignée | — | Contrôle en production |
| Intelligence centrale (Executive, Learning, Creative, Research, Vision/OCR, automatisations) | Commun | 0 étape sur 6 | — | — | Non commencé (gel du périmètre jusqu'à la V1) | — | Après la V1 |

## Lots

| Lot | Nom | Contenu | Migrations | État | Décision |
|---|---|---|---|---|---|
| M2 | Verrou de maintenance en base | 0178 (interrupteur désactivé) ; ensuite bouton « Verrouiller aussi la base » dans le panneau | aucune | 0178 appliquée le 16/12, interrupteur désactivé | Activation : seulement sur autorisation spécifique d'une maintenance |
| P1 | Tableau Finalisation et mise en service | Ce registre, l'écran Pilotage → Bellaïa, la synthèse, l'inventaire généré | aucune | Testé (unitaires, simulateur) | GO accordé le 16/12 |
| C1 | Commerce V1 : réservations, paiements, demandes | Tables de paiement et notifications, SumUp par entreprise, disponibilités, offre du jour, demandes clients | 0140, 0149, 0131, 0143, 0139 | C1a appliqué le 21/12 : 0140, 0131, 0139 en production (sauvegardes COMPLET avant et après chaque migration : 1707, 1917, 2045, 2054 ; empreintes profils/rôles/permissions identiques). 0143 v2 suspendue (catalogue Food conservé). 0149 : chaîne 0136→0145→0147→0149 répétée 4/4, sans GO production | GO du 21/12 exécuté pour C1a ; 0149 et ses dépendances : GO spécifique ; application SumUp à enregistrer |
| O2 | Voix unique de Bellaïa | Service vocal central, réglages (comparer 3 voix, choisir, verrouiller, secours explicite, restaurer) | aucune | Déployé le 21/12 (main 9cb3b9b, version servie vérifiée, 0 erreur) | GO du 16/12 exécuté ; choix de la voix sur iPhone par la fondatrice |
| O3 | Voix : lecture naturelle et synchronisation | Marques, montants, dates et heures lus naturellement (Bellaïa et raccourcis Siri) ; voix synchronisée avec le compte sans migration | aucune | Déployé le 21/12 (main 884e7fb, version servie vérifiée) avec la conservation des PDF de factures | GO du 21/12 exécuté |
| E1 | Cahier GS-CP | Écrans fondatrice / famille / enfant, routes serveur, corrigés réservés aux adultes | 0172 | Déployé le 22/12 (main 9cb4a79, version servie vérifiée, 0 erreur) ; 117 fiches privées en brouillon ; PDF non déposés (secret manquant) | GO du 22/12 exécuté ; secret SUPABASE_SERVICE_KEY à enregistrer |
| A1 | Bellaïa Academy | Formations, leçons, supports privés, quiz (réponses serveur seul), évaluations validées par la fondatrice, compétences, planning, actions professionnelles | 0179 | Déployé le 22/12 : 0179 appliquée (sauvegardes COMPLET 0524 et 1041, contrôles conformes, empreintes inchangées) ; code main 1b689a7 servi, 0 erreur ; espace confidentiel de la fondatrice | Recette iPhone physique ; vagues V11 suivantes (quiz) |
| ONE-P2 | Bellaïa One phase 2 | Page fondatrice « one » (essai), neuf espaces reliés aux écrans réels ; accueil actuel inchangé | aucune | Déployé le 22/12 : main 3d43d23 servi, 0 erreur ; accueil actuel conservé pendant l'essai | Recette comparative sur iPhone physique |
| A2-ACAD | Academy vague 2 | Correction des quiz côté serveur avec nouvelle tentative, seuils provisoires 21/27 et 15/20 personnalisables, compétences acquises, livrables, préférences synchronisées avec le compte | 0180 | Déployé le 22/12 : main 6de01fc servi, 0 erreur ; 0180 appliquée (bellaia-test 12/12, copie restaurée conforme, contrôles prod 15/15, sauvegardes COMPLET avant et après) ; import privé : 9 contenus, 9 exercices, 9 corrigés serveur, grille 20 pts (archive Drive privé) | Recette iPhone physique |
| A3-ACAD | Academy : cours, exercice et grille | Cours de chaque leçon, exercice pratique avec corrigé serveur après réponse (/api/academy/exercice), réponse enregistrable comme livrable, grille 20 points synchronisée | aucune | Déployé le 22/12 (main 72d093f, version servie vérifiée, 0 erreur) ; parcours de production contrôlé (transaction annulée) : contenus 9, exercices 9, critères 4, quiz 27, réponses et corrigés illisibles du navigateur, tentative client refusée, tentatives serveur, évaluation, livrable, action, seuils 21/27 et 15/20 synchronisés | Recette iPhone physique |
| V-ACAD | Bellaïa Voice dans Academy (étape 1) | Lecture de la leçon, de la consigne puis du corrigé de l'exercice, révision à voix haute des seules questions manquées après correction ; service vocal unique direBellaia (identité inchangée, ton « explication »), déblocage iPhone pendant le toucher, arrêt immédiat | aucune | Déployé le 22/12 (main 827aef1, version servie vérifiée, 0 erreur) | Recette iPhone physique (lecture vocale) |
| I-ACAD | Academy : accompagnement interactif | Questions orales (Bellaïa lit, écoute, comprend lettre / rang / texte, correction serveur enregistrée), révision ciblée des questions manquées (correction serveur partielle, non comptée dans le score officiel), suivi des acquis par leçon (seuils personnalisables) et bilan oral, tuteur : explication personnalisée via /api/chat existante (permission ia.utiliser, quotas 200/jour, budget plafonné 20 €/mois déjà en place), jamais de corrigé envoyé, secours sans IA signalé | aucune | Déployé le 22/12 (main fc10f60 = 3393f7b + IA du tuteur désactivée par défaut, activation manuelle synchronisée, consommation et budget restant, blocage strict au plafond via ia_reserver, réglages existants intégrés) : unitaires 42/42, simulateur 87/87, tsc 0 | Recette iPhone physique ; accord de la fondatrice avant toute activation de l'IA |
| S-IA | Budget IA : réservations sûres | Code : réservation calculée sur un majorant réel des jetons, refus si plafond introuvable (5ee414a). Base : 0181 (réservation et solde exécutables par le serveur seul ; coût nul, négatif ou double solde refusés) | 0181 | 0181 appliquée le 23/12 après répétition sur copie restaurée (2/2, retour arrière identique) et sauvegarde COMPLET 2026-12-23-0042 ; contrôles en production : anonyme et connecté refusés, chemin serveur intact ; IA payante suspendue côté serveur (ia_limites.suspendu, aucune consommation sur 60 jours) | Aucune : réactivation de l'IA payante seulement sur décision de la fondatrice (Coûts IA) |
| L1-LIFE | Bellaïa Life | Ma journée (lue par la voix), famille et rendez-vous, budget personnel séparé du professionnel, courses par rayon, routines (samedi libre), démarches et échéances ; agenda existant | 0182 | En production : code 866660a puis 62e2305 (voix : ajout de courses et démarches après « oui », journée perso) ; 0182 appliquée le 23/12 (sauvegardes COMPLET avant et après) : synchronisation par le compte, isolation vérifiée | Aucune ; reste la recette iPhone physique et le transfert des saisies locales |
| E-V4 | Atelier pédagogique V4 | Gabarits originaux (32), générateurs, contrôle qualité en 10 points, onglet « Gabarits et contrôle », fiches V4 en brouillon privé | aucune | En production (5b75a38, 25/12) : code seul, version servie vérifiée | Couvert par le GO code ; fiches V4 à valider par la fondatrice |
| F-LOTS | Atelier recettes : lots structurés | Import lot JSON, tableau CSV, texte dicté ; contrôles produits exclus ; doublons ; échelle, coût, marge, liste de courses avec inconnues ; brouillon privé | aucune | En production (5b75a38, 25/12) : code seul, sans migration (food_recettes, RLS fondatrice 0049), version servie vérifiée | Couvert par le GO code ; import réel = geste de la fondatrice |
| F-PRESTA | Atelier prestations + synchronisation idées/veille | Menus, buffets et coffrets gourmands pour Bella'Food, Vil'Dor Pâtisse et Bella'Events (univers en champ, fiches référencées par identifiant, enregistrées dans food_menus : aucune duplication) ; quantités par convive ou par coffret avec marge de sécurité ; rentabilité (matière, emballage, personnel, transport, location ; coût partiel signalé ; repères ×2,5 à ×4 jamais validés) ; liste de courses consolidée sur plusieurs prestations (conversion kg/L, regroupement, inconnues à préciser) ; planning J-n selon la conservation écrite ; cartes de menus et fiches produits imprimables (BROUILLON tant que non validées) ; devis brouillon lié dans Ventes → Devis (client et prix à compléter, aucun envoi, circuit commande puis facture existant) ; idées et veille synchronisées avec l'espace privé 0183 sans écraser le serveur ni effacer la copie de l'appareil ; bilan d'import distinguant rattachements faits et non faits | aucune | En production (7d924d6, 25/12 15:01 UTC, version servie vérifiée par /api/version ; retour arrière 15872d8) : code seul ; s'appuie sur 0183 (lot F-IDEES, appliquée le 25/12) | Aucune ; import global, validations et prix = gestes de la fondatrice |
| F-BIBLIO-CORR | Bibliothèque culinaire : correction du lecteur gratuit et relecture sans IA | Bilan de l'import complémentaire du 26/12 (complet) ; lecteur sans IA corrigé (vrai titre au lieu de l'en-tête de page, cause de 21 faux doublons ; étapes en page 2 ; fiches de technique ; tableaux de valorisation ignorés) ; relecture SANS IA (0 €) des fiches « IA nécessaire », faux doublons et brouillons mal titrés, sans suppression ni doublon ni écrasement d'une recette retouchée ; compteur « en attente » et bouton alignés ; erreurs : nom du document et cause explicite (9 PDF > 25 Mo, 1 fichier Drive 404) ; document non culinaire mis à classer | aucune | En production (d05fa18, servie le 27/12 21:46 UTC, vérifiée par /api/version, code seul ; retour arrière 7d924d6) ; relecture faite sur iPhone physique le 27/12 (101 fiches, 55 recettes récupérées, 0 doublon, 0 perte, 0 €) ; audit final et plan de finalisation (docs/food/PILOTAGE_FINALISATION_FICHES.md) le 28/12 | Aucune ; relecture, validation des recettes et sort des 10 documents en erreur = gestes de la fondatrice |
| F-BIBLIO | Bibliothèque culinaire : import global, rattachements, adaptations, assistance, filtres | Import global en un fichier et une confirmation (lots + idées + veille), rattachement sans écrasement des 9 mayonnaises (tags et notes ajoutés, rien remplacé), variante → idée (caramel vanille), adaptations originales des 6 refusées (sources intactes), crustacés « en attente de validation fondatrice », comptage boissons/univers corrigé, assistance fiche technique (emballage, production, allergènes évoqués, prix par coefficient, positionnement tiers, échelle et courses), filtres univers / catégorie / occasion / saveur / difficulté / rentabilité / validation ; moteur d'allergènes : lettres accentuées en début de mot (« Œufs ») | aucune | En production (15872d8, 25/12 05:52 UTC) : code seul, version servie vérifiée ; retour arrière 5aca72a | Aucune migration ; import réel = geste de la fondatrice ; 0183 appliquée ensuite (25/12) |
| F-IDEES | Atelier culinaire : idées, veille et règles des lots 02/06 | Espace Idées et veille (copie privée sur l'appareil), fiche technique depuis une idée, règles sans alcool / crustacés / sanitaire / doublons internes / univers ; migration 0183 préparée | 0183 | En production (5aca72a, 25/12) ; 0183 appliquée le 25/12 (sauvegardes COMPLET avant et après, contrôles prod 14/14) | Aucune |
| O1 | Bellaïa One phase 2 | Accueil intelligent, 4 verbes, 3 modes, recherche universelle (aperçu privé → accueil) | aucune | Testé (aperçu /apercu/one) | Validation de l'aperçu par la fondatrice, puis GO code |
| S1 | Sécurité restante | Messagerie, droits par permission, fonctions durcies, correctif privé | 0142, 0133, 0138, 0156 | Testé (chaîne complète) | GO par migration |
| C2 | Commerce V1 : boutique, caisse, fidélité | Boutique numérique, caisse, fidélité | 0148, 0165, 0161 | Testé | GO par migration ; caisse : réponse fiscale attendue |
| Q1 | Équipe et missions | Candidatures, suspensions, missions, répertoire, fonctions par pôle, centre de missions | 0135, 0136, 0137, 0146, 0145, 0147, 0150 | Testé (chaîne complète) | GO par migration, dans l'ordre du plan |
| B3 | BSH : agenda, club, hôtes, arbitrages | Secret Agenda continuité, Private Club, documents des hôtes, arbitrages adultes | 0141, 0144, 0132, 0152 | Testé | GO par migration |
| E3 | Éditions : créole, Voice Studio serveur | Texte créole des scènes, enregistrement des sessions vocales | 0130, 0158 | Testé | GO par migration |
| V1 | Vil'Dor : atelier entreprise | Ingrédients, recettes, achats, coûts, lots | 0151, 0153 | Testé | GO ; dépend de Q1 (0136, 0147) |
| E2 | Mo Ti-Péyi série 3 | Cartes série 3, jeu de cartes, catalogue des jeux | aucune | Testé (unitaires) | GO code à demander |

## Migrations préparées, non appliquées

| Migration | Objet | Lot |
|---|---|---|
| 0130 | Éditions pédagogiques (texte créole des scènes) | E3 |
| 0132 | Documents des hôtes BSH | B3 |
| 0133 | Messagerie : sécurité | S1 |
| 0135 | Candidatures | Q1 |
| 0136 | Suspensions d'accès | Q1 |
| 0137 | Missions et invitations | Q1 |
| 0138 | Droits par permission (paiements, réservations BSH) | S1 |
| 0141 | BSH Secret Agenda : continuité, studio | B3 |
| 0142 | Sécurité (fichier privé) | S1 |
| 0143 | Bella'Food : offre du jour (À RÉVISER : antérieure à 0164, viderait le catalogue public) | C1 |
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
