# Registre central de production Bellaïa : état au 11/12/2026

**Légende des statuts :**
- Présent : existe et fonctionne dans le code ;
- Incomplet : existe, avec des manques ;
- Absent : n'existe pas ;
- En développement ;
- Bloqué : la cause est indiquée ;
- Testé : simulateur ou base isolée ; le type de test est précisé ;
- Déployé : en production, version **0b3c20a** du 25/11 ;
- Validé sur appareil réel.

**Règle :** un bouton, une maquette ou un écran de démonstration ne fait pas un module terminé. Rien n'est indiqué « validé sur appareil réel » sans test fait par la fondatrice sur son appareil.

**Production :** migrations appliquées depuis 0128 : **0134a (02/12/2026, sur accord)** et **0129 (10/12/2026, sur GO de la fondatrice)**. Les migrations 0130 à 0159 sont préparées, non appliquées. Condition préalable : une sauvegarde complète **restaurée** avec le verdict « COMPLET » — **obtenu le 02/12/2026** (dépôt privé `bellaia-sauvegardes`, exécution 46804303025 ; détail `docs/checkpoints/sauvegarde.md`). Restent avant les migrations générales : étape 5 bis et accord de la fondatrice.


## 16/12/2026 (matin) : 0178 répétée sur copie réelle ; tableau « Finalisation et mise en service » (branche, non déployé)

| Élément | Statut | Preuves |
|---|---|---|
| **0178** Verrou des écritures pendant une maintenance | **Préparée, testée, NON appliquée** ; GO demandé | bellaia-test 24/24 (compte à plusieurs rôles bloqué sur une fonction fermée, fondatrice et clé de service jamais bloquées) ; copie de production (run 49773007611, sauvegarde du 16/12 à 02 h 56) : appliquée 2 fois, 0 ligne modifiée, retour arrière identique, réapplication 1/1. Fiche : `docs/deploiement/MIGRATION_0178_FICHE.md` |
| Pilotage → Bellaïa → Finalisation et mise en service | **Développé, testé** (lot P1, GO code demandé) | unitaires 29/29, simulateurs 19/19, tsc 0. Avancement en étapes prouvées sur 6, sans pourcentage ; décisions lues dans le centre des actions |
| Inventaire des travaux non déployés | **Fait** (généré) | `docs/pilotage/INVENTAIRE_FINALISATION.md` : 36 projets, 12 lots, 28 migrations non appliquées mesurées en production |
| Feuille de route unique V1, V2 et V3 | **Fait** | `docs/pilotage/FEUILLE_DE_ROUTE_UNIQUE.md` |
| Maintenance | **Inactive** (inchangé) | `/api/disponibilite/etat` = inactif |

## 15/12/2026 (après-midi) : mises en production P1-A, D1, 0174, 0169 (GO de la fondatrice)

| Élément | Décision | Exécution et preuves |
|---|---|---|
| Sauvegarde avant 0174 | — | exécution 49519492757 : **COMPLET** (233/233 tables, auth 26/26, 0 orphelin, 375/375 politiques ; erreurs de restauration toutes attendues) |
| **P1-A** (conversation contextuelle, CRM 360°, centre des notifications) + **D1** (liaison Identity–CRM–Documents, statuts, écran iPhone) | GO PRODUCTION (code) | `main` 3aff650 → **097e54b**, `/api/version` = 097e54b, 0 erreur d'exécution. Paquet : tsc 0, 14 suites unitaires, build, 9 suites simulateur vertes. Correctif avant poussée : la route `/api/admin/clients` dépendait d'un module GS-CP non déployé (rendue autonome). Retour arrière : dpl_6XKUgiqfER3w9NX2KPWiwYzwPoxU (F3) |
| Route `/api/admin/clients` en conditions réelles | Vérification demandée par la fondatrice | Droits de lecture de la fondatrice vérifiés en production (fiche, compte lié, comptes clients, documents) ; clé serveur présente (nom seulement). **Appel réel authentifié : en attente de la première utilisation** par la fondatrice ; preuve par la trace anonyme `[admin/clients] coordonnees` (noms de champs seulement) dans le journal Vercel (conservé 1 h) |
| **D1 complément** : fiche CRM modifiée → brouillons liés complétés, divergence confirmée, émis intacts | GO D1 (même périmètre, demandé au point 4) | `main` → **62c5794**, servi, 0 erreur. Coordonnées 34/34, CRM 18/18, Documents 17/17, factures 21/21, notifications 15/15 |
| **0174** garde de statut comptable | GO conditionnel | Appliquée. Contrôle annulé 8/8 : brouillon→validé/payé refusés, insertion « validé » sans numéro refusée, enregistrement normal accepté, numéro manuel refusé (0173), moteur 0173 → FAC + « valide », numérotée→brouillon refusé, coordonnées d'une facture émise figées (0108). Empreinte des 4 documents identique avant/après, 0 compteur créé, fonction de numérotation inchangée (fd1567…), 0 résidu |
| Sauvegarde après 0174 (= avant 0169) | — | exécution 49534254200 : **COMPLET** (233/233, 26/26, 0 orphelin, 375/375) |
| **0169 v2** Identity | GO conditionnel | Ajout testé : date de naissance d'un âge VÉRIFIÉ modifiable par la fondatrice seule. bellaia-test (annulé) : inscription fidèle (âge non vérifié), garde, rôle « fondatrice » impossible, auto-déclaration de majorité sans effet, retour arrière avec verrou 0134 conservé. Production : empreintes identifiants/rôles/statuts/âge vérifié/adhésion **identiques**, noms et téléphones identiques, **8 dates déclarées rattrapées et tracées** (13 → 5 sans date, aucune inventée), âge vérifié inchangé (1), trace illisible par l'application |
| Sauvegarde après 0169 | — | exécution 49536994305 : **COMPLET** (234/234 tables — dont la trace 0169 —, auth 26/26, 0 orphelin, 375/375 politiques) |
| **P1-B** Identity (code : inscription avec prénom et nom exigés, profil complété sans conflit, écran de complétion à la connexion, statuts de profil distincts, « Profil à compléter · #id ») | GO conditionnel (après 0169) | `main` 62c5794 → **07beacf**, servi, 0 erreur. Paquet : tsc 0, identité 37/37, complétion du profil 10/10 (simulateur), CRM 18/18, Documents 17/17, notifications 15/15, voix 21/21, Signature 23/23. **Recette iPhone physique : à faire** |
| Anciens tests en échec | **Clos le 15/12** (branche) | `t_centre_missions` 25/25 (test périmé : 64 actions, lot TypeScript à clôturer à juste titre) ; `t_guardian` 53/53 (**vrai conflit corrigé** : « …nécessitent mon intervention » allait au Centre des actions au lieu de Guardian ; intentions 46/46, conversation 42/42, moteur 73/73) ; `t_erreurs_partage` 19/19 (transmission réelle prouvée par le journal serveur ; le test doit être lancé avec `JOURNAL_SERVEUR`). Correctif d'intention : à déployer avec le prochain lot |

## 15/12/2026 (soir) : liaison Identity ↔ CRM ↔ Documents & factures (recette iPhone de la fondatrice)

| Élément | Statut | Preuves |
|---|---|---|
| Préremplissage depuis la fiche CRM et le compte lié, tous documents et pôles ; autocomplétion ; création depuis la fiche ; coordonnées figées après émission | **Testé (unitaires + simulateur)**, branche | coordonnées 30/30 ; Documents ↔ clients 17/17 ; CRM 14/14 |
| Statut « Validé » sans numéro : affichage et enregistrement corrigés | **Testé**, branche | simulateur 17/17 ; aucune pièce de production en infraction |
| 0174 garde de statut (base) | Préparée, **validation distincte requise** | base jetable 11/11, bellaia-test 7/7 (annulé, 0 résidu) |
| Date / Échéance, micro flottant, lisibilité en mode sombre | **Testé (simulateur)**, branche | mesures de position et de style dans `t_documents_clients` |
| **Brouillons d'Audélise : téléphone et e-mail repris de son compte (production)** | **Fait en production** (données, sur ordre) | 2 brouillons ; adresse et code postal à compléter ; rôle « cliente » inchangé, fiche hôte non reliée |
| Lot D1 | Prêt, GO demandé | `docs/deploiement/LOT_DOCUMENTS_D1.md` |

## 15/12/2026 (après F3) : priorité 1, livrables Identity / CRM / notifications / voix (branche, non déployés)

| Livrable | Statut | Preuves |
|---|---|---|
| Voix : conversation continue (détaille, continue, répète, commence par…, et les stocks ?), fil de 10 min sur l'écran seulement ; « non compris » ≠ panne, sans message de budget | **Testé (unitaires + simulateur)** | conversation 42/42, intentions 46/46 ; simulateur 11/11 ; non-régression voix 21/21, Signature 23/23, facture vocale 6/6 |
| CRM : onglet 360° (documents émis/réglés/reste, brouillons à part, commandes, rendez-vous, rôles liés), aucune fusion, « à vérifier » si nom seul | **Testé (unitaires + simulateur)** | 21/21 ; simulateur 12/12 |
| Centre universel des notifications (alertes, devis, candidatures, paiements non encaissés, comptes à compléter), priorité et pôle avec motif, « lue » seulement si le serveur confirme | **Testé (unitaires + simulateur)**, sans migration | 22/22 ; simulateur 15/15 |
| Lot P1-A (les trois ci-dessus) | **Prêt, GO demandé** (code seul) | `docs/deploiement/LOT_P1A.md` ; paquet `lot-p1a` (main + 4 commits), tsc 0 |
| Identity L5 + 0169 | Prêt, **validation distincte requise** (lot P1-B) | 0169 testée sur bellaia-test avec retour arrière |

## 14/12/2026 (nuit) : correctifs de la recette iPhone, cahier GS-CP sur bellaia-test

- **P0 Atelier pédagogique** (« column editions_ressources.titre does not exist ») : cause = l'écran lit les colonnes de 0159, non appliquée en production. Correctif sans migration : lecture des ressources existantes (colonnes 0109) en lecture seule, annoncée ; panne = « indisponible », jamais de zéros. Simulateur 5/5 (reproduction de l'erreur réelle), non-régression 59/59. **Lot « correctifs 1 » (atelier + salutations) prêt et testé sur `main` + lot ; déploiement en attente d'accord explicite** (poussée bloquée par la règle d'autorisation). Correction complète : GO 0159.
- **0172 sur bellaia-test** : appliquée (2 passages, procédure privée « migrations »). Import des 117 fiches : procédure privée « gscp » (exécution 49359113066) — 2 passages OK, **117 fiches (117 identifiants distincts, toutes en brouillon), 200 exercices, 200 corrigés, collection en brouillon** ; corrigés illisibles depuis le navigateur (authenticated/anon : non/non). Fichiers PDF pas encore déposés dans le compartiment privé de test.
- **Alphabet GS-CP** : procédé de caviardage réel + illustration vectorielle originale ; pilote 6/26 (A, B, C, K, L, S), mot non extractible 6/6 ; 20 illustrations à produire après validation du style.

## 14/12/2026 (soirée) : mises en production 0134, 0171 v2, 0170 + L6 (GO de la fondatrice)

| Lot | Décision | Preuve |
|---|---|---|
| **0134 protection des rôles** | GO PRODUCTION, appliquée | Tests bellaia-test 14/14 (fondatrice garde la main ; ne peut ni perdre son rôle ni être suspendue depuis l'application ; partenaires et assistantes ne changent pas leur rôle ; aucun accès aux profils d'autrui). Production : verrou INSERT+UPDATE, garde active, 14 profils et 20 permissions intacts. Retour arrière dédié : `rollback/0134_profils_privileges_rollback_apres_0134a.sql` |
| **0171 v2 Guardian (blocage dans la base)** | GO PRODUCTION, appliquée | Avant : 0 produit existant concerné sur 561 (aucun faux positif). Après : 3 déclencheurs actifs ; « Black-Horse » refusé ; produit ordinaire et mise à jour de stock acceptés ; 0 résidu |
| **0170 + L6 (raccourcis iOS, Réglages Bellaïa Voice, Nouveautés du brief)** | GO RECETTE LIMITÉE (fondatrice) | bellaia-test 9/9 (portée « détail » refusée par la base, 90 jours, empreinte seule, renouvellement, révocation, aucun accès navigateur). `main` cb55fd0 → **a655a2d**, Vercel READY, `/api/version` = a655a2d, routes 401 sans jeton, 0 erreur d'exécution. Validation définitive : après la séance iPhone (`docs/assistant/SEANCE_IPHONE_L6.md`) |
| L5 / 0169 | En attente (GO conditionnel) | Statuts de profil distincts développés (37/37) ; restent la complétion côté écran et la recette |

Sauvegarde avant migration : 49291540604 (COMPLET). **Sauvegarde après migration : 49348764082, COMPLET** (233/233 tables, dont la nouvelle `bellaia_appareils` ; auth 26/26 ; 733 fichiers identiques ; 375/375 règles, cohérent avec 0134 : −1 +3 ; 0 orphelin ; 0 alerte ouverte).

## 14/12/2026 (soir) : sauvegarde complète, 0171 v2, L6 durci, cahier GS-CP

