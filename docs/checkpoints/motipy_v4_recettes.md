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

## Lots 02 et 06, idées et veille (25/12, suite)
**Reçus** : lot 02 (88 fiches), lot 06 (38 fiches, 30 idées, menu de veille historique de 24 lignes et 2 forfaits). Originaux et plan dans le dépôt privé, commit 721cff6 (`sources_privees/recettes_2026-12-25/`).

**Base réelle**, lue en lecture seule : 306 fiches, aucune issue des lots, 1 fiche validée. Les 9 mayonnaises du lot 01 existent déjà : elles sont à arbitrer et ne seront pas recréées.

**Plan réel des 6 lots** : 177 reçues → 161 à créer, 10 à arbitrer, 6 refusées.

| Lot | À créer | À arbitrer | Refusées |
|---|---|---|---|
| L01 | 1 | 9 | 0 |
| L02 | 84 | 1 (caramel vanille = mêmes ingrédients que REC-L02-083) | 3 (jambon, canard, chorizo) |
| L03 | 8 | 0 | 1 |
| L04 | 13 | 0 | 1 |
| L05 | 18 | 0 | 0 |
| L06 | 37 | 0 | 1 (jambon) |

**Règles ajoutées** (`lotsRecettes.ts`) :
- « sans alcool » / « virgin » est retiré du contrôle du titre seulement. Un ingrédient désalcoolisé reste refusé.
- Noms de cocktails à renommer.
- Crustacés et mollusques (dont la sauce d'huître) à confirmer par la fondatrice.
- Sauce poisson et kimchi.
- Teriyaki.
- Marques tierces.
- Validation sanitaire : riz, huile à l'ail, préparations glacées.
- Ingrédient exclu « optionnel » retiré du brouillon, la source restant intacte (kirsch de la forêt noire).
- Fragment d'ingrédient signalé.
- Doublons à l'intérieur d'un envoi.
- Rapprochements du lot repris en note.
- Contraintes de la source reprises en note.
- Univers multiples : Bella'Food, Vil'Dor Pâtisse, Bella'Events.

**Espace « Idées et veille »** (`ideesVeille.ts` et `IdeesVeille.tsx`, Food › Import) :
- **Idées** : 42 idées (12 génoises, 20 briochettes, 10 salades de fruits). 2 portent une marque, à renommer.
- **Veille** : 69 observations (43 prix en euros, 24 lignes de menu historique, 2 forfaits en « frs » non convertis). 7 ne sont pas éligibles.
- **Fiche technique depuis une idée** :
  - champs : grammages, rendement, 14 allergènes plus une case « vérifiés », prix d'achat saisis, coût, marge, coefficient, prix proposé ;
  - la fiche est créée en brouillon avec les tags `idee:`, `prix_propose_non_valide` et `a_valider` ;
  - aucun doublon ; création bloquée si la base est illisible.
- **Stockage** : copie privée sur l'appareil. La migration 0183 (stockage serveur) est préparée et testée sur base jetable, sans GO.

**Tests** :

| Suite | Résultat |
|---|---|
| Unitaires t_lots_recettes | 107/107 |
| Unitaires t_idees_veille | 43/43 |
| Unitaires pilotage | 35/35 |
| Unitaires import, Food, Vil'Dor, V4 | sans régression |
| TypeScript | 0 erreur |
| Simulateur iPhone 13 et Pixel 7, idées et veille | 19/19 |
| Simulateur lots | 17/17 |
| Simulateur gabarits | 26/26 |
| Simulateur photo Food | 8/8 |

**Mo Ti-Péyi V4** : non modifié dans ce chantier.

**Prochaine action** :
1. Mettre en production le code F-IDEES.
2. Geste de la fondatrice : importer les 6 lots, arbitrer les 10 doublons, charger idées et veille.
3. GO éventuel pour 0183.

**Production (25/12, 03:02 UTC)** : la version 5aca72a est servie (vérifiée par /api/version).
- Commits sur main : b01351c (code F-IDEES) et 5aca72a (fichier 0183, NON appliqué).
- Code seul. Retour arrière : 5b75a38 (dpl_8ac2XuS8h7yBLVkixiiS1Z3hxHju).
- Contrôles sur la version de production : unitaires, TypeScript 0 erreur, compilation, simulateur (idées 19/19, lots 17/17, gabarits 26/26, photo 8/8, atelier 59/59).
