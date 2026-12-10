# Dossier unique d'autorisations (mis à jour le 10/12/2026)

Ce dossier regroupe **tout** ce qui demande votre accord : mise en production, migration, dépense, engagement, signature, déclaration, permission sensible. Le reste avance sans vous solliciter, selon votre délégation du 10/12.

| # | Objet | Recommandation | Conséquence d'un refus | Comment valider |
|---|---|---|---|---|
| A1 | ~~Correctif v3.2~~ | **FAIT le 10/12/2026** sur votre GO : `main` = aa16854, sauvegarde restaurée 48544124905, 0 erreur. Fiche `MISE_EN_PRODUCTION_CORRECTIF_V3_2_2026-12-10.md` | — | Recette iPhone des aperçus à faire |
| G1 | ~~Valider le dispositif de sauvegarde et de restauration~~ | **VALIDÉ le 10/12/2026** par la fondatrice (exécution 48622913279). Ce n'est pas un GO général des migrations | — | — |
| G2 | **Jeton de lecture Guardian** : principe validé le 10/12. Droit « Contents » en lecture seule, dépôt privé seul, 90 jours, gratuit. Guide iPhone : `docs/guardian/GUIDE_JETON_GUARDIAN_IPHONE.md` | Option A maintenant ; option B (application GitHub) plus tard | Non bloquant : l'écran Guardian affiche « Intervention requise » | À faire vous-même, quand vous le souhaitez |
| A2-0 | **Bellaïa Signature pour la fondatrice** : code seul, sans migration, autres rôles inchangés (`DOSSIER_LOT_A2.md`) | **OUI** | Les nouveaux écrans restent inaccessibles sur votre iPhone | Répondre « GO A2-0 » |
| A2-1 | **Mémoire de Bellaïa et jeux intégrés** (0162, 0163) | **OUI**, avec ou après A2-0 | Mémoire sur l'iPhone seulement ; jeux non jouables | « GO A2-1 » |
| A2-2 | **Sécurité des documents** (0155, 0157), 59/59 sur bellaia-test | OUI (facultatif maintenant) | L'assistante garde l'accès aux documents financiers | « GO A2-2 » |
| A2 | **Lot « branche de travail »** (dossier par sous-lots A2-0 à A2-5 : `DOSSIER_LOT_A2.md`) : Voice Studio, atelier pédagogique, Bellaïa Documents, centre des actions en 5 catégories, Import Studio (moteur), **Bellaïa Signature** (navigation 5 entrées, espaces, Bellaïa flottant), **Import Studio (écran)**, **Bellaïa Play / Ti-Code Péyi** (aucune migration pour ces trois-là), **Bellaïa Personal Intelligence** (assistante vocale ; mémoire : migration **0162**), **jeux intégrés** (migration **0163** + chargement des 2 jeux depuis le dépôt privé). 0162 et 0163 : testées sur base jetable (14/14) et appliquées sur bellaia-test | **OUI, en deux temps** : je prépare un paquet sur la production, avec la liste de ses migrations (0158, 0159, 0150…), les tests et le retour arrière ; puis vous donnez le GO de chaque vague | Ces modules restent invisibles en production | Je vous présente le paquet et sa fiche ; vous répondez GO par vague |
| A3 | **Migrations 0130, 0131, 0132** (éditeur Ti-Colibri, disponibilités d'agenda, documents des hôtes) | OUI, dans la vague du lot A2 | Fonctions concernées bloquées | GO de vague |
| A4 | **Migration POS** (caisse, à préparer) | À présenter après les tests sur bellaia-test | Pas de caisse en production | GO après la recette en test |
| A5 | **Paiements fractionnés** (Alma, Klarna, Scalapay) | Plus tard : contrats et commissions, donc dépense et engagement | Aucun impact avant le 15/12 | Décision commerciale |
| A6 | **Test réel SumUp** (paiement réel de faible montant) | Après 0149 (vague paiements) | SumUp non vérifié | Un paiement de test par vous, puis remboursement |
| A7 | **Transmission de la notification CNIL** (incident du 18/11) | **OUI, maintenant** (délai dépassé ; le motif du retard figure au dossier) | Risque réglementaire accru | Dossier v4 sur le Drive privé → notifications.cnil.fr |
| A8 | **Questions au comptable** (régime fiscal, mention de facture, obligation de logiciel de caisse, facturation électronique, ventilation du CA, cotisations de revente) | **OUI** : un seul envoi | Mentions fiscales et POS en attente | Transmettre `docs/administratif/FISCALITE_GUYANE.md` § 4 |
| A9 | **Permissions sensibles** (accès Bella'Food de l'assistante, comptes des hôtes) | Accès minimal recommandé : consultation et commandes | Assistante sans accès Food | Organisation → Accès & permissions |
| A10 | **Bellaïa Loyalty** : migration 0161 (préparée, base jetable 24/24) | OUI après la recette sur bellaia-test, avec le lot A2 | Pas de cartes de fidélité en production | GO de vague |
| A11 | **Apple Developer Program** (Apple Wallet) | Plus tard : la carte web suffit au lancement | Pas de carte dans Apple Wallet | Décision de dépense (99 USD par an) |

**Déjà refusé, à ne pas redemander** : Supabase Pro (décision du 03/12), réactivation de PayPal (décision du 03/12), crédits d'IA payante.
