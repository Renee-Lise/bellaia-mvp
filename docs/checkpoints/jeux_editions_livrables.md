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
