# Checkpoint — Mo Ti-Péyi V4 et atelier recettes (25/12/2026)

## Mo Ti-Péyi V4
- **Archive privée** (`bellaia-sauvegardes`) :
  - 9a9d773 : originaux V4 et sources des recettes ;
  - 8c3d860 : analyse individuelle des 101 références ;
  - 2664f93 : 18 fiches V4 + corrigés (PDF couleur, économie, corrigés) + police OFL.
- **Code** (branche) : `controleQualite.ts`, `gabaritsV4.ts`, `OngletGabarits.tsx`, `scripts/editions/fiches_v4_*`.
- **Tests** : unitaires 70/70 ; simulateur 26/26 ; non-régression atelier 59/59.
- **Bilan** : 18 fiches créées, 0 bloquée, 5 en vérification humaine, 0 validée. Fiches V3 001–137 inchangées.
- **Vérifications humaines** :
  - créole (relecture créolophone) ;
  - tracés cursifs sur épreuve imprimée ;
  - traductions EN / ES ;
  - illustrations des imagiers à placer depuis la banque validée.
- **Bloqué** : les images de référence ne sont pas versées dans le compartiment privé de production (pas de clé serveur, jamais demandée). Import possible par Atelier pédagogique › Importer.

## Atelier recettes (Bella'Food et Vil'Dor)
- **Audit** : l'existant est conservé.
  - Atelier d'import unique (photos, PDF, dictée, stockage privé, anti-doublon) ;
  - calculs (`calculs.ts`), allergènes, versions ;
  - Vil'Dor : atelier entreprise (0151).
  - Aucune reconstruction.
- **Ajouts** :
  - `food/lotsRecettes.ts` : contrôles exclus / à vérifier / lacunes, doublons (référence, titre normalisé, empreinte d'ingrédients), échelle, coût, marge et liste de courses avec inconnues, CSV, texte dicté, `peutValider` ;
  - `food/ImportLotsRecettes.tsx` (Food › Import), qui écrit dans food_recettes en brouillon (RLS fondatrice 0049, aucune migration).
- **Tests** : unitaires 77/77 (données inventées) ; simulateur iPhone 13 et Pixel 7 17/17.
- **Aperçu à blanc des lots 01, 03, 04 et 05** (51 fiches) :
  - 49 à créer en brouillon, dont 0 doublon et 0 rattachement ;
  - 2 refusées (références alcoolisées marquées non éligibles) ;
  - second passage : 0 création.
  - Le plan détaillé est dans le dépôt privé (`sources_privees/recettes_2026-12-25/`).
- **Points « à vérifier »** : vanille liquide ou extrait, gélatine des chamallows, vinaigre de cidre, sauces soja, décors, fromage à présure, nom « saucisson sucré » (aucun porc, renommer avant toute vente).
- **Non importé** : veille tarifaire (43 observations) et 12 idées de génoises. Ils restent dans le dépôt privé, faute de structure dédiée.
- **Lot 02** : non reçu.

## Production
- 5b75a38 servie le 25/12 (vérifiée par /api/version) : commits b058cd9 (atelier V4) et 5b75a38 (recettes) sur main. Code seul, sans migration. Retour arrière : 1f30e67.

## Prochaine action
1. Geste de la fondatrice : Food › Import › Lots de recettes structurés, choisir les 4 fichiers JSON, importer.
2. Valider les fiches une à une.
