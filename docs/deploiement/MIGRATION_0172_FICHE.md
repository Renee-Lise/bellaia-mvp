# Fiche de décision actualisée : migration 0172 et cahier GS-CP (21/12/2026)

**Deux décisions distinctes, à ne pas confondre :**
1. **Intégration privée en brouillon** : appliquer 0172 en production, déposer les PDF en privé et importer les 117 fiches en brouillon. Rien n'est visible des familles ni des enfants. **C'est le GO demandé.**
2. **Publication commerciale** : décision ultérieure, fiche par fiche, après les validations pédagogiques et graphiques ci-dessous. **Non demandée.**

## État mesuré le 21/12 sur bellaia-test (0172 appliquée, procédure privée)

| Vérification | Résultat |
|---|---|
| Fiches | **117 identifiants distincts (001 à 117)**, toutes en **brouillon** ; 1 collection en brouillon |
| Exercices et corrigés | **200 exercices**, **200 corrigés** |
| Protection des réponses | table des corrigés **inaccessible depuis le navigateur** : sécurité par ligne active, aucune règle, aucun droit pour un visiteur ou un compte connecté ; vérifiée par requête des droits |
| Fuite vers l'enfant | tests de fuite verts : aucun corrigé reçu ni affiché (simulateur 22/22) ; la vérification d'une réponse passe par le serveur |
| Versions et réimport | import idempotent, 2 passages sans doublon |
| Tests automatiques | GS-CP 24/24, atelier pédagogique 47/47 |

## Permissions parent, enfant et enseignant

- **Avant publication** : la fondatrice seule voit les fiches. Les règles exigent une fiche **et** une collection au statut « publié ».
- **Après publication** : un compte connecté, parent ou enseignant, lit les fiches et exercices publiés, jamais les corrigés.
- **Vue enfant** : passe par le compte de l'adulte. Il n'existe **aucun compte enfant** et aucune donnée d'enfant n'est collectée. La progression est enregistrée au nom du compte qui l'utilise, visible par lui seul.
- **Rôle « enseignant » distinct** : **n'existe pas** aujourd'hui, il est traité comme un parent. Si un rôle séparé est voulu, c'est une décision à prendre.

## Ce qui reste avant toute publication commerciale

| Point | État |
|---|---|
| Illustrations réalistes | registre des 26 sujets initialisé en production (21/12, aucune image validée). Cadres de 35 à 45 mm prévus ; images à livrer (ChatGPT) puis à valider |
| 26 réponses de l'alphabet visibles sur les fiches | procédé de caviardage prêt ; pilote 6/26 (A, B, C, K, L, S) ; **20 restantes**, à faire avec les nouvelles illustrations |
| Cursive scolaire | 2 fiches guidées par l'adulte ; police **Marelle (licence OFL)** à tester (liaisons, accents, export PDF) avant les 26 fiches cursives |
| PDF imprimables | générés et archivés sur le Drive privé ; **pas encore déposés** dans le compartiment privé `pedago-cahiers` (ce dépôt fait partie de l'intégration privée) |
| Formulations proscrites | « modèle », « repasse », « recopie », « continue seul » : absentes des consignes et du PDF enfant (contrôle `controler_gscp.py`) |
| Monnaie | représentations de jeu ; une version réaliste conforme aux règles de la BCE reste à produire |
| Contrôle pédagogique | matrice sources → compétences → fiches faite ; validation de la fondatrice à donner, fiche par fiche |

## Application en production (si GO)

1. Sauvegarde complète COMPLET avant.
2. Application de 0172 par l'outil de migration ; contrôles : tables, règles, corrigés inaccessibles, compartiment privé.
3. Sauvegarde complète COMPLET après.
4. Import des 117 fiches en brouillon : 2 passages, aucun doublon.
5. Dépôt privé des PDF.
6. Mise en production du code du cahier (lot E1) : les écrans existent déjà sur la branche, testés.

Le fichier `0172` est déjà sur `main` comme fichier de référence. Il n'est **pas appliqué** en base de production.

**Retour arrière** : `rollback/0172_pedago_cahiers_rollback.sql`, testé sur bellaia-test.

**Décision demandée : GO / NO GO pour l'intégration privée en brouillon (0172, import et lot E1), sans aucune publication.**
