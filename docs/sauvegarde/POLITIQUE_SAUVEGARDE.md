# Sauvegardes Bellaïa — politique, preuves, restauration (02/12/2026)

Dépôt **privé** `Renee-Lise/bellaia-sauvegardes`, tâche `.github/workflows/sauvegarde.yml` (copie de référence : `docs/deploiement/sauvegarde-iphone/sauvegarde.yml`). Lecture seule pour la production.

## 1. Fonctionnement
| Élément | Réglage |
|---|---|
| Fréquence | chaque jour à 02:17 UTC (03:17 à Paris l'hiver) ; **complète** le dimanche (fichiers du stockage + code), **quotidienne** les autres jours (base, comptes, configuration) ; lancement manuel possible (Actions → Sauvegarde Bellaïa → Run workflow) |
| Contenu | rôles, structure, données (203 tables), comptes et structure du schéma auth (26 tables : comptes, identités, sessions, MFA…), suivi des migrations, configuration des compartiments, **règles d'accès du stockage (40)**, extensions, version PostgreSQL ; le dimanche : fichiers (733) et code complet. Configuration Auth : tentée à chaque sauvegarde, **refusée au jeton (403)** — voir §5 |
| Chiffrement | AES-256 (openssl, PBKDF2 200 000 itérations), phrase `BACKUP_PASSPHRASE` connue de la seule fondatrice |
| Stockage | « release » du dépôt privé (une par sauvegarde), avec son empreinte SHA-256 |
| Vérification **à chaque sauvegarde** | l'archive **publiée** est retéléchargée, son empreinte contrôlée, **déchiffrée**, les empreintes de chaque fichier vérifiées, puis tout est restauré dans une base PostgreSQL 17 jetable et comparé à la production (tables, comptes, identités, liens, mots de passe chiffrés, déclencheur d'inscription, fichiers) |
| Conservation | 14 quotidiennes ; 4 complètes hebdomadaires ; 1 complète par mois sur 6 mois (≈ 10 archives complètes de 250 Mo au maximum) ; une archive n'est supprimée qu'après une vérification COMPLET |
| Alertes | échec, écart ou accès refusé → **ticket** dans le dépôt privé (notification GitHub à la fondatrice : e-mail et application), avec le motif (mot de passe de la base changé, base injoignable, phrase absente, verdict ÉCARTS) ; **refermé automatiquement** à la sauvegarde COMPLET suivante ; jeton Supabase expiré : avertissement non bloquant |
| Coût | **0 €** : mesuré le 03/12 : quotidienne ≈ 7 min facturées, complète ≈ 9 min ; ≈ 220-250 minutes par mois sur les 2 000 gratuites ; 73 min consommées au total depuis la création (essais compris) ; archives en releases : 506 Mo (sans plafond global) ; anciennes pièces jointes (310 Mo sur le quota gratuit de 500 Mo) expirées automatiquement le 09/12 (offre gratuite des dépôts privés : 2 000), releases sans plafond de volume, offre Supabase gratuite inchangée |

