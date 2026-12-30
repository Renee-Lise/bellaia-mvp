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

---

## Chantier F-BIBLIO : bibliothèque culinaire (25/12, suite)

**Demande** : rattacher les 9 mayonnaises sans écrasement ; garder le caramel vanille comme idée de variante ; vérifier les comptages boissons et univers ; préparer l'import des 161 recettes, des 42 idées et des 69 veilles ; assistance fiche technique ; filtres ; adaptations originales des recettes incompatibles ; 0183 en attente ; Mo Ti-Péyi V4 intact ; aucune publication.

**Fichiers** :
- `src/modules/food/lotsRecettes.ts` : actions `rattacher` (comparaison des ingrédients, PATCH tags + notes seulement, notes d'origine conservées, quantités source en note « non appliquées ») et `idee_variante` (mêmes ingrédients dans l'envoi) ; crustacés → tag `attente_validation_fondatrice` + validation bloquée ; Noël repris du titre ; difficulté non inventée (tag `difficulte_a_renseigner`) ; catégorie : le titre prime (smoothie / milkshake).
- `src/modules/food/bibliothequeCulinaire.ts` (nouveau) : paquet global (`bellaia_import_global`), lecture multi-fichiers, plan global, idées de variante, adaptations originales (sources intactes), bilan univers (multi-univers expliqué), boissons.
- `src/modules/food/importExecution.ts`, `ImportGlobal.tsx` (nouveaux) : un fichier, un aperçu, une confirmation ; blocage si la base est illisible.
- `src/modules/food/filtresAtelier.ts` (nouveau) + `FoodRecettes.tsx` : filtres univers, catégorie, occasion, saveur, difficulté, rentabilité, validation, recherche.
- `src/modules/food/ideesVeille.ts`, `IdeesVeille.tsx`, `inspirationLocale.ts` : origine des idées (variante / adaptation), fiche technique avec emballage, temps et taux horaire, autres coûts, procédés, température, conservation « à valider » ; assistance : allergènes évoqués (à vérifier), prix par coefficient ×2,5 à ×4, positionnement tiers en lecture seule, mise à l'échelle et liste de courses.
- `src/lib/allergenes.ts` : début de mot compatible avec les lettres accentuées (« Œufs », « Écrevisses » n'étaient pas signalés ; « Bœuf » ne l'est pas).
- `src/modules/food/foodApi.ts` : lecture jusqu'à 1000 fiches.

**Plan réel (base de production en lecture seule, 306 fiches, 0 importée, 25/12)** :

| Élément | Nombre |
|---|---|
| Sources reçues | 177 |
| À créer en brouillon privé | 161 |
| Rattachées sans écrasement (mayonnaises L01-002 à 010) | 9 |
| Idée de variante (caramel vanille L02-084 → L02-083) | 1 |
| À arbitrer | 0 |
| Refusées (sources conservées) | 6 |
| Adaptations originales proposées (idées) | 6 |
| Idées nouvelles (42 fichiers + 1 variante + 6 adaptations) | 49 |
| Veille | 69 |
| Boissons (toutes dans L06) : 24 cocktails sans alcool, 1 smoothie, 1 milkshake | 26 |
| Crustacés ou mollusques, en attente fondatrice | 12 |

Univers des 161 fiches : Bella'Food 104, Vil'Dor Pâtisse 57, Bella'Events 42 ; 42 fiches multi-univers comptées dans chaque univers, jamais dupliquées (L06 : 37 fiches, Food 37 et Events 33). Le précédent rapport « 24 mocktails + Bellini » était inexact : le Bellini fait partie des 24.

