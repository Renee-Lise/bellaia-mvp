# Audit qualité : captures iPhone de la fondatrice (03/12/2026)

Lecture seule, à partir de la base de production, du code et des déploiements Vercel. Les détails nominatifs (exigences, actions, RGPD) sont dans le Drive privé :
- tableur « 167 exigences réconciliées (03-12-2026) » ;
- tableur « 61 actions ouvertes réparties (03-12-2026) ».

## 0. Version réellement chargée sur l'iPhone

| Repère | Commit | Nature |
|---|---|---|
| **Écran de l'iPhone** | `6f87ef2` | **Préversion Vercel de la branche de travail** (déploiement `dpl_4RpXsr4j…`, sans cible de production). Ce n'est pas la production. |
| Production (`main`) | `0b3c20a` | Ce que voient les clientes et les partenaires. |
| Lot A figé | `4a91257` | Dernier changement de `src/`. Le code de `6f87ef2` est **identique** au lot A : les commits suivants ne touchent que la documentation et les scripts de sauvegarde. |
| Branche de travail | `7ccd6b8` puis les commits de ce jour | Même code que le lot A. |

Conséquences :
- Ce que vous avez testé est **le lot A**, branché sur la **base de production**.
- Les préversions de la branche utilisent la même base Supabase que la production. Une action faite en préversion (créer un groupe, modifier une fiche) écrit donc dans les données réelles.

## 1. Les sept captures : cause exacte

| Constat | Cause vérifiée | Correctif |
|---|---|---|
| **59 actions à traiter**, 2 en cours, 12 urgentes, 1 échue | Chiffres exacts de la table `bellaia_actions` : 59 « à faire », 2 « en cours », 12 « à faire » en priorité 1, 1 échéance dépassée. **Mais ils mélangent** des décisions réelles, des tâches de Claude, des démarches de tiers et des actions obsolètes. | Répartition ci-dessous (§3). Le badge ne compterait plus que les décisions et validations, regroupées. |
| **123 commits non déployés (relevé du 30/11)** | Fichier statique `public/core/rapport-branche.json`, généré le 30/11 et jamais régénéré. Il est **public** sur les préversions et ne protège aucune donnée privée. | Remplacé par la synchronisation automatique (§5), lue après connexion seulement. Fichier à retirer du dossier public. |
| **167 exigences, mais 165 dans la répartition** | 2 exigences (Food : produits contraires à la règle, tarifs) ont le statut **« a_decider »**, absent de la liste des statuts de l'écran Suivi : elles sont comptées dans le total mais dans aucune case. | Ajouter le statut à l'écran (1 ligne). Aucune exigence supprimée. |
| **107 décisions attendues** | Le compteur additionne toutes les exigences dont le champ « décision » est rempli, y compris les accords de migration couverts par les GO de vague, les validations groupables et les tâches formulées pour Claude. Après réconciliation : **20 décisions** réelles, 9 décisions financières, 10 fichiers à fournir, 26 validations groupables, 22 accords déjà regroupés dans les GO (lot A, vagues), 13 à requalifier. | Compter seulement les décisions ouvertes de la fondatrice, regroupées (§3). |
| **35 ouvrages, 6 384 mots, 7 %, 35 sans couverture, 4 bloqués** | Chiffres exacts de la base : 35 fiches `histoires_tomes`. Les 6 384 mots viennent de **7 ouvrages jeunesse** (4 P'tit Lion, 3 Ti-Colibri). 0 couverture enregistrée. 4 fiches « Titre à retrouver ». **Les textes développés existent pourtant dans le Drive** (Ti-Colibri tomes 1 à 16, P'tit Lion tomes 1 à 10) et n'ont jamais été importés. | Plan de récupération : `docs/editions/PUBLISHING_STUDIO.md`. |
| **2 problèmes de synchronisation** | Signalements du rapprochement Library ↔ Writing Studio : volumes dont l'origine n'est pas vérifiée, signalés et jamais supprimés. | Traités par l'import (rapprochement par titre et collection, sans doublon). |
| **Secret Stories vide, « simulation »** | La migration **0129** (vague V12) n'est pas appliquée : le studio ne peut rien enregistrer et le signale. | GO vague 12 ; le manuscrit reste au Drive privé jusque-là. |
| **Catalogue Bella'Studio Éditions vide, « local »** | L'écran démarre sur la source « local » (catalogue intégré au code), pas sur la base. | Afficher l'atelier privé depuis la base (fiches réelles) ; le catalogue public peut rester vide. |
| **Groupe Partenaires impossible : « Could not find the 'cree_par' column of 'bellaia_conversations' »** | Voir §2. | GO vague 2 (0133). |

