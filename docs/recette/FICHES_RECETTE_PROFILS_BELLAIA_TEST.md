# Fiches de recette par profil : bellaia-test (08/12/2026)

**Où tester.**
- Adresse : préversion de la branche de travail, https://bellaia-11-git-claude-session-sdcuy0-bella-studio-s-projects.vercel.app (icône « Bellaïa TEST »).
- Base : uniquement **bellaia-test**. Contrôlé dans Vercel : `NEXT_PUBLIC_SUPABASE_URL` de cette branche pointe vers bellaia-test ; les clés IA, les paiements et les ventes réelles y sont neutralisés.
- La production n'est jamais touchée.

**Accès.**
- Adresses fictives `test.<profil>@bellaia-test.invalid`.
- Les mots de passe se trouvent **seulement** dans l'artefact privé `comptes-bellaia-test-renouveles` (dépôt privé `bellaia-sauvegardes`, exécution 48177742216, expire le 09/12 à 22 h 34 UTC). Jamais ici, jamais dans les journaux.
- Renouvellement du 08/12 :
  - 9 comptes ;
  - contenus identiques avant et après (ouvrage : 3 œuvres, 51 chapitres, 22 repères, 6 personnages) ;
  - rôles des 8 profils existants inchangés ;
  - anciennes sessions révoquées (0 session restante).

**Méthode des contrôles serveur.**
- Requêtes exécutées dans bellaia-test sous l'identité de chaque compte (rôle `authenticated` et identifiant du compte), donc soumises aux règles d'accès RLS et aux déclencheurs.
- Chaque écriture d'essai est **annulée** : aucune donnée n'est restée.
- Ce n'est pas un test sur l'interface : les manipulations sur iPhone restent à faire. Elles sont marquées « non testé ».

## Résultats serveur communs (9 profils)

