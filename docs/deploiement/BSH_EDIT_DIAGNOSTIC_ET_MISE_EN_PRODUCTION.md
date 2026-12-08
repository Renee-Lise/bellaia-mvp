# BSH Edit : diagnostic de « disparition » et mise en production (08/12/2026)

## Diagnostic (vérifié)
- **Production actuelle** : commit `661ef1f` (correctif P0), déploiement `dpl_HkUnJsqTQBAewHEVvyX8MPwQW7Lp`.
  - Le code de production ne contient **aucun** fichier BSH Edit : 0 fichier `bshEdit`, 0 occurrence de `bsh_edit` dans `BellaiaApp.tsx`.
  - Le studio éditorial commun (`secretStories/StudioSecretStories`), les composants de design et le moteur d'export (`documents/docx`) en sont **absents** aussi.
  - La base de production n'a **aucune** table du studio : 0 table `ss_*`, la migration 0129 n'est pas appliquée.
- **Branche de travail** `claude/session-sdcuy0` : BSH Edit est développé (commits `c2be681`, `2acf8e3`). Préversion READY (`dpl_2ch6cK3zxBTYYp3SETTw1NRD9ksx`), branchée sur **bellaia-test**.
- **bellaia-test** : 0129 appliquée ; ouvrage complet (3 œuvres, 51 chapitres et 51 versions, 22 repères, 6 personnages), vérifié avant et après la suppression de la fonction d'import et le renouvellement des accès.
- **Cause** : BSH Edit a été développé le 08/12 à 20 h 25 UTC, une heure avant le déploiement du P0 (21 h 40 UTC), sur la branche de travail uniquement. Il a été présenté par des captures du simulateur. Il n'a **jamais été déployé** en production et n'a donc pas disparu avec le P0 : l'application officielle installée sur l'iPhone ouvre la production, qui ne l'a jamais contenu. Le P0 n'a retiré aucun fichier : le diff 0b3c20a → 661ef1f ne touche que 9 fichiers liés aux erreurs et au manifeste.
- **Aucune perte** : ni de fonctionnalité (code intact sur la branche et dans le candidat), ni de donnée éditoriale (ouvrage intact sur bellaia-test, privé ; aucune donnée BSH Edit n'a jamais existé en production).

## Candidat « BSH Edit » (prêt, non déployé)
- **Commit** : `31fa23d` (branche locale `paquet-bsh-edit-sur-v2`), construit **par-dessus le paquet v2** `2ccdb17`, lui-même construit sur la production `661ef1f`.
  Patch : `docs/deploiement/paquets/paquet_bsh_edit_sur_2ccdb17.patch` (18 fichiers).
- **Chemin** : Fondatrice → Bella'Secret Home → **BSH Edit (Bella'Secret Home Edition)**, avec deux accès permanents :
  - une carte en tête de l'accueil BSH ;
  - un onglet « ✒ BSH Edit » juste après « Accueil ».
- **Contenu** :
  - 17 rubriques ;
  - studio commun (lecture, écriture, versions, personnages, chronologie) ;
  - export Word réel ;
  - états réels des capacités, sans aucun bouton inactif.
- **Sans migration** : tant que 0129 n'est pas appliquée en production, BSH Edit s'ouvre et l'indique clairement (« Les tables du studio éditorial (migration 0129) ne sont pas présentes dans cette base… »). Aucune donnée fictive n'est affichée.
- **Tests** (simulateur iPhone 13, base simulée, version compilée en mode production) :
  - BSH Edit avec la navigation de production : **10/10** (`tests/iphone/t_bsh_edit_prod.js`) ;
  - erreur au partage : 19/19 ;
  - connexion : 4/4 ;
  - PWA : 11/13 (2 écarts connus) ;
  - tests unitaires : 131/131.
- **TypeScript** : 0 erreur ajoutée (1 418, comme la production).

## Mise en production sécurisée (3 temps, chacun soumis à autorisation)
1. **Code** : paquet v2 puis BSH Edit, ou les deux ensemble (`31fa23d`).
   - Retour arrière : `dpl_HkUnJsqTQBAewHEVvyX8MPwQW7Lp` (661ef1f).
   - Aucun risque sur les données.
2. **Migration 0129 en production** :
   - nécessite une sauvegarde complète restaurée avec le verdict « COMPLET » et votre autorisation explicite ;
   - retour arrière prêt (`supabase/migrations/rollback/0129_bsh_secret_stories_rollback.sql`), déjà rejoué dans la chaîne complète sur base jetable ;
   - **jamais** de `supabase db push`.
3. **Ouvrage en production** : copie de l'ouvrage depuis bellaia-test vers la production, privée, réservée à la fondatrice.
   - Elle passerait par la même méthode contrôlée que l'import de test : jeton à usage unique, puis fonction supprimée.
   - Contrôle du nombre de chapitres, versions, personnages et repères avant et après.
   - Uniquement sur votre GO.

## Parité BSH Edit / Bella'Studio Éditions (état réel du moteur commun `editorial/publishingEngine.ts`)
Les deux maisons utilisent les **mêmes moteurs**, avec des bibliothèques, utilisateurs et permissions séparés (règles d'accès RLS et liste blanche d'espaces : le Voice Studio refuse tout ouvrage adulte).

| Capacité | État réel |
|---|---|
| Bibliothèque, manuscrits et versions | développé |
| Writing Studio | développé |
| Voice Studio, dictée | testé en simulation |
| Correction et reformulation (règles, IA non activée) | testé en simulation |
| Collaborateurs et missions | testé sur base isolée |
| Personnages, univers, chapitres, saisons, cohérence | en cours |
| Illustrations, mise en page, lecture numérique | en cours |
| Exports | Word réel ; PDF partiel ; EPUB et KDP non faits |
| Audio Studio, Video ou Cinema Studio, couvertures | à commencer |
| Droits, catalogue et abonnements, statistiques, publication programmée | à commencer |

Les capacités « à commencer » ne sont présentées nulle part comme opérationnelles.
