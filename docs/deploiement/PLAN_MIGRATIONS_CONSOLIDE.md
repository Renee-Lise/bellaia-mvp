# Plan consolidé des migrations en attente — 25/11/2026

**Rien n'est appliqué en production.** Condition préalable : sauvegarde complète réelle, restaurée avec le verdict « COMPLET » (`sauvegarde-iphone/PROCEDURE_IPHONE.md`), puis autorisation explicite de la fondatrice, migration par migration.

## 1. Inventaire relevé en production (lecture seule, 25/11)

| Migration | Objet | En production ? | Preuve relevée |
|---|---|---|---|
| 0127 | Modèles Structure sans fichier masqués | **Appliquée** (effet constaté) | 0 modèle concerné encore visible |
| 0128 | Espace hôtes BSH | **Appliquée** | colonne `bsh_hotes.pseudo_scene` présente |
| 0129 | BSH Secret Stories | **Appliquée le 10/12/2026** (GO fondatrice ; ouvrage privé importé, empreintes identiques) | 20 tables `ss_*` présentes ; `docs/deploiement/MISE_EN_PRODUCTION_BSH_EDIT_0129_2026-12-10.md` |
| 0130 | Éditions pédagogiques | Non | colonne `histoires_scenes.texte_creole` absente |
| 0131 | Agenda : disponibilités | Non | table `agenda_disponibilites` absente |
| 0132 | Documents des hôtes | Non | fonction `bsh_hote_document_depose` absente |
| 0133 | Messagerie : sécurité | Non | colonne `bellaia_conversations.cree_par` absente |
| 0134 | Profils et privilèges (**priorité sécurité**) | Non | ancienne version de `handle_new_user` en place |
| 0135 | Candidatures | Non | table `bellaia_candidatures` absente |
| 0136 | Suspensions d'accès | Non | colonne `bellaia_permissions.statut` absente |
| 0137 | Missions et invitations | Non | colonne `bellaia_missions.nature` absente |
| 0138 | Droits par permission (paiements, réservations BSH) | Non | ancienne politique `stripe_fondatrice` en place |
| 0139 | Demandes clients (dont RGPD) | Non | table `bellaia_demandes` absente |
| 0140 | Tables `notifications`, `webhook_logs`, `pre_comptabilite` | Non | table `notifications` absente |
| 0141 | BSH Secret Agenda (continuité, studio) | Non | colonne `bsh_communications.valide_par` absente |
| 0142 | Sécurité (fichier dans le Drive privé) | Non | — |
| 0143 | Bella'Food : offre publiée du jour | Non | fonction `food_offre_produits_du_jour` absente |
| 0144 | BSH Private Club, Secret World, nominations | Non | table `bsh_club_charte` absente |
| 0145 | Répertoire central | Non | table `bellaia_repertoire` absente |
| 0146 | Missions cloisonnées par pôle | Non | fonction `peut_gerer_mission` absente ; politique `missions_equipe` = portée « * » seule |
| 0134a | **Correctif d'urgence** (sous-ensemble de 0134 ; fichier, retour arrière et test dans le Drive privé) | Non | — |
| 0148 | Boutique numérique : droits d'accès, téléchargements, facture automatique (numérotation FAC existante) | Non | table `boutique_droits` absente |
| 0147 | Fonctions rattachées à un pôle ; fonction « fondatrice de pôle » (préparée le 25/11) | Non | colonne `bellaia_roles.pole` absente |
| 0149 | Paiements par entreprise (SumUp de Vil'Dor indépendant de Bella'Studio), préparée le 30/11 | Non | table `paiement_comptes` absente |
| 0150 | Centre de missions complet (identifiant, pôle, projet, responsable, étape de livraison et avancement calculé, preuves, récurrence, archivage) + rapports analysés par Core, préparée le 30/11 | Non | colonne `bellaia_actions.identifiant` absente |

