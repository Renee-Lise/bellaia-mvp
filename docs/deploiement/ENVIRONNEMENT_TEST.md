# Environnement de test isolé « bellaia-test » (03/12/2026)

Autorisé par la fondatrice le 03/12, **sur l'offre gratuite uniquement**. Aucune donnée réelle, aucun secret de production, aucune migration ni aucun déploiement en production.

## 1. Base de test

- Projet Supabase **bellaia-test** (`ypxqpecnrxxpqqmnngkz`), région eu-central-1, offre gratuite, organisation gratuite. Il est distinct de la production (`juewoennvtumkgbrbhme`).
- Le chargement se fait par le workflow **« Environnement de test »** du dépôt privé de sauvegardes, déclenché manuellement.

| Étape | Ce qu'elle fait | Garde-fous |
|---|---|---|
| Garde-fou (toujours) | Refuse si `TEST_DB_URL` est absent, vise la production ou un autre projet | Le secret n'est jamais affiché : le diagnostic répond seulement par oui / non |
| `structure` | Dernière sauvegarde vérifiée. On garde **uniquement** la structure (tables, fonctions, déclencheurs, politiques RLS), la configuration des compartiments (sans fichier) et les règles de stockage. Le reste est effacé avant toute connexion | Refus si la structure contient une seule instruction de données (`COPY`, `INSERT`) |
| Comptes fictifs | Un compte par rôle (fondatrice, assistante, prestataire, cliente ×2, hôte, partenaire ×2), sur le domaine non distribuable `bellaia-test.invalid` | Mots de passe générés sur place, remis dans un artefact privé conservé 3 jours, jamais dans les journaux |
| `vague2` | Applique 0134, 0133 et 0138 (commit public donné) | Base de test uniquement |
| Contrôle | Tables, tables sans RLS, politiques, vues, fonctions, déclencheurs, compartiments, comptes hors test (doit être 0) | Lecture seule |

## 2. Préversion Vercel (branche `claude/session-sdcuy0`)

21 variables **propres à cette branche** (cible « preview » limitée à la branche). Les enregistrements de production ne sont **pas modifiés**.

| Domaine | Valeur dans la préversion |
|---|---|
| Base | URL et clé publique de bellaia-test |
| Clé de service | Neutralisée (valeur factice). La fondatrice peut y placer la clé de service de bellaia-test ; d'ici là, les fonctions serveur échouent sans jamais toucher la production |
| Paiements | SumUp et PayPal désactivés, identifiants factices, adresse d'API `*.invalid` ; boutique et vente réelle fermées ; Stripe inactif |
| IA | Clés Anthropic et OpenAI neutralisées (aucune consommation) |
| Notifications | Clé privée VAPID neutralisée (aucun envoi réel) |
| E-mails | Aucun service d'envoi n'est configuré dans l'application. Les comptes de test sont créés directement, sans e-mail, sur un domaine non distribuable |

Le bandeau permanent de la préversion indique « base de test isolée » quand l'URL n'est pas celle de la production. Il affiche un avertissement rouge dans le cas contraire.

**Fait le 03/12 au soir (autorisé)** : la cible preview est retirée des variables de production, **toutes** les préversions utilisent bellaia-test par défaut, et Vercel Authentication protège toutes les préversions. Détail : `docs/securite/ENVIRONNEMENTS_VERCEL.md`. Constat antérieur : les **autres branches** de préversion héritent encore des enregistrements partagés « production + preview », dont la clé de service et les identifiants de paiement de production. Il faut retirer la cible « preview » de ces enregistrements. La valeur de production n'est pas touchée, mais l'opération porte sur des enregistrements de production : elle demande donc votre accord explicite. Les anciennes préversions déjà construites restent reliées à la production.

## 3. État au 03/12 (soir)

