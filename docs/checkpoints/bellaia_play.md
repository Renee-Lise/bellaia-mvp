# Checkpoint : Bellaïa Play (jeux)

**Dernière mise à jour :** 10/12/2026.

## Fichiers
- `src/modules/jeux/ticode/moteur.ts` : moteur pur (niveaux, exécution, étoiles, progression).
- `src/modules/jeux/ticode/TiCodePeyi.tsx` : scène SVG, commandes, voix, sons.
- Route : `src/app/jeux/ti-code-peyi/` (page + client, `noindex`).
- Tests : `tests/unit/t_ticode.js` (17/17) et `tests/iphone/t_ticode.js` (7/7, simulateur iPhone 13).
- Documentation : `docs/jeux/INVENTAIRE_JEUX_ET_AUDIT_MOTIPY.md` et `docs/jeux/captures/`.

## Progression
- Ti-Code Péyi : 5 niveaux jouables.
- Mo Ti-Péyi : audité (compteurs exacts, aucun contenu).
- Inventaire des jeux fait.

## Blocages
- Pas en production : lot A2 (aucune migration nécessaire).
- Rendu graphique : en dessous de la référence premium.

## Prochaine action
1. Hub `/jeux`, réservé à la jeunesse.
2. Niveau premium du décor : textures, lumière, parallaxe.
3. Fusion du moteur avec `motipyJeu` ; correction du libellé « 0 / 960 ».
4. Odyssée Guyanaise : prototype de carte des 22 communes.
5. Secret World 3D (Three.js) et test sur 2 appareils.
