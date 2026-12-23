# Checkpoint du 21/12/2026 : voix (O2, O3) et lot commerce C1

## Fait
- **O2** déployé : `main` 9cb3b9b, version servie vérifiée, 0 erreur.
- **O3** (branche) : `syntheseVocale.ts` (`normaliserOral`, `PRONONCIATIONS`), nouveau `syncIdentite.ts`, filtre dans `memoire.ts`, réglages (sauvegarde après chargement, état de synchronisation), route des raccourcis normalisée.
- **0143 v2** : essai bellaia-test 8/8 (annulé).
- **Fiche C1** : `docs/deploiement/LOT_C1_COMMERCE.md`.
- Registre à jour (O2 livré, O3 prêt).

## Tests
- Unitaires : voix 36/36, pilotage 35/35, mémoire 14/14, conversation 42/42, intentions 46/46, raccourcis 29/29.
- Simulateur (build de la branche) : voix 13/13, réglages 15/15, Bellaïa Voice 21/21, conversation 11/11, brief 14/14.
- TypeScript : 0 erreur.

## Blocages
- **Academy** : le pack v11 cité dans la mission n'a pas été transmis (le dernier reçu est la v10).
- Les PDF des semaines DSA ne sont pas tous fournis.
- **0149** dépend du lot Q1 (0136, 0147).

## Prochaine action
- GO code O3 à demander, regroupé avec le prochain lot.
- Essais fonctionnels bellaia-test de 0140 et 0139.
- Puis Bellaïa One phase 2 (recette comparative) et import de l'Academy (dernier pack disponible).

## Reprise du 21/12 après-midi (GO du 21/12)
- **O3 livré** : main 884e7fb (lecture naturelle, synchronisation de la voix avec le compte, conservation de l'original d'un PDF de facture). Lot isolé : unitaires (voix 36/36, factures 20/20, pilotage 35/35, voix 113/113, conversation 42/42, raccourcis 29/29), tsc 0, build, simulateur (voix 13/13, réglages 15/15, t_voix 21/21, conversation 11/11, brief 14/14, factures 22/22). /api/version = 884e7fb.
- **0172 appliquée en production** (sauvegarde avant 2026-12-21-1348 COMPLET 244/244). Empreintes profils / rôles / permissions identiques avant et après. 5 tables sous RLS, verrou 0178 posé, compartiment privé.
  - Import privé (workflow « Production — cahier GS-CP », dépôt privé) : 117 fiches, 200 exercices, 200 corrigés, tout en brouillon ; corrigés f/f ; 0 progression.
  - Sauvegarde après : 2026-12-21-1444 COMPLET 249/249.
  - **PDF non déposés** : secret SUPABASE_SERVICE_KEY absent du dépôt privé. L'étape est rejouable sans doublon.
- Verrou 0178 ajouté à 0172, 0136 et 0145 (retours arrière compris).
  - Répétitions sur copie de production : 0172 identique après retour arrière ; 0136→0145→0147→0149 : 4/4, retours 4/4, réapplication 4/4.
- **C1** : essai annulé bellaia-test 0140+0139 : 11/11 (supabase/tests/0140_0139_essai_bellaia_test.sql).
  - **0140 : application lancée, mais la validation du serveur Supabase a expiré. ÉTAT À VÉRIFIER** (to_regclass('public.notifications'), mapping verrou) avant toute suite.
  - Ensuite : sauvegarde → 0131 → sauvegarde → 0139 → sauvegarde.
- 0143 v2 suspendue (catalogue Food inchangé).
- Academy : pack V11 (134 fichiers, 0 doublon, 80/80) et sprint (20/20) vérifiés. Voir docs/academy/IMPORT_V11_SPRINT_2026-12-21.md. Sources privées hors dépôt.

## P0 du 21/12 soir : « Bellaïa ne répond pas quand je lui parle sur l'iPhone »
- Audit de la chaîne : micro → reconnaissance → transcription → interprétation → réponse → synthèse.
- **Cause principale** (reproduite sur 884e7fb) : Safari iOS ne renvoie que des résultats PROVISOIRES. Or `finPhrase` ne retenait que les résultats « définitifs », donc la phrase était jetée sans message. Test `tests/iphone/t_voix_ios.js` : 0 réponse sur 884e7fb.
- **Causes aggravantes** :
  - la synthèse iOS est refusée (« not-allowed ») hors geste, et l'échec était silencieux ;
  - le micro était capté en parallèle par les ondes (getUserMedia), ce qui coupe la reconnaissance sur iPhone.
