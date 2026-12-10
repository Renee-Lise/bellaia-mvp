# Bellaïa Guardian — sauvegardes, sécurité et continuité (10/12/2026)

État : **développé et testé** (tests unitaires, base jetable, exécutions réelles du dépôt privé). L'écran et les réponses vocales sont en **préversion** sur la branche `claude/session-sdcuy0`. Ils ne sont **pas en production**.

## 1. Vérification indépendante et preuves

| Exécution | Date (UTC) | Verdict | Remarque |
|---|---|---|---|
| 48544124905 | 10/12, 12:21 | COMPLET (ancien contrôle) | 21 erreurs SQL listées mais **non évaluées** : le verdict ne pouvait pas en tenir compte |
| 48609410407 | 10/12, 17:52 | **ÉCARTS : 29, sauvegarde NON validée** | Premier passage du nouveau classement : 29 erreurs inattendues mises au jour. Le ticket d'alerte n° 2 a été ouvert automatiquement |
| **48622913279** | 10/12, 19:00 | **COMPLET** | 0 erreur inattendue et 9 attendues, toutes justifiées. Ticket n° 2 **refermé automatiquement** (rétablissement) |

Contenu vérifié par l'exécution 48622913279 :
- archive déchiffrée, 740 empreintes conformes ;
- 223/223 tables métier ;
- 26/26 tables d'authentification, 14 comptes, 14/14 mots de passe chiffrés intacts, 0 orphelin ;
- **métadonnées du stockage** : 9/9 compartiments et 733/733 références de fichiers. C'était auparavant **non vérifié**, voir §2 ;
- 733 fichiers, avec des empreintes identiques à la production ;
- 44/44 règles du stockage ;
- structure identique à la production :
  - 109/109 fonctions ;
  - 48/48 déclencheurs ;
  - 357/357 politiques d'accès ;
  - 20/20 vues ;
  - déclencheur d'inscription 1/1 ;
  - publication temps réel : 2 tables identiques.

État publié, sans secret : `etat/guardian.json` du dépôt privé.

## 2. Audit des erreurs de restauration

Chaque erreur est désormais **classée** par le script `supabase/tests/restauration/verifier_restauration.sh` :
- une erreur **attendue** doit avoir une preuve vérifiée à chaque exécution ;
- toute autre erreur est **INATTENDUE**. Elle produit un ÉCART, la sauvegarde est déclarée NON validée et un ticket d'alerte est ouvert.

### Erreurs attendues (environnement jetable)

| Erreur | Cause | Preuve exigée à chaque exécution | Ce qui se passe dans un vrai projet Supabase |
|---|---|---|---|
| `public.handle_new_user` absente (1) | Ordre de chargement : le déclencheur d'inscription (schéma auth) est créé avant la fonction publique | Seconde passe : le déclencheur est rejoué et recréé (1/1), comparé à la production | Même ordre à respecter (procédure §4, étape 4) |
| `supabase_vault` indisponible (1) | Extension propre à Supabase, absente de PostgreSQL standard | 0 ligne `vault.secrets` dans l'export. Production lue le 10/12 : 0 secret | Extension fournie par tout projet |
| Tables internes du stockage absentes (7) : `vector_indexes`, `buckets_vectors`, `buckets_analytics`, `s3_multipart_uploads(_parts)`, `lifecycle_abandoned_artifacts`, `bucket_lifecycle_states` | Créées par le service de stockage de Supabase | Chaque table est **vide dans l'export** ; une table non vide devient INATTENDUE | Tables fournies par tout projet |
| Publication `supabase_realtime` manquante (3, avant correction) | Publication propre à Supabase | **Corrigé** : la publication est créée vide comme dans Supabase, puis sa composition restaurée est **comparée** à la production (2 tables) | Publication existante |

### Véritables défauts trouvés et corrigés (sans masquage)