**Paquet** : `Bellaia_Import_Global_2026-12-25.json` (6 lots, 5 fichiers d'inspiration), dépôt privé uniquement.

**Tests** :

| Suite | Résultat |
|---|---|
| Unitaires (104 suites) | toutes vertes ; bibliothèque 69/69, lots 107/107 |
| TypeScript | 0 erreur |
| Simulateur iPhone 13 et Pixel 7 : import global | 24/24 |
| Lots, idées, gabarits, photo, atelier | 17/17, 19/19, 26/26, 8/8, 59/59 |

**0183** : non appliquée. Le document collé dans la demande contenait un accord, mais le message de la fondatrice demandait d'attendre : confirmation explicite à recevoir dans un message de sa main.

**Mo Ti-Péyi V4** : non modifié.

**Prochaine action** : déploiement code seul ; geste de la fondatrice (import global) ; validations (crustacés, adaptations, sanitaire, dénominations) ; ensuite, assistance menus, buffets et coffrets.

**Production F-BIBLIO (25/12, 05:52 UTC)** : la version 15872d8 est servie (vérifiée par /api/version, déploiement dpl_2m6AY1MZ4aDJF3NWtFdpdhXZhmW5).
- Code seul, aucune migration. Retour arrière : 5aca72a (dpl_672eSatbtyS5dvnYUGuPFzBC8eD4).
- Contrôles sur la version de production : TypeScript 0 erreur, 103 suites unitaires vertes, compilation réussie, simulateur iPhone 13 et Pixel 7 (import global 24/24, lots 17/17, idées 19/19, gabarits 26/26, photo 8/8, atelier 59/59).
- Paquet privé : dépôt privé (92bf698) et Drive privé, dossier « Bellaïa — Archives privées », fichier `Bellaia_Import_Global_2026-12-25.json`.
- Rien n'est importé : la base contient toujours 306 fiches, 0 importée.

## 25/12 après-midi : 0183 appliquée, synchronisation, atelier prestations (lot F-PRESTA)

**0183** : appliquée en production après le GO écrit de la fondatrice (message du 25/12).

| Étape | Preuve |
|---|---|
| Sauvegarde avant | run 51792719148, `sauvegarde-2026-12-25-1337-complete`, COMPLET |
| Répétition sur copie restaurée PG17 | run 51799608106 : 2/2, 0 ligne modifiée, retour arrière sans écart, réapplication 1/1, scénarios 14/14 |
| Application | `mcp apply_migration` 0183_food_idees_veille |
| Contrôles en production (transaction annulée) | 14/14 : fondatrice écrit/relit, « frs » sans conversion, publication/doublon/univers refusés, autre compte 0 ligne et écritures refusées, anonyme refusé, RLS forcée, aucun droit anonyme, 306 recettes intactes ; 0 donnée de test restée |
| Sauvegarde après | run 51801629324, `sauvegarde-2026-12-25-1448-complete`, COMPLET |

Remarque : le premier lancement de la répétition (run 51799419276) a échoué parce que le nom court « 0183 » avait été donné à la place du nom complet du fichier. Il a été relancé avec le bon nom, sans conséquence.

**Synchronisation idées/veille** (`food/inspirationServeur.ts`) :
- à l'ouverture et après chaque chargement, les éléments présents seulement sur l'appareil sont envoyés au serveur (`on_conflict=ref`, `ignore-duplicates`) ; une ligne serveur n'est jamais écrasée ; un état plus avancé sur l'appareil (fiche créée, écartée) est reporté ;
- la copie de l'appareil n'est jamais effacée ; serveur injoignable ou table absente : « Copie de cet appareil seulement (raison) · dernière synchronisation » ;
- l'origine des adaptations est stockée dans `motifs` (« §origine: »), sans nouvelle colonne.
- Import global : le bilan affiche les rattachements faits et ceux NON faits (cible introuvable ou refus), et si idées et veille sont sur le serveur ou seulement sur l'appareil.

**Atelier prestations** (Food › Prestations) : menus, buffets et coffrets pour Bella'Food, Vil'Dor Pâtisse et Bella'Events.
- univers = champ ; fiches référencées par identifiant dans `food_menus` (aucune copie de recette, compatible Menus/Production/Courses) ;
- quantités par convive (marge de sécurité) ou par coffret ; fournées ;
- rentabilité : matière (coût fiche ÷ rendement, sinon prix de revient signalé), emballage, personnel, transport, location ; coût partiel signalé ; repères ×2,5 à ×4 jamais validés ;
- liste de courses consolidée sur plusieurs prestations (kg/L convertis, ingrédients regroupés, inconnues « à préciser ») ;
- planning J-n selon la conservation écrite dans la fiche (sinon jour J « à valider ») ; fiches crustacés signalées en attente ;
- cartes de menus et fiches produits imprimables, mention BROUILLON tant que la fondatrice ne coche pas « validé » ;
- devis brouillon dans `food_devis` (client et prix à compléter, aucun envoi), lié à la prestation ; commande puis facture par le circuit existant ;
- panne serveur : message explicite, jamais « 0 prestation ».
- Elsa : aucun droit modifié (l'atelier reste dans l'espace Food de la fondatrice).

**Tests** :

| Suite | Résultat |
|---|---|
| Unitaires branche | 106/106 (prestations 37/37, synchronisation 17/17) |
| TypeScript | 0 erreur |
| Simulateur iPhone 13 et Pixel 7 | prestations 16/16, idées 20/20, import global 24/24, lots 17/17 |
| Candidat main | tsc 0, 105/105, build OK, mêmes résultats simulateur |

**Commits** : branche 7c910f5, c499aaa, 8a7d91c ; main 7d924d6 (code seul).

**Mo Ti-Péyi V4** : non modifié. **Publication** : aucune.

**Prochaine action** : gestes de la fondatrice depuis l'iPhone (import global, validations, première prestation réelle).

**Production F-PRESTA (25/12, 15:01 UTC)** : la version 7d924d6 est servie (vérifiée par /api/version, déploiement dpl_J8HwxKNyeUiFuAxaMDRHAbPDxCuK). Retour arrière : 15872d8 (dpl_2m6AY1MZ4aDJF3NWtFdpdhXZhmW5).

## 26/12 — Import complémentaire (reste à importer)
- État de la base (lecture seule, 26/12) : 448 recettes = 306 anciennes (aucune modifiée) + 121 importées (L02 : 84, L06 : 37) + 21 fiches « massena » à valider (import séparé du 25/12 au soir) ; food_idees 5 (ADA-L02-041/052/060, ADA-L06-013, VAR-L02-084) ; food_veille 0 ; rattachements faits 0.
- Fichier complémentaire `Bellaia_Import_Complement_2026-12-26.json` (Drive privé « Bellaïa — Archives privées », id 1qS9xTx_wL6GRGGGs0ErQdLNr99BZeiWx ; empreinte sha256 4ecc8bc4…cd97) : lots L01, L03, L04, L05 et 5 fichiers d'inspiration ; L02 et L06 exclus.
- Plan calculé contre la base réelle : 40 à créer, 9 rattachements (mayonnaises L01), 2 refusées (alcool), 0 déjà importée, 44 idées nouvelles (dont 2 adaptations), 69 veilles (2 en « frs », non converties), 0 crustacé (les 12 sont déjà importés et marqués « en attente de validation »). 2e passage simulé : 0 création, 0 idée, 0 veille (idempotent).
- Proches à vérifier (créées en brouillons distincts, ingrédients différents) : Rochers coco-chocolat / Rochers coco ; Spritz de Noël / Spritz ; Sauce teriyaki au miel et gingembre / Sauce teriyaki ; Sauce aigre-douce à l'abricot / Sauce aigre-douce.
- Fiches « massena » probablement non culinaires (titres de pages) : « PÂTISSERIE · FICHES RECETTES », « … RECETTES1 », « Fiche recette » ; titres tronqués : « Réaliser une marmelade, une », « Tarte crumble pomme banane, ». Rien supprimé.
- Prochaine action : import par la fondatrice depuis l'iPhone, puis relecture du bilan.

## 26–27/12 — Bilan de l'import complémentaire et correction de la bibliothèque culinaire (lot F-BIBLIO-CORR)
- **Import du 26/12 : complet.** food_recettes 508 (448 + 60) ; L01 10 (1 créée + 9 mayonnaises rattachées), L03 8, L04 13, L05 18 ; food_idees 49 (5 + 44) ; food_veille 69. Les 20 recettes créées en plus le 26/12 (12:42–13:19) viennent de l'analyse de la bibliothèque (fiches Massena reliées à leur fiche), pas du fichier.
- **10 erreurs** : 9 PDF Molitor (CD001 à CD009, 28,6 à 80,6 Mo, limite d'import 25 Mo, partagés par l'organisme) + 1 fichier Drive introuvable (404, id 1Rnlvozdc2K9…). Titre et cause explicite renseignés en base le 27/12 ; état « erreur » conservé ; rien supprimé.
- **Compteur « 0 en attente » / bouton « 10 »** : le bouton comptait les erreurs. Corrigé : même définition que le compteur ; boutons séparés « Relire sans IA » et « Réessayer les erreurs ».
- **Cause des faux doublons** : le lecteur gratuit prenait l'en-tête de page « PÂTISSERIE · FICHES RECETTES1 » comme titre → 21 recettes distinctes marquées doublon d'une même fiche. Lecteur corrigé (titres, étapes en page 2 ou après les encadrés, fiches de technique, tableaux de valorisation ignorés).
- **38 « IA nécessaire »** : 37 lisibles sans IA avec le lecteur corrigé ; le 38e est un dossier de sécurité non culinaire (« 0181 sécurité budget IA ») → mis « à classer » avec note, jamais analysé, non supprimé.
- **51 partielles** : données réellement absentes des sources (quantités 39, rendement 38, cuisson 3, préparation 1) : rien inventé.
- **Sauvegarde avant correction** : dépôt privé bellaia-sauvegardes, commit 7be4f89 (`etat/bibliotheque_culinaire_2026-12-26/`, 110 fiches + 49 recettes, empreintes).
- **Code** : branche 17d7711 ; main d05fa18 (code seul, aucune migration), **servie en production le 27/12 à 21:46 UTC** (vérifiée par /api/version) ; retour arrière 7d924d6.
- **Tests** : unitaires 108/108 (dont lecteur 31/31, relecture 18/18) ; tsc 0 ; build OK ; simulateur iPhone 13 import global 24/24, bibliothèque 30/30. Simulation sur les données réelles (lecture seule) : 58 fiches récupérées (21 faux doublons + 37), 16 noms corrigés, 20 brouillons complétés ; collisions de nom : Éclair au chocolat, Paris-Brest (resteront « doublon »), Crème mousseline (suffixe « — fiche Massena »).
- **Prochaine action** : la fondatrice touche « 🔎 Relire sans IA avec le lecteur amélioré » (Food › Bibliothèque › Import), puis vérification du bilan en base.

## 28/12 — Audit final de la bibliothèque culinaire après la relecture sans IA (lecture seule)

**Relecture faite par la fondatrice sur iPhone physique** le 27/12, entre 22:17 et 22:20 UTC : 101 fiches relues, 0 € (aucune consommation dans `ia_consommation`, IA suspendue pour les 3 espaces).

- **Comptes en base.**
  - 563 recettes (508 + 55 créées par la relecture). Les 55 sont toutes `a_valider` et étiquetées `massena,a_valider`, sans titre parasite.
  - Fiches : 104 a_valider, 5 doublons, 10 erreurs, 1 à classer (0181) = 120.
  - Inchangés : 49 idées, 69 veilles, 9 mayonnaises rattachées.
- **Intégrité (comparaison avec la sauvegarde 7be4f89).**
  - 49 recettes : 22 inchangées et 27 modifiées.
  - Seuls le nom, les ingrédients, les étapes et la note ont changé. Résultat : +60 ingrédients et +23 étapes ; 0 perte ; notes conservées en tête.
  - Les 7 recettes actives (validées) sont intactes. Aucun prix, coût, tag ni statut n'a changé.
  - Les écarts apparents sur `categorie` et `allergenes` viennent de la sauvegarde, qui n'exportait pas ces colonnes ; ce ne sont pas des modifications.
  - 16 titres corrigés, conformes au plan.
- **Doublons.**
  - Aucun nom en double créé.
  - 3 doubles anciens, antérieurs au 19/11 : Cookies, Crème pâtissière au chocolat ×2, Thé glacé à la citronnelle.
  - 5 doublons restants, tous justifiés : Pâte à choux, Crème pâtissière, Éclair au chocolat, Paris-Brest, et Crème Chantilly (2e fichier Drive portant le même titre).
  - Une nouvelle relecture ne recrée rien : `relecturePossible` exclut les fiches a_valider déjà liées, et les doublons sont vérifiés par nom.
- **Catalogue.** Aucune recette Massena n'est liée au catalogue.
  - **Toujours public : 12 produits non conformes à la règle porc/alcool**, déjà signalés dans `docs/food/OFFRE_BROUILLON_APRES_0143.md`. Ce sont 6 crêpes jambon ou lardons, 3 liqueurs, Punch Coco, Chandon Brut et JP. Chenet.
  - À vérifier : les 4 barquettes merguez/saucisse.
  - Le masquage réversible demande un GO distinct.
- **Plan de finalisation.**
  - `src/modules/food/finalisationFiches.ts` (règles pures) et `tests/unit/t_finalisation_fiches.js` (46/46).
  - Tableau généré : `docs/food/PILOTAGE_FINALISATION_FICHES.md` (19 rubriques, 3 univers, appartenances sans copie). Le script de génération est dans le scratchpad.
  - Répartition : 0 prête, 8 en attente de validation sanitaire, 106 à tester, 36 à vérifier, 350 incomplètes, 42 en attente de validation alimentaire, 21 non éligibles.
- **Tests.** Unitaires 109/109 fichiers ; TypeScript 0 erreur.
- **Prochaine action.** GO de la fondatrice pour le masquage des 12 produits, puis traitement par vagues selon le tableau. Optionnel : écran Food › Pilotage des fiches (lot de code à déployer).

## 28/12 (suite) — Finalisation commerciale (GO fondatrice du 28/12)
- **P1 — catalogue (production).**
  - 20 produits ont été masqués de façon réversible (`visible_client=false`, `metadata.masquage`, lot `M-2026-12-28`) et 4 variantes rendues indisponibles (`attributs.masquage`).
  - Comptes publics : 116 → 96 produits, 21 → 17 variantes. Aucune suppression ; 2 commandes intactes.
  - Sauvegarde et ordre SQL de retour arrière : dépôt privé, commit d53fead.
  - Gélatine : 18 recettes, origine inconnue ; 5 alternatives proposées, sans aucun remplacement.
- **P2 — écran.** `src/modules/food/PilotageFiches.tsx` (Food › Production › Pilotage des fiches) et ajouts de règles dans `finalisationFiches.ts`.
  - Tests : `tests/unit/t_pilotage_fiches.js` 33/33 ; `tests/iphone/t_pilotage_fiches.js` 18/18 sur simulateur. Commit 806f233.
- **P3 — assainissement.**
  - Fiche Chantilly 9331b79e rattachée à 61647e11 (extraction identique ; recette inchangée ; trace dans `historique`).
  - 7 anomalies proposées, non appliquées : libellés tronqués, coûts d'école fusionnés, étapes dans les ingrédients, allergènes du Fôh, rendement des crêpes, statuts contradictoires, remises des lots.
- **P4 — fiches.** Les 8 produits vendus portent l'étiquette `pilotage:priorite`. Aucun prix d'achat en base (`stock_global`, `food_stocks` et `food_consommables` sont vides) : coûts « manquants ».
- **P5 — propositions.** Brouillons sous réserve dans `docs/food/FINALISATION_COMMERCIALE_2026-12-28.md` ; rien n'est créé ni publié.
- **Prochaine action.**
  - Fait : code en production (d6f8edb servie le 28/12 18:12 UTC ; retour arrière d05fa18). À faire : contrôle sur iPhone physique.
  - La fondatrice fournit les prix d'achat et l'origine de la gélatine, puis arbitre les propositions P3.

## 29/12 — Rentabilité et mise en exploitation (lot F-RENTABILITE)

- **Code.** `food/rentabilite.ts` (moteur pur), `food/Rentabilite.tsx` (Food › Production › Rentabilité), alternatives gélatine dans `finalisationFiches.ts` + Pilotage, filtre `fiche_cout` dans `versionsApi.ts`.
  - Sans migration : matières dans `stock_global` (FOOD, type dans `sous_categorie`, prix de référence dans `prix_achat`), achats dans `food_achats`, fiches de coût dans `food_versions_recettes` (`type_version = fiche_cout`, données après le marqueur `⟦données⟧` des notes), paramètres dans une ligne `stock_global` inactive `PARAM-RENTA`.
  - Tests : `tests/unit/t_rentabilite.js` 71/71, `t_pilotage_fiches` 35/35 ; `tests/iphone/t_rentabilite.js` 26/26 (simulateur), non-régression Pilotage, Food, Prestations.
- **Données (29/12).** Sauvegarde privée 6a0a801 (SQL de retour arrière, lot `V-REF-2026-12-29`).
  - Fôh : étiquettes `attente_validation_fondatrice`, `allergenes_a_confirmer`, `hors_vente:allergenes` ; aucun produit, menu ni offre du jour lié.
  - 5 versions de référence Masséna (`originale`, brouillon) : Pâte à choux, Éclair, Paris-Brest, Crème pâtissière, Cookies ; fiches rattachées avec trace dans `historique`. Recettes actives inchangées ; 96 produits publics.
- **Dossier.** `docs/food/RENTABILITE_EXPLOITATION_2026-12-29.md` : liste consolidée (19 ingrédients), manques par recette, remises réelles des lots (8,3 % et 18,75 %), checklist unique en 10 points.
- **Production.** Code en production : c2b4e02, servie le 29/12 11:52 UTC (retour arrière d6f8edb). Non vérifié sur iPhone physique.
- **Prochaine action.** La fondatrice renseigne les paramètres et colle ses tickets (checklist § 7 du dossier).

## 29/12 (après-midi) — Paramètres prévisionnels et coûts non renseignés (lot F-RENTA-PARAM)
- **Fichiers.**
  - Nouveaux : `src/lib/couts.ts` (règles communes), `tests/unit/t_couts.js`, `tests/iphone/t_couts_affichage.js`.
  - Modifiés : `food/rentabilite.ts` (répartition, marges cibles, simulations, alertes), `food/Rentabilite.tsx` (onglet Tarifs & alertes, paramètres complets, simulations), `foodUtils.ts`, `foodTypes.ts`, `FoodCalculateur.tsx`, `FoodAssistant.tsx`, `FoodRecettes.tsx`, `FoodVersions.tsx`, `FoodPredictif.tsx`, `FoodPertes.tsx`, `prestations.ts`, `Prestations.tsx`, `ideesVeille.ts`, `IdeesVeille.tsx`, `core/ProductConfigurator.tsx`, `core/coreTypes.ts`.
- **Données.** PARAM-RENTA créé (prévisionnel : 20 €/h, 300 €, 250 portions, 60 %). Sauvegarde privée f8a36b3. Tarifs et catalogue inchangés (96 produits publics).
- **Tests.** tsc 0 ; 112/112 fichiers unitaires ; simulateur iPhone 13 : Rentabilité 37/37, coûts 9/9, Prestations 16/16, Food 24/24, Pilotage 19/19.
- **Constat.** À 250 portions, 10 tarifs visibles sont sous 3,00 € et ne peuvent pas atteindre 60 % de marge (charges seules : 1,20 € par portion).
- **Prochaine action.** La fondatrice confirme les paramètres et la TVA, fixe des cibles par catégorie, puis colle ses tickets.

- **Production.** 4d2ecfb servie le 29/12 à 14:41 UTC (/api/version vérifiée). Code seul ; retour arrière c2b4e02. Contrôles sur l'arbre de déploiement : tsc 0, unitaires, build, simulateur 37/37, 9/9, 16/16, 24/24, 19/19. Non vérifié sur iPhone physique.

## 30/12 — Cibles par famille, répartition au temps si renseignée, alertes distinctes, saisie iPhone (lot F-RENTA-CIBLES)
- **Fichiers.**
  - Moteur : `food/rentabilite.ts` (FAMILLES_MARGE, familleDe, PROPOSITIONS_FAMILLES_2026_12_29, répartition « auto », coutMinimalConnu, alertes, parcoursSaisie).
  - Écrans : `food/Rentabilite.tsx` (onglet Saisie pas à pas, filtres d'alertes, familles dans Paramètres), `food/Prestations.tsx` (cible de famille en lecture, alertes), `FoodRecettes.tsx`, `FoodCalculateur.tsx`, `FoodPredictif.tsx` (mention « non vérifié »), `lib/couts.ts` (NON_VERIFIE).
  - Tests : `tests/unit/t_rentabilite.js` (+29), `tests/iphone/t_rentabilite.js`, `tests/iphone/t_prestations.js`.
- **Données.** PARAM-RENTA : répartition auto et 10 cibles de famille. Sauvegarde 9f9ecba. Tarifs inchangés (96 / 91 / 118).
- **Tests.** tsc 0 ; unitaires 130/130 ; simulateur iPhone 13 : 43/43, 17/17, 9/9, 24/24, 19/19.
- **Prochaine action.** Vérification sur l'iPhone de la fondatrice, puis saisie des premières données réelles. Aucun nouveau chantier majeur avant cela.

## 30/12 (suite) : validation F-RENTA-VALID
- Décisions commerciales intégrées : familles quiches_tartes 50, gateaux_classiques 60, boissons_revendues 60, et gateaux_perso (nom ou étiquette « personnalisé »). `CIBLES_FAMILLES_2026_12_30` (13 cibles). PARAM-RENTA mis à jour.
- 5 produits sans prix rendus indisponibles (`disponible = false`). Sauvegarde privée 95a2d94 avec la commande de retour arrière. Catalogue public : 91 produits, tous avec un prix.
- Route de commande : un produit indisponible bloque aussi le menu qui le contient.
- Prix et marges historiques étiquetés comme tels (Recettes, Versions, Exports). Le Prédictif ne calcule plus de marge ni de classement sur des coûts non vérifiés.
- Tests : unitaires 112/112 (rentabilité 133/133), tsc 0, build OK. iPhone 13 simulé : Rentabilité 43/43, coûts 11/11, Prestations 17/17, Food Pilotage 24/24, Pilotage 19/19, Food 17/17 (cliente) et 19/19 (fondatrice), offre serveur 10/10.
- Checklist iPhone : `docs/food/RECETTE_IPHONE_RENTABILITE.md`.
- Prochaine étape : mise en production (code seul), puis recette iPhone par la fondatrice. Développements suspendus jusqu'à la recette iPhone et aux premiers achats réels.
- PROD : 8d7681b servi (/api/version, 30/12 00:46 UTC), aucune erreur d'exécution. Persistance vérifiée après déploiement : paramètres et 13 cibles, catalogue public 91 (0 sans prix), 5 indisponibles, somme des prix 898,45, 118 prix conseillés. Retour arrière : déploiement Vercel 4d2ecfb.
- ÉTAT : développements suspendus jusqu'à la recette sur iPhone physique et aux premiers achats réels.

