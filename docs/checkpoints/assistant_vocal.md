# Checkpoint : Bellaïa Personal Intelligence et jeux intégrés

**Dernière mise à jour :** 10/12/2026.

## Fichiers
- **Assistante** :
  - `src/modules/assistant/` : `intentions.ts`, `cerveau.ts`, `memoire.ts`, `BellaiaVoix.tsx` ;
  - `src/lib/voix/syntheseVocale.ts` ;
  - route `src/app/voix/`.
- **Jeux** : `src/modules/jeux/` : `lecteur.ts`, `LecteurJeu.tsx`, `catalogue.ts`, `CentreJeux.tsx`.
- **Migrations** : `0162_bellaia_memoire`, `0163_jeux_ressources`, avec leur retour arrière ; tests dans `supabase/tests/0162_0163`.
- **Dépôt privé** : `environnement_test.yml`, étape `jeux`.

## Tests
- Unitaires : 31/31, 14/14, 13/13 (lecteur), 14/14, 12/12.
- Simulateur :
  - `t_voix` 21/21 ;
  - `t_signature` 23/23 ;
  - aperçus 9/9 et 14/14 ;
  - missions 13/13 ;
  - Ti-Code 7/7.

## bellaia-test
0162 et 0163 appliquées ; jeux chargés (exécutions 48557945871 et 48557960862).

## Prochaine action
1. Recette sur iPhone réel par la fondatrice (préversion).
2. Brief quotidien planifié côté serveur.
3. Paquet du lot A2.
