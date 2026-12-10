# Inventaire des jeux et audit Mo Ti-Péyi (10/12/2026)

**Méthode.** Les sources vérifiées sont :
- le dépôt (branche de travail et `main`), y compris tout l'historique Git ;
- la base de production, en lecture seule ;
- le Drive, par recherche par nom.

Rien n'a été supprimé ni recréé.

## 1. Mo Ti-Péyi : pourquoi tout est à zéro

L'écran « Éditions → Mo Ti-Péyi » (`src/modules/motipy/MoTiPeyiF.tsx`, en production) est un **tableau de pilotage administrateur**. Il ne contient pas de jeu jouable.

| Compteur affiché | Ce qu'il lit réellement | Valeur en production | Explication |
|---|---|---|---|
| **0 / 960 cartes** | Lignes de `bellaia_documents` avec `module = MOTIPY` | 0 ligne, et aucune n'a jamais existé | « 960 » est un **objectif** codé en dur : 8 familles × 120 cartes. Ce n'est pas une donnée perdue. |
| **0 validée** | Les mêmes lignes, avec le statut validé | 0 | Rien à valider tant qu'aucune carte n'est créée. |
| **0 commande** | `bellaia_commandes` avec `bu = MOTIPY` | 0 | Aucune vente Mo Ti-Péyi n'a été enregistrée. |
| **Familles** : Déplacements, Actions, Nature, Conditions, Boucles, Débogage, Événements, Récompenses | Comptage par famille dans `bellaia_documents` | 0 / 120 chacune | Ce sont les 8 familles prévues du jeu de cartes de programmation. « Débogage 0/120 » signifie : 0 carte créée sur 120 prévues. |

**Conclusion.** Les zéros sont exacts : le contenu n'a jamais été produit dans l'application. Aucune perte de données ni ancienne version cachée n'a été trouvée, ni dans l'historique Git, ni en base, ni sur le Drive.

Le contenu pédagogique qui existe est ailleurs :
- `bibliotheque_fiches` : 119 fiches ;
- `histoires_tomes` : 35 tomes ;
- `histoires_scenes` : 47 scènes.

**Correction proposée (lot A2).** Remplacer « 0 / 960 » par « 0 créée · objectif 960 » et relier les familles au moteur de Ti-Code Péyi. Il partage les mêmes notions : déplacements, boucles, débogage.

## 2. Inventaire des jeux

| Jeu | Emplacement | État réel | Fonctions présentes | Manques | Joueurs | Appareils | Sauvegarde |
|---|---|---|---|---|---|---|---|
| **Ti-Code Péyi** | Branche : `src/modules/jeux/ticode/`, route `/jeux/ti-code-peyi` | **Jouable** (testé sur simulateur iPhone 13, 7/7). Créé le 10/12 : aucun code n'existait auparavant | 5 niveaux (séquence, obstacle, eau et fleur, boucle, débogage) ; Ti-Colibri animé ; commandes en icônes ; « Répète » ; « Trouve et corrige l'erreur » ; voix (synthèse de l'appareil) ; sons ; étoiles | Niveaux 6 et suivants ; décors plus riches ; espace parent ou enseignant ; musique | Solo | Téléphone, tablette, ordinateur (web) | Sur l'appareil (`localStorage`) |
| **Mo Ti-Péyi, jeu de cartes** | Branche : `src/modules/motipy/JeuCartes.tsx`, `src/lib/motipyJeu.ts` | Prototype, réservé à la fondatrice | Tours relatifs, fruits, plateau | Visuels en émojis à remplacer ; fusion prévue avec le moteur Ti-Code | Solo | Web | Aucune |
| **Mo Ti-Péyi, atelier de fiches** | Branche : `src/modules/motipy/atelierGS/` | Outil de création de fiches (écriture cursive), pas un jeu | Modèles, police de tracé, rendu | — | — | Web | — |
| **Mo Ti-Péyi, pilotage** | **Production** : `MoTiPeyiF.tsx` | Tableau administrateur vide (voir § 1) | Compteurs, familles | Contenu | — | — | — |
| **L'Odyssée Guyanaise** | — | **N'existe pas en code.** Le nom figure seulement dans `marques.ts` et la documentation. À ne pas confondre avec le pôle commercial Bella'Odyssée (`OdysseeF.tsx` : boutique, agenda, prestations) | — | Tout : 22 communes, carte, quêtes | — | — | — |
| **Moovii** | — | **N'existe pas en code** (nom de marque seulement) | — | Tout | — | — | — |
| **BSH Secret Games** | **Production** : `/bsh/secret-games` | Jouable, adulte, en production | Choix de jeux, tirage de cartes animé, **multijoueur tour par tour** (0082), resynchronisation après coupure réseau, « Quitter » libère la place | Modernisation graphique demandée | Multi, en ligne | Web, iPhone | Base (parties) |
| **BSH Secret World** | Branche : `/bsh/secret-world`, `src/modules/bshMonde/monde.ts` | Phase 1 : monde isométrique en Canvas 2D (Grand Hall, Red Room), déplacement | Exploration de 2 salles | 3D, avatars, Manoir d'environ 20 pièces, multijoueur, voix | Solo | Web | Aucune |

**Recherche sur le Drive.** Aucun fichier de jeu n'a été trouvé : ni code, ni maquette de Ti-Code, d'Odyssée ou de Moovii. Seuls des documents généraux mentionnent ces noms.

## 3. Bellaïa Play : organisation retenue
- **Jeunesse** : routes publiques `/jeux/*` (Ti-Code Péyi aujourd'hui ; Mo Ti-Péyi, Odyssée et Moovii ensuite). Sans compte, sans données personnelles, sans lien vers BSH, `noindex` tant que ce n'est pas validé.
- **Adultes** : uniquement dans Bella'Secret Home (`/bsh/*`), derrière les contrôles d'accès BSH existants. Aucun lien entre les deux univers.
- **Administration** (fondatrice) : pilotage dans l'application (Mo Ti-Péyi, BSH Jeux Studio). La salle de jeu reste séparée.
- **Technique gratuite** : SVG, Canvas et Web Audio aujourd'hui ; Three.js (licence MIT) pour Secret World 3D ; Supabase Realtime (déjà inclus) pour le multijoueur. Aucune dépense.

## 4. Preuves Ti-Code Péyi (simulateur iPhone 13, pas un iPhone réel)

Les captures sont dans `docs/jeux/captures/` :
- `ticode_1_accueil.png` : accueil, 5 niveaux ;
- `ticode_2_programme.png` : programme composé ;
- `ticode_3_reussite.png` : réussite, 3 étoiles ;
- `ticode_4_erreur.png` : erreur signalée sur le Fromager ;
- `ticode_5_progression.png` : progression conservée après rechargement.

Tests :
- moteur : `tests/unit/t_ticode.js` 17/17 ;
- parcours : `tests/iphone/t_ticode.js` 7/7 ;
- TypeScript : 0 erreur.

**Avis honnête sur le rendu.** L'illustration est propre et originale : ciel, canopée, fougères, Fromager, eau animée, colibri aux ailes battantes. Elle reste **en dessous de la référence qualitative** demandée : tuiles plates, sol d'un seul ton, pas de profondeur ni d'éclairage. Le passage au niveau « premium » viendra ensuite : textures, lumière, parallaxe, transitions.