1. **Comptes chargés deux fois.**
   - Cause : les lignes du schéma auth figuraient dans `donnees.sql` et dans `auth_donnees.sql`. Cela produisait 5 erreurs de doublons.
   - Il n'y avait aucune perte de données, mais c'était un défaut de procédure.
   - Correction : les deux exports sont comparés par empreinte (ÉCART s'ils diffèrent), puis chargés une seule fois.
2. **27 erreurs « multiple primary keys ».** Elles ont été mises au jour par le nouveau classement.
   - Cause : la seconde passe rejouait tout `auth_structure.sql`.
   - Correction : seules les instructions `CREATE TRIGGER` sont rejouées. Toute erreur de cette passe est désormais réelle.
3. **Métadonnées du stockage non restaurées dans la base de contrôle** (2 erreurs : colonne `owner`).
   - Cause : la base jetable n'avait qu'une version simplifiée de `storage.buckets` et `storage.objects`. Les 9 compartiments et les 733 références n'étaient donc pas réellement rechargés, et ce défaut ne remontait pas.
   - Correction : les colonnes de l'export sont ajoutées à la base jetable, puis le contrôle compare les lignes exportées et restaurées (9/9 et 733/733).

Ces défauts concernaient le **contrôle**, pas le contenu de l'archive : les données étaient présentes dans l'export.

Le jeu d'essai `supabase/tests/restauration/jeu_essai/` reproduit toutes ces erreurs. Le test `tester_classement.sh` vérifie trois choses :
- le cas sain donne COMPLET, avec chaque erreur classée « attendue » ;
- des défauts injectés (table interne de stockage non vide, table temps réel manquante) donnent un ÉCART et une erreur INATTENDUE ;
- l'**ancien** script, appliqué au nouveau jeu d'essai, reproduit bien les erreurs réelles (« multiple primary keys », colonne `owner`).

### Ce qui reste hors de la base de contrôle

- Configuration Auth : l'export est refusé au jeton (403). Elle est à reporter à la main ; voir `docs/sauvegarde/POLITIQUE_SAUVEGARDE.md` §5.
- Clés API du projet.
- Journaux Supabase.

Ces éléments sont propres à chaque projet ; ils sont documentés et inchangés.

## 3. Tâche planifiée de surveillance (erreur 403) : corrigée

- **Cause.** La tâche « Alerte sauvegarde Bellaïa > 26 h » s'exécutait dans l'environnement « Par Défaut », auquel aucun dépôt n'était rattaché. L'accès au dépôt privé y était donc refusé.
- **Correction, faite et approuvée le 10/12.**
  - Nouvel environnement personnel **« Bellaïa Guardian »**, rattaché aux dépôts `bellaia-mvp` et `bellaia-sauvegardes`, sans hôte supplémentaire, à 0 €.
  - Nouvelle tâche **« Alerte sauvegarde Bellaïa (Guardian) »**, chaque jour à 11:43 UTC, avec notification sur le téléphone.
  - Son contrôle est en **lecture seule** et porte sur la dernière archive, les exécutions (automatiques ou manuelles), `etat/guardian.json` et les alertes ouvertes.
  - L'ancienne tâche est **désactivée et non supprimée**, pour garder son historique.
  - Une exécution de contrôle a été lancée le 10/12 à 19:00 UTC. Elle s'est terminée sans erreur de session ; son message est visible dans la liste des sessions de l'application Claude.
- **Votre intervention :** aucune pour cette tâche.
- **Le dépôt reste privé.** Aucun secret ni aucune archive n'est lu par la tâche.

## 4. Procédure de restauration

La procédure complète, à exécuter uniquement avec l'accord de la fondatrice, est dans `docs/sauvegarde/POLITIQUE_SAUVEGARDE.md` §4. En résumé :
1. Créer un nouveau projet (PostgreSQL 17, même région).
2. Déchiffrer l'archive et vérifier `sha256sum -c empreintes.sha256`.
3. Charger `structure.sql`, puis `auth_donnees.sql`, puis `donnees.sql` **sans ses blocs `COPY auth.*`**, en mode `session_replication_role=replica`.
4. Rejouer les `CREATE TRIGGER` de `auth_structure.sql`.
5. Rejouer `configuration_politiques_stockage.sql`, recréer les compartiments, téléverser `stockage/`.
6. Ressaisir la configuration Auth et les secrets, puis reporter les nouvelles clés dans Vercel.
7. Lancer `verifier_restauration.sh` avec les références de `controle/`. Seul le verdict **COMPLET** autorise la remise en service.

## 5. Retour arrière d'un déploiement

Dans Vercel :
1. Ouvrir le projet bellaia-11, puis **Deployments**.
2. Sur le déploiement précédent en état « Ready », ouvrir le menu « … » et choisir **Instant Rollback**.

Le déploiement de secours actuel est `dpl_2fxbq18mroKWVqtv1vZvPqKriMZp`. Aucune donnée n'est modifiée.

## 6. Bellaïa Guardian dans l'application (préversion)

- **Règles d'évaluation**, pures et testées (`src/lib/guardian/evaluation.ts`, 33/33). Six statuts : Conforme, Anomalie, Échec, Contrôle impossible, Non vérifié, Intervention requise. Seuils :
  - sauvegarde validée : anomalie au-delà de 26 h, échec au-delà de 50 h ;
  - sauvegarde complète : anomalie au-delà de 8 jours ;
  - calendrier non prouvé (aucun déclenchement automatique depuis 48 h) : anomalie.
- **Route `/api/guardian`**, réservée au rôle fondatrice. Elle lit dans le dépôt privé `etat/guardian.json`, les exécutions et les alertes, avec un jeton en **lecture seule** côté serveur. Elle lit aussi la santé de Supabase et la version servie. Elle ne renvoie que des indicateurs et des liens de preuve.
- **Écran** : Accueil › Automatisations › **Bellaïa Guardian**, avec liens « Voir la preuve ». En cas d'erreur réseau, l'écran affiche le dernier état connu, daté, et jamais « 0 ».
- **Voix** : les 6 questions de la fondatrice sont reconnues et la réponse est tirée du rapport daté. Exemple : « Est-ce que mes données sont sauvegardées ? » donne « Oui. La dernière sauvegarde validée date du … ».
- **Limites honnêtes.**
  - Historique Vercel : « Non vérifié », car aucun jeton Vercel n'est côté serveur. Il reste consultable dans Vercel.
  - Droits d'accès propres à chaque entreprise : pas encore contrôlés automatiquement, donc « Non vérifié ».
  - Quotas : documentés dans la politique (0 €, environ 250 minutes sur les 2 000 gratuites). Ils ne sont pas encore lus en direct.

## 7. Surveillance automatique (existante, réutilisée)

| Contrôle | Où | Notification |
|---|---|---|
| Sauvegarde quotidienne (3 créneaux) et complète le dimanche | workflow `sauvegarde.yml` (dépôt privé) | Ticket « sauvegarde » : notification GitHub (e-mail et application) |
| Aucune réussite depuis plus de 26 h | job `garde` du même workflow | Ticket |
| Restauration réelle et classement des erreurs | job `verification` | Ticket si le verdict n'est pas COMPLET |
| **Rétablissement** | job `retablissement` | Ticket refermé avec le lien de la preuve. **Prouvé le 10/12** : ticket n° 2 ouvert à 17:52 puis refermé à 19:05 |
| État publié pour Guardian | job `etat` (nouveau, sans secret) | — |
| Contrôle indépendant quotidien | tâche planifiée « Alerte sauvegarde Bellaïa (Guardian) » | Notification sur le téléphone |

Aucun contrôle redondant n'a été ajouté : le job `etat` publie seulement le résultat déjà calculé.

## 8. Action de la fondatrice (une fois, gratuite) : activer la lecture en direct dans l'écran Guardian

Sans cette action, l'écran affiche « Intervention requise : jeton de lecture non configuré ». La tâche planifiée et les tickets fonctionnent déjà sans elle.

**1. Créer le jeton sur iPhone (Safari).**
1. Ouvrir github.com, puis **aA** et « Demander le site pour ordinateur ».
2. Photo de profil › **Settings** › **Developer settings** › **Personal access tokens** › **Fine-grained tokens** › **Generate new token**.
3. Nom : `bellaia-guardian-lecture`. Expiration : 1 an.
4. Repository access : **Only select repositories** › `bellaia-sauvegardes`.
5. Repository permissions, **toutes en lecture seule (Read-only)** : **Actions**, **Contents**, **Issues**. « Metadata » est ajouté automatiquement. Aucun droit d'écriture.
6. **Generate token**, puis copier le jeton. Ne le coller nulle part ailleurs qu'à l'étape suivante, et jamais dans une conversation.

**2. Enregistrer le jeton dans Vercel (Safari).**
1. Ouvrir vercel.com, projet **bellaia-11**, puis **Settings** › **Environment Variables**.
2. Key : `GUARDIAN_GITHUB_TOKEN`. Coller le jeton dans Value.
3. Cocher **Sensitive**. Environnements : **Preview**, et **Production** seulement le jour où Guardian y sera déployé.
4. **Save**.

**3. Révocation** à tout moment : même chemin GitHub, puis « Delete ».