## 2. Preuves (exécutions réelles)
| Exécution | Résultat |
|---|---|
| 46804303025 (02/12, 03:40) | première sauvegarde COMPLET (archive en « artifact » jusqu'au 09/12) |
| 46968622685 (02/12, 21:01) | ÉCARTS : 4 fichiers non téléchargés (débit) et journal interne auth jamais exporté → **ticket créé** ; corrections apportées |
| **46992490400** (02/12, 23:12, complète, 7 min 20) | **COMPLET** : archive publiée retéléchargée et **déchiffrée** ; 740 empreintes conformes ; 203/203 tables ; 26/26 tables auth ; 14 comptes ; 0 orphelin ; déclencheur d'inscription rétabli ; 14/14 mots de passe chiffrés intacts ; 733/733 fichiers, empreintes identiques ; **ticket refermé automatiquement** ; aucun secret dans les journaux |
| **46993809825** (02/12, 23:21, quotidienne, 3 min) | **COMPLET** : archive de 619 Ko déchiffrée ; 203/203 tables ; 26/26 tables auth ; 14 comptes ; 0 orphelin ; 14/14 mots de passe ; 40 règles du stockage exportées |

## 3. Fichiers privés futurs
Aujourd'hui, **aucun** des 3 compartiments privés (`bsh-documents`, `equipe-prive`, `histoires-medias`) ne contient de fichier. Les fichiers publics sont téléchargés par leur adresse publique.
- Dès qu'un compartiment privé contiendra un fichier, la sauvegarde le signalera en **ÉCART** (alerte), jamais en silence.
- Solution prévue, sans dépense : une **clé secrète dédiée** Supabase (Project Settings → API Keys → Secret keys → créer « sauvegarde »), saisie par la fondatrice dans le secret GitHub `SUPABASE_SERVICE_KEY` du dépôt privé. La tâche l'utilise alors automatiquement, la masque, et ne la donne qu'à l'étape de téléchargement. Révocable à tout moment. (Le jeton personnel ne peut pas lire les clés : réponse 403.)

## 4. Restauration des comptes, identités et authentification
**Testée à chaque sauvegarde** dans une base jetable : les comptes et les identités restaurés, les profils et les permissions rattachés au bon compte (0 orphelin), les mots de passe chiffrés intacts (bcrypt) : les personnes se reconnectent avec leur mot de passe habituel, sans réinitialisation.

Procédure de reconstruction en cas de perte du projet (à exécuter seulement avec l'accord de la fondatrice) :
1. Créer un projet Supabase (même région, PostgreSQL 17) ; noter les nouvelles clés.
2. Déchiffrer l'archive : `openssl enc -d -aes-256-cbc -pbkdf2 -iter 200000 -in <archive>.enc | tar -xzf -` (phrase de la fondatrice), puis `sha256sum -c empreintes.sha256`.
3. Charger `structure.sql`, puis `auth_donnees.sql` et `donnees.sql` avec `PGOPTIONS='-c session_replication_role=replica'` (le schéma auth existe déjà dans tout projet Supabase ; `donnees.sql` contient aussi les lignes auth : les doublons sont alors refusés sans effet).
4. Recréer le déclencheur d'inscription sur `auth.users` (instruction `CREATE TRIGGER … on_auth_user_created` de `auth_structure.sql`).
5. Rejouer `configuration_politiques_stockage.sql` ; recréer les compartiments selon `configuration_compartiments.csv` ; téléverser le dossier `stockage/` (mêmes chemins).
6. Reprendre la configuration Auth (captures de la fondatrice ; `configuration_auth_sans_secrets.json` si l'export devient possible) et ressaisir les secrets (SMTP, CAPTCHA) ; mettre les nouvelles clés dans Vercel.
7. Lancer le contrôle `supabase/tests/restauration/verifier_restauration.sh` contre les références de l'archive (`controle/`).

## 5. Éléments internes de Supabase non restaurés dans la base de test, et conséquences
| Élément | Dans la sauvegarde ? | Conséquence |
|---|---|---|
| `auth.schema_migrations` (85 lignes) | non (Supabase ne l'exporte jamais) | aucune : journal du service de comptes, recréé par tout projet |
| Rôles réservés (`supabase_auth_admin`, `dashboard_user`, `authenticator`…) | non | aucune : fournis par tout projet Supabase |
| Publication temps réel `supabase_realtime` (3 tables inscrites) | oui (instructions dans `structure.sql`) | absente de la base de test seulement ; à vérifier après une reconstruction |
| Extension `supabase_vault` | non (0 secret stocké dans le coffre) | aucune aujourd'hui |
| Tables internes du stockage (multipart, analytique, vecteurs, cycle de vie) | vides | aucune |
| Sessions et jetons de rafraîchissement (233 / 439) | oui | après reconstruction, toutes les personnes devront **se reconnecter** (clés de signature propres au nouveau projet) ; mots de passe conservés |
| Clés API et secret de signature | non (propres au projet) | nouvelles clés à reporter dans Vercel |
| Configuration Auth (URL du site, adresses de redirection, modèles d'e-mails, CAPTCHA, SMTP) | **non** : l'export par l'API de gestion est refusé au jeton (403) ; s'activera seul si le jeton reçoit ce droit (secrets toujours retirés) | à noter une fois par la fondatrice (captures de Authentication → URL Configuration, Email Templates, Attack Protection) et à ressaisir en cas de reconstruction |
| Journaux Supabase, tâches planifiées, fonctions Edge | non (aucune tâche planifiée ni fonction Edge en production) | aucune |

## 6. Audit des compartiments publics (lecture seule, 02/12) — aucune modification de visibilité
| Compartiment | Public | Contenu | Constat |
|---|---|---|---|
| `events-medias` | oui | 726 images (PNG, JPEG, WebP ; 235 Mo) : modèles de boîtes, étiquettes, papeterie, invitations, logos | **Aucun document** (ni PDF ni bureautique). Liste des fichiers réservée à l'équipe. **À vérifier visuellement par la fondatrice** : 10 photos d'appareil (liste au Drive privé) ; modèles reprenant des **marques tierces**, à ne pas utiliser commercialement sans droit |
| `stocks-images` | oui | 7 images de décoration (dont 4 copies du même fichier) | photos de produits ; doublons à nettoyer (votre décision) |
| `bellaia-branding`, `bsh-visuels`, `food-recettes-media` | oui | vides | — |
| `bsh-documents`, `equipe-prive`, `histoires-medias` | non | vides | règles d'accès en place |
Constat annexe : quelques règles d'accès visent des compartiments qui n'existent pas ; sans effet, à nettoyer lors d'une prochaine migration.

## 7. Contrôles ajoutés le 03/12/2026
- **Règles du stockage** : rejouées à chaque vérification dans la base restaurée (40/40 le 03/12).
- **Surveillance des nouveaux comptes** jusqu'au 10/12 : tout nouveau compte au rôle autre que « cliente » ouvre un ticket (0 le 03/12).
- **Répétition des migrations** (`repetition.yml`, lancement manuel) : migrations publiques appliquées sur une copie restaurée de la dernière sauvegarde, sous PostgreSQL 17.
- **Fichiers privés futurs** : chemin prêt (secret `SUPABASE_SERVICE_KEY` facultatif) ; sans lui, un fichier privé non sauvegardé produit un écart et un ticket.