## 2. Messagerie : cause exacte de l'erreur `cree_par`

- **Schéma réel (production)** : `bellaia_conversations` n'a ni `cree_par` ni `type` (19 colonnes relevées le 03/12).
- **Code** : `creerGroupe` et `ouvrirDirecte` (`src/modules/messaging/messagingApi.ts`) envoient `type` et `cree_par`. Le code est **le même en production** (`0b3c20a`) : l'erreur existe aussi chez les utilisatrices.
- **Cache PostgREST** : il n'est pas en cause. Les colonnes n'existent pas, si bien qu'un rechargement du cache ne changerait rien.
- **Migration existante qui règle le problème** : **0133 « Messagerie : règles d'accès »** (préparée, testée 38/38 en base jetable, vague **V2**). Elle ajoute `cree_par` et `type`, et resserre l'accès aux membres, aux messages et aux pièces jointes.
  - Aucune colonne ne doit être ajoutée à part en production.
- **Preuve d'usage** : 0 conversation enregistrée en production. La messagerie interne n'a jamais fonctionné.
- **Vérifications attendues après V2** (scénarios déjà écrits dans la chaîne de tests) :
  - conversation à deux, groupe, ajout et retrait de participants par l'administratrice du groupe seulement ;
  - lecture réservée aux membres, modification réservée à l'auteur, pièces jointes privées ;
  - accès selon le rôle : fondatrice, partenaire, assistante, hôte, cliente.
  - Puis essai sur votre iPhone : créer le groupe Partenaires.
- **Correctif d'attente proposé** (lot A-bis, §6) : afficher « Messagerie en préparation » au lieu de l'erreur brute.

## 3. Les 61 actions ouvertes, réparties (détail au Drive)

| Catégorie | Nombre | Dans le badge proposé |
|---|---|---|
| Décisions indispensables de la fondatrice | 13 | oui |
| Validations de la fondatrice | 14 (dont 4 aperçus regroupés en 1 et 2 absorbées par la maquette ou par le GO lot A) | oui, regroupées |
| Fichiers ou informations à fournir | 7 | non (liste séparée « à fournir ») |
| Tâches de Claude | 5 | non |
| Déléguées (comptable, partenaire, tiers) | 11 | non (suivi) |
| Bloquées par une dépendance (vague, autre décision) | 5 | non |
| Terminées ou obsolètes (clôture proposée, vérifiée en base) | 5 | non |
| Récurrentes | 1 | non |

- **Badge proposé : environ 20 éléments regroupés au lieu de 59.**
- **Clôtures proposées** (aucune faite sans votre accord) :
  - prix provisoires BSH : 0 produit BSH visible en boutique ;
  - compte de la partenaire : il existe ;
  - accès assistante à l'espace fondatrice : corrigé en production ;
  - migrations 0130-0132 : remplacées par les vagues ;
  - plan TypeScript : 0 erreur sur la branche.
- **Aucune décision juridique, financière, de sécurité ou de publication n'est validée automatiquement.**

**Décision RGPD (incident du 18/11) : action claire.**
- Le délai de 72 h a expiré le 21/11. Le dossier et le projet de notification sont prêts dans le Drive privé (fiche v3).
- Deux options :
  - **A (recommandée)** : notifier aujourd'hui sur le téléservice de la CNIL, avec le motif du retard, puis l'inscrire au registre interne des violations ;
  - **B** : consigner au registre interne pourquoi le risque est jugé improbable, sans notification.
- L'information individuelle des clientes n'est obligatoire qu'en cas de risque élevé. L'évaluation se trouve dans la fiche v3 (Drive privé). C'est votre décision.

## 4. Fonctionnalités : opérationnelles, en simulation ou hors production (preuves au 03/12)

