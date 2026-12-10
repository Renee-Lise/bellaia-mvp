# BSH Edit en production : migration 0129 et import privé de l'ouvrage (10/12/2026)

**Autorisation** : GO de la fondatrice du 10/12/2026 pour :
- appliquer la migration 0129 en production ;
- importer de façon privée l'ouvrage « Entre deux hommes et un secret » ;
- rendre BSH Edit accessible depuis l'espace fondatrice ;
- rattacher les manuscrits, chapitres, versions, personnages et chronologies.

Aucun autre changement de production n'a été fait : aucune autre migration, aucun déploiement, aucune dépense.

**Statut** : déployée en production · accessible (espace fondatrice) · **test sur iPhone à faire par la fondatrice** · non encore validée par elle.

## 1. Contrôle des conditions imposées

| Condition | Résultat | Preuve |
|---|---|---|
| Nouvelle sauvegarde complète avec restauration vérifiée | **OUI** | Dépôt privé `bellaia-sauvegardes`, exécution 48453915726. Étapes réussies : garde, sauvegarde (02:11 UTC), vérification, conservation, restauration (02:12 UTC). |
| Permissions vérifiées avant et après | **OUI** | Voir § 2 : nombre d'objets existants identique ; aucun nouveau droit pour anon ; aucune permission accordée. |
| Conservation intégrale des manuscrits originaux | **OUI** | La copie lit bellaia-test **en lecture seule**. Les empreintes de bellaia-test restent celles validées. Les originaux restent sur le Drive privé. |
| Vérification des empreintes numériques | **OUI** | Les 6 empreintes de production sont identiques à celles validées (§ 3). |
| Aucun écrasement de contenu | **OUI** | Le script exige des tables vides, sinon il refuse (testé). Une seule transaction, annulée en cas d'écart. |
| Aucune publication publique | **OUI** | 0 ouvrage publié, 0 non privé. Garde de publication actif. Catalogue client vide. |
| Aucun transfert de comptes fictifs | **OUI** | 0 colonne de compte renseignée (`cree_par`, `valide_par`, `updated_by`, `auteur`). |
| Aucun accès depuis les espaces jeunesse | **OUI** | Sur les 14 comptes testés un par un, seule la fondatrice a accès. Le visiteur anonyme est refusé. Aucun compte ne détient `acces_complet` ni de permission `secret_stories`. |
| Aucune dépense supplémentaire | **OUI** | 0 €. Offres gratuites (Supabase, GitHub Actions). |

## 2. Migration 0129 et permissions

- **Fichier** : `supabase/migrations/0129_bsh_secret_stories.sql`, sha256 `d75e64f0f1c444ff36a2fa002489b0627638f0ba96c4ef21a8afd901353bdd26`.
- **Application** : appliquée telle quelle le 10/12/2026. Préalables :
  - testée sur base jetable : idempotente, 100/100, retour arrière identique ;
  - testée sur bellaia-test.
- **Contrôle statique** : toutes les instructions visent des objets `ss_*` nouveaux, le compartiment `secret-stories-prive` ou ses 4 politiques de stockage `ss_fichiers_*`. Aucune instruction `delete`, `update`, `truncate` ni `alter … drop` sur un objet existant.

| Mesure, hors objets 0129 | Avant | Après |
|---|---|---|
| Politiques (public, storage) | 373 | 373 |
| Fonctions (public) | 94 | 94 |
| Droits anon et authenticated sur les tables | 3 045 | 3 045 |
| Tables (public) | 203 | 203 |
| Tables sans RLS | 0 | 0 |
| Permissions `secret_stories*` accordées | 0 | 0 |
| Compartiments existants (public/privé) | inchangés | inchangés |

Les empreintes « avant » (politiques, fonctions, droits) ne peuvent pas être recalculées : leur formule exacte n'a pas été conservée. La comparaison repose donc sur :
- les cinq comptages identiques ;
- le contrôle statique de la migration.

Une **empreinte de référence documentée** est désormais enregistrée. Sa formule est celle de `supabase/tests/chaine_complete/empreinte.sql`, agrégée par type d'objet avec `md5(string_agg(nom || '|' || empreinte, ',' order by nom))`, sur les schémas public et storage, droits pour anon et authenticated.

| Type | Objets | Empreinte |
|---|---|---|
| droits | 3 217 | b79aa16a… (hors noms contenant `ss_`) et f5ef49cd… (noms contenant `ss_`) |
| fonctions | 133 | 8889feb8… et 5f013c03… |
| politiques | 401 | 1be8734c… et 31ffc629… |
| RLS | 223 | 8d5ceed5… et 73b258e7… |

**Nouveaux objets 0129** :
- 20 tables, toutes avec RLS ;
- 28 politiques, aucune pour anon ni pour public ;
- 0 droit pour anon ;
- fonctions clientes non exécutables par anon ;
- compartiment `secret-stories-prive` **privé** ;
- 5 déclencheurs, dont le garde de publication et la conservation des versions.

## 3. Import privé de l'ouvrage

**Procédure** : workflow `bsh_edit_production.yml` du dépôt privé, appelant `scripts/bsh_copie_ouvrage.sh`. La confirmation `GO-FONDATRICE-OUVRAGE` a été saisie sur la base de l'autorisation écrite.