- **Correctif** (sans reconstruire Voice, identité vocale inchangée, sans coût) :
  - la dernière transcription provisoire est retenue ;
  - `SyntheseVocale.deverrouiller()` est appelée au toucher (micro, sphère, envoi) ;
  - pas de getUserMedia sur iPhone ;
  - erreurs de lecture explicites ;
  - états « À l'écoute / Compréhension / Réflexion / Réponse / Erreur ».
- **Tests** :
  - t_voix_ios 12/12 : phrases successives, interruption puis reprise, micro refusé, saisie écrite ;
  - non-régression : voix 21/21, conversation 11/11, identité 13/13, réglages 15/15, brief 14/14, fiche 14/14, Voice Studio 137/137 ;
  - unitaires : 36/36, 113/113, 42/42, 46/46, 29/29 ; tsc 0 ; build OK.
- Lot isolé prêt : branche locale `lot-p0-voix` (a5f6fd7), sur origin/main 884e7fb. **Passage en production refusé faute de GO explicite**, puis recette sur l'iPhone physique.
- **0140 vérifiée en lecture seule : NON appliquée** (0 table, absente de l'historique ; état identique à la sauvegarde 1444). Nouvelle sauvegarde avant 0140 : run 50852610074.
- Workflow GS-CP : mode `pdf_seul` ajouté (aucune écriture en base). Secret SUPABASE_SERVICE_KEY : présence non vérifiable par l'API (proxy).
- Validation Academy : PDF des 10 missions Mo Ti-Péyi, catalogue BV et 2 visuels transmis à la fondatrice.

## C1a appliqué en production (21/12 soir)
- Chaîne exécutée : sauvegarde 1707 COMPLET → **0140** → contrôles → 1917 COMPLET → **0131** → contrôles → 2045 COMPLET → **0139** → contrôles → 2054 COMPLET (255/255, auth 26/26).
- 0140 : notifications, webhook_logs, pre_comptabilite. RLS, règles réservées à l'équipe, anon refusé, verrou posé.
- 0131 : agenda_disponibilites et agenda_indisponibilites. Chaque personne gère les siennes, la fondatrice voit tout, verrou posé.
- 0139 : bellaia_demandes. Dépôt de ses propres demandes, lecture par soi ou par l'équipe, traitement par l'équipe ; contrôle et notification ; verrou posé.
- Empreintes profils / rôles / permissions identiques à chaque étape. Interrupteur de maintenance désactivé.
- GS-CP, mode pdf_seul (run 50897138098) : **le secret SUPABASE_SERVICE_KEY est toujours absent**. Aucune écriture ; 117 fiches en brouillon ; corrigés f/f.
- Reste : GO de mise en production du lot P0-VOIX (fiche docs/deploiement/LOT_P0_VOIX_IPHONE.md), secret GS-CP, lot E1, Bellaïa One phase 2, espace Academy.
- **Lot P0-VOIX en production** (accord de la fondatrice) : main a5f6fd7. /api/version = a5f6fd7, 0 erreur d'exécution sur 1 h. Retour arrière : 884e7fb. **Recette sur l'iPhone physique à faire** (Safari, puis application installée). Le P0 n'est pas clos avant cette recette.

## Suite du 21/12 (après la recette iPhone 4/8)
- Lot **P0-VOIX-2** prêt (2d959e0, local `lot-p0-voix2`) : transcription complète, relances contextuelles, questions libres d'agenda, interruption sans double écoute, diagnostic Safari. Simulateur 17/17 + non-régressions. **GO requis.** P0 maintenu ouvert.
- Lot **E1** prêt (44f7d76, local `lot-e1`) : écrans du cahier GS-CP. t_gscp 22/22, signature 23/23. **GO requis.** Fiche : docs/deploiement/LOT_E1_GSCP.md.
- Anomalie antérieure relevée : t_atelier_pedagogique, 5 échecs aussi sur la production a5f6fd7 (données simulées de collection). À traiter à part.
- Bellaïa One phase 2 et espace Academy : non commencés dans ce tour (priorité donnée au P0 et à E1).

## 22/12 : déploiements et suite
- **P0-VOIX-2 en production** : main 2d959e0, version servie et 0 erreur vérifiées. P0 ouvert jusqu'à la recette des 8 critères sur l'iPhone.
- **E1 en production**, lot distinct : main 9cb4a79 (posé sur 2d959e0, revalidé : gscp 22/22, signature 23/23, voix iOS 17/17, voix 21/21, conversation 11/11), 0 erreur.
  - Contrôle en production : 117 fiches, 0 hors brouillon ; collection en brouillon ; compartiment privé ; corrigés f/f.
- **Atelier pédagogique** : les « 5 anomalies » venaient d'un lancement sans `MOCK_ATELIER=1`, la base simulée attendue par le test.
  - Une vraie anomalie restait : la lecture vocale d'une consigne échouait en silence depuis la voix unique. Elle est maintenant expliquée.
  - Test 59/59. Lot prêt c5fd380 (local `lot-atelier`), **non déployé**.
- **Bellaïa One phase 2** (branche) :
  - 9 espaces (Business, Life, Academy, Finance, Projects, Drive, Voice, Memory, Automations) posés sur les écrans existants ;
  - Academy signalé « à créer » ; Memory = panneau Mémoire de Voice ;
  - écrans hors espaces : les pôles, accessibles par « Mes pôles » ;
  - tests : unitaires 29/29, simulateurs 88/88 (iPhone 13 sombre/clair, Pixel 7 hors ligne, 320 px).
- Sprint Academy réimporté par la fondatrice : identique octet pour octet (e0417e27…), donc pas de doublon.
- **Academy fonctionnelle** : demande une migration (programmes, leçons, preuves en brouillon, quiz sans réponses avant soumission). À préparer, puis GO.

## 22/12 (suite) : atelier, GS-CP, Academy, One
- **Atelier pédagogique en production** : main c5fd380, version servie vérifiée, 0 erreur.
- **GS-CP, incohérence « 117 publiées »**
  - Cause : la vue par défaut était « Famille », même pour la fondatrice. Les brouillons y apparaissaient sans statut.
  - Confidentialité vérifiée en production :
    - anonyme refusé (API en 401, privilèges de table refusés) ;
    - compte cliente : 0 fiche, 0 exercice, 0 collection, 0 fichier ;
    - corrigés f/f ; compartiment privé avec une seule règle, réservée à la fondatrice ; 0 fiche publiée.
  - Correctif d'affichage (vue Atelier par défaut, Famille/Enfant limitées aux fiches publiées, aperçu signalé) : t_gscp 26/26. Lot local `lot-gscp-vues` (4c7892f), **déploiement refusé sans accord explicite**.
- **Migration 0179 Academy** (préparée, non appliquée) : 11 tables, compartiment privé, réponses des quiz côté serveur seul, tentatives jamais modifiées, validation réservée à la fondatrice, verrou de maintenance.
  - Essai bellaia-test 16/16 (annulé).
  - Copie de production : application x2, retour arrière avec structure identique, réapplication.
- **Academy (branche)** :
  - règles (t_academy 13/13) ;
  - écran AcademyEspace (simulateur 14/14 : tables absentes ou présentes) ;
  - page `academy` ;
  - espace One Academy à l'état « partiel ».
- **Bellaïa One** : 29/29 unitaires, 88/88 simulateurs.

## 22/12 : GO EXPLICITE (6 points)
1. **GS-CP, correctif d'affichage** : main 4c7892f, version servie vérifiée, 0 erreur. Aucune fiche publiée.
2. **0179 Academy appliquée en production** (version v2, espace confidentiel)
   - Essais : bellaia-test 14/14 ; copie de production identique au retour arrière.
   - Sauvegardes COMPLET : avant 0524 (255/255), après 1041 (266/266).
   - Contrôles conformes ; empreintes profils, rôles et permissions inchangées.
3. **Code Academy en production** : main 1b689a7, version servie, 0 erreur.
   - Non-régression : t_academy 21/21, t_signature 23/23, t_gscp 26/26.
   - Vague V11 n° 1 : 4 programmes et 9 leçons Mini-DSA (métadonnées, sans doublon). 0 quiz, 0 évaluation.
4. **One phase 2** : lot ONE-P2 prêt, non déployé (3d43d23, correctif `docs/deploiement/lots/LOT_ONE_P2.patch`, fiche `LOT_ONE_P2.md`).
   - Page fondatrice « one » ; accueil actuel inchangé.
   - Tests : t_one_page 6/6, One 29/29.
5. **Planning personnalisable**
   - Sabbat du samedi verrouillé ; jours libres, obligations hebdomadaires, dates indisponibles. Réglages enregistrés sur l'appareil.
   - Aucune séance ajoutée sans un geste d'accord, séance par séance.
6. **Espace confidentiel**
   - Formations, évaluations, planning, actions et tentatives réservés à la fondatrice : règles d'accès en base, page dans l'espace fondatrice seulement.
- **Prochaine action** : GO du lot ONE-P2 ; recette iPhone Academy ; vague V11 n° 2 (27 quiz, réponses côté serveur). P0-VOIX reste ouvert (4/8).

## 22/12 : GO EXPLICITE (One P2, Academy vague 2)

**Fait**
- **One P2 déployé.** main 3d43d23 servi, 0 erreur d'exécution. L'accueil actuel est conservé pendant l'essai.
- **Academy vague 2, données en production** (import idempotent, sans doublon) :
  - 27 questions du Mini-DSA BV, avec choix seulement ; 27 corrigés lisibles par le serveur seul ;
  - 3 compétences (modules) et 9 liens leçon → compétence ;
  - Digital School : 4 leçons S1 à S4, distinctes du Mini-DSA ; S4 bloquée faute de support ; aucun quiz inventé.
- **Seuils.** 21/27 et 15/20 correspondent aux supports. La grille pratique compte 6 + 6 + 6 + 2 = 20 points ; la revue de la fondatrice est requise.
- **Code, lot A2-ACAD 6de01fc** (à partir de main, sans migration) :
  - route `/api/academy/quiz` : correction côté serveur, chaque tentative est ajoutée sans jamais être réécrite ;
  - interface : nouvelle tentative, seuils personnalisables, compétences acquises ;
  - livrables et synchronisation des préférences : actifs après 0180, sinon un message honnête s'affiche.
- **0180 préparée.** Retour arrière écrit, essai v1 13/13. L'import privé est prêt hors dépôt.

**Tests**
- tsc 0 ; unitaires Academy 26/26 ; pilotage 35/35.
- Simulateur : Academy 32/32, signature 23/23, GS-CP 26/26, One 6/6 et 88/88.

**Blocages**
- Dépôt du lot A2-ACAD sur main : en attente d'approbation.
- Essai 0180 v2 : la demande d'approbation Supabase est restée sans réponse.
- 0180 : GO explicite requis, après une sauvegarde COMPLET.

**Prochaine action**
1. Déposer 6de01fc et vérifier la version servie.
2. Relancer l'essai 0180 v2 (`supabase/tests/0180_essai_bellaia_test.sql`).
3. Après GO : sauvegarde, application de 0180, puis import privé.

## 22/12 : GO EXPLICITE (A2-ACAD, 0180, import privé)
- A2-ACAD déployé : main 3d43d23 → 6de01fc, version servie, route quiz présente (POST seul), 0 erreur.
- 0180 : bellaia-test 12/12 (2 passages, retour arrière, réapplication) ; copie restaurée (sauvegarde 16:28) : application ×2, retour arrière, structure identique, réapplication 1/1 ; sauvegarde AVANT COMPLET (266/266) ; appliquée ; contrôles 15/15 ; sauvegarde APRÈS COMPLET (272/272, auth 26/26).
- Import privé : 9 contenus, 9 exercices, 9 corrigés (serveur seul), 4 critères = 20 pts ; Mini-DSA seul ; Digital School inchangée (4 leçons, S4 non inventé). Archive : Drive privé, dossier « Bellaïa Academy — imports privés » (empreinte 906ea824…). Rien dans le dépôt.
- Parcours vérifié en production (session fondatrice, annulé) : contenus, exercices, quiz 27, corrigés illisibles, livrable et préférences écrits.
- Lot A3-ACAD 72d093f (cours, exercice avec corrigé serveur après réponse, livrable, grille synchronisée) : unitaires 30/30, simulateur 68/68, non-régression OK. NON déployé : GO du code attendu.
- Répétition : commits temporaires 463518b puis ac5ef09 (ordre complet rétabli).
- Prochaine action : GO A3-ACAD → push /home/user/lot-acad (72d093f) sur main, vérifier la version ; recette iPhone physique.

## 22/12 (soir) : GO A3-ACAD + voix dans les formations
- A3-ACAD déployé : main 6de01fc → 72d093f ; /api/version = 72d093f ; /api/academy/exercice présent (405 en GET) ; 0 erreur d'exécution.
- Parcours de production contrôlé en transaction annulée (session fondatrice) : contenus 9, exercices 9, critères 4, quiz 27 ; réponses de quiz et corrigés illisibles du navigateur ; tentative écrite par le navigateur REFUSÉE (seul le serveur enregistre une tentative corrigée) ; tentatives serveur 1 juste / 1 fausse ; évaluation, livrable (avec preuve), action professionnelle, seuils 21/27 et 15/20 synchronisés.
- V-ACAD (étape 1 de Bellaïa Voice dans Academy) : lot 827aef1 (worktree /home/user/lot-acad), sur main 72d093f. Règles scriptLecon / scriptRevision / scriptExercice ; boutons « Écouter la leçon », « Écouter la consigne / le corrigé », « Réviser à voix haute » ; service vocal unique direBellaia + deverrouillerBellaia (iPhone). Le corrigé n'est jamais lu avant la réponse ; la révision ne lit que les questions manquées, après correction.
  Tests : unitaires 33/33 ; simulateur 72/72 ; voix 113/113, 29/29, 26/26, 36/36, 20/20, 13/13, 17/17 ; signature 23/23 ; One 6/6 ; tsc 0. NON déployé (GO requis).
- Prochaine action : GO V-ACAD (`git push origin 827aef1:refs/heads/main` depuis lot-acad après contrôle d'ascendance) ; étape 2 voix : accompagnement interactif ; puis parcours commerciaux, Bellaïa Life, intelligence centrale.

## 22/12 (nuit) : GO V-ACAD + accompagnement interactif
- V-ACAD déployé : main 72d093f → 827aef1 ; /api/version = 827aef1 ; 0 erreur.
- I-ACAD (lot 3393f7b, worktree lot-acad, sur main 827aef1) : questions orales (lecture, écoute, reponseOrale lettre/rang/texte, correction serveur enregistrée) ; révision ciblée (questionsARevoir ; /api/academy/quiz `partiel: true` corrige sans enregistrer : score officiel inchangé) ; suiviAcquis + phraseSuivi (« Où en suis-je ? ») ; tuteur contexteTuteur → /api/chat existante (ia.utiliser, 200 appels/jour, budget 20 €/mois déjà en place) ; explicationSecours si quota/réseau ; aucun corrigé d'exercice envoyé.
  Tests : unitaires 39/39 ; simulateur 82/82 (scénario E : oral, révision, suivi, tuteur, secours) ; voix 113/113, 29/29, 36/36 ; tsc 0. NON déployé.
- Prochaine action : GO I-ACAD ; puis priorité 1 parcours commerciaux et paiements, 2 Bellaïa Life, 3 intelligence centrale, 4 productions Bella'Studio.

## 22/12 (nuit, suite) : GO I-ACAD avec IA désactivée par défaut
- Déployé : main 827aef1 → fc10f60 (3393f7b + correctif restrictif fc10f60). IA du tuteur désactivée par défaut (`prefs.ia_tuteur`, appareil + compte) ; consommation du mois et budget restant lus dans ia_limites / ia_consommation ; etatIA bloque si désactivée, budget illisible, 0 €, suspendu ou épuisé ; le serveur bloque aussi (ia_reserver : dépense + coût max > plafond ⇒ refus) ; écran existant « Coûts IA » intégré (plafond modifiable dès 0 €, suspension, historique). Aucun nouvel abonnement.
- Tests : unitaires 42/42 ; simulateur 87/87 (F : désactivée par défaut sans appel, activation synchronisée, budget épuisé sans appel, réglages intégrés) ; tsc 0.
- Suivant : priorité 1 commerce, réservations, paiements (registre : test de bout en bout de la commande Food sur bellaia-test ; parcours de paiement de test isolé ; 0140/0149/0143 au lot C1 ; application SumUp à enregistrer par la fondatrice ; réponse fiscale attendue).

## 22-23/12 : mission maître (budget IA, commerce, migrations, Life)
- Budget IA : risque des réservations corrigé côté code (majorant réel des jetons, refus si plafond introuvable ; 5ee414a sur main). Correctif base **0181** PRIVÉ (Drive privé « Bellaïa — Archives privées »), testé 28/28 en base jetable : 40 appels simultanés à plafond 1,00 € → 14 acceptés, total 0,98 €, jamais dépassé ; retour arrière identique. **Non appliqué : autorisation requise.** IA payante toujours désactivée.
- Migrations (lecture seule prod) : 0131, 0139, 0140 appliquées (non rejouées) ; 0143 suspendue (catalogue Food préservé) ; 0149 absente, dépend de 0136 → 0145 → 0147 → 0149 (aucune appliquée en prod).
- Commerce Food de bout en bout en base sur bellaia-test (données fictives, annulé) : produit → offre → commande FOOD-2026-000001 (idempotence) → paiement mode test sans encaissement → PAYEE → facture FAC-2026-0001 (verrou après validation, autre compte refusé) → suivi par référence. Test des routes bloqué : clé service de bellaia-test non demandable (règle secrets).
- Bellaïa Life : `src/modules/life/` (règles, stockage compte/appareil/hors ligne daté, écran) ; One espace Life ; navigation fondatrice. Unitaires 26/26, simulateur iPhone 13 19/19. 0182 (table privée `life_elements`) testée 17/17 en base jetable, NON appliquée : en attendant, données sur l'appareil seulement (affiché).
- Déployé : main fc10f60 → 866660a (5ee414a budget IA + Life), non-régression Academy 87/87, One 6/6 + 29/29, voix 169/169, pilotage 35/35, tsc 0.
- Fichiers : src/lib/iaUsage.ts, routes IA (chat, ia/chat, bsh/generer-cartes, food photo/menu), src/modules/life/*, one.ts, navigation.ts, BellaiaApp.tsx, tests/unit/t_life.js, t_budget_ia.js, tests/iphone/t_life.js, supabase/migrations/0182*, supabase/tests/0182_life/.
- Suivant : intelligence centrale (mémoire transversale bellaia_memoire reliée à Life/Academy/commerce, actions avec confirmation), puis productions Bella'Studio. P0-VOIX ouvert.

## 23/12 : GO explicite (0181, 0182, Life, intelligence centrale)
- **0181 appliquée** après répétition sur copie restaurée (run 51209764474, ordre privé via le dépôt privé, branche `claude/session-sdcuy0` de `bellaia-sauvegardes`) ; sauvegardes COMPLET avant (0042) et après (0140). Faille fermée et vérifiée en production (contrôles annulés). IA payante **suspendue côté serveur** (`ia_limites.suspendu = true` ; avant : false ×3) ; aucune consommation sur 60 jours.
- **0182 appliquée** ; isolation vérifiée en production (fondatrice seule ; autre compte 0 ligne ; anonyme refusé ; propriétaire non modifiable). Sauvegarde après : `sauvegarde-2026-12-23-1256-complete` (COMPLET, 273/273).
- **Intelligence centrale ↔ Life** en production (62e2305, version servie vérifiée) : « ajoute … à la liste de courses », « note une démarche … avant le 10 mars », « ma journée perso » ; écriture seulement après « oui », revérifiée à l'exécution (doublon, hors ligne, validation). Tests : unitaires 19/19, simulateur 12/12, non-régression voix/One/Life OK.
- Saisies locales conservées : le bouton « Les transférer sur mon compte » (Life) copie sans doublon puis efface la copie locale seulement après succès. À faire sur chaque appareil (recette iPhone).
- Secret GS-CP : `SUPABASE_SERVICE_KEY`, dépôt GitHub **privé** `Renee-Lise/bellaia-sauvegardes` → Settings › Secrets and variables › Actions (lu par `production_gscp.yml`). Pas Vercel.
- Note : `tests/iphone/t_voix.js` dépend d'un dossier temporaire d'une ancienne session (échec d'environnement, pas de régression).
- NEXT : parcours commerciaux sur données de test (#158), productions en attente, bilan unique.
- **Parcours commerciaux (build de production 62e2305, simulateur iPhone 13, données fictives, aucun paiement réel)** : Boutique 26/26 ; panier BSH 24 contrôles OK jusqu'au paiement (carte en ligne fermée en production tant que SumUp/0149 attend) ; Food 17/17 + pilotage 24/24 ; Vil'Dor 34/34, 52/52, 40/40 ; moyens de paiement 64/64 ; Odyssée accord parental 9/9 (test adapté à l'accueil cliente « Autres univers » ; mineur : tuile verrouillée « Réservé aux majeurs »). Caisse : masquée en production par décision (réponse fiscale attendue), non rejouée sur ce build. `t_bsh_club` exige `next dev` (non commerce).
- Remarque : `t_panier_bsh` modifie la base simulée ; redémarrer `mockapp.js` (MOCK_PANIER_BSH=1) avant chaque passage.

## 23/12 après-midi : intelligence centrale 6 domaines, 0158, éditions
- **Intelligence centrale** : `src/modules/assistant/domainesIntentions.ts` (Academy, Finance, Business, Projets, Fichiers/Import Studio, Automatisations/Guardian). Lecture seule avec les droits de la personne connectée (RLS), utilisée seulement si le moteur existant ne reconnaît pas la demande (« Factures impayées », brief restent prioritaires). Panne : « indisponible », jamais « 0 ». Budget perso → Life, jamais la finance pro. Unitaires 25/25, simulateur `t_voix_domaines` 10/10.
- **Test vocal réparé** : `t_voix.js` n'exige plus la copie privée des jeux (jeu fictif intégré, `JEUX=<dossier>` facultatif) : 21/21.
- **Lot déployé sur main 1f30e67** (code seul, GO général) : domaines + Mo Ti-Péyi série 3 (04d0b82) + tests. Retour arrière : 62e2305. Version servie vérifiée : 1f30e67 (/api/version, accueil 200).
- **0158 Voice Studio** : fiche `docs/deploiement/MIGRATION_0158_FICHE.md` ; prérequis prod OK ; répétition copie restaurée 51341065816 (application ×2, 0 ligne modifiée, retour arrière 0 différence, réapplication 1/1) ; scénarios de sécurité sur copie restaurée 39/39 (run 51346347352). **Non appliquée : GO fondatrice requis.**
- **Police cursive** : Playwrite FR Trad (TypeTogether), SIL OFL 1.1 vérifiée sur le dépôt officiel Google Fonts (usage commercial et incorporation PDF permis ; ne pas vendre la police seule).
- **« 960 »** : objectif de 960 cartes (8 familles × 120), 22 créées ; pas 960 Mo. Registre corrigé.
- **Illustrations** : inventaire `docs/editions/direction_artistique/INVENTAIRE_ILLUSTRATIONS_MANQUANTES.md` (20 sujets alphabet + agouti + crique, consignes). 6 pilotes récupérés en 1080 px (91 mm à 300 dpi, suffisant pour le cadre 35–45 mm), archivés dans le dépôt privé `illustrations/pilotes_alphabet/` avec empreintes. Export 2496 px refusé par Canva (non forcé).
- **Prochaine action** : après validation des pilotes par la fondatrice, générer les 20 sujets (Canva, quota inclus).
- **Éditions (audit du 23/12)** : Ti-Code Péyi servi en production (vérifié, 5 niveaux) ; BSH Secret Games : suite `tests/unit/t_bsh_tirages.js` 16/16 (refus, filtres, catégories, tours, répartition), anomalie : tours en double possibles en cas de tirages simultanés (contrainte d'unicité = migration, GO requis). GS-CP, coloriage et illustrations attendent la validation des pilotes ; Odyssée et Print Studio attendent la recette sur iPhone.
