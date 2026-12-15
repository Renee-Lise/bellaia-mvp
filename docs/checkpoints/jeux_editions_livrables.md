# Checkpoint : livrables visuels et fonctionnels, jeux et collections (P2-P3)

## 15/12/2026 — Mo Ti-Péyi, jeu de cartes de programmation : série 1 (branche, non déployé)
- **Fichiers**
  - `src/modules/motipy/cartesSerie1.ts` : 8 familles, 14 cartes, dessins vectoriels et avancement réel.
  - `CarteMotipy.tsx` : carte 63 × 88 mm, pastille de jeu, dos, pièces du plateau.
  - `GalerieCartes.tsx` : galerie, avancement par famille, bouton « Planche A4 ».
  - `plancheCartes.ts` : PDF A4 recto verso, 9 cartes par page, traits de coupe ; même générateur pour l'écran et le script.
  - `JeuCartes.tsx` : vraies cartes au lieu des émojis, plateau dessiné, onglets « Défis » et « Les cartes ».
  - `jeux/catalogue.ts` : fiche mise à jour.
- **Règles**
  - Chaque carte correspond à une commande du moteur `motipyJeu.ts` : ce qui est imprimé se joue à l'écran.
  - Familles Nature, Événements et Récompenses : **à créer**. Elles dépendent de contenus à rédiger et valider ; rien n'est inventé.
- **Tests**
  - t_motipy_cartes 14/14, t_motipy_jeu 23/23, t_jeux_catalogue 12/12, tsc 0, build OK.
  - Simulateur iPhone 13 t_jeu_cartes 19/19 : défis PS à CP, galerie, PDF téléchargé de 4 pages, aucune écriture, absent du compte Famille.
  - L'ancien test ouvrait « 📚 Éditions », bouton supprimé par la navigation Signature. Il ouvre maintenant la page `motipy`.
- **Livrables** (`docs/jeux/captures/motipy_serie1/`) : `planche_motipy.pdf` et captures.
- **Écart connu** : la tuile « 0/960 Cartes » du tableau Mo Ti-Péyi compte les fiches de `bellaia_documents`, pas les cartes de la série 1. Correction de libellé proposée : « 14 créées (série 1) · objectif 960 ».
- **Prochaine action** : livrables suivants, à savoir l'atelier pédagogique, les PDF et illustrations des collections, Ti-Code Péyi et BSH.

## 15/12/2026 (soir) — Mo Ti-Péyi série 2 + compteur à 6 étapes (branche)
- Moteur `motipyJeu.ts` : 4 nouvelles mécaniques. **Reculer** (sans se retourner), **demi-tour**, **si fruit**, **répète jusqu'au carbet** (boucle conditionnelle, arrêt sûr si la boucle ne fait pas avancer).
- 3 défis CP en brouillon (cp-4 à cp-6). La limite de cartes de chacun oblige à utiliser la nouvelle carte, ce que les tests prouvent.
- 4 cartes S2 avec dessins vectoriels originaux. Total : **18 cartes**, sans doublon de commande.
- Compteur en 6 étapes : créées 18, illustrées 18, intégrées 18, testées 18, **validées 0**, **publiées 0**. Ces deux dernières ne bougent que sur décision de la fondatrice.
- Tableau de bord Mo Ti-Péyi : la tuile « 0/960 » compte désormais les cartes du jeu. Les fiches en base sont affichées à part.
- Tests : moteur 31/31, cartes 18/18, catalogue 12/12, simulateur t_jeu_cartes 22/22. Planche A4 : 2 recto + 2 verso.

## 15/12/2026 (nuit) — Mo Ti-Péyi série 3 (branche, non déployée)
- **Moteur** (`src/lib/motipyJeu.ts`) :
  - crique (cases `eau`) : marcher dedans fait échouer, il faut sauter ;
  - animaux de passage (`animaux`, qui partent au bout d'un temps donné) ;
  - nouvelles cartes `sauter`, `attendre`, `si_animal`, `si_eau` ;
  - étoiles (3 si programme « parfait », sinon 2, 0 si échec) ;
  - 3 missions avec badge ;
  - solveur étendu (le temps fait partie de l'état quand il y a des animaux).
- **Correction d'un défaut existant** : dans la boucle « jusqu'au carbet », l'erreur réelle (obstacle, animal) était remplacée par « la boucle ne fait pas avancer ». Test 39 ajouté.
- **Défis** cp-7 à cp-10 (brouillons) : saut de la crique, agouti, tortues, deux criques. Chacun exige sa nouvelle carte, ce qui est prouvé par le solveur.
- **Cartes** S3-DEP-01, S3-ACT-01, S3-CON-01, S3-CON-02, illustrées en vectoriel : saut, sablier, empreinte, goutte.
  - Total : **22/960** créées, illustrées, intégrées et testées ; 0 validée ; 0 publiée.
- **Plateau** : crique, agouti et tortue dessinés (originaux, sans émoji).
- **Tests** : moteur 46/46 ; cartes 18/18 ; simulateur iPhone 13 t_jeu_cartes 25/25 ; tsc 0.
- **Captures** : `docs/jeux/captures/motipy_serie1/jeu_cp_serie3_*.png`.
- **Reste** :
  - cartes physiques Événements et Récompenses ;
  - validation éditoriale et graphique ;
  - les cartes restent en aperçu privé.