**Avant toute écriture, deux défauts du workflow initial ont été trouvés et corrigés.** Ils auraient fait échouer la copie, sans dommage grâce à la transaction unique :
1. **Colonne générée** : `ss_chapitres.nb_mots` est calculée par la base. L'insertion de toutes les colonnes aurait été refusée. Cette colonne est maintenant exclue et recalculée.
2. **Garde de publication** : il remet `updated_at` à l'heure de l'import, ce qui aurait changé l'empreinte de `ss_oeuvres`. Correction : le garde est suspendu **uniquement pendant l'insertion**, dans la même transaction, puis réactivé et contrôlé avant validation. La copie est refusée d'avance si un ouvrage source est publié ou non privé.

**Répétition sur deux bases jetables, données fictives** : 6 scénarios sur 6 conformes.
1. Copie nominale : empreintes identiques, dates d'origine conservées, comptes vidés.
2. Deuxième exécution : refusée, tables non vides.
3. Source modifiée : refusée.
4. Ouvrage publié dans la source : refusé.
5. Empreinte différente : annulation complète, 0 ligne écrite, garde actif.
6. Reprise après annulation : conforme.

**Exécutions** (dépôt privé `bellaia-sauvegardes`) :

| Exécution | Version | Résultat |
|---|---|---|
| 48457279621 | 764cad9 | **Refus avant écriture.** Connexion à la production impossible : le secret `SUPABASE_DB_URL` n'est plus valide. Rien n'a été écrit. |
| 48457488853 | bc3c55d | Vérification en lecture seule. La connexion est désormais construite comme pour la sauvegarde quotidienne. Production joignable, 6 tables présentes et vides, bellaia-test conforme. |
| **48457630313** | **bc3c55d** | **Copie réussie** : empreintes identiques, 0 ouvrage publié, 3 privés, garde actif, 0 colonne de compte renseignée. |

**Constat corrigé** : la vérification du 10/12 (exécution 48444685501) indiquait « tables absentes en production ». En réalité, c'était un **échec de connexion** que le script masquait. Désormais :
- un échec de connexion arrête explicitement le workflow ;
- une table n'est déclarée absente que par `to_regclass`.

**Empreintes en production après import**, contrôlées de nouveau directement en base :

| Table | Lignes | Empreinte (identique à l'état validé) |
|---|---|---|
| ss_collections | 1 | 0cf0e28f78d2058c23b2f242a4bb015b |
| ss_oeuvres | 3 | 3304d9987e0196268224ff7830ec0fbe |
| ss_chapitres | 51 | 366e0cf17e03a908e91301565f90ebd4 |
| ss_chapitres_versions | 51 | c996dd3fe6e25094923b324dd4b10020 |
| ss_personnages | 6 | d2ec3531006739381f45e3c813c446e6 |
| ss_chronologie | 22 | bba2ed8667159b7631545556f839662c |

Les 51 chapitres sont tous renseignés : 31 200 mots au total, aucun chapitre vide.

## 4. Accès par profil

Simulation en base : jeton de chaque compte, rôle `authenticated`, aucune écriture.

| Profil | Ouvrages | Chapitres | Versions | Personnages | Chronologie | Studio | Catalogue client |
|---|---|---|---|---|---|---|---|
| Fondatrice | 3 | 51 | 51 | 6 | 22 | oui | vide (rien de publié) |
| Cliente (11 comptes) | 0 | 0 | 0 | 0 | 0 | non | vide |
| Partenaire (2 comptes) | 0 | 0 | 0 | 0 | 0 | non | vide |
| Compte inconnu | 0 | 0 | 0 | 0 | 0 | non | vide |
| Visiteur anonyme | refusé (droits insuffisants) | – | – | – | – | non | – |

**Remarque** : le profil fondatrice a « âge vérifié = oui », mais pas de date de naissance. `ss_est_adulte()` renvoie donc « non » pour elle. Cela n'affecte pas BSH Edit, qui passe par `ss_studio()`. En revanche, la **lecture côté cliente** (catalogue) ne sera pas visible depuis son compte tant que sa date de naissance n'est pas renseignée. Ce renseignement relève de son seul choix : rien n'a été modifié.

## 5. Accès dans l'application

Le code en production (`main` = `2b4ee8c`) lit déjà ces tables :
- `src/modules/secretStories/secretStoriesLib.ts` : ouvrages, chapitres, versions, contrôle `ss_studio` ;
- `src/modules/secretStories/StudioSecretStories.tsx` : personnages et chronologie.

**Aucun déploiement n'est nécessaire.**

**Chemin** : Bella'Secret Home → « ✒ BSH Edit » → l'ouvrage « Entre deux hommes et un secret » (3 ouvrages privés).

**Recette iPhone à faire par la fondatrice** :
1. Ouvrir Bellaïa, puis Bella'Secret Home, puis BSH Edit.
2. Vérifier la présence des 3 ouvrages, en statut privé.
3. Ouvrir l'ouvrage principal et vérifier les 51 chapitres, dans le bon ordre.
4. Ouvrir un chapitre : le texte est complet et l'historique des versions s'affiche.
5. Vérifier les personnages (6) et la chronologie (22 événements).
6. Facultatif : modifier une phrase et enregistrer. Une nouvelle version apparaît et l'ancienne reste consultable.

## 6. Retour arrière

- **Données** : `delete` des 6 tables dans l'ordre inverse. Seulement sur décision de la fondatrice : aucune suppression sans autorisation.
- **Structure** : `supabase/migrations/rollback/0129_bsh_secret_stories_rollback.sql`, testé sur base jetable : structure identique à l'état initial, profils intacts.
- **Sauvegarde de référence d'avant l'opération** : exécution 48453915726.
