# Bella'Studio Éditions : bibliothèque d'illustrations

**État au 16/12/2026 : développé et testé.**
- Tests : unitaires, simulateur iPhone, et base `bellaia-test` avec retour arrière.
- L'aperçu privé est disponible : `/apercu/illustrations`.
- La migration 0176 est préparée, **non appliquée**. Elle attend un GO spécifique.
- **Aucune illustration n'est validée ni publiée.**

**Décision de la fondatrice (16/12) :**
- les illustrations réalistes manquantes seront produites avec ChatGPT ;
- on ne revient pas sur les restrictions de téléchargement de Canva ;
- les protections de l'environnement ne sont pas contournées.

La bibliothèque est prête à recevoir ces images, à l'unité ou par lot.

## Principe

Il existe une seule bibliothèque, commune à tous les modules autorisés : fiches, imagiers, abécédaires, livres, cartes éducatives, jeux et supports imprimables.

Une illustration n'est réutilisable dans un brouillon qu'une fois **validée par la fondatrice**.

**Les 17 catégories :**
1. Alphabet
2. Fruits
3. Légumes
4. Animaux
5. Insectes
6. Flore
7. Objets du quotidien
8. Moyens de transport
9. Métiers
10. Monuments
11. Paysages
12. Culture guyanaise
13. Traditions
14. Personnages
15. Alimentation
16. Monnaie
17. Éléments scolaires

**Fiche d'une illustration :**
- identifiant unique (`ILL-<CODE>-0001`) ;
- nom, catégorie, mots-clés ;
- source, droits d'usage ;
- dimensions d'origine et empreinte du fichier ;
- statut ;
- historique des versions ;
- liste des supports qui l'utilisent.

**Statuts :**
- à produire ;
- brouillon ;
- pilote ;
- validée ;
- refusée ;
- archivée.

## Règles de qualité (contrôlées par le code et par la base)

- **Une miniature n'est jamais agrandie.** Tout fichier dont le plus grand côté fait moins de 800 px est refusé à l'import. Un fichier déclaré « agrandi » est refusé, quelle que soit sa taille.
- **Résolution contrôlée à la taille réelle d'impression.** Il faut au moins 300 dpi dans le cadre où l'image est posée.
- **Taille minimale des cadres**, pour que l'enfant reconnaisse le sujet. Ce sont des propositions à valider :

  | Support | Cadre minimal |
  |---|---|
  | Fiche | 35 mm |
  | Imagier | 60 mm |
  | Abécédaire | 50 mm |
  | Livre | 50 mm |
  | Carte | 40 mm |
  | Jeu | 25 mm |
  | Imprimable | 35 mm |

- **Les vignettes actuelles des fiches GS-CP (21 × 21 mm) sont signalées trop petites.** C'est une décision de mise en page à prendre avec la fondatrice.
- **Les doublons sont refusés** : la même empreinte de fichier ne peut pas être importée deux fois.
- **La source et les droits sont obligatoires.** Une image dont les droits ne sont pas vérifiés, ou dont les conditions de l'outil génératif restent à vérifier, ne peut pas être validée.

## Remplacement contrôlé et réversible

Le remplacement passe par trois étapes :
1. un **plan** est d'abord proposé ;
2. il est appliqué seulement après confirmation ;
3. il peut être annulé grâce à son journal.

Le plan traite chaque usage selon son cas :

| Cas | Effet |
|---|---|
| Brouillon | Remplacé par la nouvelle version validée |
| Document publié | **Jamais modifié en silence** : marqué « à republier manuellement » |
| Cadre trop petit pour la nouvelle image | Refusé pour qualité |

Les versions précédentes sont conservées.

Dans la base, deux protections existent :
- les versions sont en **ajout seul** ;
- un déclencheur interdit de changer l'image d'un usage publié.

## État de l'alphabet

| Version | Contenu | Statut |
|---|---|---|
| v1 | 26 pictogrammes vectoriels | **Refusés**, archivés dans `scripts/pedago/archives/illustrations_alphabet_vectorielles_REFUSEES/` |
| v2 | 6 pilotes Canva (A, B, C, I, T, Z) | Pilotes, **non validés** |

Les originaux haute définition des pilotes Canva sont dans le compte Canva de la fondatrice. Les copies locales ne sont que des aperçus de 200 px : elles ne seront jamais utilisées pour l'impression.

**La production finale est confiée à ChatGPT.**

Les 20 autres lettres sont au statut « à produire ».

## Fichiers

| Fichier | Rôle |
|---|---|
| `src/modules/illustrations/bibliotheque.ts` | Règles pures : catégories, contrôle d'import, résolution, validation, plan de remplacement, annulation, recherche |
| `src/modules/illustrations/registreInitial.ts` | Les 26 sujets de l'alphabet et leurs usages GS-CP |
| `src/modules/illustrations/BibliothequeIllustrations.tsx`, `src/app/apercu/illustrations/page.tsx` | Aperçu privé : synthèse, recherche, filtres, détail, import (en mémoire seulement) |
| `supabase/migrations/0176_bibliotheque_illustrations.sql` (+ `rollback/`, `supabase/tests/0176_essai_bellaia_test.sql`) | Tables, déclencheurs, RLS, compartiment privé |
| `tests/unit/t_illustrations.js` | 23 tests |
| `tests/iphone/t_maintenance.js` (E12 à E16) | Écrans de la bibliothèque sur iPhone 13 |

## Preuves

| Contrôle | Résultat |
|---|---|
| Unitaires | 23/23 |
| `bellaia-test` | 0176 répétée 14/14, annulée, sans résidu |
| Simulateur | 5/5 (E12 à E16 : 26 sujets, aucun validé ; filtre pilote ; versions et cadre trop petit ; import par lot avec miniature refusée ; aucun débordement) |
| TypeScript | 0 erreur |
| Capture | `docs/bellaia-one/captures/maintenance/bibliotheque_illustrations.png` |