Opérationnelles en production, avec preuve :
- **sauvegardes** nocturnes chiffrées et restaurées (verdict COMPLET) ;
- correctif **0134a** (inscription toujours en rôle « cliente ») ;
- **boutique Bella'Food** (116 produits visibles, dont 12 contraires à la règle porc / alcool, à retirer sur votre décision) ;
- **boutique BSH masquée** (0 produit visible) ;
- **papeteries** Bella'Events en brouillon (87) ;
- lecture de la **Library** (35 fiches).

En simulation, ou sans enregistrement possible tant que la vague manque :
- **Secret Stories** (0129, V12) ;
- **arbitrages éditoriaux** (0152, V12) ;
- **messagerie interne** (0133, V2) ;
- **paiements par entreprise SumUp** (0149, interrupteurs fermés) ;
- **missions et rémunérations** assistante et hôtesse (cadre non défini).

Développées et testées sur simulateur ou base jetable, **non déployées** (lot A ou vagues) :
- 77 exigences (tableur, colonne « État réel »).

Aucune n'est annoncée « opérationnelle » sans essai sur appareil réel.

## 5. Synchronisation automatique du développement (conception)

- **Source unique** : un relevé produit à chaque commit poussé par la tâche GitHub Actions du dépôt privé. Il contient :
  - les commits de la branche par rapport à `main` ;
  - le déploiement de production Vercel (identifiant, commit) ;
  - les migrations réellement appliquées en production (lecture de `supabase_migrations`) ;
  - le résultat des tests ;
  - le dernier checkpoint.
- **Stockage** : une ligne technique de `bellaia_actions` (`cle = releve_developpement`, déjà exclue des compteurs), lisible par la fondatrice seule.
  - Elle remplace le fichier public du 30/11.
  - Elle ne contient aucun secret ni détail de faille : messages de commit filtrés, preuves sous forme d'identifiants.
- **Affichage** : « Coulisses » avec la date de dernière synchronisation. En cas d'erreur réseau, dernière valeur connue datée, jamais 0 (règle existante du badge).
- **États distingués** : développé (commit), testé (rapport de tests), déployé (déploiement Vercel de production), opérationnel (essai sur appareil confirmé par vous).
- **Prérequis** : écrire dans cette ligne exige une clé de service, réservée au dépôt privé. On réutilise la clé dédiée prévue pour la sauvegarde des fichiers privés (une seule clé à créer par vous).

## 6. Correctifs prêts à coder : lot A-bis (soumis à votre accord, car ils modifient le candidat)

1. Statut « a_decider » dans le Suivi des exigences (les 2 exigences invisibles).
2. Compteur de décisions : seulement les décisions ouvertes de la fondatrice, regroupées.
3. Badge : décisions et validations seulement (règle `categorie()` existante, complétée par la répartition ci-dessus).
4. Messagerie : message « en préparation » au lieu de l'erreur brute tant que 0133 manque.
5. Accueil : relevé des commits retiré de l'accueil (déplacé dans Coulisses) ; fichier public supprimé.
6. Éditions : l'atelier privé lit la base.

Conséquence d'un accord : le lot A est refigé (`4a91257` → nouveau commit). Il faut alors relancer la compilation, TypeScript, les tests unitaires et les écrans sur simulateur (environ 1 h), puis mettre la recette à jour. **Sans accord, le lot A reste tel quel et ces correctifs partent dans le lot suivant.**

## 7. Calendrier réaliste de stabilisation (sous réserve de vos GO)

| Semaine | Contenu |
|---|---|
| 03 → 06/12 | Vos décisions (RGPD, lot A ou lot A-bis) ; maquette d'accueil validée ou ajustée ; import des textes Ti-Colibri et P'tit Lion préparé (aperçu, sans écriture). |
| 07 → 13/12 | Déploiement du lot A (ou A-bis) puis recette ; V1 et **V2 (messagerie)** ; nettoyage des actions validé ; pilote 1 (P'tit Lion : lecture illustrée, audio si un service est autorisé). |
| 14 → 20/12 | Vagues V3 à V8 selon le plan ; nouvel accueil généralisé à l'espace fondatrice ; pilote 2 (Ti-Colibri tome 1 mis en page, PDF imprimable). |
| 21/12 → 10/01 | V9 à V12 (dont 0129 Secret Stories) ; pilote 3 (manuscrit en lecture privée) ; harmonisation des autres espaces, pôle par pôle. |

Les nouveaux développements non prioritaires sont suspendus d'ici là. Les sauvegardes, les corrections de sécurité et 0134a sont maintenus.