- **Sauvegarde COMPLÈTE lancée par Claude** : exécution 49291540604, verdict COMPLET (232/232 tables, auth 26/26, 733 fichiers identiques, 373 règles, 0 orphelin, 0 alerte).
- **0171 v2 (Guardian, blocage dans la base)** : règle identique application/base, contournements détectés, pas de blocage arbitraire, droits corrigés. 46/46 sur bellaia-test + retour arrière. **Non appliquée** (autorisation spécifique requise).
- **L6** : lecture toujours discrète par raccourci (détails = connexion). Paquet testé (simulateur 15/15, 15/15, 12/12, 14/14, 13/13). 0170 v3 (pas de portée « détail »). **Non déployé** : nouveau test de 0170 interrompu (confirmation de l'outil Supabase sans réponse).
- **L5** : en production, la protection des rôles exige 0134 (non appliquée) → autorisation demandée.
- **Mon grand cahier GS-CP** : écran, routes, 0172 (préparée), import idempotent des 117 fiches, contrôle automatique. Développé et testé (base jetable 26/26, simulateur 22/22). Rien de déployé ni de publié. Voir `docs/editions/gscp/GSCP_INTEGRATION.md`.

## 14/12/2026 (fin de journée) : dossier de fin de production

- Rédigé dans `docs/fin-de-production/` (rapport A–I, coûts, guide technique, guide fondatrice iPhone).
- Déposé sur le Drive privé : « Bellaïa — Archives privées » → « Bellaïa — Dossier de fin de production (15-12-2026) », 7 documents. Contenu relu après dépôt.
- 0170 révisée (portée « detail », fenêtre de débit) : 5/5 sur bellaia-test + retour arrière. 0171 Guardian (blocage serveur) : 4/4 + retour arrière. **Aucune des deux n'est appliquée en production.**
- Audit Supabase de production : 0 erreur ; avertissements listés dans le rapport (section I).
- Bloquant L5/L6 : sauvegarde complète du jour avec restauration vérifiée (non lancée : déclenchement GitHub indisponible dans cette session).

## 14/12/2026 (après-midi) : mise en production des lots L1 à L4 (GO de la fondatrice)

| Lot | Décision | Preuve |
|---|---|---|
| L1 Preuves de clôture | GO PRODUCTION | Recette simulateur 6/6 (preuve affichée, absence signalée) |
| L2 Comptage des décisions | GO PRODUCTION | Brief du 14/12 généré à **07 h 35 (Cayenne)** avec le nouveau code : **32 décisions** (81 la veille), 0 table illisible |
| L3 Print Studio v2.1 | GO PRODUCTION (atelier privé de la fondatrice) | 62/62, simulateur 15/15. Aucun support n'est validé graphiquement : 133 sur 140 ont du texte sous 7 pt |
| L4 Guardian conformité | **GO PARTIEL** | Blocage côté application et tableau Guardian en place. **Pas de blocage serveur** (déclencheur en base à préparer : migration 0171) |

- **Exécution** : `main` avancé de 3922135 à **cb55fd0**, par avance rapide et reprise des commits un par un (documentation exclue).
- **Contrôles avant déploiement** : TypeScript 0 après chaque lot ; tests unitaires (centre des actions 25/25, brief 28/28, Print Studio 62/62, conformité 31/31, navigation 12/12, moteur 73/73, voix 40/40) ; simulateur sur le build du lot (preuves 6/6, Print Studio 15/15, brief 14/14, Guardian 13/13, portails 12/12, Food 17/17).
- **Non-régression** : `t_exig` et `t_boutons` échouent **à l'identique sur le build de production d'avant** (tests anciens, antérieurs à l'interface Signature). Ce n'est pas une régression du lot.
- **Vérification après déploiement** :
  - Vercel bellaia-1.1. READY ;
  - `/api/version` = **cb55fd0** sur le domaine de production ;
  - aucune erreur d'exécution sur l'heure ;
  - accueil 200 ; `/api/guardian` refusé sans authentification (401).
- Le second projet Vercel « bellaia-mvp » est en échec sur tous les déploiements depuis le 11/12 : c'est antérieur à ce lot, à examiner.
- **Retour arrière** : redéployer 3922135, ou annuler les commits par `git revert`. Aucune migration n'est en jeu.
- **Notification du brief** : `notifie_le` est vide. Aucun appareil n'est abonné, donc aucune notification n'a été envoyée.
- **L5 et L6 non déployés**. Il faut une sauvegarde complète du jour avec restauration vérifiée : `gh` n'est pas authentifié dans la session, je n'ai donc pas pu la lancer ni la contrôler.

## 14/12/2026 (suite) : BSH Edit, Print Studio v2.1, Bellaïa Identity, raccourcis iOS

**BSH Edit (production, données ; aucune publication).**
- Nouvelle autonome 18+ importée en brouillon privé, œuvre distincte et non rattachée à la saga. Identifiant `247422b4-81b2-4e1b-9d6d-16a557de8715`. Statut brouillon, `prive = true`, adulte.
- Chapitres reçus : 1 à 9 et 11 à 13, soit 10 592 mots.
- Chapitre 11 : la version longue est retenue, la version courte reste dans l'historique (version 1).
- Chapitres 12 et 13 : versions reçues. Les versions longues ont été annoncées mais pas transmises.
- **Chapitre 10 non transmis** : emplacement vide, rien n'a été écrit à la place de l'autrice.
- Texte conservé hors du dépôt (base uniquement).

**Print Studio v2.1 (branche) : préimpression.**
- PDF aux dimensions exactes avec TrimBox (format fini) et BleedBox (fond perdu 3 mm). Exemples : sceau 82 × 82 mm, coupe 60 mm ; carte 107 × 77 mm, coupe 85 × 55 mm.
- PNG à 300 dpi inscrit dans le fichier.
- Stickers ronds : fond perdu circulaire et tracé de coupe circulaire. Fichier de découpe séparé par planche, en SVG magenta.
- Dernière planche complétée : la page 2 de Signature passe de 4 à 13 stickers.
- Lisibilité mesurée en points : bloquant sous 5 pt, à revoir sous 7 pt. **133 supports sur 140 ont du texte sous 7 pt (4,5 à 6 pt)** : refonte V3 nécessaire.
- Échantillon déposé sur le Drive privé, dossier « v2.1 — contrôle préimpression ».

**Bellaïa Identity (branche ; audit de production en lecture seule).**
- 14 comptes, tous avec un profil : 6 complets, 5 sans prénom, 6 sans nom, 7 sans téléphone, 13 sans date de naissance, 1 e-mail non confirmé.
- Comptes incomplets : uniquement des rôles cliente. La fondatrice et les 2 partenaires sont complets.
- Causes :
  1. l'inscription acceptait un prénom et un nom vides ;
  2. le déclencheur `handle_new_user` ne recopiait pas la date de naissance (8 dates saisies perdues) ;
  3. l'insertion de profil de la route d'inscription entrait en conflit avec le déclencheur.
- Correctifs sur la branche :
  - prénom et nom exigés à l'inscription, téléphone au format international (outre-mer reconnu) ;
  - mise à jour du profil au lieu d'une insertion ;
  - écran de complétion à la connexion, avec le même identifiant et aucune donnée perdue ;
  - affichage « Profil à compléter · #identifiant ».
- Une date de naissance déclarée ne vaut jamais vérification de majorité.
- **0169 préparée** (déclencheur, plus rattrapage tracé des 8 dates). Testée sur bellaia-test, retour arrière compris. **Non appliquée.**
- Tests : 31/31 unitaires et 10/10 sur simulateur iPhone 13.

**Brief et raccourcis iOS.**
- Réglage de production `heure_matin` passé de 8 à 7 (14/12, 03 h 56 UTC), pour que le brief soit prêt à 8 h 30. Il se modifie dans les Réglages du brief.
- Routes `/api/assistant/appareils` et `/api/assistant/raccourci` (branche) : jeton d'appareil affiché une fois, empreinte seule stockée, lecture seule, 90 jours au plus, révocable.
- **0170 préparée**, testée sur bellaia-test avec retour arrière. **Non appliquée.**
- Mode d'emploi : `docs/assistant/RACCOURCIS_IOS.md`. Aucun test sur iPhone physique.

## 14/12/2026 : premières exécutions réelles du brief, correctif des décisions (branche)

**Brief automatique côté serveur : opérationnel en production (contrôle du 14/12 en lecture seule).**
- 12/12 : brief du matin préparé à 8 h 45 (heure de Guyane). 13/12 : idem.
- Une seule ligne « matin » par jour, aucun doublon (unicité jour + type en base), aucune table illisible.
- Les 12 rubriques sont présentes.
- Notification : `notifie_le` vide les deux jours, parce qu'aucun appareil n'est abonné (`bellaia_push_subscriptions` = 0). Aucune notification n'a été envoyée ni reçue, et rien ne la présente comme reçue.
- Jours de fermeture : aucun n'est configuré (`jours_fermes` vide), le contrôle est donc sans objet pour l'instant.
- **Anomalie constatée : « 81 décisions à prendre — 75 points urgents ».** Il n'y a en réalité que 56 actions ouvertes, dont 31 relèvent de la fondatrice. Deux causes :
  1. le filtre excluait des statuts inexistants (`resolu`, `clos`…) au lieu de ne garder que les statuts ouverts réels : les 24 actions « fait » étaient comptées ;
  2. toute action dont le champ `decision` (obligatoire) était rempli était listée comme décision, y compris celles prises en charge par Claude (14) ou par un tiers (11).
- Correctif sur la branche, **non déployé** : `statut=in.(a_faire,en_cours,reporte)`, et seules les actions « Mes décisions » du Centre des actions sont listées. Recalcul sur les données réelles : 31 décisions. Tests brief 28/28.

**Guardian : veille de conformité des produits (branche, non déployée).**
- Surveillance de Black Horse Vital Honey, Pink Pussycat, Rhino Choco VIP 10X et du miel « Vital Honey ».
- Sources RappelConso et FDA transmises par la fondatrice, non relues depuis Bellaïa : ces sites sont hors du réseau autorisé de la session.
- Blocage dans Print Studio et à l'enregistrement au catalogue. Aucune de ces références n'existe en base de production, même masquée.
- Action `bsh_alertes_sanitaires` créée, priorité 1.

**Print Studio v2 BSH : livraison durable sur le Drive privé.**
- Dossier « Bellaïa Print Studio — Bella'Secret Home V2 (privé) », dans « Bellaïa — Archives privées ».
- Contenu : 435 fichiers (87 supports × SVG, PDF, PDF imprimeur, PNG, PNG imprimeur), répartis en 49 archives de moins de 7 Mo (limite du connecteur), plus les galeries, les planches et le rapport de contrôle.

**Print Studio : collections des pôles, écran et voix (branche, non déployé).**
- Collections Food (15), Vil'Dor (10), Odyssée (10), Éditions (10), Mo Ti-Péyi (8) : 53 supports, sur le Drive privé (dossier « Pôles »).
- Étiquettes alimentaires reliées aux fiches recettes. Les mentions obligatoires (DLC, allergènes, ingrédients, valeurs nutritionnelles) restent vides et bloquent « prêt à imprimer ».
- Jus de mangue et de pitaya signalés absents du catalogue.
- Écran Accueil → Création → Print Studio, testé sur simulateur iPhone 13 (15/15). Pas testé sur un iPhone réel.
- Bellaïa Voice ouvre Print Studio sur l'entreprise demandée (tests 40/40). Rien n'est imprimé ni commandé par la voix.

## 12/12/2026 (journée) : GO A2-11 exécuté, Print Studio v2 (branche)

**A2-11 (migration 0168) : appliquée en production le 12/12/2026, sur GO de la fondatrice.**
- Sauvegarde avant : run 48905891698, verdict COMPLET (232/232 tables, auth 26/26, stockage 44/44).
- Contrôles des dépendances : aucune fonction publique n'utilise TRUNCATE ; aucune fonction appelante ne crée de déclencheur ni de clé étrangère ; aucun TRUNCATE dans le code ; aucun rôle hérité pour anon et authenticated.
- Effet : TRUNCATE, TRIGGER et REFERENCES retirés à anon et authenticated sur tout le schéma public. Avant : TRUNCATE sur 210 tables (anon) et 240 (authenticated), plus 904 droits TRIGGER/REFERENCES. Après : 0.
- Droits par défaut des futures tables (rôle postgres) : sécurisés. Limite : ceux du rôle supabase_admin ne sont pas modifiables avec le rôle postgres.
- Contrôles après, en lecture seule avec annulation : droits de lecture et d'écriture inchangés (anon 843, authenticated 981). Accès cliente, partenaire et fondatrice conformes. Vues publiques des catalogues accessibles.
- Comptes existants : il n'existe aucun compte assistante ni hôte en production, ces rôles n'ont donc pas pu être contrôlés sur un compte réel.
- Conseiller Supabase : aucune nouvelle alerte, aucune de niveau ERROR. Erreurs d'exécution Vercel : aucune sur la dernière heure.
- Sauvegarde après : run 48907248105, verdict COMPLET (232/232, auth 26/26, stockage 44/44).
- Retour arrière : neutre, il ne rétablit aucun droit dangereux. Aucun test destructif n'a été fait sur les données réelles.
- Action `a2_11_droits_dangereux` : passée à « fait », preuve enregistrée.

**Print Studio v2 : sur la branche, non déployé.**
- Collection Bella'Secret Home « Signature » refaite d'après les 6 références :
  - 22 supports BSH ;
  - 9 cartes de fidélité ;
  - 7 coffrets × 8 supports = 56 supports ;
  - soit **87 supports**.
- La v1 (11 supports) est conservée dans l'historique.
- Exports : SVG, PDF, PNG et PDF imprimeur (fond perdu 3 mm, repères de coupe), plus une planche A4, une galerie et un ZIP par collection.
- Statut : contrôles techniques seulement. Ni validation graphique ni impression réelle.

## 12/12/2026 (nuit) : GO A2-8, A2-9 et A2-10 exécutés

**État de chaque élément**
- **A2-9 (0166)** : appliquée en production.
  - Sauvegarde complète préalable : exécution 48873132467, verdict COMPLET (tables 230/230, auth 26/26, règles de stockage 44/44).
  - Vérifications après application :
    - le public n'a plus aucun droit sur `stocks`, `catalogue_produits` et `catalogue_variantes` ;
    - plus aucun droit TRUNCATE sur ces tables ;
    - catalogues publics inchangés (268, 116 et 21 lignes) ;
    - une cliente lit 0 ligne ; la fondatrice voit tout (394, 153 et 21 lignes) ;
    - aucune alerte de niveau ERROR dans les conseils de sécurité Supabase.
  - Retour arrière réécrit : il ne rend jamais TRUNCATE, TRIGGER ni REFERENCES.
- **Sous-lot A2-11 (0168)** : préparé et testé sur bellaia-test, puis **appliqué en production le 12/12 sur GO** (voir l'entrée « journée »). Il retire les droits dangereux sur tout le schéma public et sur les tables futures. Les détails restent dans le dossier privé.
- **A2-10 (0167)** : appliquée en production.
  - Vérifications : public refusé, cliente 0 ligne, fondatrice 1 ligne de réglages (8 h).
  - `CRON_SECRET` créée sur Vercel : type « sensitive », production uniquement. La valeur n'est jamais publiée.
  - Notification du brief : marquée « envoyée » seulement si le service de notification l'accepte.
  - Alerte urgente de sécurité : notifiée même un jour de fermeture.
- **A2-8 (panier BSH)** :
  - les 10 statuts de commande sont distingués ;
  - « Payée » uniquement après confirmation de SumUp ;
  - la reprise du paiement réutilise la commande existante ;
  - un second paiement d'une commande réglée est refusé ;
  - l'historique est calculé côté serveur et isolé par cliente.
- **Carte en ligne BSH : fermée en production.**
  - Les conditions de SumUp concernant les articles pour adultes n'ont pas pu être lues : les sites de SumUp sont bloqués par le réseau de la session.
  - Les modes virement et retrait restent ouverts.
  - Ouverture de la carte : poser la variable `NEXT_PUBLIC_BSH_CARTE_EN_LIGNE=1` après confirmation par la fondatrice.
- **Caisse (A2-7)** : masquée en production (navigation, voix, chargement).
- **Courrier fiscal** : page dédiée, accessible par Pilotage › Finances › Courrier fiscal.

**Déploiements**
- `main` avance rapidement jusqu'à a75185c : déploiement `dpl_B8xHwDi4ELd4gTSLBuNMm3HimYRo`, READY.
  - Vérifications : `/api/version` renvoie a75185c ; `/api/cron/brief` et `/api/cron/occasions` refusent sans secret (401) ; aucune erreur d'exécution.
  - Sauvegarde après déploiement : exécution 48888651416, verdict COMPLET (tables 232/232, auth 26/26, règles de stockage 44/44).
- Puis jusqu'à 3922135 : déploiement `dpl_Dt41khuv4vKx59cp8MEv2npsTNKt`, READY (vérifié à 23 h 03 UTC), pour le Centre des actions relié au brief et à la voix.
  - Vérifications : `/api/version` renvoie 3922135 ; `/api/cron/brief` refuse sans secret (401) ; aucune erreur d'exécution.

**Centre des actions : revue du 12/12/2026**
- Les 55 actions ouvertes ont été relues.
- `typescript_lots` est clôturée avec preuve : 0 erreur TypeScript en production ; la preuve est inscrite dans l'historique de l'action.
- Trois décisions ont été créées :
  - `a2_11_droits_dangereux` ;
  - `vercel_usage_commercial` ;
  - `bsh_carte_sumup`.
- Motifs mis à jour : panier premium, régime fiscal (courrier prêt), test SumUp, notifications iPhone, fichiers inutilisés.
- Brief : nouvelle rubrique « Ce que Claude prend en charge » ; « Décisions » liste les interventions personnelles du centre.
- Commande vocale « traite toutes les tâches… » : affiche seulement les interventions de la fondatrice ; le reste est chiffré par catégorie. Rien n'est exécuté ni clôturé automatiquement.
- Bug corrigé : la consultation vocale des actions listait aussi les actions terminées (filtre sur des statuts inexistants).
- Tests :
  - unitaires : centre 21/21, moteur interne 73/73, intentions 32/32, brief 25/25 ;
  - simulateur : brief 14/14, configuration déployée 7/7, sans IA 8/8, voix 21/21, Signature 23/23.

**Tests**
- Unitaires :
  - statuts de commande 23/23 ;
  - commande BSH 17/17 ;
  - brief 22/22 ; brief serveur 24/24 ;
  - Guardian 53/53 ; caisse 32/32 ;
  - intentions vocales 31/31.
- Simulateur iPhone 13 :
  - configuration déployée 7/7 ;
  - panier 33/33 ; caisse en production 13/13 ;
  - brief 14/14 ; brief serveur 11/11 à 8 h et à 19 h ;
  - Signature 23/23 ; Guardian 13/13.

## 12/12/2026 : panier BSH corrigé, moindre privilège, brief serveur (branche, non déployés)
- **Panier BSH (A2-8)**
  - Anomalie reproduite sur bellaia-test : le panier contenait des articles mais l'écran n'en montrait aucun (fiches lues dans la table privée `stocks`). Corrigé.
  - Parcours complet : taille, statuts, réduction, mode de règlement, validation serveur, confirmation, paiement SumUp facultatif, historique.
  - Tests : règles 17/17, simulateur 27/27.
  - Statut : **testé**, non déployé.
- **Moindre privilège (A2-9, migration 0166)**
  - Constat en production : anon et authenticated ont tous les droits sur les 3 tables sources, TRUNCATE compris.
  - 0166 appliquée sur bellaia-test : 12/12.
  - Statut : **préparé**, non appliqué en production.
- **Brief côté serveur (A2-10, migration 0167)**
  - Route fermée sans CRON_SECRET, unicité jour/type, notification unique.
  - Inclus : fermetures, sauvegardes, objectif du mois, historique et réglages.
  - Tests : règles 20/20, route 11/11 ×2, 0167 8/8.
  - Statut : **testé**, non déployé.
- **Courrier fiscal**
  - Prérempli sur l'appareil avec les coordonnées déjà configurées. Elles ne sont jamais lues ici : variables marquées « sensibles ».
  - SIRET à saisir. Aucun envoi automatique.
  - Tests : 6/6.
- Dossier : `docs/deploiement/SOUS_LOTS_A2_8_A2_9_A2_10.md`.

## 11/12/2026 (fin d'après-midi) : A2-6 en production, caisse verrouillée, brief du jour
- **A2-6, catalogues publics (GO de la fondatrice)**
  - 0164 v2 appliquée en production. Le public ne voit plus que les statuts Disponible, Épuisé, Sur commande et Précommande, jamais de quantité.
  - Sur commande et Précommande se règlent uniquement à la main, dans la fiche produit BSH.
  - Les **3 alertes ERROR ont disparu**, sans nouvelle alerte. Décomptes publics identiques avant et après : 268 articles, 116 produits Food, 21 variantes.
  - Code `af855ba` sur `main`, déploiement `dpl_F9phRDJzyahn7gwwvXeAUHiBmEsb` (READY), 0 erreur d'exécution.
  - Sauvegardes : avant 48803836424 (COMPLET, 227/227) ; après 48806821981 (COMPLET, 230/230).
  - Retour arrière sûr : catalogue désactivé, jamais de vue « definer » ni de quantité.
  - Statut : **déployé** · testé (bellaia-test 35/35 deux fois, simulateur) · appareil réel : à faire.
  - Preuves : `docs/deploiement/MISE_EN_PRODUCTION_A2_6_2026-12-11.md`.
- **Caisse A2-7 (développement et tests uniquement)**
  - En production, l'entraînement serait forcé, avec 0 écriture vérifiée sur simulateur. La caisse n'est d'ailleurs pas déployée.
  - Régime de TVA « à confirmer » : aucun montant de TVA imprimé.
  - Dossier fiscal et demande écrite SIE / expert-comptable : `docs/caisse/`.
  - Tests : règles 32/32, simulateur 13/13.
- **Bellaïa Autopilot : brief du jour**
  - 10 rubriques calculées par des règles, sans IA payante.
  - Ouverture automatique le matin, une seule fois par jour.
  - En cas de panne, le dernier brief connu est affiché avec sa date. Le brief est disponible à la voix (« Fais-moi le point »).
  - Statut : développé · testé (règles 22/22, simulateur 14/14) · **non déployé**.

## 11/12/2026 (après-midi) : alertes ERROR et caisse, sur bellaia-test
- **3 alertes ERROR Supabase** (vues « security definer » du catalogue public). Risques analysés : niveaux de stock publiés, filtre des notes fragile, droits anonymes latents sur les colonnes de coût et de marge.
  - Correctif **0164** : projections publiques et vues « invoker ».
  - Tests : bellaia-test 12/12 ; retour arrière testé. Statut : **testé**, non déployé (sous-lot A2-6).
- **Bellaïa Caisse.**
  - Règles 30/30.
  - Migration **0165** : journal inaltérable chaîné, clôture calculée par la base ; bellaia-test 19/19, après correction d'un défaut de droits par pôle.
  - Écran tactile : simulateur iPhone 15/15.
  - Statut : **testé** (unitaires, bellaia-test, simulateur), non déployé (sous-lot A2-7). **Logiciel non certifié NF525.**

## 11/12/2026 : A2-0, A2-1 et A2-2 en production (GO de la fondatrice)
- **A2-0** : `main` avancé de aa16854 à **cf35a27** ; variable `NEXT_PUBLIC_SIGNATURE_FONDATRICE=1` en production. Bellaïa Signature, la voix, Guardian, Import Studio et Bellaïa Play sont **déployés pour la fondatrice** ; les autres rôles sont inchangés.
- **A2-1** : migrations 0162 et 0163 appliquées, 2 jeux chargés (empreintes et intégrité vérifiées).
- **A2-2** : migrations 0155 et 0157 appliquées ; 17 documents inchangés.
- **Sauvegardes** : avant (48680191488, COMPLET), entre A2-1 et A2-2 (48693674918, COMPLET), après (48750996629, COMPLET, 227/227 tables).
- **Statut** : déployé et accessible. **Opérationnel non confirmé** tant que la recette sur iPhone réel n'est pas faite.
- Preuves : `docs/deploiement/MISE_EN_PRODUCTION_A2_0_1_2_2026-12-11.md`.

## 11/12/2026 : G1 validé ; branche prête pour la mise en service progressive
- **G1 validé** par la fondatrice. Les contrôles d'intégrité, le classement des erreurs, les alertes et le rétablissement sont maintenus.
- **Fusion de `main` dans la branche** (44b8f1c) : les 15 correctifs v3.1 et v3.2 étaient déjà présents dans la branche. La production est désormais ancêtre de la branche.
- **A2-0** : interrupteur Signature réservé à la fondatrice (`NEXT_PUBLIC_SIGNATURE_FONDATRICE`). Recette simulateur en configuration production, avec et sans interrupteur. Statut : **testé (simulateur)**, non déployé.
- **Guardian.**
  - 8 nouvelles questions vocales, solutions préparées et missions de résolution (« détectée, non corrigée »).
  - Jeton limité au droit « Contents », expiration surveillée. Guide iPhone G2.
  - Tests unitaires 53/53.
- **bellaia-test** : 0130, 0131, 0132, 0150, 0152, 0155, 0157 et 0161 appliquées (chacune rejouée deux fois sans erreur).
  - Scénarios 0155 : 59/59 après correction du jeu de test.
  - Scénarios 0150 : 16/19 (jeu de test à compléter).
- **Atelier pédagogique** : reste lisible sans la migration 0159 (absence signalée).
- Dossier A2 détaillé par sous-lot : `docs/deploiement/DOSSIER_LOT_A2.md`.

## 10/12/2026 (nuit, suite) : Bellaïa Guardian, audit des erreurs de restauration, tâche planifiée 403
- **Audit des 21 erreurs** de l'exécution 48544124905 : chaque erreur est désormais classée « attendue », avec une preuve vérifiée à chaque exécution, ou « INATTENDUE », ce qui produit un ÉCART et une alerte.
  - Le premier passage réel (48609410407) a mis au jour **29 défauts du contrôle** : 27 « multiple primary keys » et 2 erreurs de métadonnées du stockage non rechargées. Résultat : ÉCARTS, sauvegarde NON validée, ticket n° 2 ouvert.
  - Après correction (commit b85616a), l'exécution **48622913279** donne **COMPLET** :
    - 0 erreur inattendue ;
    - 223/223 tables et 26/26 tables d'authentification ;
    - 109 fonctions, 48 déclencheurs, 357 politiques et 20 vues identiques à la production ;
    - 9/9 compartiments, 733/733 fichiers, 44/44 règles du stockage ;
    - ticket n° 2 **refermé automatiquement**.
  - Statut : **testé** (base jetable PostgreSQL 17 et exécutions réelles).
- **Tâche planifiée (erreur 403)** : corrigée. Nouvel environnement « Bellaïa Guardian », qui contient le dépôt privé ; nouvelle tâche en lecture seule chaque jour à 11:43 UTC ; l'ancienne tâche est désactivée.
- **Bellaïa Guardian** (écran, route `/api/guardian`, 6 questions vocales) : **préversion** sur la branche, tests unitaires 33/33. Lecture en direct inactive tant que `GUARDIAN_GITHUB_TOKEN` n'est pas configuré (action de la fondatrice). Documentation : `docs/guardian/BELLAIA_GUARDIAN.md`.
- **Dossier du lot A2** par sous-lots : `docs/deploiement/DOSSIER_LOT_A2.md`. Aucune migration A2 n'est en production : vérifié en lecture seule le 10/12.

## 10/12/2026 (nuit) : Bellaïa Personal Intelligence, jeux intégrés
- **Assistante vocale plein écran**, route `/voix`, commandes reliées aux fonctions réelles, mémoire structurée.
  - Développé · testé (unitaire 31/31 et 14/14, simulateur 21/21) · préversion · non déployé (lot A2).
  - Fiche : `docs/assistant/BELLAIA_PERSONAL_INTELLIGENCE.md`.
- **Ti-Code Guyane V3 et L'Odyssée guyanaise V7 jouables DANS Bellaïa**, sans claude.ai :
  - stockage privé `jeux_ressources` (0163) ;
  - cadre isolé, sans accès à la session ;
  - sauvegarde des parties conservée ;
  - liens internes réparés.
- **bellaia-test** : 0162 et 0163 appliquées (deux passages OK, 0 table sans RLS). Jeux chargés avec des empreintes identiques aux originaux. Lecture anonyme : refusée.

## 10/12/2026 (soir) : Bellaïa Signature, Import Studio, Bellaïa Play, jeux retrouvés
- **Jeux retrouvés** dans les artefacts privés de la fondatrice : Ti-Code Guyane V3 (14/11) et L'Odyssée guyanaise V7 (13/11). Ce sont deux jeux complets, jouables. L'inventaire précédent, qui les disait inexistants, est corrigé. Copies avec empreintes dans `bellaia-sauvegardes/jeux_recuperes/`. Moovii reste introuvable.
- **Navigation Signature en 5 entrées, 6 espaces sur l'accueil, Bellaïa flottant (écrit et vocal), Import Studio, Bellaïa Play** : développé · testé (unitaire, simulateur iPhone 13 23/23, aperçus 9/9 et 14/14) · préversion · **non déployé** (lot A2, sans migration). Fiche : `docs/signature/BELLAIA_SIGNATURE.md`.

## 10/12/2026 (après-midi) : correctif v3.2 en production, Bellaïa Play
- **v3.2 (GO de la fondatrice, limité à ce correctif).** `main` = **aa16854**, déploiement `dpl_Akk5Dekdjqp77tN2Gc6GWvVNPufd` READY.
  - Sauvegarde restaurée : 48544124905.
  - `/api/version` = aa16854 ; 0 erreur d'exécution.
  - Retour arrière : `dpl_2fxbq18mroKWVqtv1vZvPqKriMZp`.
  - Les aperçus ne lisent plus avec les droits de la fondatrice.
  - Recette iPhone à faire.
  - Fiche : `docs/deploiement/MISE_EN_PRODUCTION_CORRECTIF_V3_2_2026-12-10.md`.
- **Mo Ti-Péyi : les zéros sont exacts.** Aucune carte n'a jamais été créée dans `bellaia_documents`. « 960 » est un objectif (8 familles × 120). Aucune perte. Détail : `docs/jeux/INVENTAIRE_JEUX_ET_AUDIT_MOTIPY.md`.
- **Ti-Code Péyi : première scène jouable** (branche, `/jeux/ti-code-peyi`).
  - Développé · testé (unitaire 17/17, simulateur iPhone 13 7/7) · aucune migration · **non déployé** (lot A2) · appareil réel : à faire.
- **L'Odyssée Guyanaise et Moovii : n'existent pas en code** (noms de marque seulement).

## 10/12/2026 (matin) : correctif v3.1 en production
- **GO de la fondatrice.** `main` = **0e1835f**, déploiement `dpl_2fxbq18mroKWVqtv1vZvPqKriMZp` (READY).
- **Sauvegarde restaurée** avant le dépôt : exécution 48482819129.
- **Après déploiement** : `/api/version` = 0e1835f ; manifeste 200 ; 0 erreur d'exécution.
- **En production** :
  - Missions : erreur React #300 corrigée à la cause ;
  - orientation « où déposer » ;
  - aperçu assistante au nom de la personne, avec un seul bouton de retour.
- **Recette sur iPhone** : à faire.
- **Retour arrière** : `dpl_DZc2AqfwFe1zbJH789HcMC9mVhtA` (2b4ee8c), READY et vérifié.
- **Fiche** : `docs/deploiement/MISE_EN_PRODUCTION_CORRECTIF_V3_1_2026-12-10.md`.
- **Voice Studio : PAS en production.** Il n'existe que sur la branche de travail ; sa migration 0158 n'est appliquée qu'en base de test. Il en va de même pour l'atelier pédagogique et Bellaïa Documents. Les rapports qui le disaient « en production » sont corrigés ici.

## 10/12/2026 : BSH Edit en production (0129 et ouvrage privé)
- **Sauvegarde complète avec restauration vérifiée** : exécution 48453915726.
- **0129 appliquée.** Hors objets 0129, aucun changement :
  - politiques 373 → 373 ;
  - fonctions 94 → 94 ;
  - droits anon et authenticated 3 045 → 3 045 ;
  - tables 203 → 203 ;
  - tables sans RLS : 0.
- **Ouvrage importé de façon privée** (exécution 48457630313) : 1 collection, 3 ouvrages, 51 chapitres, 51 versions, 6 personnages, 22 événements. **Empreintes identiques** à l'état validé.
- **Aucune publication** : 0 ouvrage publié, 3 privés, garde de publication actif.
- **Aucun compte de test transféré**, 0 permission accordée.
- **Accès** : la fondatrice seule (14 comptes testés un par un) ; le visiteur anonyme est refusé.
- **Corrigé avant toute écriture** dans le workflow de copie :
  - colonne générée `nb_mots` ;
  - garde de publication qui aurait changé les dates ;
  - connexion à la production (l'ancienne vérification confondait un échec de connexion avec une table absente).
- **Chemin** : Bella'Secret Home → BSH Edit. Aucun déploiement nécessaire.
- **Statut** : déployé · accessible · **recette iPhone à faire par la fondatrice**.
- **Fiche** : `docs/deploiement/MISE_EN_PRODUCTION_BSH_EDIT_0129_2026-12-10.md`.

## Recette physique du 09/12 (soir) : correctif v3.1 prêt
- **Validé par la fondatrice** : accès à BSH Edit depuis l'espace fondatrice ; agenda sans crédits IA.
- **PDF sur WhatsApp** : il apparaît dans l'écran de partage ; sa réception effective reste à vérifier.
- **Corrigé à la cause, dans le candidat `0e1835f`** (non déployé) :
  - React #300 sur Missions (Hook après un retour anticipé, `EspaceEquipe`) ;
  - orientation « où déposer », avec registre des fonctionnalités et boutons ;
  - titre et bouton de retour des aperçus.
- **Tests** : 13/13, 9/9, 4/4 ; non-régression 21/21, 10/10, 8/8 ; unitaires 249/249 ; TypeScript 0 ajoutée.
- **Garde permanente** : `tests/unit/t_ordre_hooks.js` (0 anomalie sur 217 fichiers).
- **Fiche** : `docs/deploiement/DEMANDE_GO_CORRECTIF_V3_1.md`. **En attente du GO.**

## Production du 10/12/2026 : lot v3 déployé ; BSH Edit prêt pour le GO
- **Lot v3 déployé** :
  - `main` = `2b4ee8c`, déploiement `dpl_DZc2AqfwFe1zbJH789HcMC9mVhtA` (READY à 00 h 58 UTC), sur le GO conditionnel de la fondatrice ;
  - les 6 conditions ont été revérifiées : sauvegarde COMPLÈTE de 23 h 21 UTC, arbre identique au paquet validé, non-régression 236/236 + 21/21 + 10/10 + 8/8, aucune migration, retour arrière `dpl_HkUnJ…`, 0 € ;
  - vérifications faites : version 2b4ee8c servie, accueil et manifeste 200, 0 erreur d'exécution ;
  - **recette iPhone à faire** ;
  - fiche : `docs/deploiement/MISE_EN_PRODUCTION_LOT_V3_2026-12-10.md`.
- **BSH Edit** :
  - 0129 rejouée sur base jetable : 100/100, retour arrière identique ;
  - prérequis de production présents ;
  - ouvrage de test conforme à l'état validé ;
  - copie privée prête dans le workflow `bsh_edit_production.yml` (verrouillée).
  - **En attente du GO unique** : `docs/deploiement/DOSSIER_GO_BSH_EDIT_0129.md`.

## Ordre de mission du 09/12/2026 (soir) : stabilisation et mise en service
- **P0** :
  - Dossier de GO du lot v3 `2b4ee8c` : `docs/deploiement/DEMANDE_GO_LOT_V3.md`.
  - Contrôles : production inchangée (`661ef1f`), sauvegarde « COMPLET » du 09/12, dépendances présentes, aucune migration, retour arrière prêt.
  - **En attente du GO de la fondatrice.**
- **P1 aperçu** (`cc52092`) :
  - l'aperçu d'une assistante montre son vrai portail, avec son prénom, ses missions et ses outils, sans jamais les droits de la fondatrice ;
  - le bouton flottant redondant est supprimé ;
  - une erreur réseau ne s'affiche plus comme « 0 ».
  - Tests : simulateur 14/14 ; non-régression 59/59, 17/17 ; boutons 82, 30 et 50, 0 à corriger.
- **0159** : base jetable 23/23, retour arrière identique (structure et données). Fichier : `supabase/tests/0159_atelier/resultats_2026-12-09.txt`.
- **Lot 01 réel** : simulateur 16/16, avec coupure et reprise. L'import réel sur bellaia-test sera fait par la fondatrice depuis l'iPhone.
- **Tableau de pilotage** : `docs/PILOTAGE_GLOBAL.md`.

## Atelier de production pédagogique (09/12/2026)
- **État** : développé et testé ; **non déployé**. La migration 0159 est appliquée sur **bellaia-test uniquement**.
- **Accès** :
  - Fondatrice : Éditions › Atelier pédagogique.
  - Assistante éditoriale : Mon espace › Atelier pédagogique (permission `editions.fiches.creer`).
- **Fonctions** : boîte à idées (écrite, dictée, photos, liens, fichiers), idée → mission, bibliothèque filtrée avec miniatures et aperçu privé, circuit en 10 statuts (validation et publication réservées), import PDF/ZIP/Word/images (extraction sûre, découpage, empreintes, versions, quota, reprise), automatisations sans IA, séparation BSH.
- **Tests** :
  - unitaires 47/47 et 41/41 ;
  - simulateur iPhone 13 : 59/59 ;
  - bellaia-test : 22/22 (écritures annulées) ;
  - TypeScript : 0 erreur.
- **Incomplet** : atelier de création hors GS, à 45 % (générateurs des autres matières non faits).
- **Non testé** : iPhone physique ; dépôt réel de fichiers sur bellaia-test.
- **Fiche** : `docs/editions/atelier_pedagogique/ATELIER_PEDAGOGIQUE.md`.

## Lancement du 08/12/2026 : état, GO/NO GO

- **Rapport GO/NO GO** : `docs/deploiement/GO_NOGO_LANCEMENT_2026-12-08.md`. GO conditionnel pour la production actuelle après le correctif P0 ; nouveaux modules privés.
- **P0 « Script error. » au partage (iPhone)** : cause prouvée ; correctif ciblé indépendant ; simulateur 19/19 (branche) et 18/18 (paquet compilé). **DÉPLOYÉ le 08/12/2026 à 21 h 40 UTC** sur GO P0 de la fondatrice : `main` 0b3c20a → 661ef1f (avance rapide, 9 fichiers, aucune migration), déploiement Vercel `dpl_HkUnJsqTQBAewHEVvyX8MPwQW7Lp` READY, alias https://bellaia-11-azure.vercel.app.
  - Préalables vérifiés : sauvegarde du 08/12 13 h 13 UTC avec restauration contrôlée ; recompilation du commit exact (t_erreurs_partage 18/18, t_erreurs_client 36/36, connexion production 4/4) ; retour arrière préparé (`dpl_EEi4FJNrT2XWvyCKtYkqdHnyCZnH`, commit 0b3c20a, « Promote to Production »).
  - Contrôles après mise en ligne : manifeste servi (portée « / », id « / », sans capture d'écran) ; page d'accueil 200 ; service worker 200 ; 0 erreur d'exécution Vercel sur la dernière heure.
  - **Non vérifié** : iPhone physique (à faire par la fondatrice), Android physique, notifications. Le miroir `bellaia-mvp` et GitHub Pages republient aussi `main`.
- **Paquet ciblé v2 (PWA + garde IA + SumUp) sur 661ef1f** : commit candidat `2ccdb17`, sans migration ; unitaires 138/138, simulateur 19/19 + 4/4 + 11/13 (écarts connus) ; **soumis, non déployé**. Fiche : `docs/deploiement/PAQUET_CIBLE_V2_SOUMISSION.md`.
- **bellaia-test, accès fictifs** : étapes `verifier_comptes` et `renouveler_comptes` ajoutées au workflow privé, **sans rechargement de structure**. Vérification réussie le 08/12 : 8 comptes fictifs, 0 compte réel, 0 session, 224 tables toutes sous RLS, ouvrage présent (51 chapitres). Fonction d'import temporaire : absente. Renouvellement prêt, non lancé. Procédure : `docs/deploiement/PROCEDURE_COMPTES_FICTIFS_BELLAIA_TEST.md`.
- **Recette P0 sur iPhone (fondatrice, 08/12)** : 19/20 validés. Point non validé : « données habituelles ». Contrôle en lecture du même soir : production intacte (35 ouvrages, 394 produits et stocks, 6 commandes, 14 comptes) ; le P0 n'a supprimé aucun fichier (9 fichiers modifiés). Précision demandée à la fondatrice sur les données attendues.
- **BSH Edit absent de la production** : il n'a jamais été déployé (développé le 08/12 à 20 h 25 UTC sur la branche ; production sans code BSH Edit ni tables `ss_*`). Aucune perte. Candidat prêt `31fa23d` (sur le paquet v2), avec accès permanent Fondatrice → BSH → BSH Edit ; test production 10/10 ; P0 sans régression 19/19 ; **non déployé**. Fiche : `docs/deploiement/BSH_EDIT_DIAGNOSTIC_ET_MISE_EN_PRODUCTION.md`.
- **bellaia-test, renouvellement exécuté (GO fondatrice)** : 9 comptes, dont le nouveau profil Assistante éditoriale (9 permissions standard du pôle EDITIONS) ; contenus identiques avant et après ; rôles inchangés ; 0 session. Contrôles d'autorisation côté serveur (RLS) sous l'identité de chaque profil : validés. Fiches : `docs/recette/FICHES_RECETTE_PROFILS_BELLAIA_TEST.md`.
- **Recette sur iPhone PHYSIQUE (fondatrice, 08/12)** :
  - VALIDÉ : ouverture Safari ; Partager sans erreur ; installation sur l'écran d'accueil ; connexion depuis l'icône ; fermeture et réouverture ; connexion conservée ; partage d'un document ; brouillon conservé ; accès aux pôles.
  - NON VALIDÉ : BSH Edit, jamais déployé.
  - Ces résultats sont distincts des tests sur simulateur.
- **P0 partage des documents (09/12)** :
  - cause : le bouton WhatsApp ouvrait un lien wa.me (texte seul, « PDF en pièce jointe ») ; le mailto prétendait joindre le document ; le statut « envoyé » était automatique ;
  - correctif `3dd8c91` (branche) : unitaires 57/57, simulateur 21/21 ; intégré au lot v3, non déployé.
- **Bellaïa sans crédits IA (09/12)** : moteur interne de niveau 1 `fc99d57` ; unitaires 48/48, simulateur 8/8 ; intégré au lot v3, non déployé.
- **Lot v3** `2b4ee8c` (v2 + partage + BSH Edit + moteur interne) : tout est vert ; **non déployé**. Fiche : `docs/deploiement/LOT_V3_PARTAGE_BSH_EDIT_SANS_IA.md`.
- **Paquet v2** : conditions du GO remplies le 09/12 (sauvegarde COMPLÈTE vérifiée et restaurée, exécution 48208697390) ; poussée vers `main` refusée par la couche de sécurité de la session ; elle attend la confirmation directe de la fondatrice.
- **Refonte graphique** : 12 maquettes en mode clair et sombre publiées en artefact privé, à valider avant généralisation.
- **bellaia-test, renouvellement du 09/12** : 9 comptes ; contenus identiques avec **empreintes md5** de chaque table (ouvrage : 51 chapitres, 51 versions, 22 repères, 3 œuvres, 6 personnages) ; 0 session.
- **Clé Anthropic** : la réponse « solde insuffisant » observée sur l'iPhone prouve que la clé de production est **valide** et rattachée à une organisation sans crédit, autre que celle consultée (aucune clé visible). Aucune dépense possible en l'état. Neutralisation préparée : retrait de la variable et redéploiement (autorisation requise) ; pause du miroir bellaia-mvp.
- **BSH, décisions D1–D8** : enregistrées sur le Drive privé (document « DÉCISIONS D1-D8 », 08/12). D4 vérifiée mot pour mot. D7 : aucun prénom ni âge dans les manuscrits ; 3 options proposées, non intégrées.
- **BSH Edit** (17 rubriques) : Bella'Secret Home → « ✒ BSH Edit ». Simulateur 10/10. Ouvrage « Entre deux hommes et un secret » importé **sur la base de test** (0129 appliquée en test uniquement), en attente des décisions D1–D8.
- **Sauvegardes** : sauvegarde, vérification et restauration d'essai réussies les 06, 07 et 08/12.
- **Visuels commerciaux BSH** : 8 affiches au prix confirmé et un catalogue de 8 références. Stimulateur en V : 99,90 € + 15 € = **114,90 €, sans arrondi** (décision de la fondatrice du 08/12). Pieuvre : prix à confirmer, aucune étiquette visible sur la photo originale ; elle reste en brouillon, hors catalogue. Fichiers conservés hors du dépôt public.
- **Bloqué** : PDF Mo Ti-Péyi lots 01–09 introuvable dans le Drive consulté.

## Application installée : connexion PWA (04/12/2026, 05 h UTC)

- **Cause prouvée** : l'icône de l'écran d'accueil de la fondatrice ouvre une **préversion** reliée à la base de test isolée (comptes fictifs uniquement). Compte de production intact et **non modifié**. Détail : `docs/deploiement/PWA_APPLICATION_INSTALLEE.md`.
- **Correctif** (`51410bc` + suivant) : identité « Bellaïa TEST » pour les préversions (manifeste, titre, icône) ; message explicite avec l'adresse officielle ; session d'une autre base écartée ; service worker à activation immédiate, sans cache ; rubrique **« Diagnostic de Bellaïa »** (version, mise à jour, environnement et base, connexion, rechercher une mise à jour, actualiser, réinitialiser le cache avec confirmation et brouillons protégés).
- **Tests** : unitaires 52/52 ; simulateur iPhone 13 sur la **base de test isolée** 38/38 (vrai refus de connexion d'un compte fictif inexistant) ; production simulée 13/13 ; paquet de production compilé 11/13 (2 écarts prévus : « Mon compte » des clientes est absent de la production actuelle) ; TypeScript 0 (branche) et aucune erreur nouvelle (paquet).
- **État** : développé, testé (simulateur et base isolée). Préversions : correctif actif à la prochaine préversion de la branche. Production : **paquet ciblé prêt** (garde IA + SumUp + PWA, sans migration, `docs/deploiement/paquets/`), **en attente d'autorisation**.
- **Action fondatrice** : supprimer l'icône actuelle, puis réinstaller une fois depuis Safari sur https://bellaia-11-azure.vercel.app.

## Continuité du 04/12/2026 (matin)

- **bellaia-test** : connexion OK avec le secret actualisé ; base intacte ; **audit par rôle** des 8 comptes fictifs (`docs/deploiement/ENVIRONNEMENT_TEST.md`, § 7) : chaque compte ne voit que ses données, aucune élévation de droits possible.
- **Clé IA de production** : origine et validité analysées sans requête payante ; aucun appel IA réussi n'a jamais été journalisé ; plan de désactivation sans frais prêt (dépôt privé). Rien n'est modifié en production.
- **Moteur éditorial commun** (`src/modules/editorial/publishingEngine.ts`) : mêmes capacités pour Bella'Studio Éditions et BSH Secret Éditions, permissions et contenus séparés, offres d'abonnement préparées et **inactives** ; tests 19/19.
- **Ouvrage BSH prioritaire** : édition de travail consolidée et tableau éditorial épisode par épisode dans le **Drive privé** (aucun texte dans ce dépôt). Arbitrages de la fondatrice attendus avant les corrections.

## Intervention prioritaire (04/12/2026, nuit)

- **Sécurité** : confinement vérifié adresse par adresse (domaine officiel seul public) ; rapport, plan de renouvellement de la clé IA et mise hors service de l'ancien projet Vercel dans le dépôt privé. Aucun déploiement, aucune migration en production.
- **bellaia-test chargée** (`docs/deploiement/ENVIRONNEMENT_TEST.md`, § 6) : vague 2 OK, 0158 OK, scénarios 39/39 ; 0 compte réel.
- **Correctifs prêts, non déployés** (branche) : garde de consommation des routes IA (22/22), vérification de paiement sécurisée (21/21 + 7 scénarios sur base isolée).
- **Espace vocal de l'assistante** : titre, chapitres, missions à la voix, avancement, tutoriel vocal ; règles 29/29, simulateurs 137/137 ; étude des outils gratuits (`docs/editions/ETUDE_TRANSCRIPTION_GRATUITE.md`). Non testé sur téléphone physique.
- **Sauvegardes** : toujours aucun déclenchement planifié (02 h 17 du 04/12 : rien) ; alerte indépendante vérifiée par une exécution manuelle de contrôle.

## Sauvegardes et base de test (04/12/2026, nuit)

- **Alerte indépendante « aucune sauvegarde depuis plus de 26 h »** : tâche planifiée quotidienne, en lecture seule, notification sur téléphone, coût 0 €. Elle ne dépend pas du planificateur GitHub.
- **Sauvegardes** : toujours **aucune exécution planifiée constatée**. Les 8 dernières exécutions sont manuelles ; la dernière archive date du 03/12, 05 h 06 UTC.
- **bellaia-test** : le secret mis à jour a bien été testé. Catégorie d'erreur : **mot de passe refusé par le serveur** (format et utilisateur valides). Une nouvelle réinitialisation est nécessaire (`docs/deploiement/ENVIRONNEMENT_TEST.md`, § 5).
- **Audit de sécurité du 04/12** : fait ; le compte rendu est dans le dépôt privé.

## Environnement de test et Voice Studio (04/12/2026)

- **bellaia-test : bloqué.** Le secret actualisé a été testé : authentification refusée tel quel et sans crochets. Le jeton du dépôt privé est refusé (403). Une réinitialisation du mot de passe est nécessaire (`docs/deploiement/ENVIRONNEMENT_TEST.md`, § 4).
- **Voice Studio** (`docs/editions/VOICE_STUDIO.md`, § 5 bis) : circuit en 12 statuts, transmission honnête, assistance conversationnelle, accompagnement pas à pas, protection sur appareil partagé.
  - Testé : règles 113/113, simulateurs 127/127, 0158 en base jetable 39/39.
  - Non testé sur appareil physique ; non déployé.
- **Recette sur téléphone** préparée (`docs/editions/RECETTE_TELEPHONE_VOICE_STUDIO.md`) ; elle attend la base de test.
- **Sauvegardes** : toujours aucune exécution planifiée constatée ; le workflow n'a pas été désactivé puis réactivé.

## Sécurisation des environnements et continuité (03/12/2026, nuit)

- **Vercel** (`docs/securite/ENVIRONNEMENTS_VERCEL.md`) :
  - la cible preview est retirée de 18 variables sensibles (production et valeurs inchangées ; mécanisme vérifié par empreinte) ;
  - toutes les préversions utilisent bellaia-test par défaut ;
  - Vercel Authentication est activée pour les préversions. Vérifié de l'extérieur : production 200, anciennes préversions 302 (connexion exigée).
  - Reste : la copie preview et la copie development d'OPENAI_API_KEY (décision) ; la rotation des clés, plan préparé et non exécuté.
- **bellaia-test** : le secret TEST_DB_URL contient toujours des crochets (diagnostic du 03/12 à 22 h). Lot B en attente de sa correction.
- **Sauvegardes** (`docs/deploiement/SAUVEGARDES_PLANIFICATION.md`) : aucune exécution planifiée à ce jour ; le workflow n'a pas encore été désactivé puis réactivé. Une alerte d'absence indépendante est proposée.
- **Core** : moteur vocal commun (`src/lib/voix/moteurVocal.ts`), branché sur le Voice Studio ; architecture dans `docs/core/MOTEUR_VOCAL_COMMUN.md`.
- **Éditions** : « Mes missions » du Voice Studio fonctionne en lecture seule (simulateurs 103/103).

## Bellaïa Voice Studio et rôle « Assistante éditoriale » (03/12/2026)

- Détail : `docs/editions/VOICE_STUDIO.md`.
- Phases 1 et 2 **développées et testées sur simulateurs** : unitaires 81/81, iPhone 13 et Pixel 7 97/97. **Non testées sur appareil réel**, non déployées.
- Migration 0158 **préparée, non appliquée** : base jetable 37/37 ; répétition PostgreSQL 17 sur la copie de sauvegarde 28/28.
- Coût : 0 €.

## Environnement de test bellaia-test (03/12/2026, soir)

- Détail : `docs/deploiement/ENVIRONNEMENT_TEST.md`.
- Garde-fou de cible **vérifié** (bellaia-test, jamais la production).
- Connexion **bloquée** : mot de passe entre crochets dans le secret `TEST_DB_URL`, à corriger par la fondatrice.
- Préversion de la branche de session reliée à la base de test, **vérifiée** au rendu serveur. Paiements, IA et notifications neutralisés par des variables propres à la branche ; aucun enregistrement de production modifié.
- Décision à prendre : retirer la cible « preview » des enregistrements partagés avec la production, pour les autres branches.

## Reprise qualitative du 03/12/2026 (audit des captures iPhone)

Détail : `docs/qualite/AUDIT_IPHONE_2026-12-03.md` ; tableurs nominatifs au Drive privé (167 exigences réconciliées, 61 actions réparties).

| Constat | Statut | Action |
|---|---|---|
| L'iPhone affichait `6f87ef2` : préversion de la branche (code du lot A) **branchée sur la base de production** | Vérifié (Vercel) | Tester en préversion = écrire dans les données réelles |
| Erreur `cree_par` (groupe Partenaires) : colonnes absentes en production, **même code en production** ; 0 conversation | Bloqué : migration 0133 (V2) | GO vague 2 ; aucune colonne improvisée |
| 167 exigences, 165 réparties : 2 au statut « a_decider » inconnu de l'écran | Correctif prêt (lot A-bis) | Accord lot A-bis ou lot suivant |
| 107 « décisions » : toutes les exigences ayant un champ décision ; 20 décisions réelles + 9 financières après réconciliation | Réconcilié | Nouveau compteur (lot A-bis) |
| 59 actions : 13 décisions, 14 validations, 7 fichiers à fournir, 5 tâches de Claude, 11 déléguées, 5 bloquées, 5 obsolètes, 1 récurrente | Réparti | Badge ≈ 20 regroupées ; clôtures sur accord |
| Relevé « 123 commits » : fichier public statique du 30/11 | Obsolète | Remplacé par la synchronisation (conception) |
| Library : 35 fiches, 6 384 mots ; textes Ti-Colibri 1-16 et P'tit Lion 1-10 au Drive non importés | Import préparé (aperçu) | GO import après aperçu |
| Papeteries : « 1 ans » → « 1 an » | **Fait le 03/12** (28 brouillons, original au Drive privé) | — |
| Maquette du nouvel accueil Fondatrice (3 niveaux, thème clair, sombre, auto) | À valider | Votre avis avant généralisation |

## P0 : sécurité, sauvegardes, restauration, permissions, infrastructure

| Élément | Statut | Détail et action nécessaire |
|---|---|---|
| Sauvegarde complète et restauration vérifiée | **Opérationnel** (02/12) | Quotidienne + complète le dimanche, archive déchiffrée et restaurée à chaque fois, alertes par ticket (`docs/sauvegarde/POLITIQUE_SAUVEGARDE.md`) |
| 0134a, correctif d'urgence des inscriptions | Testé (réplique) · **décision de la fondatrice** | Fiche présentée séparément ; fichiers dans le Drive privé |
| Chaîne des migrations 0129 → 0149 | Testé (réplique de la structure de production, 20 migrations, retours arrière comparés) | Application après sauvegarde restaurée et accord, migration par migration |
| Paiements par entreprise (SumUp de Vil'Dor indépendant) | En développement · Testé (règles 61/61, service 56/56, base 40/40, simulateurs iPhone et Android 44/44) | Fondatrice : enregistrer l'application OAuth chez SumUp, demander la portée `payments`, saisir les variables dans Vercel. Voir `docs/paiements/SUMUP_PAR_ENTREPRISE.md` |
| Robustesse réseau de l'application | Corrigé (non déployé) | Une coupure réseau sur un chargement de fond n'affiche plus l'écran « Erreur capturée » |
| Elsa : accès et fonctions par pôle (0147) | Testé (réplique) · Non déployé | Après sauvegarde. Ne pas modifier son compte ni son mot de passe |
| Clés Stripe de test (boutique) | **Bloqué** | Fondatrice : clés de test dans Vercel (Preview) |

## P1 : interfaces, ergonomie, navigation

| Élément | Statut | Détail |
|---|---|---|
| Vil'Dor Pâtisse, refonte de l'accueil en espace professionnel | **Incomplet** | 8 onglets existants, dont « Paramètres · Moyens de paiement », ajouté le 30/11. Cartes interactives, atelier, recettes, stocks, achats, planning, statistiques : à construire. Suivi des autorisations à déplacer dans un espace dédié |
| Chevauchement du titre et de « Mes espaces » (Android réel) | **Incomplet** | Correction des en-têtes iPhone faite le 25/11 ; la cause Android réelle n'est pas reproduite sur simulateur. Capture de l'appareil utile |
| Espace fondatrice, centre de commandement | Absent (nouvelle version) | Tableau de bord personnalisable, recherche globale, briefing : à concevoir |
| Menus déroulants communs à tous les pôles | Absent | Composant commun à créer (Design System `src/design/`) |
| Design System (thème clair, icônes, jetons) | Présent (partiel) | `src/design/tokens.ts`, `Icone.tsx`, `base.tsx` |

## P2 : production éditoriale, graphique, commerciale et culinaire

| Élément | Statut | Détail |
|---|---|---|
| Writing Studio (atelier d'écriture centralisé) | **Absent** | Aucun module dédié dans le code. Existent : Éditions (`editions/`), Histoires (`histoires/`), générateur éditorial (`editorial/`), Secret Stories |
| Secret Stories : 9 rubriques de « Votre atelier » | Incomplet · Testé (simulateur 12/12) | Navigation câblée ; « Sagas et collections » et « Couvertures » n'ont pas d'espace dédié ; enregistrement en base après 0129 |
| Série *Entre deux hommes et un secret* | En développement (privé) | Structure vérifiée : 11 + 11 épisodes présents ; 6 incohérences signalées (Drive privé) ; décision de la fondatrice attendue |
| Livre de coloriage (20 pages) | En développement | Page pilote n° 1 dessinée en vectoriel original (A4, 300 dpi, PDF) le 30/11 ; validation du style par la fondatrice attendue avant les 19 autres |
| Sélection des moteurs de création | Présent · Testé (10/10) | `src/modules/creation/moteurs.ts` ; aucun achat |
| Bella'Events : référentiel de 58 événements | Présent · Testé (17/17) | Liens avec devis, planning, budget, fournisseurs : incomplets |
| Boutique numérique | Testé (simulateur 26/26, base 24/24) · Non déployé | Bloqué par les clés Stripe de test et par 0148 |
| Recettes : consolidation (familles, fiches complètes) | **Incomplet** | Fiches existantes en base. Consolidation, coûts et marges à faire ; dolcedita.fr refuse la lecture automatique (403) : reprendre les recettes depuis vos captures ou sur autorisation |
| Mo Ti-Péyi : lot pilote GS (20 fiches) | En développement | Police cursive sous licence à confirmer |

## Mise à jour du 30/11 (second lot)
| Élément | Statut | Détail |
|---|---|---|
| 0134a : sauvegarde ciblée et tests | Testé (réplique) · **décision de la fondatrice** | Sauvegarde du 30/11 identique à celle du 25/11. Faille confirmée puis fermée sur la réplique, avec restauration et réapplication. Aucun compte n'a obtenu de privilège anormal (Drive privé) |
| Compteur de 60 actions | Analysé · Corrigé (non déployé) | 60 = 60 actions réelles « à faire ». Badge et écran résistent désormais aux coupures réseau. Vues du centre de missions ajoutées (`docs/actions/RAPPROCHEMENT_COMPTEUR_60.md`) |
| Protection contre les mots de passe compromis | **Inactive en production** | Alerte Supabase toujours présente le 30/11, alors qu'une action la marque « faite ». À activer par la fondatrice (réglages d'authentification Supabase) |
| Bellaïa Documents | Présent · Testé (41/41, simulateurs 28/28) · Non déployé | Lot 1 importé et fusionné sans doublon : 25 modèles au catalogue ; 13 des 41 familles attendues couvertes, 28 à rédiger ; 5 variantes rapprochées. Export Word, vérification juridique officielle et bibliothèque privée par entreprise : à faire (`docs/documents/BELLAIA_DOCUMENTS.md`) |
| Bellaïa Library | Présent · Testé (23/23, simulateurs 30/30) · Non déployé | 35 ouvrages réels (5 collections), lecture, favoris, étagères, reprise, filtres, tableau de bord |
| Arbitrages éditoriaux de la série 18+ | **Bloqué** | Le texte privé ne peut pas être placé dans le code public. Il faut une table privée réservée aux majeurs (migration à préparer). Les 6 incohérences sont décrites dans le Drive privé |

## Mise à jour du 30/11 (troisième lot)

| Élément | Cahier des charges | Développé | Testé | Validé | Déployé | Fonctionne réellement | Blocage | Prochaine action |
|---|---|---|---|---|---|---|---|---|
| Centre de missions (migration 0150) | Oui | Oui | Base isolée 19/19, chaîne de 21 migrations, retour arrière comparé | Non | Non | Non | Sauvegarde « COMPLET » + accord | Écran des propositions de Core |
| Rapprochement des rapports par Core | Oui | Oui (`core/rapprochement.ts`, déterministe) | Unitaire 11/11 | Non | Non | Non | Dépend de 0150 | Écran de validation par la fondatrice |
| Accueil Vil'Dor (tableau de bord, autorisations dédiées) | Oui | Oui | Simulateurs iPhone et Android 34/34 | Non (appareil réel) | Non | Non | — | Stocks, ingrédients, achats, clients |
| SumUp par entreprise + assistant guidé (8 étapes) | Oui | Oui | Règles 61 + 21, service 56, base 40, simulateurs 64 | Non | Non | Non | Application OAuth SumUp à enregistrer par la fondatrice | Essai avec un compte de test SumUp par Elsa |
| Page pilote à colorier | Oui | Oui (vectoriel) | Contrôles d'impression automatiques | Non | Sans objet | — | Validation du style | Impression réelle A4 |
| Protection des mots de passe compromis | Oui | Sans objet | Sans objet | Non | **Inactive** | Non | Offre Supabase Pro (25 USD/mois) | Décision de la fondatrice |

Utilisable depuis le téléphone aujourd'hui (production 0b3c20a) : rien de ce lot. Tout est sur la branche de travail.

## Mise à jour du 30/11 (quatrième lot : sprint différentiel)

| Élément | Cahier des charges | Développé | Testé | Validé | Déployé | Fonctionne réellement | Blocage | Prochaine action |
|---|---|---|---|---|---|---|---|---|
| 0134a : exécution isolée | Oui | Fiche d'exécution prête (Drive privé) | Réplique 7/7 ; état de production relevé le 30/11 identique | Non | Non | Non | **Accord de la fondatrice** | Exécuter la fiche (une fonction, contrôles, retour arrière prêt) |
| Sauvegarde complète + restauration | Oui | Oui (procédure iPhone, scripts figés toujours valides) | Restauration testée en base jetable (lot 7) | Non | Sans objet | Non | Dépôt privé `bellaia-sauvegardes` + 4 secrets : non créés | Fondatrice : créer le dépôt et les secrets, lancer « Sauvegarde Bellaïa » |
| Mots de passe divulgués refusés (sans offre Pro) | Oui | Oui (Pwned Passwords, k-anonymat) | Unitaire 18/18 | Non | Non | Non | — | Déployer avec le lot A ; réglages gratuits dans Supabase (`docs/securite/PROTECTIONS_AUTH_GRATUITES.md`) |
| Écart TypeScript production / branche | Oui | 0 erreur sur la branche | Mesuré : 1 418 en production (typage et code mort, aucun plantage identifié) | Non | Non | — | — | Part avec le lot A (`docs/deploiement/ECART_TYPESCRIPT_PROD_DEV.md`) |
| Action `go_p1` | — | — | Vérifiée en production (15 pôles, univers, dates de mission) | Fondatrice (instruction du 30/11) | **Clôturée en production** | Oui | — | — (59 actions à traiter) |
| Core › Rapports et tâches | Oui | Oui | Unitaire 19/19, simulateurs 39/39 | Non | Non | Non | Étape de livraison après 0150 | Lot A (fonctionne déjà sans 0150 : décisions dans l'historique) |
| Bellaïa Documents : 41 familles, export Word | Oui | Oui (53 modèles, générateur .docx sans dépendance) | Unitaire 64/64, simulateurs 38/38 | Non (aucun modèle vérifié juridiquement) | Non | Non | Vérification sur sources officielles | Vérifier les modèles un par un ; bibliothèque privée par entreprise en base |
| Writing Studio : Arbitrages (0152) | Oui | Oui | Base 12/12, unitaire 12/12, simulateurs 24/24 | Non | Non | Non | 0129 et 0152 non appliquées | Après sauvegarde « COMPLET » et accord |
| Vil'Dor : atelier, stocks, ingrédients, achats, clients (0151) | Oui | Oui | Unitaire 38/38, base 42/42, simulateurs 52/52 | Non | Non | Non | 0151 non appliquée ; Elsa doit recevoir la fonction « fondatrice_pole » sur Vil'Dor (décision de la fondatrice) | Après sauvegarde « COMPLET » et accord |
| Centre de direction de la fondatrice | Oui | Oui (blocs, raccourcis, hors ligne) | Unitaire 12/12, simulateurs 33/33, navigation mobile 4 rôles 12/12 | Non (appareil réel) | Non | Non | Interrupteur `PREMIUM_PRODUCTION` = false | Décision de la fondatrice : afficher les visuels premium en production |
| Réversibilité de 0150 | Oui | Retour complet facultatif | 20 objets conservés documentés ; retour complet 0 écart ; refus si donnée saisie | Non | Non | — | — | — |
| Livre de coloriage | Oui | Page pilote n° 1 | Contrôles d'impression | **En attente : fondatrice** | Sans objet | — | Validation du pilote | 19 pages après validation seulement |

Utilisable depuis le téléphone aujourd'hui : la clôture de `go_p1` (compteur 59). Tout le reste est sur la branche de travail. Lots de livraison : `docs/deploiement/LOTS_DEPLOYABLES.md`.

## Mise à jour du 30/11 (cinquième lot : sprint différentiel 3)

| Élément | Cahier des charges | Développé | Testé | Validé | Déployé | Fonctionne réellement | Blocage | Prochaine action |
|---|---|---|---|---|---|---|---|---|
| Anti-robot Turnstile (4 parcours Auth) | Oui | Oui (sans dépendance ; inactif sans clé) | Unitaire 9/9 ; simulateurs 18/18 avec service exigeant le jeton ; sans clé 3/3 | Non | Non | Non | Widget Cloudflare et clés à créer par la fondatrice | Lot A avec `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, PUIS activation dans Supabase |
| Limites de Pwned Passwords | Oui | Documentées (6 limites) | — | — | — | — | — | — |
| Lot S (sécurité seule) | Oui | Correctif de 4 fichiers | Appliqué sur 0b3c20a, compilation de production OK, TypeScript inchangé | Non | Non | Non | **Accord séparé de la fondatrice** | `docs/deploiement/lot_S/LISEZMOI.md` |
| 0134a | Oui | Fiche d'exécution (Drive privé) | État de production revérifié le 30/11 après-midi : identique | Non | Non | Non | **Accord séparé de la fondatrice** | Exécuter la fiche |
| Sauvegarde COMPLET | Oui | Prête | — | Non | — | Non | Dépôt `bellaia-sauvegardes` + 4 secrets toujours absents | Fondatrice |
| Core : rapprochement automatique | Oui | Oui (commits non déployés → tâches → preuves liées → compteurs) | Unitaire 24/24 ; simulateurs 51/51 | Non | Non | Non | — | Lot A |
| Centre de direction : bloc Core | Oui | Oui | Simulateurs 36/36 | Non | Non | Non | `PREMIUM_PRODUCTION` | Décision fondatrice |
| Lot A : contrôle automatique | Oui | `scripts/controle_lot_A.js` | 24 fichiers dépendants, 0 sans garde ; unitaires 32/32 ; TypeScript 0 | Non | Non | Non | Accord | Relancer avec la compilation juste avant déploiement |
| Documents : conformité des 53 modèles | Oui | Oui (sources officielles lues : CNIL, service-public, entreprendre.service-public) | Unitaire 90/90, simulateurs 54/54 | **Non** (13 « références vérifiées », 25 « à compléter », 15 « hors champ » ; relecture d'un professionnel du droit recommandée) | Non | Non | Légifrance, EUR-Lex, economie.gouv.fr non lisibles automatiquement | Relecture professionnelle ; compléter les 25 |
| Documents : signatures, partage, isolation (0155) | Oui | Oui | Base jetable 59/59 | Non | Non | Non | 0155 non appliquée | Après sauvegarde COMPLET + accord |
| Library ↔ Writing Studio ↔ Secret Stories | Oui | Oui (sans migration) | Unitaire 24/24, simulateurs 40/40 | Non | Non | Non | Studio adulte : 0129, 0152 | Brancher le lien vers le studio dans la navigation principale |
| Vil'Dor : coûts, marges, traçabilité, encaissements (0153) | Oui | Oui | Unitaire 26/26, base jetable 44/44, simulateurs 40/40 | Non | Non | Non | 0149, 0151, 0153 non appliquées | Après sauvegarde COMPLET + accord |
| Rôle « fondatrice_pole » d'Elsa limité à Vil'Dor | Oui | Script préparé, **non exécuté** | Non-escalade prouvée sur base jetable (dans les 44/44) | Non | Non | Non | **Accord de la fondatrice** | Fiche : `docs/vildor/COUTS_TRACABILITE_ENCAISSEMENTS.md` |
| Lot A (contrôle final du sprint) | Oui | — | 198 fichiers, 27 dépendants, 0 sans garde ; unitaires 34/34 ; TypeScript 0 ; compilation de production OK ; chaîne de 25 migrations OK | Non | Non | Non | Accord | — |
| Accès aux sources officielles | — | Hôtes ajoutés à l'environnement (accord) | Légifrance : défi anti-robot (403), non lisible automatiquement | — | — | — | — | Vérification via service-public, CNIL, EUR-Lex, economie.gouv.fr |

## Mise à jour du 02/12/2026 (reprise contrôlée)

| Élément | Cahier des charges | Développé | Testé | Validé | Déployé | Fonctionne réellement | Blocage | Prochaine action |
|---|---|---|---|---|---|---|---|---|
| Sauvegarde quotidienne vérifiée | Oui | Oui (dépôt privé, tâche planifiée 02:17 UTC) | Exécutions réelles 46992490400 (complète) et 46993809825 (quotidienne) : **COMPLET** | Oui (déchiffrement et restauration réels) | Oui (dépôt privé) | **Oui** | — | Télécharger une archive avant le 09/12 (facultatif : les releases sont conservées) |
| Restauration des comptes et identités | Oui | Oui | 26/26 tables auth, 0 orphelin, 14/14 mots de passe, déclencheur d'inscription rétabli | Oui | Sans objet | Oui (à chaque sauvegarde) | — | — |
| Alertes de sauvegarde | Oui | Ticket dans le dépôt privé | Ticket créé lors d'un échec réel, refermé seul au COMPLET suivant | Oui | Oui | Oui | — | — |
| Fichiers privés futurs | Oui | Clé dédiée prévue (`SUPABASE_SERVICE_KEY`) | Écart signalé si un fichier privé n'est pas sauvegardé | — | — | Sans objet (0 fichier privé) | — | Créer la clé quand un compartiment privé sera utilisé |
| Compartiments publics | — | — | Audit : 733 images, **aucun document** | — | — | — | — | Vérifier visuellement 10 photos d'appareil (`POLITIQUE_SAUVEGARDE.md` §6) |
| Étape 5 bis (0142, 0134a, retour arrière 0138) | Oui | Kit privé (Drive) | **Conforme** : 27/27 migrations, 551/551 contrôles, 27 retours arrière, réapplication | Non (production) | Non | Non | Accord | `docs/deploiement/VAGUES_MIGRATIONS.md` |
| Plan des vagues (V0 à V12) | Oui | Oui | — | Non | Non | Non | Accords | « GO 0134a » puis « GO lot A » |
| Non-régression | — | — | Unitaires 34/34, TypeScript 0, lot A 0 fichier sans garde | — | — | — | — | — |

État par pôle et calendrier : `docs/deploiement/MISE_EN_SERVICE.md`.

## Mise à jour du 03/12/2026 (V0)

| Élément | Développé | Testé | Validé | Déployé | Fonctionne réellement | Prochaine action |
|---|---|---|---|---|---|---|
| **0134a** (correctif de sécurité, détail au Drive privé) | Oui | Réplique, simulation annulée sur PostgreSQL 17.6 | Contrôles en production conformes | **Oui (02/12/2026)** | **Oui** | Surveillance automatique jusqu'au 10/12 |
| Répétition des 25 migrations sur PostgreSQL 17 (copie de sauvegarde) | Oui | 25/25, 0 ligne modifiée, retours 24/24, réapplication 25/25 | — | Non | — | V1 après lot A |
| Règles du stockage | — | Rejouées dans la base restaurée : 40/40 | Oui | — | Oui (à chaque sauvegarde) | — |
| Lot A | Oui | Build 79 pages, TS 0, unitaires 34/34, 0 sans garde | Non | Non | Non | « GO lot A » + recette `RECETTE_LOT_A.md` |
| Catalogue Bella'Food public | — | Audit : **12 produits contraires à la règle d'exclusion encore publics** | — | Oui | Oui | Votre décision de retrait (`docs/food/OFFRE_BROUILLON_APRES_0143.md`) |

## P3 : intelligence artificielle et Bellaïa Core

| Élément | Statut | Détail |
|---|---|---|
| Bellaïa Core (intelligence centrale) | Incomplet | Module `core/` présent ; briefing quotidien, centre de pilotage : à concevoir |
| Assistant d'écriture IA (accepter, modifier ou refuser) | Absent | Dépend de Writing Studio |

## Interventions de la fondatrice

1. ~~Créer le dépôt `bellaia-sauvegardes` et ses 4 secrets~~ : fait (sauvegarde COMPLET le 02/12, quotidienne depuis).
2. Décider de 0134a (fiche séparée).
3. SumUp :
   - enregistrer l'application OAuth ;
   - demander la portée `payments` ;
   - saisir les variables dans Vercel (Preview) ;
   - Elsa connecte d'abord un compte de test.
4. Imprimer la page pilote n° 1 (`docs/editions/livre-coloriage/pilote/page01_perle_A4.pdf`) et valider le style avant les 19 autres pages.
5. Série : trancher les 6 incohérences de structure (Drive privé).
6. Clés Stripe de test dans Vercel (Preview).
7. Photographies Nathan et textes BSH : toujours non reçus.

## 14/12/2026 — Import de deux factures PDF (module Administratif existant)
- Production (données, sans migration) : 2 brouillons `facture` sans numéro (Odyssée 70,00 € ; BSH 20,00 € avec remise 4,00 €, **blocage sanitaire**). Aucun compteur consommé, aucun paiement, aucune écriture de caisse ou de stock. Originaux sur le Drive privé.
- Série « BF » citée par la consigne : introuvable en base, dans le dépôt et sur le Drive connecté → validation suspendue à la décision de la fondatrice.
- Branche : facture au modèle d'origine, contrôles avant validation, import d'anciennes factures PDF, Guardian « Pussycat ». Testé (unitaires + simulateur iPhone 13). **Non déployé.** Détails : `docs/checkpoints/factures.md`.

## 14/12/2026 (soir) — Lot F1 facturation DÉPLOYÉ (GO de la fondatrice, code seul)
- main 80df616, version servie vérifiée, 0 erreur d'exécution. Contrôles de validation appliqués par la route serveur ; contournement direct de la fonction possible tant que 0173 (proposée, testée) n'est pas appliquée.
- Données : informations légales GENERAL corrigées ; pôle Éditions ; brouillon Bella'Food BF00004 (bloqué). Aucune facture émise, aucun paiement.

## 14/12/2026 (nuit) — Migration 0173 APPLIQUÉE EN PRODUCTION (GO explicite de la fondatrice)
- **Autorisation** : GO 0173 du 14/12/2026, sous conditions.
- **Tests** :
  - base jetable : 19/19, plus 20 appels simultanés sur 10 factures (numéros distincts, compteur +10) ;
  - bellaia-test : 16/16 ;
  - retour arrière sur bellaia-test : 3/3. Il retire seulement les contrôles métier et conserve la garde du numéro, la détection Guardian et la révocation anonyme ;
  - empreinte de la fonction identique sur bellaia-test et en production (fd15677…).
- **Sauvegarde avant migration** : run 49383014883, COMPLET (auth 26/26, politiques 375/375, 0 orphelin).
- **Exécution** : `apply_migration` 0173_facturation_controles_serveur. En plus du fichier testé : révocation du droit d'exécution anonyme hérité, testée d'abord sur bellaia-test.
- **Contrôle après migration** : 7/7, en session fondatrice simulée, annulé sans trace :
  - brouillons Odyssée, BSH et Bella'Food refusés ;
  - aucun numéro consommé ;
  - écriture directe du numéro refusée ;
  - rôle anonyme sans droit ;
  - Guardian « Pussycat » + miel ou chocolat détecté, « Miel de Guyane » non bloqué.
- **Données** : 4 pièces, 0 numérotée, 0 compteur, 0 suivi ; 3 brouillons conservés. Catalogue : 0 produit existant concerné par l'extension Guardian.
- **Sauvegarde après migration** : run 49421697668 — COMPLET (auth 26/26, politiques 375/375, 0 orphelin).

## 15/12/2026 — Lot F2 facturation DÉPLOYÉ (GO de la fondatrice, code seul)
- **Commits** : main 8e03b68.
  - Originaux conservés en privé (`equipe-prive/administratif/originaux`) ;
  - réponses vocales et écrites de facturation ;
  - fichiers 0173 versés au dépôt (migration déjà appliquée).
- **Tests avant dépôt** :
  - tsc 0 ;
  - unitaires 29/29, 17/17, 11/11, 22/22, 73/73, 46/46, 35/35 ;
  - simulateur iPhone 13 : factures 21/21, voix 21/21, partage 21/21, documents 54/54, Guardian 13/13.
- **Vérifications après dépôt** : version servie 8e03b68 ; aucune erreur d'exécution sur 1 h. Aucune migration, aucun changement de droits.
- **À faire par la fondatrice (iPhone réel)** :
  - « Quelles factures restent à régler ? » ;
  - choisir une seule fois chaque original lors de la première facture définitive.

## 15/12/2026 — Lot F3 facturation DÉPLOYÉ (GO « lot de facturation, code uniquement »)
- **Commit** : main 3aff650.
  - Brouillon de devis ou de facture préparé à la voix : cliente retrouvée sans fusion, prix dicté ou catalogue unique, seules les informations manquantes demandées, rien d'émis ;
  - import Word et Excel natif, original conservé dans son format.
- **Tests avant dépôt** :
  - tsc 0 ;
  - 9 suites unitaires vertes ;
  - simulateur iPhone 13 : facture vocale 6/6, import Word 4/4, factures 21/21, voix 21/21, partage 21/21, documents 54/54, Guardian 13/13.
- **Vérifications après dépôt** :
  - version servie 3aff650 ;
  - aucune erreur d'exécution sur 1 h ;
  - aucune migration, aucun changement de droits.
- **Retour arrière** : dpl_AHwe1rkzGqWsvKJ5EWoQ2i8TxGsU (8e03b68).

## 15/12/2026 (après-midi) — Travaux sur branche après les GO P1-A, P1-B, D1, 0174 et 0169 (rien de déployé)
Branche `claude/session-sdcuy0`. Aucune migration, aucun déploiement, aucune dépense.

**Gestion (P1)**
| Commit | Contenu | Tests |
|---|---|---|
| 8f049a0 | Actions depuis la fiche cliente : actions en attente, message préparé (WhatsApp texte seul, Mail, copier ; jamais envoyé seul), rendez-vous inscrit dans `calendar_events` (heure de Cayenne, repère `[crm:id]`), bouton « Créer une commande ». Fidélité affichée « pas encore activée » faute de registre de points. Correction au passage : un devis en brouillon n'est plus compté « en attente de réponse ». | unitaires 16/16 et 23/23 ; simulateur t_crm_360 26/26 |
| 636c915 | Commandes vocales intermodules : « prépare un message de relance pour X », « programme un rendez-vous avec X demain à 10 h », « ouvre la fiche de X ». En cas d'homonymes, la fondatrice choisit ; un nom inconnu est signalé ; rien n'est créé, envoyé ni enregistré par la voix. | t_voix_fiche 26/26 ; non-régression vocale (46, 42, 53, 22, 17, 113, 29 et 73 tests) ; simulateur 13/13 |
| 501a406 | Brief quotidien : factures émises non soldées regroupées par cliente, échéances dépassées en urgent, phrase vocale de relance fournie. | t_brief 33/33, serveur 24/24 |

**Jeux et éditions (P2-P3)**
| Commit | Contenu | Tests |
|---|---|---|
| 535c31b | Mo Ti-Péyi, série 1 : 14 cartes de programmation illustrées (dessins originaux vectoriels), jeu sans émojis, galerie, planche A4 recto verso 63 × 88 mm. Familles Nature, Événements et Récompenses « à créer » (contenus à valider). | t_motipy_cartes 14/14, t_jeu_cartes 19/19 (simulateur iPhone 13) |

**Anciens tests** : t_jeu_cartes ouvrait l'ancien bouton « 📚 Éditions », supprimé par la navigation Signature. Il est corrigé ; ce n'était pas une régression du jeu.

**Toujours en attente** : 0175 (notifications V2 et consentements), GO spécifique requis ; recette iPhone par la fondatrice ; preuve réelle de la route `/api/admin/clients` dans les journaux Vercel après ouverture d'un document Audélise.

## 15/12/2026 — Lot P1-C DÉPLOYÉ (GO « code uniquement ») ; 0175 NON appliquée (approbation refusée à l'exécution)
**Lot P1-C** : `main` 5ba4ceb (fiche `docs/deploiement/LOT_P1C_FICHE_VOIX_CARTES.md`). Le retour arrière se fait vers `dpl_CELayD7vvEKMto3wqWfs7gZ8D9kQ` (07beacf).
- Contenu :
  - fiche cliente 360° (actions en attente, message préparé, commande en brouillon, rendez-vous) ;
  - confirmation explicite avant toute création de rendez-vous ;
  - commandes vocales intermodules ;
  - brief : relances clientes ;
  - les trois anciennes anomalies ;
  - cartes Mo Ti-Péyi série 1 (jeu réservé à la fondatrice).
- Paquet :
  - TypeScript 0 et 18 suites unitaires vertes ;
  - simulateur iPhone 13 : t_crm_360 27/27, t_voix_fiche 14/14, t_jeu_cartes 19/19, t_documents_clients 17/17, t_factures_import 21/21, t_signature 23/23, t_voix 21/21.
- Après déploiement : `/api/version` = **5ba4ceb** et page d'accueil 200 ; 0 erreur d'exécution sur 15 min.
- Aucun message n'est envoyé automatiquement. Validé sur iPhone physique : **non** (recette par la fondatrice).

**0175 (GO conditionnel)**
- Complétée avant application :
  - `nature` service ou commerciale (les notifications existantes restent « service ») ;
  - garde en base sur les communications commerciales : consentement par canal et finalité, vérifié à la création et à l'envoi, retrait immédiat.
- Essais :
  - bellaia-test **32/32** (essai annulé) : accès, cycle de vie, isolation, préférences privées, journal en ajout seul, aucun consentement déduit, retour arrière ;
  - script : `supabase/tests/0175_essai_bellaia_test.sql`.
- Sauvegarde avant migration : **COMPLET**, run 49551218441 (tag `sauvegarde-2026-12-15-1333-complete`) : 234/234 tables, 26/26 auth, 733/733 objets, 375/375 politiques.
- **Application en production refusée** au moment de l'approbation de l'outil (13 h 50 environ). Rien n'a été appliqué. Contrôle de la production après le refus : 3 notifications, empreinte identique `8702c0…`, 9 colonnes, aucun registre, aucun déclencheur.
- Statut : **en attente**. Pas de nouvelle tentative sans demande explicite. La sauvegarde « avant » reste valable tant que la base ne change pas de structure.

## 15/12/2026 (soir) — Migration 0175 APPLIQUÉE EN PRODUCTION (GO confirmé de la fondatrice)
- **Sauvegarde avant** : nouvelle sauvegarde complète, la précédente (13 h 33) ne pouvant être reprouvée identique. Run 49613564845, tag `sauvegarde-2026-12-15-1824-complete`, **COMPLET** : 234/234 tables, 26/26 auth, 733/733 objets, 375/375 politiques. Aucune écriture constatée depuis 13 h 30 sur les tables actives.
- **Application** : texte identique au fichier versionné (md5 6485821442f6877a86bda076d52ad1e5), via `apply_migration` vers 18 h 26 UTC.
- **Contrôles après application, en production**
  - Notifications conservées : 3 lignes, empreinte **identique** (`8702c0…`). Reprise : 3 « lue », nature « service », canal « interne ». La date de lecture reste vide (inconnue, non inventée).
  - Registre des consentements : 0 ligne (aucun consentement déduit) ; préférences : 0 ligne.
  - Accès :
    - RLS actif sur les 2 nouvelles tables ;
    - aucun droit de lecture pour `anon` ;
    - aucune modification ni suppression du journal par `authenticated` ;
    - fonction de contrôle fermée à `anon`.
  - 2 déclencheurs : cycle de vie et garde commerciale.
  - Essai fonctionnel en production (annulé, 0 résidu) — 6/6 :
    - A. commercial sans consentement refusé ;
    - B. service sans consentement accepté ;
    - C. cycle envoyée → reçue → lue horodaté ;
    - D. commercial avec consentement accepté ;
    - E. envoi programmé refusé après retrait ;
    - F. journal non réécrit.
- **Sauvegarde après** : run 49615752857, tag `sauvegarde-2026-12-15-1834-complete`, **COMPLET** : 236/236 tables (+2), 26/26 auth, 733/733 objets, 378/378 politiques (+3).
- **Retour arrière** : `rollback/0175_..._rollback.sql`, après export du registre des consentements.

**Interfaces Notifications V2 (branche, non déployées)**
- Préférences, consentements et historique (`PreferencesNotifications.tsx`).
- Centre :
  - vues non lues, lues, traitées, historique ;
  - filtre service ou offres ;
  - actions « Traitée » et « Rappel » (1 h, ce soir, demain) ;
  - rappel échu remonté ;
  - lecture vocale par Bellaïa.
- Règles `preferences.ts` : 19/19. Simulateur iPhone 13 : t_notifications_v2 20/20, t_centre_notifications 15/15 (non-régression).
- Déploiement : lot à valider (code seul).

## 15/12/2026 (soir) — Lot N2 DÉPLOYÉ (GO « code uniquement ») ; 0159 APPLIQUÉE (GO conditionnel, conditions remplies)

**Lot N2 (code uniquement)**
- `main` = **5b8f037** : Notifications V2 (préférences, consentements, historique, rappels, lecture vocale) et Mo Ti-Péyi série 2 avec son compteur à 6 étapes.
- Les cartes restent dans un onglet réservé à la fondatrice ; aucune n'est validée ou publiée (0/18).
- Fiche : `docs/deploiement/LOT_N2_NOTIFICATIONS_CARTES.md` (présente dans le lot sur `main`).
- Vérifié : `/api/version` = 5b8f037 ; 0 erreur d'exécution sur 30 min.
- Tests du paquet : tsc 0 ; 12 suites unitaires ; simulateur notifications_v2 20/20, centre 15/15, crm_360 27/27, voix_fiche 14/14, jeu_cartes 22/22, voix 21/21.

**Migration 0159 (atelier éditorial : idées, statuts, compartiment privé)**
- Sauvegarde avant : run 49648900402, tag `sauvegarde-2026-12-15-2118-complete`, **COMPLET** : 236/236 tables, 26/26 auth, 733/733 objets, 378/378 politiques.
- Répétition préalable sur bellaia-test, avec une copie représentative de **94 ressources** reproduisant la structure de production (80 visuels, 9 ressources dont 2 du tome 2, 4 planches, 1 couverture). Résultats :
  - 0159 appliquée sur des données déjà présentes ;
  - empreinte identique ; identifiants uniques ; 0 doublon ;
  - circuit gardé ; compte sans droit : 0 ressource ; anonyme bloqué ; compartiment privé ;
  - retour arrière propre.
  - Essai annulé : rien n'est conservé sur la base de test.
- Application en production. Les contrôles après migration sont tous conformes :
  - 94 lignes, empreinte `b458ec02…` identique, 94 identifiants uniques, 0 sha en double, nouvelles colonnes vides ;
  - politiques fondatrice et assistante ; compartiment `editions-pedago` privé ;
  - `editions_idees` sous RLS, anonyme bloqué.
- Test fonctionnel annulé, 6/6 :
  - la fondatrice voit 94 ressources, le circuit est gardé, elle peut créer une idée ;
  - une cliente voit 0 ressource, 0 idée et ne peut rien créer ;
  - 0 résidu.
- Sauvegarde après : run 49651047650, tag `sauvegarde-2026-12-15-2128-complete`, **COMPLET** : 237/237 tables (+1), 26/26 auth, 733/733 objets, 385/385 politiques (+7).
- Séparation adulte/jeunesse : inchangée. Aucune ressource 18+ dans ce circuit.
- **0172 : toujours en attente d'un GO distinct.**

## 15/12/2026 (nuit) — Bellaïa One : audit et aperçu privé (branche, NON déployé)
- Dossier de pilotage : `docs/bellaia-one/` (audit, cartographie, parcours avant/après, références graphiques, feuille de route, décisions, risques, preuves).
- Mesures de l'audit : 73 liens, 60 écrans, 12 écrans répétés, 5 doublons probables, 2 écrans injoignables (`food_equipe`, `mtp`).
- Aperçu `/apercu/one` : 4 entrées ; 3 modes d'affichage (jamais des rôles) ; recherche et demande écrite (moteur de règles) ; Reprendre ; briefing ; micro ; modes clair et sombre.
- Tests : unitaires 24/24 ; simulateur 76/76 (iPhone 13, Pixel 7, 320 px) ; tsc 0.
- **Aucun déploiement sans validation de la fondatrice.** Aucune migration.

## 15/12/2026 (nuit) — GS-CP et Mo Ti-Péyi série 3 (branche, NON déployé)

**GS-CP** (accès au Drive vérifié)
- Fiches 001 à 026 corrigées : **26/26**. Le mot qui donnait la réponse est caviardé réellement et remplacé par une illustration originale.
- Fiches 041 et 042 : modèle en cursive scolaire attachée (Playwrite France Trad, licence OFL).
- Versions v2 sur le Drive privé, originaux conservés.
- Le détail et la liste des fichiers manquants sont dans `docs/checkpoints/gscp.md`.

**Mo Ti-Péyi série 3**
- Contenu : crique, animaux de passage, conditions, étoiles, missions ; 22 cartes sur 960.
- Correction : la boucle « jusqu'au carbet » ne masque plus l'erreur réelle.
- Tests : moteur 46/46 ; simulateur 25/25.

Aucune migration. Aucun déploiement. Les cartes et les fiches restent privées tant que la validation éditoriale et graphique n'est pas faite.

## 15/12/2026 (nuit) — Direction artistique réaliste (branche, rien de publié)
- Les 26 pictogrammes de l'alphabet sont refusés par la fondatrice et archivés.
- 6 pilotes réalistes ont été générés avec Canva (quota inclus).
- Charte et registre des sources : `docs/editions/direction_artistique/`.
- Contrôle 300 dpi ajouté au script de pose des images.
- Hôtes `media.canva.com` et `export-download.canva.com` autorisés dans l'environnement personnel, avec l'accord de la fondatrice à l'invite.
- Blocage : le téléchargement des originaux en haute définition a été refusé par le mode automatique. À débloquer par la fondatrice.

## 16/12/2026 — Bibliothèque d'illustrations et mode maintenance (branche, NON déployé)

**Bibliothèque d'illustrations (Bella'Studio Éditions)**
- 17 catégories, fiches complètes, import à l'unité ou par lot, versions conservées, remplacement contrôlé et réversible.
- Un document publié n'est jamais modifié en silence. Une miniature n'est jamais agrandie.
- Tests : unitaires 23/23 ; simulateur 5/5 ; 0176 répétée sur `bellaia-test` 14/14 puis annulée.
- Migration 0176 **préparée, non appliquée** (GO spécifique requis).
- L'alphabet reste non validé. La production réaliste des images est confiée à ChatGPT (décision de la fondatrice). Rien n'est contourné côté Canva.
- Fiche : `docs/editions/direction_artistique/BIBLIOTHEQUE_ILLUSTRATIONS.md`.

**Mode maintenance et disponibilité (Bellaïa One)**
- Fermeture générale, par profil, par pôle ou par fonctionnalité. Lecture seule, accès réservé, maintenance programmée.
- Page 503 soignée (clair et sombre), page de secours statique, connexion de secours de la fondatrice.
- Guardian propose, ne ferme jamais seul.
- Défauts trouvés et corrigés avant tout déploiement : lecture des rôles, mémoire des identités, débordement iPhone, reconnexion impossible pendant une maintenance.
- Tests : unitaires 35/35 ; simulateur 43/43 ; 0177 répétée sur `bellaia-test` 10/10 puis annulée ; TypeScript 0.
- Contrôle serveur **inactif** sans `BELLAIA_DISPONIBILITE_ACTIVE=1`. Migration 0177 **préparée, non appliquée**. **Aucune activation réelle.**
- Fiche : `docs/bellaia-one/07_MAINTENANCE_DISPONIBILITE.md`.

Aucune migration. Aucun déploiement. Aucune dépense.

## 16/12/2026 (nuit) — Lot B1 DÉPLOYÉ : bibliothèque d'illustrations + Disponibilité et maintenance (maintenance INACTIVE) ; 0176 et 0177 APPLIQUÉES (GO conditionnels, conditions remplies)

**Ajustements exigés par le GO (branche, avant toute application)**
- 0176 : droits « image générée, usage commercial sous réserve des conditions applicables et des droits de tiers » (jamais libre de droits ni exclusive), avec outil, date, consigne et conditions obligatoires ; public jeunesse / tous publics / adulte, illustration adulte visible de la fondatrice seule et jamais posée dans un support jeunesse ; une fiche par nom et catégorie ; compartiment privé limité (50 Mo, formats image et PDF).
- 0177 : `disponibilite_mes_profils()` (partenaires, comptes à plusieurs rôles, rôles révoqués ignorés) ; le serveur identifie chaque compte par la base, cache indexé par empreinte SHA-256, aucun jeton journalisé.
- Panneau réel dans Compte → Administration (boutons rapides, programmation, aperçu public, conflits de version) ; bibliothèque unique ouverte depuis Fichiers, Création, Print Studio et Éditions ; message validé ; règle GS-CP 35–45 mm à 300 dpi.
- Défaut trouvé et corrigé : la session n'était pas transmise au serveur lors d'un chargement de page (la fondatrice aurait été vue comme visiteuse).

**Répétitions**
- `bellaia-test` : essai combiné 0176 + 0177 **40/40**, annulé, 0 résidu.
- Copie restaurée de la production (PostgreSQL 17, sauvegarde du 16/12 01:35 COMPLET) : 0176 et 0177 appliquées deux fois, 0 ligne changée, retours arrière 2/2, structure identique, réapplication 2/2.

**Production**
- Sauvegarde avant : `sauvegarde-2026-12-16-0146-complete` **COMPLET**.
- 0176 appliquée : empreintes des comptes, rôles, permissions et des 733 fichiers identiques ; +4 tables, +12 politiques ; compartiment `illustrations` privé ; anonyme bloqué ; test fonctionnel annulé 4/4 ; 0 résidu.
- Sauvegarde après 0176 / avant 0177 : `sauvegarde-2026-12-16-0200-complete` **COMPLET**.
- 0177 appliquée : empreintes identiques ; +2 tables, +3 politiques ; configuration ouverte (version 0) ; identification des 14 comptes : 0 incohérence (3 partenaires avec rôles d'équipe reconnus).
- Sauvegarde après 0177 : `sauvegarde-2026-12-16-0256-complete` **COMPLET** (243 tables, 14 comptes).
- Lot B1 construit sur `main` 5b8f037 (33 fichiers, aucun autre chantier) ; tsc 0 ; unitaires 50/50, 34/34, 15/15, 12/12 ; simulateur 64/64 ; non-régression 20/20, 15/15, 27/27, 21/21, 22/22.
- `main` = **3ccfad5**, `/api/version` = 3ccfad5 ; `/api/disponibilite/etat` = `{"actif":false,"force":false}` ; aucune variable de maintenance dans Vercel (68 vérifiées).
- 0 erreur d'exécution en production sur 20 min après le déploiement ; connexion de secours servie (200).
- **Maintenance non activée.** Fiche : `docs/deploiement/LOT_B1_BIBLIOTHEQUE_MAINTENANCE.md`.