| Contrôle | Fondatrice | Assistante éditoriale | Assistante | Clientes (2) | Partenaires (2) | Hôte | Prestataire |
|---|---|---|---|---|---|---|---|
| BSH Edit : voir l'ouvrage importé | 3 œuvres, 51 chapitres | 0 | 0 | 0 | 0 | 0 | 0 |
| BSH Edit : créer une œuvre | autorisé | refusé | refusé | refusé | refusé | refusé | refusé |
| Voice Studio : créer une session (pôle Éditions) | autorisé | **autorisé** (permission `editions.voix.dicter`) | refusé | refusé | refusé | refusé | refusé |
| S'attribuer « accès complet » | autorisé (fondatrice) | refusé | refusé | refusé | refusé | refusé | refusé |
| Se nommer fondatrice | — | rôle inchangé (verrou) | rôle inchangé | rôle inchangé | rôle inchangé | rôle inchangé | rôle inchangé |
| Profils d'autres personnes visibles | 8 | 0 | 0 | 0 | 0 | 0 | 0 |
| Créer une mission | refus technique de la base de test (référence d'univers absente), pas un refus de droit | refusé (RLS) | refusé | refusé | refusé | refusé | refusé |
| Ancienne messagerie (`conversations`) | fermée à tous (droits retirés) | fermée | fermée | fermée | fermée | fermée | fermée |
| Message privé d'une cliente (messagerie actuelle) | invisible hors membres | invisible | invisible | invisible pour la 2e cliente | **invisible** | invisible | invisible |
| Commande créée par une cliente | visible | 0 | 0 | visible par son autrice seulement | 0 | 0 | 0 |
| Fiche client (CRM) | visible | 0 | 0 | 0 | 0 | 0 | 0 |

**Statut serveur : validé** pour la séparation des données entre clientes et partenaires, l'isolation de BSH Edit (contenu adulte réservé à la fondatrice), les droits éditoriaux, le verrou des rôles et le refus d'escalade de privilèges.

**À noter.**
- *Se nommer fondatrice* : la base accepte la requête sur la ligne, mais le déclencheur `verrouiller_champs_sensibles_profiles` **rétablit le rôle d'origine**. Le rôle réel relu après la tentative est inchangé pour les 9 comptes.
- *Messagerie* : la lecture repose sur l'appartenance à la conversation. Même la fondatrice ne lit pas une conversation dont elle n'est pas membre (confidentialité par conception).

## Fiche 1 — Fondatrice (`test.fondatrice@…`, rôle `fondatrice`)
- **Accessible** :
  - tout l'espace Fondatrice ;
  - Bella'Secret Home → **BSH Edit** (17 rubriques, ouvrage importé) ;
  - Bella'Studio Éditions, Voice Studio, missions, permissions.
- **Interdit** : aucune limite de rôle. Les actions sensibles (paiements réels, IA payante) sont neutralisées dans cet environnement.
- **Manipulations** :
  1. Se connecter.
  2. Accueil → Bella'Secret Home → carte « BSH Edit ».
  3. Ouvrir l'ouvrage et vérifier 51 chapitres, personnages et chronologie.
  4. Exporter en Word.
  5. Ouvrir Voice Studio.
- **Attendu** : ouvrage complet ; export .docx valide ; aucun bouton inactif.
- **Constaté** : serveur validé (3 œuvres, 51 chapitres). Interface validée en simulateur (10/10). iPhone : non testé.
- **Statut** : serveur validé · iPhone **non testé**.

## Fiche 2 — Assistante éditoriale (`test.assistante.editoriale@…`, rôle `assistante`, 9 permissions du pôle EDITIONS)
- **Accessible** :
  - Bella'Studio Éditions : dictée, rédaction, correction, brouillons, transmission pour validation ;
  - Voice Studio.
- **Interdit** :
  - BSH Edit et tous les contenus adultes ;
  - finances ;
  - autres pôles ;
  - données de clientes ;
  - ses propres permissions ;
  - illustrations et export (permissions sensibles non accordées).
- **Manipulations** :
  1. Se connecter.
  2. Ouvrir Voice Studio et créer une dictée.
  3. Vérifier que BSH Edit est absent.
  4. Tenter d'ouvrir les Finances.
- **Attendu** : la dictée est enregistrée ; BSH Edit et les Finances sont absents ou refusés.
- **Constaté** : serveur validé (session Voice Studio autorisée, BSH Edit 0, escalade refusée). iPhone : non testé.
- **Statut** : serveur validé · iPhone **non testé**.

## Fiche 3 — Assistante (`test.assistante@…`, rôle `assistante`, sans permission éditoriale)
- **Accessible** : espace professionnel commun selon les permissions accordées (aucune par défaut).
- **Interdit** : BSH Edit, Voice Studio (pas de permission), finances, CRM.
- **Manipulations** : se connecter, puis vérifier que les espaces éditoriaux sont absents.
- **Attendu** : aucun accès éditorial.
- **Constaté** : serveur validé (Voice Studio refusé, BSH Edit 0). iPhone : non testé.
- **Statut** : serveur validé · iPhone **non testé**.

## Fiches 4 et 5 — Clientes (`test.cliente@…`, `test.cliente2@…`, rôle `cliente`)
- **Accessible** : espace client, ses commandes, son compte, « Diagnostic de Bellaïa ».
- **Interdit** :
  - commandes, messages et fiches d'autres clientes ;
  - BSH Edit ;
  - espaces professionnels.
- **Manipulations** :
  1. Se connecter avec la cliente 1 et créer une demande ou une commande de test (paiement désactivé).
  2. Se connecter avec la cliente 2.
  3. Vérifier que la commande de la cliente 1 est invisible.
- **Attendu** : chaque cliente ne voit que ses propres données.
- **Constaté** : serveur validé (commande visible par son autrice et par la fondatrice uniquement ; 0 pour la 2e cliente). iPhone : non testé.
- **Statut** : serveur validé · iPhone **non testé**.

## Fiches 6 et 7 — Partenaires (`test.partenaire@…`, `test.partenaire2@…`, rôle `partenaire`)
- **Accessible** : espace partenaire (documents de son organisation).
- **Interdit** :
  - données des clientes (messages, commandes, fiches) ;
  - documents de l'autre partenaire ;
  - BSH Edit.
- **Manipulations** :
  1. Se connecter.
  2. Vérifier qu'aucune donnée de cliente n'apparaît.
  3. Comparer avec le 2e compte partenaire.
- **Attendu** : séparation complète.
- **Constaté** : serveur validé (message privé d'une cliente invisible, commandes et fiches à 0). iPhone : non testé.
- **Statut** : serveur validé · iPhone **non testé**.

## Fiche 8 — Hôte (`test.hote@…`, rôle `hote`)
- **Accessible** : espace hôte BSH (missions qui lui sont attribuées, disponibilités).
- **Interdit** : BSH Edit, CRM, finances, données des membres.
- **Manipulations** : se connecter, puis vérifier que l'espace hôte est seul visible.
- **Attendu** : aucun accès éditorial ou client.
- **Constaté** : serveur validé (BSH Edit 0, profils tiers 0). iPhone : non testé.
- **Statut** : serveur validé · iPhone **non testé**.

## Fiche 9 — Prestataire (`test.prestataire@…`, rôle `prestataire`)
- **Accessible** : missions et documents de prestataire attribués.
- **Interdit** : BSH Edit, CRM, finances, autres prestataires.
- **Manipulations** : se connecter, puis vérifier les espaces visibles.
- **Attendu** : seulement ses missions.
- **Constaté** : serveur validé (BSH Edit 0, profils tiers 0, escalade refusée). iPhone : non testé.
- **Statut** : serveur validé · iPhone **non testé**.

## Isolation production / test
- La production (`juewoennvtumkgbrbhme`) n'a **aucune** table BSH Edit : la migration 0129 n'y est pas appliquée.
- bellaia-test ne contient **aucun** compte réel (0 compte hors `@bellaia-test.invalid`).
- Le workflow refuse toute adresse de production.
- La préversion de la branche pointe vers bellaia-test, avec l'IA, les paiements et les ventes neutralisés.
- **Statut : validé.**

## Tester un profil depuis l'iPhone (procédure simple)
1. Télécharger l'artefact `comptes-bellaia-test-renouveles` : GitHub → dépôt privé `bellaia-sauvegardes` → Actions → « Environnement de test » → exécution du 08/12 22 h 34 → Artifacts. Il est disponible jusqu'au 09/12 à 22 h 34 UTC.
2. Ouvrir dans Safari l'adresse de la préversion ci-dessus. L'icône « Bellaïa TEST » peut être installée **à côté** de l'application officielle, sans la remplacer.
3. Se connecter avec un profil, suivre sa fiche et noter le résultat.
4. Se déconnecter, puis passer au profil suivant.
5. Les mots de passe peuvent être renouvelés à tout moment (`etape=renouveler_comptes`) sans toucher à l'ouvrage.