| 0151 | Atelier par entreprise (Vil'Dor) : ingrédients, recettes, fournisseurs, achats, mouvements de stock, clients, préparations, vue du stock courant ; isolation par organisation, fondatrice générale sans accès automatique ; préparée le 30/11 | Non | table `atelier_ingredients` absente |
| 0152 | Arbitrages éditoriaux (Writing Studio, univers adulte) : versions concurrentes conservées, décision justifiée, accès studio seul ; préparée le 30/11 | Non | table `ss_arbitrages` absente ; dépend de 0129 |

| 0153 | Atelier Vil'Dor : coûts, marges, lots, températures, rappel, lignes de commandes directes ; préparée le 30/11 | Non | dépend de 0149 et 0151 |
| 0155 | Documents : verrou du document signé, journal de signature, partage limité, isolation par entreprise ; préparée le 30/11 | Non | 3 colonnes nullables + 2 tables |
| 0176 | Bibliothèque d'illustrations : fiches, versions en ajout seul (empreinte unique), usages (un document publié ne change jamais), journal ; validation réservée à la fondatrice ; compartiment privé `illustrations` ; révisée et **appliquée le 16/12** (GO) | **Oui** | sauvegardes avant/après COMPLET ; répétitions bellaia-test et copie réelle |
| 0177 | Disponibilité et maintenance : configuration unique réservée à la fondatrice, journal en ajout seul, `disponibilite_publique()` ; révisée et **appliquée le 16/12** (GO) | **Oui** | sauvegardes avant/après COMPLET ; 14/14 comptes identifiés |

**Mesure en production du 16/12/2026** (lecture seule, marqueurs de structure). La colonne « Appliquée » ci-dessus est en retard pour 0134 et 0155. Ces deux migrations sont appliquées, comme 0157, 0159, 0162 à 0164, 0166 à 0171, 0173 à 0177 et 0134a.
- **Non appliquées (28 dans le dépôt)** : 0130 à 0133, 0135 à 0141, 0143 à 0153, 0156, 0158, 0161, 0165, 0172 et 0178.
- **Privée** : 0142.

**Mise à jour du 22/12/2026**
- **Appliquées depuis le 16/12** : 0178 (16/12), puis le 21/12 : 0172, 0140, 0131 et 0139.
- Chacune a eu une sauvegarde COMPLET avant et après (1348, 1444, 1707, 1917, 2045, 2054).
- **0180 Academy vague 2 : APPLIQUÉE le 22/12/2026** (GO conditionnel : bellaia-test 12/12, copie restaurée conforme — 2 passages, retour arrière identique, réapplication —, sauvegardes COMPLET avant et après 272/272, contrôles prod 15/15, empreintes profils/rôles/permissions inchangées). Historique : préparée le 22/12/2026. 6 tables ajoutées : préférences synchronisées, livrables, contenus de leçon, exercices, corrigés réservés au serveur, grille pratique. Retour arrière : `rollback/0180_academy_vague2_rollback.sql`.
- **0181 Sécurité budget IA : APPLIQUÉE le 23/12/2026** — répétition sur copie restaurée (run 51209764474 : 2/2 deux fois, 0 ligne modifiée, retour arrière identique, réapplication 2/2), sauvegarde avant `sauvegarde-2026-12-23-0042-complete` (COMPLET), après `sauvegarde-2026-12-23-0140-complete` (COMPLET, 272/272). Contrôles en production (annulés) : anonyme et connecté refusés sur réservation et solde, chemin serveur intact, coût nul et double solde refusés. Retour arrière : dépôt privé `bellaia-sauvegardes` (branche claude/session-sdcuy0, `migrations_privees/rollback/`). IA payante suspendue côté serveur (`ia_limites.suspendu`, état antérieur : false sur 3 espaces).
- **0182 Bellaïa Life : APPLIQUÉE le 23/12/2026** — même répétition (2/2), sauvegarde avant = `sauvegarde-2026-12-23-0140-complete` ; contrôles en production (annulés) : la fondatrice écrit et lit, propriétaire non modifiable, autre compte 0 ligne et écriture refusée, anonyme refusé, RLS forcée. Sauvegarde après : `sauvegarde-2026-12-23-1256-complete` (COMPLET, 273/273, 26/26 auth).
- **0183 Atelier culinaire : idées et veille : APPLIQUÉE le 25/12/2026** (GO explicite de la fondatrice dans son propre message du 25/12).
  - Sauvegarde avant : run 51792719148, `sauvegarde-2026-12-25-1337-complete` (COMPLET).
  - Répétition sur copie restaurée PG17 (run 51799608106) : application 2 fois sur 2, 0 ligne modifiée, retour arrière sans écart, structure identique, réapplication 1/1, scénarios de sécurité 14/14 (`supabase/tests/0183_idees_veille/`).
  - Application en production : SQL du fichier sans les instructions begin/commit (empreinte du fichier 9a7e4b72…ab43).
  - Contrôles en production dans une transaction annulée : 14/14.
    - la fondatrice écrit et relit ;
    - un montant en « frs » est conservé sans conversion ;
    - publication, doublon et univers inconnu sont refusés ;
    - un autre compte voit 0 ligne, ses écritures sont refusées, ses modifications et suppressions restent sans effet ;
    - l'anonyme est refusé en lecture et en écriture ;
    - RLS forcée, aucun droit anonyme, food_recettes intacte (306).
    - Après contrôle : 0 idée, 0 veille (aucune donnée de test restée).
  - Sauvegarde après : run 51801629324, `sauvegarde-2026-12-25-1448-complete` (COMPLET).
  - Retour arrière : `rollback/0183_food_idees_veille_rollback.sql` (tables supprimées, food_recettes intacte).
- **0158 Voice Studio : PRÊTE, NON APPLIQUÉE (GO fondatrice requis)** — fiche `docs/deploiement/MIGRATION_0158_FICHE.md` ; copie restaurée `sauvegarde-2026-12-23-1256-complete` (COMPLET) : application ×2, 0 ligne modifiée, retour arrière 0 différence, réapplication 1/1 (run 51341065816) ; scénarios de sécurité 39/39 (run 51346347352).
- Vérifié le 22/12 en lecture seule : 0131, 0139, 0140 appliquées (ne pas rejouer) ; 0143 suspendue ; 0149 non appliquée, chaîne 0136 → 0145 → 0147 → 0149.
  - Essai v1 sur bellaia-test (4 tables) : 13/13 conformes.
  - Essai v2 (6 tables, double passage, retour arrière, réapplication) : à relancer, la demande d'approbation Supabase est restée sans réponse.
  - Avant application : sauvegarde COMPLET, répétition sur copie, GO explicite. Ensuite : import privé des 9 contenus, 9 exercices et corrigés, et de la grille 20 points (SQL hors dépôt).
- **0179 Academy : appliquée le 22/12/2026** (GO explicite), avant application en version v2 « espace confidentiel de la fondatrice ».
  - Essais : bellaia-test v2 14/14 (annulé) ; copie de production (run 50946732844) : application x2, retour arrière identique, réapplication 1/1.
  - Sauvegarde COMPLET avant : `sauvegarde-2026-12-22-0524-complete` (255/255 tables, 26/26 auth). Sauvegarde COMPLET après : `sauvegarde-2026-12-22-1041-complete` (266/266 tables, 26/26 auth).
  - Contrôles de production (transaction annulée) : 11 tables, 11 RLS, anonyme 0, réponses f/f ; un autre compte voit 0 ligne et ses écritures sont refusées ; la fondatrice peut écrire ; verrou 11/11 ; compartiment privé.
  - Règles 465 → 477 ; empreintes profils, rôles et permissions identiques ; verrou de maintenance inactif.
- **Suspendue** : 0143 v2, jusqu'à ce qu'une offre Bella'Food soit prête à publier.
- **0149** : chaîne de dépendances 0136 → 0145 → 0147 → 0149 répétée 4/4. GO spécifique requis.
- **Source tenue à jour** : `src/modules/pilotage/registreFinalisation.ts`, avec l'inventaire généré `docs/pilotage/INVENTAIRE_FINALISATION.md`.

**27 migrations en attente** (25 dans le dépôt + 0142 et 0134a dans le Drive privé ; 0154 non utilisée). Rapprochement détaillé : `RAPPROCHEMENT_MIGRATIONS.md`. Chaîne de 25 migrations du dépôt testée le 30/11 au soir : application, retour arrière et réapplication sans échec, écarts inchangés (131) ; scénarios 0153 (44/44) et 0155 (59/59) dans leurs scripts dédiés.

## 2. Suivi des migrations par Supabase : mécanisme réel

- La table de suivi de Supabase (`supabase_migrations.schema_migrations`) ne contient que **2 entrées** : `0125_assistant_allergenes` et `0126_durcissement_allergenes`. Les migrations antérieures ont été exécutées par l'éditeur SQL, donc **sans trace dans cette table**.
- Les fichiers du dépôt portent des numéros (`0001` à `0146`), alors que Supabase enregistre une version horodatée. **Ne jamais lancer `supabase db push` sur ce dépôt** : l'outil considérerait les 146 fichiers comme non appliqués et tenterait de tous les rejouer.
- **Procédure retenue** : chaque migration est appliquée **une à une**, par l'outil d'application de migrations de Supabase, sous son nom de fichier (ex. `0134_profils_privileges`). Supabase l'inscrit alors avec l'heure d'application : l'ordre réel est celui de l'application, pas celui des numéros. Le présent plan fixe cet ordre.
- Si l'outil en ligne de commande de Supabase devait être utilisé un jour, il faudrait d'abord réaligner l'historique (`supabase migration repair`), une opération à préparer à part.

## 3. Ordre technique (les numéros ne le reflètent pas)

| Rang | Migration | Raison du rang |
|---|---|---|
| 0 | Sauvegarde complète restaurée : « COMPLET » | Condition de tout le reste |
| 0 bis | **0134a** (Drive privé) | Correctif d'urgence réversible en une instruction, sans modification de données : peut précéder la sauvegarde **si la fondatrice le décide** |
| 1 | **0142** (Drive privé) | Sécurité |
| 2 | **0134** | Sécurité des rôles ; prérequis de 0135 et de 0138 |
| 3 | **0133** | Sécurité de la messagerie |
| 4 | **0138** | Droits par permission ; après 0134 |
| 5 | **0140** | Tables utilisées par les paiements et les alertes |
| 6 | **0141** | Secret Agenda ; dépend de 0103 et 0128 (en production) |
| 7 | **0143** | Offre Bella'Food du jour |
| 8 | **0135 → 0136 → 0137** | Candidatures, suspensions, missions ; 0137 après 0135 et 0136 |
| 9 | **0146** | Après 0137 (même politique de missions) |
| 10 | **0145** | Après 0137 (acceptation d'invitation rendue compatible) |
| 10 bis | **0147** | Après 0145 (remplace l'index d'unicité des fonctions par un index incluant le pôle) |
| 10 ter | **0148** | Boutique ; indépendante (testée après 0147) |
| 10 quinquies | **0150** | Centre de missions ; indépendante (strictement additive) |
| 10 quater | **0149** | Paiements par entreprise ; après 0136 (statut des permissions) et 0147 (fonction « fondatrice du pôle ») |
| 10 sexies | **0151** | Atelier par entreprise ; après 0136 et 0147 (même modèle d'accès que 0149) |
| 21 bis | **0152** | Arbitrages éditoriaux ; après 0129 (dernière de la chaîne) |
| 11 | **0144** | Après 0145 et 0147 (testée dans cet ordre) |
| 12 | **0139, 0131, 0130, 0132, 0129** | Fonctions secondaires ; 0132 dépend de 0128 (en production) |

L'ordre demandé `0134 → 0135 → 0136 → 0137 → 0145 → 0144` est respecté. Il s'y ajoute **0146 entre 0137 et 0145**, et les autres migrations aux rangs ci-dessus.

**Mise à jour du 30/11 (bis).** 0150 est ajoutée : chaîne de 21 migrations sans erreur, 19/19 sur la réplique. Les 20 écarts supplémentaires après retour arrière correspondent aux colonnes, contraintes et index conservés volontairement par le retour arrière de 0150 (détail et retour arrière complet facultatif : `REVERSIBILITE_0150.md`).

**Mise à jour du 30/11 (ter).** 0151 et 0152 ajoutées : chaîne de **23 migrations** sans erreur ni à l'application ni à la réapplication ; scénarios 0151 42/42 et 0152 12/12 ; retours arrière OK ; écarts inchangés (131 lignes, toutes expliquées).

**Mise à jour du 30/11.** 0149 est ajoutée à la chaîne : 20 migrations appliquées deux fois sans erreur. Résultat : 40/40 sur la réplique. Retours arrière et réapplication sans erreur. Le nombre d'écarts après retour arrière est identique à celui du 25/11. Défaut trouvé et corrigé pendant ce test : la première version du retour arrière retirait aussi les règles de la table de production `paiement_historique`.

## 4. Test de la chaîne complète sur une réplique de la production (25/11)

`supabase/tests/chaine_complete/executer.sh`, sur PostgreSQL 16 jetable (la production est en version 17). Toutes les personnes sont fictives.

**Réplique** : la structure réelle de la production a été relevée en lecture seule : 203 tables avec leurs colonnes, valeurs par défaut, colonnes d'identité, contraintes et 174 index ; 94 fonctions ; 20 vues ; 373 politiques ; 43 déclencheurs ; tables Auth et Storage. Elle est conservée **hors du dépôt public**. Aucune donnée réelle n'y figure.

| Contrôle | Résultat |
|---|---|
| 19 migrations du dépôt appliquées dans l'ordre du §3, chacune deux fois (idempotence) | **19/19 sans erreur** |
| Scénarios, chacun sur une base neuve (réplique + chaîne complète) | 0134 : 13/13 · 0135–0137 : 65/65 · accès et pôles : 11/11 · 0133 : 38/38 · 0140 : 10/10 · 0141 : 44/44 · 0143 : 8/8 · 0144 : 117/117 · 0145 : 20/20 · 0147 : 10/10 · 0148 : 24/24 · 0139 : 8/8 · 0131 : 17/17 · 0130 : 20/20 — **405/405** (plus 2 étapes de préparation) |
| Retours arrière des 19 migrations en ordre inverse | **Tous appliqués sans erreur** (0138 : fichier de retour dans le Drive privé, non testé ici) |
| Comparaison de 7 734 objets avant la chaîne et après tous les retours arrière | Identiques, sauf : (a) **27 colonnes et 13 contraintes conservées volontairement** (dont `bellaia_roles.pole`) ; tables et colonnes de la boutique conservées après retour arrière (pièces comptables), pour ne perdre aucune donnée saisie entre-temps ; (b) les 3 politiques de 0138 (retour privé) |
| Réapplication complète après les retours arrière | **19/19 sans erreur** |

### Défauts trouvés grâce à la réplique, et corrigés
1. **0133** : 2 anciennes règles d'accès aux pièces jointes existent en production. Comme ces règles s'additionnent, elles auraient affaibli les nouvelles règles de 0133. → 0133 les retire, et son retour arrière les rétablit à l'identique. Résultat : 38/38.
2. **0145** : l'index d'unicité des fonctions existe **déjà** en production (`bellaia_roles_unique`). L'affirmation inverse du plan précédent était erronée. → 0145 ne crée l'index que si aucun index équivalent n'existe.
3. **0137** : la politique `missions_assignee_lecture` de production est réservée aux comptes connectés. → 0137 et son retour arrière conservent cette restriction.
4. **Retour arrière de 0141** : une contrainte était rétablie sans être revalidée. → elle est revalidée lorsque les données le permettent.
5. **Banc de test** : identifiants auto-numérotés, valeurs par défaut, droits par défaut de Supabase et comptes fictifs manquants. Ces lacunes ont été complétées. Elles ne concernaient pas les migrations elles-mêmes.

### Limites
- La réplique reproduit la **structure** de la production, pas ses **données** réelles. Le test sur données réelles, c'est la restauration de la sauvegarde (rang 0).
- Versions de PostgreSQL : 16 pour le test, 17 en production.
- 0142 et le retour arrière de 0138 sont dans le Drive privé : ils ne font pas partie de ce test public.

## 5. Procédure pour chaque migration (après autorisation)
1. Vérifier dans la production que la migration est toujours absente (requête du §1).
2. L'appliquer sous son nom de fichier ; contrôler son inscription dans la table de suivi.
3. Contrôles immédiats : avis de sécurité Supabase ; requête de contrôle propre à la migration ; ouverture de l'application sur iPhone avec le compte de la fondatrice.
4. En cas d'anomalie : appliquer le fichier de retour arrière (`rollback/`), vérifier, puis signaler.
5. Inscrire le résultat au registre central.

## 6. Risques principaux
| Risque | Mesure |
|---|---|
| Données réelles différentes de la réplique (doublons, valeurs inattendues) | Contrôles de données avant chaque migration ; sauvegarde restaurée |
| 0136 retire l'ancienne contrainte d'unicité des permissions | Remplacée par un contrôle tenant compte du statut ; testée 65/65 |
| 0143 vide le catalogue public tant qu'aucune offre du jour n'est publiée | Publier une offre juste après l'application |
| Écart de version de PostgreSQL (16 et 17) | Aucune fonction propre à la version 17 utilisée ; contrôle par les avis de sécurité après chaque étape |