| Point | État |
|---|---|
| Garde-fou de cible | **Vérifié** : la connexion vise bellaia-test, pas la production |
| Connexion | **Bloquée** : authentification refusée. Le diagnostic sans affichage montre que le mot de passe du secret `TEST_DB_URL` est entouré de crochets `[ ]`, reste du gabarit Supabase `[YOUR-PASSWORD]` |
| Structure, comptes fictifs, vague 2, contrôles | Prêts, en attente de la correction du secret |
| Préversion Vercel | **Vérifiée** : la préversion `915a621` (protégée par l'authentification Vercel) affiche, au rendu serveur, « Préversion · commit 915a621 · branche claude/session-sdcuy0 — base de test isolée ». Lien stable de la branche : `bellaia-11-git-claude-session-sdcuy0-bella-studio-s-projects.vercel.app`. Elle reste vide tant que la structure n'est pas chargée |

**Action fondatrice (1 minute)** : dans le dépôt privé, ouvrez Settings → Secrets and variables → Actions → `TEST_DB_URL` → Update. Enregistrez l'adresse **sans les crochets** autour du mot de passe. Si le mot de passe de la base de test est inconnu, réinitialisez-le d'abord dans Supabase → bellaia-test → Database → Settings. Le workflow passe ensuite tout seul en mode session (port 5432).

## 4. Mise à jour du 04/12/2026 (secret actualisé)

| Contrôle (aucune valeur affichée) | Résultat |
|---|---|
| Format du secret | Valide : pooler, utilisateur `postgres.ypxqpecnrxxpqqmnngkz`, base `postgres`. Mot de passe **entièrement entouré de crochets** |
| Authentification avec le secret tel quel | **NON** (mot de passe refusé) |
| Authentification sans les crochets | **NON** |
| Accès Supabase de cette session à bellaia-test | Oui, en lecture : base **vide** (0 table, 0 compte, PostgreSQL 17.12) |
| Jeton `SUPABASE_ACCESS_TOKEN` du dépôt privé sur bellaia-test | **Refusé (403, privilèges insuffisants)** : arrêt, aucun contournement |
| Répliques de structure (25/11) comparées à la production actuelle (lecture seule) | Tables (203) et fonctions (94) identiques nom pour nom ; politiques en même nombre (373) |

**Conclusion** : le mot de passe enregistré ne correspond pas à celui de la base bellaia-test. Le secret actualisé a bien été testé avant de conclure. Une **réinitialisation du mot de passe de bellaia-test** est maintenant nécessaire.

**Action fondatrice (3 minutes)** :
1. Supabase, projet **bellaia-test**, Database, Settings, **Reset database password**. Copier le nouveau mot de passe.
2. Connect, **Session pooler**. Copier l'adresse en remplaçant `[YOUR-PASSWORD]` par le mot de passe, **sans les crochets**.
3. Dépôt privé `bellaia-sauvegardes`, Settings, Secrets, `TEST_DB_URL`, Update, coller.

## 5. Nouveau contrôle du 04/12/2026, 00 h UTC (secret mis à jour par la fondatrice)

Le diagnostic est **postérieur** à la dernière mise à jour du secret. Le secret a bien changé : les crochets du gabarit ont disparu.

| Contrôle (aucune valeur affichée) | Résultat |
|---|---|
| Format, hôte, port, base, utilisateur `postgres.<projet>` | Valides |
| Crochets, gabarit, caractères à encoder, séquences `%XX` | Aucun |
| **Catégorie d'erreur** (mode session et mode transaction) | **Mot de passe refusé par le serveur.** Ce n'est ni le réseau, ni le DNS, ni TLS, ni un blocage du pooler |

**Conclusion** : le mot de passe enregistré n'est pas celui de la base bellaia-test. Causes probables :
- un autre mot de passe ou une clé a été collé à la place du mot de passe de la **base** ;
- la réinitialisation a été faite sur un autre projet ;
- une nouvelle réinitialisation a eu lieu après la copie.

Les étapes 1 à 10 sont prêtes et s'enchaîneront dès que la connexion passera.

**Action fondatrice** : Supabase, projet **bellaia-test**, Database, Settings, **Reset database password**. Coller ce mot de passe aussitôt dans l'adresse « Session pooler », sans crochets. Puis Update du secret `TEST_DB_URL`.

## 6. Chargement réussi (04/12/2026, nuit)

| Étape | Résultat (base de test uniquement) |
|---|---|
| Connexion | Réussie en mode session et transaction (format, encodage et projet cible vérifiés) |
| Structure | 203 tables, 0 sans RLS, 333 politiques, 20 vues, 94 fonctions, 43 déclencheurs ; aucune donnée |
| Comptes fictifs | 8 comptes `@bellaia-test.invalid`, un par rôle ; 0 compte réel. Le verrou de rôle des profils a bloqué l'attribution automatique, ce qui prouve qu'il fonctionne : attribution faite dans une transaction de test, puis workflow corrigé |
| Compartiments | 8 compartiments (configuration seule), 0 fichier |
| Vague 2 (0134, 0133, 0138) | Appliquée sans erreur |
| 0158 Voice Studio | Appliquée deux fois (idempotente) ; scénarios **39/39** sur la structure complète (transaction annulée) |
| Services réels | Aucun : clés de paiement, d'IA et de notification neutralisées en préversion ; aucun service d'e-mail |


## 7. Audit fonctionnel par rôle sur bellaia-test (04/12/2026, 03 h UTC)

Diagnostic avec le secret actualisé : connexion réussie (session et transaction). Base intacte depuis le chargement : 204 tables, 341 politiques, 0158 présente, 8 comptes fictifs, 0 compte réel.

Méthode : données fictives créées dans une transaction **annulée** (vérifié ensuite : 0 ligne restante). Chaque compte est simulé avec sa propre session (`authenticated` + identifiant).

| Contrôle | fondatrice | assistante | cliente ×2, hôte, prestataire, partenaire ×2 |
|---|---|---|---|
| Profils visibles (sur 8) | 8 | 1 (le sien) | 1 (le sien) |
| Missions (2 fictives, non attribuées) | 2 | 0 | 0 |
| Permissions | toutes | la sienne seulement | 0 |
| Sessions vocales (0158) | toutes | la sienne | 0 |
| Actions Core, documents internes, consommation IA | visibles | 0 | 0 |
| S'octroyer une permission | autorisé (fondatrice) | **refusé** | **refusé** |
| Se donner le rôle fondatrice | — | **sans effet** (verrou : rôle inchangé) | **sans effet** |
| Écrire dans la consommation IA | refusé (réservé au serveur) | refusé | refusé |

Note de méthode : un premier passage affichait « accepté » pour le changement de rôle. Le verrou remet l'ancien rôle sans lever d'erreur : la ligne « modifiée » ne change rien. Un second passage, qui relit le rôle après la tentative, confirme le verrou pour les 7 comptes.
