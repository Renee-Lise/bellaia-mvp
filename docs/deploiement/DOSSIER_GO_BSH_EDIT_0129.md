# Dossier GO unique : BSH Edit en production (migration 0129 et ouvrage privé)

État au 10/12/2026. **Contrôles terminés. Rien n'est encore appliqué en production.**

## Ce que le GO autorise, et rien d'autre

1. **Appliquer la migration `0129_bsh_secret_stories.sql` à la base de production.**
   - La migration est additive : elle ne modifie aucune table existante.
2. **Copier l'ouvrage « Entre deux hommes et un secret » de bellaia-test vers la production.**
   - Copie privée, réservée à la fondatrice, sans publication.
3. **Vérifier ensuite les droits par profil en production**, en lecture seule.

## Ce que le GO n'autorise pas

- Aucune publication, vente ou mise à disposition des clientes. Les 3 œuvres restent privées et non publiées.
- Aucune activation de paiement, d'abonnement ou d'IA payante.
- Aucune attribution de permission à une autre personne.
- Aucune autre migration.

## Contrôles effectués

| Contrôle | Résultat | Où |
|---|---|---|
| Migration rejouable sans effet (appliquée deux fois) | OK | Base PostgreSQL 16 jetable, `supabase/tests/0129_secret_stories/resultats_2026-12-10.txt` |
| Droits par profil : fondatrice, collaboratrice autorisée, assistante, clientes, mineure, âge non vérifié, visiteuse, abonnées expirée et résiliée | **100/100** conformes | Même fichier |
| Retour arrière | Structure **identique** à l'état initial ; profils intacts | Même fichier |
| Réapplication après retour arrière | Structure identique à la première application | Même fichier |
| Prérequis en production (lecture seule, 10/12) | `profiles.age_verifi`, `profiles.date_naissance`, `bellaia_permissions`, `is_fondatrice()`, `a_permission()` et `storage.buckets` présents ; **aucun** objet `ss_*` ni compartiment `secret-stories-prive` existant | Supabase |
| Ouvrage source (bellaia-test) | 1 collection, 3 œuvres, 51 chapitres, 51 versions, 6 personnages, 22 repères chronologiques ; empreintes **conformes à l'état validé** | Workflow privé `bsh_edit_production.yml`, étape `verifier` (exécution 48444685501) |
| Confidentialité de l'ouvrage | 3 œuvres privées, 0 publiée ; aucun compte rattaché | bellaia-test |
| Déclencheurs | Le versionnage ne se déclenche qu'à la modification (aucun doublon à l'insertion) ; la garde de publication est sans effet sur des œuvres privées | bellaia-test |
| Sauvegarde | COMPLÈTE et restaurée le 09/12 à 23 h 21 UTC (exécution 48428666461). Une nouvelle sauvegarde sera lancée juste avant l'opération | Dépôt privé |

## Procédure, dans l'ordre

1. **Sauvegarde complète fraîche.** Elle doit réussir en entier (sauvegarde, vérification, rétablissement), sinon on s'arrête.
2. **Migration 0129.**
   - Elle est appliquée à la base de production par l'outil de migration Supabase. **Jamais** par `supabase db push`.
   - Contrôle immédiat : présence des tables `ss_*` et du compartiment privé, lecture d'un profil par chaque rôle.
3. **Copie de l'ouvrage.** Workflow privé `bsh_edit_production.yml`, étape `copier_ouvrage`, avec la confirmation écrite `GO-FONDATRICE-OUVRAGE`. Cette étape :
   - refuse de s'exécuter si les tables de production ne sont pas **vides**, ce qui exclut tout écrasement ;
   - refuse si bellaia-test ne correspond plus aux empreintes validées ;
   - vide toutes les colonnes de compte (aucun compte de test en production) ;
   - insère les 6 tables dans **une seule transaction**, recalcule les empreintes et **annule tout** si une seule diffère ;
   - n'affiche, ne journalise et ne conserve aucun texte : fichiers temporaires effacés, aucun artefact.
4. **Contrôle final.**
   - Comptages et empreintes identiques à bellaia-test.
   - 0 œuvre publiée.
   - Une cliente adulte, une mineure et une visiteuse ne voient **rien** du studio.
5. **Recette sur iPhone par la fondatrice.** Bella'Secret Home → BSH Edit : l'ouvrage, ses 51 chapitres, ses personnages et sa chronologie sont visibles.

## Retour arrière

| Ce qu'on annule | Comment | Effet |
|---|---|---|
| La copie | `delete` des 6 tables `ss_*` (contenu copié uniquement) | La migration reste en place |
| La migration | `supabase/migrations/rollback/0129_bsh_secret_stories_rollback.sql` | Testé à l'identique sur base jetable |
| Tout | Restauration de la sauvegarde de l'étape 1 | — |

Aucune donnée existante n'est touchée par 0129, qui est purement additive.

## Coût

0 €. Ni service ni API payants. Le stockage du texte de l'ouvrage reste très en dessous des limites de l'offre gratuite.

## Parité avec Bella'Studio Éditions (après le GO)

Les deux maisons s'appuient sur le même moteur commun, avec des contenus, utilisateurs et permissions séparés.

| Disponible | Prochaines étapes |
|---|---|
| Bibliothèque | Export EPUB et préparation KDP |
| Écriture | Couvertures |
| Versions | Audio Studio |
| Personnages | Cinema Studio |
| Chronologie | Droits |
| Export Word | Ventes et abonnements (après décision sur le paiement) |
