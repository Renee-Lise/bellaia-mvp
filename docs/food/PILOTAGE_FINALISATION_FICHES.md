# Pilotage de la finalisation des fiches techniques

Généré le 28/12/2026 depuis la base de production (lecture seule) par `src/modules/food/finalisationFiches.ts` (règles testées : `tests/unit/t_finalisation_fiches.js`). **Aucune recette n'a été modifiée, validée, chiffrée ni publiée.** Les rubriques sont des **appartenances calculées** : une recette peut figurer dans plusieurs rubriques et plusieurs univers **sans copie**.

Règle de l’état : c’est la **première étape non franchie**, dans l’ordre : décision alimentaire → complétion → vérification → test en cuisine → validation sanitaire (allergènes, conservation, température) → coût de revient → validation finale → prix. Aucune étape n’est réputée franchie sans preuve en base.

## 1. Synthèse
Total : **563 recettes**.

| État | Nombre |
|---|---|
| Prête à commercialiser | 0 |
| Validée (prix à fixer) | 0 |
| Validation finale à donner | 0 |
| Coût de revient à calculer | 0 |
| En attente de validation sanitaire | 8 |
| À tester en cuisine | 106 |
| Complète, à vérifier | 36 |
| Incomplète | 350 |
| En attente de validation alimentaire | 42 |
| Archivée ou non éligible | 21 |

## 2. Par univers et rubrique

| Univers | Rubrique | Prête à commercialiser | Validée (prix à fixer) | Validation finale à donner | Coût de revient à calculer | En attente de validation sanitaire | À tester en cuisine | Complète, à vérifier | Incomplète | En attente de validation alimentaire | Archivée ou non éligible |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Bella’Food | Entrées et salades |  |  |  |  | 1 | 12 |  | 21 | 1 | 1 |
| Bella’Food | Plats |  |  |  |  |  | 8 |  | 84 | 20 | 4 |
| Bella’Food | Accompagnements |  |  |  |  |  | 4 |  | 37 | 8 | 1 |
| Bella’Food | Sauces et marinades |  |  |  |  |  | 22 | 3 | 27 |  |  |
| Bella’Food | Boissons sans alcool |  |  |  |  |  | 4 |  | 82 |  | 2 |
| Bella’Food | Desserts |  |  |  |  | 4 | 18 | 1 | 14 |  | 6 |
| Vil’Dor Pâtisse | Pâtes et biscuits de base |  |  |  |  | 1 | 11 | 7 | 10 | 1 | 1 |
| Vil’Dor Pâtisse | Crèmes et garnitures |  |  |  |  | 2 | 13 | 15 | 40 | 11 | 1 |
| Vil’Dor Pâtisse | Pâtisseries |  |  |  |  | 3 | 40 | 17 | 74 | 10 | 4 |
| Vil’Dor Pâtisse | Viennoiseries et boulangerie |  |  |  |  |  | 2 |  | 13 |  |  |
| Vil’Dor Pâtisse | Cake design |  |  |  |  |  | 3 | 2 | 6 | 1 | 1 |
| Vil’Dor Pâtisse | Chocolaterie et confiserie |  |  |  |  | 1 | 1 | 7 | 9 |  | 1 |
| Vil’Dor Pâtisse | Desserts glacés |  |  |  |  |  | 8 | 1 | 20 | 1 |  |
| Bella’Events | Mignardises |  |  |  |  | 2 | 12 |  | 20 | 1 |  |
| Bella’Events | Petits-déjeuners et brunchs |  |  |  |  | 4 | 13 |  | 17 |  | 6 |
| Bella’Events | Menus événementiels |  |  |  |  |  | 2 | 1 | 20 | 4 | 2 |
| Bella’Events | Buffets |  |  |  |  |  |  |  | 23 | 3 |  |
| Bella’Events | Cocktails sans alcool |  |  |  |  |  | 1 |  | 39 |  | 4 |
| Bella’Events | Coffrets gourmands |  |  |  |  | 3 | 13 | 2 | 13 | 1 | 3 |

## 3. Non éligibles à la vente en l’état (porc, alcool, canard) — décision fondatrice : masquer, adapter ou archiver (21)

- Chandon Brut (Argentine) — alcool
- Crêpe Jambon + Fromage — porc (jambon ou lardons sans précision « volaille »)
- Crêpe Jambon + Fromage + Béchamel — porc (jambon ou lardons sans précision « volaille »)
- Crêpe Lardon + Fromage + Béchamel — porc (jambon ou lardons sans précision « volaille »)
- JP. Chenet Ice Edition (demi-sec) — alcool
- Liqueur d'Ananas — alcool
- Liqueur de Cerise — alcool
- Liqueur de Maracudja — alcool
- Lot de 4 crêpes Jambon + Fromage — porc (jambon ou lardons sans précision « volaille »)
- Lot de 4 crêpes Jambon + Fromage + Béchamel — porc (jambon ou lardons sans précision « volaille »)
- Lot de 4 crêpes Lardon + Fromage + Béchamel — porc (jambon ou lardons sans précision « volaille »)
- Punch Coco — alcool
- Fôh (copie) — statut archivée
- Fraisier — alcool
- Hachis de canard confit — canard
- La Galette des Rois — alcool
- Quatre-quart aux raisins secs et au rhum — alcool
- Savarin au rhum — alcool
- Biscuit Cuillère — alcool
- Frangipane — alcool
- Mise au point du fondant — alcool, extrait de café : absence d’alcool à confirmer

## 4. En attente de validation alimentaire (42)

- Barquette de frites maison + merguez — merguez ou saucisse : composition sans porc à confirmer
- Barquette de frites maison + saucisse de poulet — merguez ou saucisse : composition sans porc à confirmer
- Barquette de frites nature + merguez — merguez ou saucisse : composition sans porc à confirmer
- Barquette de frites nature + saucisse de poulet — merguez ou saucisse : composition sans porc à confirmer
- Barquette duo saucisse et merguez (frites maison) — merguez ou saucisse : composition sans porc à confirmer
- Barquette duo saucisse et merguez (frites nature) — merguez ou saucisse : composition sans porc à confirmer
- Beignets de crevettes — crustacés ou mollusques : validation fondatrice
- Dombrés aux crevettes — crustacés ou mollusques : validation fondatrice
- Barquette de frites aux merguez — merguez ou saucisse : composition sans porc à confirmer
- Bavaroise à la mangue — gélatine : origine à préciser (bovine, poisson ou agar-agar)
- Bœuf au basilic thaï — crustacés ou mollusques : validation fondatrice
- Bœuf au poivre noir — crustacés ou mollusques : validation fondatrice
- Bœuf aux brocolis – variante rumsteck — crustacés ou mollusques : validation fondatrice
- Bœuf aux oignons et gingembre — crustacés ou mollusques : validation fondatrice
- Bœuf loc lac — crustacés ou mollusques : validation fondatrice
- Caramel crémeux beurre salé — gélatine : origine à préciser (bovine, poisson ou agar-agar)
- Charlotte saveurs des îles — gélatine : origine à préciser (bovine, poisson ou agar-agar)
- Choux craquelin à la crème pistache — gélatine : origine à préciser (bovine, poisson ou agar-agar)
- Crémeux aromatisé à la cacahuète — gélatine : origine à préciser (bovine, poisson ou agar-agar)
- Crémeux aromatisé aux fruits de la passion — gélatine : origine à préciser (bovine, poisson ou agar-agar)
- Dessert glacé façon panna cotta fruits rouges — gélatine : origine à préciser (bovine, poisson ou agar-agar)
- Émotion poire cacahuète — gélatine : origine à préciser (bovine, poisson ou agar-agar)
- Entremets chocolat « Royal chocolat » — gélatine : origine à préciser (bovine, poisson ou agar-agar)
- Gélifié fruits rouges — gélatine : origine à préciser (bovine, poisson ou agar-agar)
- Gratin de crevettes et purée à l'ail — crustacés ou mollusques : validation fondatrice
- Macarons aux fruits rouges — gélatine : origine à préciser (bovine, poisson ou agar-agar)
- Mousse cheesecake citron — gélatine : origine à préciser (bovine, poisson ou agar-agar)
- Mousse chocolat à base de crème liquide et de lait — gélatine : origine à préciser (bovine, poisson ou agar-agar)
- Opéra — extrait de café : absence d’alcool à confirmer
- Religieuse café — extrait de café : absence d’alcool à confirmer
- Riz frit aux crevettes — crustacés ou mollusques : validation fondatrice
- Riz frit aux crevettes – variante — crustacés ou mollusques : validation fondatrice
- Riz frit aux fruits de mer — crustacés ou mollusques : validation fondatrice
- Riz frit deluxe — crustacés ou mollusques : validation fondatrice
- Riz frit suprême gourmand — crustacés ou mollusques : validation fondatrice
- Riz frit thaï à l’ananas — crustacés ou mollusques : validation fondatrice
- Saint-Honoré — gélatine : origine à préciser (bovine, poisson ou agar-agar)
- Salade de Noël aux crevettes et avocat — crustacés ou mollusques : validation fondatrice
- Crème Chiboust — gélatine : origine à préciser (bovine, poisson ou agar-agar)
- Crème diplomate aromatisée à la pistache — gélatine : origine à préciser (bovine, poisson ou agar-agar)
- Glaçage miroir brillant — gélatine : origine à préciser (bovine, poisson ou agar-agar)
- Glaçage neutre — gélatine : origine à préciser (bovine, poisson ou agar-agar)

## 5. Ordre de traitement recommandé (exploitables le plus vite)

Tri : étapes restantes, produits déjà en vente d’abord, produits vendables seuls avant les bases.

| # | Recette | État | Univers | Reste à faire |
|---:|---|---|---|---|
| 1 | Crêpe Nutella | En attente de validation sanitaire | Bella’Food, Bella’Events | allergènes confirmés, conservation, coût de revient |
| 2 | Crêpe Nutella + Chantilly | En attente de validation sanitaire | Bella’Food, Vil’Dor Pâtisse, Bella’Events | allergènes confirmés, conservation, température, coût de revient |
| 3 | Lot de 4 crêpes Nutella | En attente de validation sanitaire | Bella’Food, Bella’Events | allergènes confirmés, conservation, coût de revient |
| 4 | Lot de 4 crêpes Nutella + Chantilly | En attente de validation sanitaire | Bella’Food, Vil’Dor Pâtisse, Bella’Events | allergènes confirmés, conservation, température, coût de revient |
| 5 | Fôh | En attente de validation sanitaire | Bella’Food | allergènes confirmés |
| 6 | Madeleine | En attente de validation sanitaire | Vil’Dor Pâtisse, Bella’Events | allergènes confirmés, conservation, coût de revient, prix conseillé |
| 7 | Rochers coco | En attente de validation sanitaire | Vil’Dor Pâtisse, Bella’Events | allergènes confirmés, coût de revient, prix conseillé |
| 8 | Meringue suisse (base) | En attente de validation sanitaire | Vil’Dor Pâtisse | allergènes confirmés, conservation, coût de revient, prix conseillé |
| 9 | Banoffee pie sans alcool | À tester en cuisine | Bella’Food, Vil’Dor Pâtisse, Bella’Events | temps, conservation, coût de revient |
| 10 | Brownie chocolat intense | À tester en cuisine | Bella’Food, Vil’Dor Pâtisse | temps, conservation, coût de revient |
| 11 | Gâteau à la mangue | À tester en cuisine | Vil’Dor Pâtisse | temps, conservation, coût de revient |
| 12 | Mille-feuille | À tester en cuisine | Vil’Dor Pâtisse | temps, conservation, coût de revient |
| 13 | Paris-Brest | À tester en cuisine | Vil’Dor Pâtisse | temps, conservation, coût de revient |
| 14 | Soupe à l'oignon gratinée | À tester en cuisine | Bella’Food | allergènes confirmés, conservation, coût de revient |
| 15 | Bento cake (base biscuit) | À tester en cuisine | Vil’Dor Pâtisse | temps, conservation, coût de revient, prix conseillé |
| 16 | Cinnamon rolls faciles ultra moelleux | À tester en cuisine | Vil’Dor Pâtisse, Bella’Events | allergènes confirmés, conservation, coût de revient, prix conseillé |
| 17 | Cookies XXL chocolat | À tester en cuisine | Bella’Food, Vil’Dor Pâtisse, Bella’Events | temps, conservation, coût de revient, prix conseillé |
| 18 | Danette au chocolat maison | À tester en cuisine | Bella’Food | allergènes confirmés, conservation, coût de revient, prix conseillé |
| 19 | Eau de coco naturelle | À tester en cuisine | Bella’Food | temps, conservation, coût de revient, prix conseillé |
| 20 | Éclair au chocolat | À tester en cuisine | Vil’Dor Pâtisse | temps, conservation, coût de revient, prix conseillé |
| 21 | Financiers à la pistache | À tester en cuisine | Vil’Dor Pâtisse, Bella’Events | allergènes confirmés, conservation, coût de revient, prix conseillé |
| 22 | Financiers au chocolat | À tester en cuisine | Vil’Dor Pâtisse, Bella’Events | allergènes confirmés, conservation, coût de revient, prix conseillé |
| 23 | Financiers au citron | À tester en cuisine | Vil’Dor Pâtisse, Bella’Events | allergènes confirmés, conservation, coût de revient, prix conseillé |
| 24 | Financiers aux amandes | À tester en cuisine | Vil’Dor Pâtisse, Bella’Events | allergènes confirmés, conservation, coût de revient, prix conseillé |
| 25 | Financiers aux framboises | À tester en cuisine | Vil’Dor Pâtisse, Bella’Events | allergènes confirmés, conservation, coût de revient, prix conseillé |
| 26 | Financiers aux noisettes | À tester en cuisine | Vil’Dor Pâtisse, Bella’Events | allergènes confirmés, conservation, coût de revient, prix conseillé |
| 27 | Flan coco | À tester en cuisine | Bella’Food | temps, conservation, coût de revient, prix conseillé |
| 28 | Gâteau cerises-chocolat | À tester en cuisine | Vil’Dor Pâtisse | temps, conservation, coût de revient, prix conseillé |
| 29 | Gâteau framboises-amandes | À tester en cuisine | Vil’Dor Pâtisse | temps, conservation, coût de revient, prix conseillé |
| 30 | Gâteau renversé à l’ananas | À tester en cuisine | Vil’Dor Pâtisse | temps, conservation, coût de revient, prix conseillé |
| 31 | Gaufres chocolat intense | À tester en cuisine | Bella’Food, Bella’Events | allergènes confirmés, conservation, coût de revient, prix conseillé |
| 32 | Gaufres citron & pavot | À tester en cuisine | Bella’Food, Bella’Events | allergènes confirmés, conservation, coût de revient, prix conseillé |
| 33 | Gaufres liégeoises | À tester en cuisine | Bella’Food, Bella’Events | allergènes confirmés, conservation, coût de revient, prix conseillé |
| 34 | Gaufres nature gourmande | À tester en cuisine | Bella’Food, Bella’Events | allergènes confirmés, conservation, coût de revient, prix conseillé |
| 35 | Gaufres noisette croquante | À tester en cuisine | Bella’Food, Bella’Events | allergènes confirmés, conservation, coût de revient, prix conseillé |
| 36 | Gaufres vanille gourmande | À tester en cuisine | Bella’Food, Bella’Events | allergènes confirmés, conservation, coût de revient, prix conseillé |
| 37 | Glace à la cacahuète | À tester en cuisine | Vil’Dor Pâtisse | conservation, température, coût de revient, prix conseillé |
| 38 | Glace à la vanille (base crème anglaise) | À tester en cuisine | Vil’Dor Pâtisse | conservation, température, coût de revient, prix conseillé |
| 39 | Glace au chocolat | À tester en cuisine | Vil’Dor Pâtisse | conservation, température, coût de revient, prix conseillé |
| 40 | Glace coco artisanale | À tester en cuisine | Vil’Dor Pâtisse | temps, conservation, température, coût de revient, prix conseillé |
| 41 | Hachis de saumon et poireaux | À tester en cuisine | Bella’Food | allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| 42 | Hachis parmentier classique | À tester en cuisine | Bella’Food | allergènes confirmés, conservation, coût de revient, prix conseillé |
| 43 | Hachis poulet et patate douce | À tester en cuisine | Bella’Food | allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| 44 | Hachis végétarien aux lentilles | À tester en cuisine | Bella’Food | allergènes confirmés, conservation, coût de revient, prix conseillé |
| 45 | Jus de canne fraîche | À tester en cuisine | Bella’Food | temps, conservation, coût de revient, prix conseillé |
| 46 | Layer cake (base biscuit) | À tester en cuisine | Vil’Dor Pâtisse, Bella’Events | temps, conservation, coût de revient, prix conseillé |
| 47 | Madeleines au citron | À tester en cuisine | Vil’Dor Pâtisse, Bella’Events | allergènes confirmés, conservation, coût de revient, prix conseillé |
| 48 | Madeleines au matcha | À tester en cuisine | Vil’Dor Pâtisse, Bella’Events | allergènes confirmés, conservation, coût de revient, prix conseillé |
| 49 | Madeleines cœur Nutella | À tester en cuisine | Vil’Dor Pâtisse, Bella’Events | allergènes confirmés, conservation, coût de revient, prix conseillé |
| 50 | Madeleines miel amande | À tester en cuisine | Vil’Dor Pâtisse, Bella’Events | allergènes confirmés, conservation, coût de revient, prix conseillé |
| 51 | Madeleines nature | À tester en cuisine | Vil’Dor Pâtisse, Bella’Events | allergènes confirmés, conservation, coût de revient, prix conseillé |
| 52 | Madeleines pépites de chocolat | À tester en cuisine | Vil’Dor Pâtisse, Bella’Events | allergènes confirmés, conservation, coût de revient, prix conseillé |
| 53 | Mayonnaise à l'ail | À tester en cuisine | Bella’Food | allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| 54 | Mayonnaise au chipotle | À tester en cuisine | Bella’Food | allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| 55 | Mayonnaise au citron | À tester en cuisine | Bella’Food | allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| 56 | Mayonnaise au paprika fumé | À tester en cuisine | Bella’Food | allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| 57 | Mayonnaise aux herbes | À tester en cuisine | Bella’Food | allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| 58 | Mayonnaise basilic citron | À tester en cuisine | Bella’Food | allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| 59 | Mayonnaise classique | À tester en cuisine | Bella’Food | allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| 60 | Mayonnaise curry miel | À tester en cuisine | Bella’Food | allergènes confirmés, conservation, température, coût de revient, prix conseillé |

## 6. Tableau complet

| Recette | État | Rubriques | Manques |
|---|---|---|---|
| Crêpe Nutella | En attente de validation sanitaire | Desserts, Petits-déjeuners et brunchs | allergènes confirmés, conservation, coût de revient |
| Crêpe Nutella + Chantilly | En attente de validation sanitaire | Desserts, Crèmes et garnitures, Petits-déjeuners et brunchs | allergènes confirmés, conservation, température, coût de revient |
| Lot de 4 crêpes Nutella | En attente de validation sanitaire | Desserts, Petits-déjeuners et brunchs, Coffrets gourmands | allergènes confirmés, conservation, coût de revient |
| Lot de 4 crêpes Nutella + Chantilly | En attente de validation sanitaire | Desserts, Crèmes et garnitures, Petits-déjeuners et brunchs, Coffrets gourmands | allergènes confirmés, conservation, température, coût de revient |
| Fôh | En attente de validation sanitaire | Entrées et salades | allergènes confirmés |
| Madeleine | En attente de validation sanitaire | Pâtisseries, Mignardises | allergènes confirmés, conservation, coût de revient, prix conseillé |
| Rochers coco | En attente de validation sanitaire | Pâtisseries, Chocolaterie et confiserie, Mignardises, Coffrets gourmands | allergènes confirmés, coût de revient, prix conseillé |
| Meringue suisse | En attente de validation sanitaire | Pâtes et biscuits de base, Pâtisseries | allergènes confirmés, conservation, coût de revient, prix conseillé |
| Banoffee pie sans alcool | À tester en cuisine | Boissons sans alcool, Desserts, Pâtisseries, Cocktails sans alcool | temps, conservation, coût de revient |
| Brownie chocolat intense | À tester en cuisine | Desserts, Pâtisseries | temps, conservation, coût de revient |
| Gâteau à la mangue | À tester en cuisine | Pâtisseries | temps, conservation, coût de revient |
| Mille-feuille | À tester en cuisine | Pâtisseries | temps, conservation, coût de revient |
| Paris-Brest | À tester en cuisine | Pâtisseries | temps, conservation, coût de revient |
| Soupe à l'oignon gratinée | À tester en cuisine | Entrées et salades | allergènes confirmés, conservation, coût de revient |
| Bento cake (base biscuit) | À tester en cuisine | Pâtes et biscuits de base, Pâtisseries, Cake design | temps, conservation, coût de revient, prix conseillé |
| Cinnamon rolls faciles ultra moelleux | À tester en cuisine | Pâtisseries, Viennoiseries et boulangerie, Petits-déjeuners et brunchs | allergènes confirmés, conservation, coût de revient, prix conseillé |
| Cookies XXL chocolat | À tester en cuisine | Desserts, Pâtisseries, Coffrets gourmands | temps, conservation, coût de revient, prix conseillé |
| Danette au chocolat maison | À tester en cuisine | Desserts | allergènes confirmés, conservation, coût de revient, prix conseillé |
| Eau de coco naturelle | À tester en cuisine | Boissons sans alcool | temps, conservation, coût de revient, prix conseillé |
| Éclair au chocolat | À tester en cuisine | Pâtisseries | temps, conservation, coût de revient, prix conseillé |
| Financiers à la pistache | À tester en cuisine | Pâtisseries, Mignardises, Coffrets gourmands | allergènes confirmés, conservation, coût de revient, prix conseillé |
| Financiers au chocolat | À tester en cuisine | Pâtisseries, Mignardises, Coffrets gourmands | allergènes confirmés, conservation, coût de revient, prix conseillé |
| Financiers au citron | À tester en cuisine | Pâtisseries, Mignardises, Coffrets gourmands | allergènes confirmés, conservation, coût de revient, prix conseillé |
| Financiers aux amandes | À tester en cuisine | Pâtisseries, Mignardises, Coffrets gourmands | allergènes confirmés, conservation, coût de revient, prix conseillé |
| Financiers aux framboises | À tester en cuisine | Pâtisseries, Mignardises, Coffrets gourmands | allergènes confirmés, conservation, coût de revient, prix conseillé |
| Financiers aux noisettes | À tester en cuisine | Pâtisseries, Mignardises, Coffrets gourmands | allergènes confirmés, conservation, coût de revient, prix conseillé |
| Flan coco | À tester en cuisine | Desserts | temps, conservation, coût de revient, prix conseillé |
| Gâteau cerises-chocolat | À tester en cuisine | Pâtisseries | temps, conservation, coût de revient, prix conseillé |
| Gâteau framboises-amandes | À tester en cuisine | Pâtisseries | temps, conservation, coût de revient, prix conseillé |
| Gâteau renversé à l’ananas | À tester en cuisine | Pâtisseries | temps, conservation, coût de revient, prix conseillé |
| Gaufres chocolat intense | À tester en cuisine | Desserts, Petits-déjeuners et brunchs | allergènes confirmés, conservation, coût de revient, prix conseillé |
| Gaufres citron & pavot | À tester en cuisine | Desserts, Petits-déjeuners et brunchs | allergènes confirmés, conservation, coût de revient, prix conseillé |
| Gaufres liégeoises | À tester en cuisine | Desserts, Petits-déjeuners et brunchs | allergènes confirmés, conservation, coût de revient, prix conseillé |
| Gaufres nature gourmande | À tester en cuisine | Desserts, Petits-déjeuners et brunchs | allergènes confirmés, conservation, coût de revient, prix conseillé |
| Gaufres noisette croquante | À tester en cuisine | Desserts, Petits-déjeuners et brunchs | allergènes confirmés, conservation, coût de revient, prix conseillé |
| Gaufres vanille gourmande | À tester en cuisine | Desserts, Petits-déjeuners et brunchs | allergènes confirmés, conservation, coût de revient, prix conseillé |
| Glace à la cacahuète | À tester en cuisine | Desserts glacés | conservation, température, coût de revient, prix conseillé |
| Glace à la vanille (base crème anglaise) | À tester en cuisine | Crèmes et garnitures, Desserts glacés | conservation, température, coût de revient, prix conseillé |
| Glace au chocolat | À tester en cuisine | Desserts glacés | conservation, température, coût de revient, prix conseillé |
| Glace coco artisanale | À tester en cuisine | Desserts glacés | temps, conservation, température, coût de revient, prix conseillé |
| Hachis de saumon et poireaux | À tester en cuisine | Plats, Accompagnements | allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| Hachis parmentier classique | À tester en cuisine | Plats, Accompagnements | allergènes confirmés, conservation, coût de revient, prix conseillé |
| Hachis poulet et patate douce | À tester en cuisine | Plats, Accompagnements | allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| Hachis végétarien aux lentilles | À tester en cuisine | Plats, Accompagnements | allergènes confirmés, conservation, coût de revient, prix conseillé |
| Jus de canne fraîche | À tester en cuisine | Boissons sans alcool | temps, conservation, coût de revient, prix conseillé |
| Layer cake (base biscuit) | À tester en cuisine | Pâtes et biscuits de base, Pâtisseries, Cake design, Menus événementiels | temps, conservation, coût de revient, prix conseillé |
| Madeleines au citron | À tester en cuisine | Pâtisseries, Mignardises, Coffrets gourmands | allergènes confirmés, conservation, coût de revient, prix conseillé |
| Madeleines au matcha | À tester en cuisine | Pâtisseries, Mignardises, Coffrets gourmands | allergènes confirmés, conservation, coût de revient, prix conseillé |
| Madeleines cœur Nutella | À tester en cuisine | Pâtisseries, Mignardises, Coffrets gourmands | allergènes confirmés, conservation, coût de revient, prix conseillé |
| Madeleines miel amande | À tester en cuisine | Pâtisseries, Mignardises, Coffrets gourmands | allergènes confirmés, conservation, coût de revient, prix conseillé |
| Madeleines nature | À tester en cuisine | Pâtisseries, Mignardises, Coffrets gourmands | allergènes confirmés, conservation, coût de revient, prix conseillé |
| Madeleines pépites de chocolat | À tester en cuisine | Pâtisseries, Mignardises, Coffrets gourmands | allergènes confirmés, conservation, coût de revient, prix conseillé |
| Mayonnaise à l'ail | À tester en cuisine | Sauces et marinades | allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| Mayonnaise au chipotle | À tester en cuisine | Sauces et marinades | allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| Mayonnaise au citron | À tester en cuisine | Sauces et marinades | allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| Mayonnaise au paprika fumé | À tester en cuisine | Sauces et marinades | allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| Mayonnaise aux herbes | À tester en cuisine | Sauces et marinades | allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| Mayonnaise basilic citron | À tester en cuisine | Sauces et marinades | allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| Mayonnaise classique | À tester en cuisine | Sauces et marinades | allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| Mayonnaise curry miel | À tester en cuisine | Sauces et marinades | allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| Mayonnaise épicée | À tester en cuisine | Sauces et marinades | allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| Pain au beurre | À tester en cuisine | Viennoiseries et boulangerie, Petits-déjeuners et brunchs | allergènes confirmés, conservation, coût de revient, prix conseillé |
| Pancakes moelleux | À tester en cuisine | Pâtisseries, Petits-déjeuners et brunchs | temps, conservation, coût de revient, prix conseillé |
| Quatre-quart au chocolat | À tester en cuisine | Pâtisseries | allergènes confirmés, conservation, coût de revient, prix conseillé |
| Quatre-quart au citron | À tester en cuisine | Pâtisseries | allergènes confirmés, conservation, coût de revient, prix conseillé |
| Quatre-quart nature | À tester en cuisine | Pâtisseries | allergènes confirmés, conservation, coût de revient, prix conseillé |
| Quatre-quart pomme-cannelle | À tester en cuisine | Pâtisseries | allergènes confirmés, conservation, coût de revient, prix conseillé |
| Sauce au Chocolat | À tester en cuisine | Sauces et marinades | allergènes confirmés, conservation, coût de revient, prix conseillé |
| Sauce au Chocolat Blanc | À tester en cuisine | Sauces et marinades | allergènes confirmés, conservation, coût de revient, prix conseillé |
| Sauce au Chocolat Noir | À tester en cuisine | Sauces et marinades | allergènes confirmés, conservation, coût de revient, prix conseillé |
| Sauce burger maison | À tester en cuisine | Plats, Sauces et marinades | temps, conservation, température, coût de revient, prix conseillé |
| Sauce Caramel | À tester en cuisine | Sauces et marinades, Crèmes et garnitures | allergènes confirmés, conservation, coût de revient, prix conseillé |
| Sauce Caramel au Beurre | À tester en cuisine | Sauces et marinades, Crèmes et garnitures | allergènes confirmés, conservation, coût de revient, prix conseillé |
| Sauce Caramel au Sel | À tester en cuisine | Sauces et marinades, Crèmes et garnitures | allergènes confirmés, conservation, coût de revient, prix conseillé |
| Sauce Chocolat | À tester en cuisine | Sauces et marinades | allergènes confirmés, conservation, coût de revient, prix conseillé |
| Sauce Citron | À tester en cuisine | Sauces et marinades | allergènes confirmés, conservation, coût de revient, prix conseillé |
| Sauce Fraise | À tester en cuisine | Sauces et marinades | allergènes confirmés, conservation, coût de revient, prix conseillé |
| Sauce Framboise | À tester en cuisine | Sauces et marinades | allergènes confirmés, conservation, coût de revient, prix conseillé |
| Sauce Vanille | À tester en cuisine | Sauces et marinades | allergènes confirmés, conservation, coût de revient, prix conseillé |
| Smoothie tropical mangue-ananas-banane | À tester en cuisine | Boissons sans alcool, Petits-déjeuners et brunchs | temps, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Sorbet à l’ananas | À tester en cuisine | Desserts glacés | allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| Sorbet à la mangue | À tester en cuisine | Desserts glacés | allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| Sorbet au corossol | À tester en cuisine | Desserts glacés | allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| Sorbet au maracuja | À tester en cuisine | Desserts glacés | allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| Soupe aigre-piquante | À tester en cuisine | Entrées et salades | allergènes confirmés, conservation, coût de revient, prix conseillé |
| Soupe au brocoli et fromage | À tester en cuisine | Entrées et salades | allergènes confirmés, conservation, coût de revient, prix conseillé |
| Soupe aux champignons | À tester en cuisine | Entrées et salades | allergènes confirmés, conservation, coût de revient, prix conseillé |
| Soupe crémeuse à la tomate | À tester en cuisine | Entrées et salades | allergènes confirmés, conservation, coût de revient, prix conseillé |
| Soupe crémeuse au poulet et nouilles | À tester en cuisine | Entrées et salades, Plats | allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| Soupe de courge crémeuse | À tester en cuisine | Entrées et salades | allergènes confirmés, conservation, coût de revient, prix conseillé |
| Soupe de lentilles | À tester en cuisine | Entrées et salades | allergènes confirmés, conservation, coût de revient, prix conseillé |
| Soupe de maïs crémeuse | À tester en cuisine | Entrées et salades | allergènes confirmés, conservation, coût de revient, prix conseillé |
| Soupe de pommes de terre et poireaux | À tester en cuisine | Entrées et salades | allergènes confirmés, conservation, coût de revient, prix conseillé |
| Soupe de poulet et riz | À tester en cuisine | Entrées et salades, Plats | allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| Soupe minestrone | À tester en cuisine | Entrées et salades | allergènes confirmés, conservation, coût de revient, prix conseillé |
| Twix fait maison | À tester en cuisine | Pâtisseries, Chocolaterie et confiserie | allergènes confirmés, conservation, coût de revient, prix conseillé |
| Biscuit roulé nature | À tester en cuisine | Pâtes et biscuits de base, Pâtisseries | conservation, coût de revient |
| Crème coco pâtissière | À tester en cuisine | Crèmes et garnitures, Pâtisseries | conservation, coût de revient, prix conseillé |
| Crème dessert aux spéculoos maison | À tester en cuisine | Desserts, Crèmes et garnitures | allergènes confirmés, conservation, coût de revient, prix conseillé |
| Crème mousseline | À tester en cuisine | Crèmes et garnitures, Pâtisseries | temps, conservation, température, coût de revient, prix conseillé |
| Crème pâtissière au chocolat | À tester en cuisine | Desserts, Crèmes et garnitures | allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| Crème pâtissière au chocolat | À tester en cuisine | Crèmes et garnitures, Pâtisseries | conservation, température, coût de revient, prix conseillé |
| Crème pâtissière classique | À tester en cuisine | Desserts, Crèmes et garnitures | allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| Crème pâtissière sans œufs | À tester en cuisine | Desserts, Crèmes et garnitures | allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| Ganache au Chocolat | À tester en cuisine | Sauces et marinades, Crèmes et garnitures | allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| Ganache montée chocolat blanc | À tester en cuisine | Crèmes et garnitures, Pâtisseries | temps, conservation, température, coût de revient, prix conseillé |
| Génoise nature | À tester en cuisine | Pâtes et biscuits de base, Pâtisseries | temps, conservation, coût de revient, prix conseillé |
| Génoise pour layer cake | À tester en cuisine | Pâtes et biscuits de base, Pâtisseries, Cake design, Menus événementiels | allergènes confirmés, conservation, coût de revient, prix conseillé |
| Pâte à choux | À tester en cuisine | Pâtes et biscuits de base, Pâtisseries | conservation, coût de revient, prix conseillé |
| Pâte à gaufres classique | À tester en cuisine | Desserts, Pâtes et biscuits de base, Petits-déjeuners et brunchs | allergènes confirmés, conservation, coût de revient, prix conseillé |
| Pâte à gaufres croustillantes | À tester en cuisine | Desserts, Pâtes et biscuits de base, Petits-déjeuners et brunchs | allergènes confirmés, conservation, coût de revient, prix conseillé |
| Pâte à gaufres moelleuses | À tester en cuisine | Desserts, Pâtes et biscuits de base, Petits-déjeuners et brunchs | allergènes confirmés, conservation, coût de revient, prix conseillé |
| Pâte à pizza classique | À tester en cuisine | Plats, Pâtes et biscuits de base | allergènes confirmés, conservation, coût de revient, prix conseillé |
| Pâte sablée nature | À tester en cuisine | Pâtes et biscuits de base, Pâtisseries | conservation, coût de revient, prix conseillé |
| Bonbons chocolat noir au cœur de caramel salé | Complète, à vérifier | Crèmes et garnitures, Pâtisseries, Chocolaterie et confiserie | conservation, coût de revient, prix conseillé |
| Bonbons chocolat noir aux cerises | Complète, à vérifier | Pâtisseries, Chocolaterie et confiserie | conservation, coût de revient, prix conseillé |
| Bouchées moulées cacao et lait | Complète, à vérifier | Pâtisseries, Chocolaterie et confiserie | conservation, coût de revient, prix conseillé |
| Bûche roulée à la pistache | Complète, à vérifier | Pâtisseries | conservation, température, coût de revient, prix conseillé |
| Bûche roulée mascarpone, chocolat blanc et framboises | Complète, à vérifier | Pâtisseries | conservation, température, coût de revient, prix conseillé |
| Cake pops — base au fromage frais | Complète, à vérifier | Pâtisseries, Cake design | conservation, coût de revient, prix conseillé |
| Caramels tendres au beurre salé et sirop d’érable | Complète, à vérifier | Crèmes et garnitures, Pâtisseries, Chocolaterie et confiserie | conservation, coût de revient, prix conseillé |
| Cookies | Complète, à vérifier | Pâtisseries, Coffrets gourmands | allergènes confirmés, conservation, coût de revient, prix conseillé |
| Décors à base de sucre caramel | Complète, à vérifier | Crèmes et garnitures, Cake design | allergènes confirmés, conservation, coût de revient, prix conseillé |
| La crème citron | Complète, à vérifier | Crèmes et garnitures | allergènes confirmés, conservation, coût de revient, prix conseillé |
| Nougat blanc maison | Complète, à vérifier | Pâtisseries, Chocolaterie et confiserie | conservation, coût de revient, prix conseillé |
| Pâtes de fruits de Noël — base à décliner en trois parfums | Complète, à vérifier | Pâtisseries, Chocolaterie et confiserie, Menus événementiels, Coffrets gourmands | conservation, coût de revient, prix conseillé |
| Sauce aigre-douce à l’abricot, façon nuggets | Complète, à vérifier | Sauces et marinades | conservation, coût de revient, prix conseillé |
| Sauce César aux anchois et parmesan | Complète, à vérifier | Sauces et marinades | conservation, température, coût de revient, prix conseillé |
| Sauce teriyaki au miel et gingembre | Complète, à vérifier | Sauces et marinades | conservation, coût de revient, prix conseillé |
| Saucisson sucré au chocolat et aux noisettes | Complète, à vérifier | Pâtisseries, Chocolaterie et confiserie | conservation, température, coût de revient, prix conseillé |
| Tiramisu aux gaufrettes chocolat blanc et noisettes | Complète, à vérifier | Desserts | conservation, température, coût de revient, prix conseillé |
| Appareil à bombe | Complète, à vérifier | Desserts glacés | allergènes confirmés, conservation, coût de revient, prix conseillé |
| Crème anglaise | Complète, à vérifier | Crèmes et garnitures | allergènes confirmés, conservation, coût de revient, prix conseillé |
| Crème au beurre | Complète, à vérifier | Crèmes et garnitures | allergènes confirmés, conservation, coût de revient, prix conseillé |
| Crème d’amandes | Complète, à vérifier | Crèmes et garnitures | allergènes confirmés, conservation, coût de revient, prix conseillé |
| Crème dessert caramel | Complète, à vérifier | Crèmes et garnitures | conservation, coût de revient, prix conseillé |
| Crème pour éclairs — café | Complète, à vérifier | Crèmes et garnitures, Pâtisseries | conservation, coût de revient, prix conseillé |
| Crème pour éclairs — chocolat | Complète, à vérifier | Crèmes et garnitures, Pâtisseries | conservation, coût de revient, prix conseillé |
| Crème pour éclairs — citron | Complète, à vérifier | Crèmes et garnitures, Pâtisseries | conservation, coût de revient, prix conseillé |
| Crème pour éclairs — fraise | Complète, à vérifier | Crèmes et garnitures, Pâtisseries | conservation, coût de revient, prix conseillé |
| Crème pour éclairs — praliné noisette | Complète, à vérifier | Crèmes et garnitures, Pâtisseries | conservation, coût de revient, prix conseillé |
| Crème pour éclairs — vanille | Complète, à vérifier | Crèmes et garnitures, Pâtisseries | conservation, coût de revient, prix conseillé |
| Ganache | Complète, à vérifier | Crèmes et garnitures | allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| Génoise | Complète, à vérifier | Pâtes et biscuits de base | allergènes confirmés, conservation, coût de revient, prix conseillé |
| Meringue Française | Complète, à vérifier | Pâtes et biscuits de base | allergènes confirmés, conservation, coût de revient, prix conseillé |
| Meringue italienne | Complète, à vérifier | Pâtes et biscuits de base | allergènes confirmés, conservation, coût de revient, prix conseillé |
| Pâte brisée | Complète, à vérifier | Pâtes et biscuits de base | allergènes confirmés, conservation, coût de revient, prix conseillé |
| Pâte feuilletée | Complète, à vérifier | Pâtes et biscuits de base | allergènes confirmés, conservation, coût de revient, prix conseillé |
| Pâte friable sablée | Complète, à vérifier | Pâtes et biscuits de base | allergènes confirmés, conservation, coût de revient, prix conseillé |
| Pâte sucrée | Complète, à vérifier | Pâtes et biscuits de base | allergènes confirmés, conservation, coût de revient, prix conseillé |
| Barquette de frites maison | Incomplète | Plats, Accompagnements | ingrédients, étapes, allergènes confirmés, conservation, coût de revient |
| Barquette de frites maison + brochette de bœuf | Incomplète | Plats, Accompagnements, Buffets | ingrédients, étapes, allergènes confirmés, conservation, coût de revient |
| Barquette de frites maison + brochette de poulet | Incomplète | Plats, Accompagnements, Buffets | ingrédients, étapes, allergènes confirmés, conservation, température, coût de revient |
| Barquette de frites maison + cuisse de poulet | Incomplète | Plats, Accompagnements | ingrédients, étapes, allergènes confirmés, conservation, température, coût de revient |
| Barquette de frites nature | Incomplète | Plats, Accompagnements | ingrédients, étapes, allergènes confirmés, conservation, coût de revient |
| Barquette de frites nature + brochette de bœuf | Incomplète | Plats, Accompagnements, Buffets | ingrédients, étapes, allergènes confirmés, conservation, coût de revient |
| Barquette de frites nature + brochette de poulet | Incomplète | Plats, Accompagnements, Buffets | ingrédients, étapes, allergènes confirmés, conservation, température, coût de revient |
| Barquette de frites nature + cuisse de poulet | Incomplète | Plats, Accompagnements | ingrédients, étapes, allergènes confirmés, conservation, température, coût de revient |
| Barquette duo brochettes poulet et bœuf (frites maison) | Incomplète | Plats, Accompagnements, Buffets | ingrédients, étapes, allergènes confirmés, conservation, température, coût de revient |
| Barquette duo brochettes poulet et bœuf (frites nature) | Incomplète | Plats, Accompagnements, Buffets | ingrédients, étapes, allergènes confirmés, conservation, température, coût de revient |
| Barquette poulet boucané (frites maison) | Incomplète | Plats, Accompagnements | ingrédients, étapes, allergènes confirmés, conservation, température, coût de revient |
| Barquette poulet boucané (frites nature) | Incomplète | Plats, Accompagnements | ingrédients, étapes, allergènes confirmés, conservation, température, coût de revient |
| Barquette poulet crispy (frites maison) | Incomplète | Plats, Accompagnements | ingrédients, étapes, allergènes confirmés, conservation, température, coût de revient |
| Barquette poulet crispy (frites nature) | Incomplète | Plats, Accompagnements | ingrédients, étapes, allergènes confirmés, conservation, température, coût de revient |
| Barquette tenders de poulet (frites maison) | Incomplète | Plats, Accompagnements | ingrédients, étapes, allergènes confirmés, conservation, température, coût de revient |
| Barquette tenders de poulet (frites nature) | Incomplète | Plats, Accompagnements | ingrédients, étapes, allergènes confirmés, conservation, température, coût de revient |
| Berticot sans alcool | Incomplète | Boissons sans alcool, Cocktails sans alcool | ingrédients, étapes, allergènes confirmés, conservation, coût de revient |
| Brochette de bœuf | Incomplète | Plats, Buffets | ingrédients, étapes, allergènes confirmés, conservation, coût de revient |
| Brochette de poulet | Incomplète | Plats, Buffets | ingrédients, étapes, allergènes confirmés, conservation, température, coût de revient |
| Cheese burger | Incomplète | Plats | ingrédients, étapes, allergènes confirmés, conservation, température, coût de revient |
| Comtesses (lot de 7) | Incomplète | Pâtisseries, Mignardises, Coffrets gourmands | ingrédients, étapes, allergènes confirmés, conservation, coût de revient |
| Cookies | Incomplète | Pâtisseries, Coffrets gourmands | ingrédients, étapes, allergènes confirmés, conservation, coût de revient |
| Cup cake | Incomplète | Pâtisseries | ingrédients, étapes, allergènes confirmés, conservation, coût de revient |
| Double burger | Incomplète | Plats | ingrédients, étapes, allergènes confirmés, conservation, température, coût de revient |
| Double cheese burger | Incomplète | Plats | ingrédients, étapes, allergènes confirmés, conservation, température, coût de revient |
| Festillant Cuvée Blanche sans alcool | Incomplète | Boissons sans alcool, Cocktails sans alcool | ingrédients, étapes, allergènes confirmés, conservation, coût de revient |
| Festillant Saveur Spritz sans alcool | Incomplète | Boissons sans alcool, Mignardises, Cocktails sans alcool, Coffrets gourmands | ingrédients, étapes, allergènes confirmés, conservation, coût de revient |
| Freixenet sans alcool (rosé) | Incomplète | Boissons sans alcool, Cocktails sans alcool | ingrédients, étapes, allergènes confirmés, conservation, coût de revient |
| Gâteau à l'ananas | Incomplète | Pâtisseries | ingrédients, étapes, allergènes confirmés, conservation, coût de revient |
| Gâteau à la crème | Incomplète | Crèmes et garnitures, Pâtisseries | ingrédients, étapes, allergènes confirmés, conservation, coût de revient |
| Gâteau américain | Incomplète | Pâtisseries | ingrédients, étapes, allergènes confirmés, conservation, coût de revient |
| Gâteau chocolat | Incomplète | Pâtisseries | ingrédients, étapes, allergènes confirmés, conservation, coût de revient |
| Gâteau gras (lot de 8) | Incomplète | Pâtisseries, Coffrets gourmands | ingrédients, étapes, allergènes confirmés, conservation, coût de revient |
| Gâteau marbré | Incomplète | Pâtisseries | ingrédients, étapes, allergènes confirmés, conservation, coût de revient |
| Gâteaux secs (boîte de 10) | Incomplète | Pâtisseries, Coffrets gourmands | ingrédients, étapes, allergènes confirmés, conservation, coût de revient |
| Gratin de pâtes au fromage sans viande | Incomplète | Plats | ingrédients, étapes, allergènes confirmés, conservation, coût de revient |
| Gratin de pâtes au fromage, bœuf | Incomplète | Plats | ingrédients, étapes, allergènes confirmés, conservation, coût de revient |
| Gratin de pâtes au fromage, poulet | Incomplète | Plats | ingrédients, étapes, allergènes confirmés, conservation, température, coût de revient |
| Hamburger standard | Incomplète | Plats | ingrédients, étapes, allergènes confirmés, conservation, température, coût de revient |
| Jus de canne à sucre (0,33cl) | Incomplète | Boissons sans alcool | ingrédients, étapes, allergènes confirmés, conservation, coût de revient |
| Jus de canne à sucre (1L) | Incomplète | Boissons sans alcool | ingrédients, étapes, allergènes confirmés, conservation, coût de revient |
| Jus de canne à sucre (timbale) | Incomplète | Boissons sans alcool | ingrédients, étapes, allergènes confirmés, conservation, coût de revient |
| Jus de gingembre | Incomplète | Boissons sans alcool | ingrédients, étapes, allergènes confirmés, conservation, coût de revient |
| Jus de gingembre curcuma | Incomplète | Boissons sans alcool | ingrédients, étapes, allergènes confirmés, conservation, coût de revient |
| Jus de groseille | Incomplète | Boissons sans alcool | ingrédients, étapes, allergènes confirmés, conservation, coût de revient |
| Layer cup grand | Incomplète | Pâtisseries, Cake design, Menus événementiels | ingrédients, étapes, allergènes confirmés, conservation, coût de revient |
| Layer cup petit | Incomplète | Pâtisseries, Cake design, Menus événementiels | ingrédients, étapes, allergènes confirmés, conservation, coût de revient |
| Milkshake café | Incomplète | Boissons sans alcool | ingrédients, étapes, allergènes confirmés, conservation, coût de revient |
| Milkshake caramel | Incomplète | Boissons sans alcool, Crèmes et garnitures | ingrédients, étapes, allergènes confirmés, conservation, coût de revient |
| Milkshake chocolat | Incomplète | Boissons sans alcool | ingrédients, étapes, allergènes confirmés, conservation, coût de revient |
| Milkshake fraise | Incomplète | Boissons sans alcool | ingrédients, étapes, allergènes confirmés, conservation, coût de revient |
| Milkshake vanille | Incomplète | Boissons sans alcool | ingrédients, étapes, allergènes confirmés, conservation, coût de revient |
| Mini pizza | Incomplète | Entrées et salades, Plats, Mignardises, Buffets | ingrédients, étapes, allergènes confirmés, conservation, coût de revient |
| Mini quiche | Incomplète | Entrées et salades, Plats, Mignardises, Buffets | ingrédients, étapes, allergènes confirmés, conservation, coût de revient |
| Mousse au chocolat | Incomplète | Desserts, Crèmes et garnitures | ingrédients, étapes, allergènes confirmés, conservation, température, coût de revient |
| Mousse café | Incomplète | Desserts, Crèmes et garnitures | ingrédients, étapes, allergènes confirmés, conservation, température, coût de revient |
| Mousse de cupuaçu | Incomplète | Desserts, Crèmes et garnitures | ingrédients, étapes, allergènes confirmés, conservation, température, coût de revient |
| Mousse maracujà | Incomplète | Desserts, Crèmes et garnitures | ingrédients, étapes, allergènes confirmés, conservation, température, coût de revient |
| Mousse moubin | Incomplète | Desserts, Crèmes et garnitures | ingrédients, étapes, allergènes confirmés, conservation, température, coût de revient |
| Pétillant de Listel Bio Framboise sans alcool | Incomplète | Boissons sans alcool, Cocktails sans alcool | ingrédients, étapes, allergènes confirmés, conservation, coût de revient |
| Pétillant de Listel Bio Raisin Nature sans alcool | Incomplète | Boissons sans alcool, Cocktails sans alcool | ingrédients, étapes, allergènes confirmés, conservation, coût de revient |
| Quiches | Incomplète | Entrées et salades, Buffets | ingrédients, étapes, allergènes confirmés, conservation, coût de revient |
| Riz cantonais au poulet | Incomplète | Plats | ingrédients, étapes, allergènes confirmés, conservation, température, coût de revient |
| Riz cantonais nature | Incomplète | Plats | ingrédients, étapes, allergènes confirmés, conservation, température, coût de revient |
| Soupe créole | Incomplète | Entrées et salades | ingrédients, étapes, allergènes confirmés, conservation, coût de revient |
| Soupe z'habitants | Incomplète | Entrées et salades | ingrédients, étapes, allergènes confirmés, conservation, coût de revient |
| Supplément cheddar fondu | Incomplète | Accompagnements, Sauces et marinades | ingrédients, étapes, allergènes confirmés, conservation, coût de revient |
| Supplément double portion de viande | Incomplète | Accompagnements | ingrédients, étapes, allergènes confirmés, conservation, coût de revient |
| Supplément frites maison | Incomplète | Accompagnements | ingrédients, étapes, allergènes confirmés, conservation, coût de revient |
| Supplément frites nature | Incomplète | Accompagnements | ingrédients, étapes, allergènes confirmés, conservation, coût de revient |
| Supplément sauce fromagère cheddar-emmental | Incomplète | Accompagnements, Sauces et marinades | ingrédients, étapes, allergènes confirmés, conservation, coût de revient |
| Supplément sauce maison | Incomplète | Accompagnements, Sauces et marinades | ingrédients, étapes, allergènes confirmés, conservation, coût de revient |
| Tartelette | Incomplète | Entrées et salades, Pâtisseries, Mignardises | ingrédients, étapes, allergènes confirmés, conservation, coût de revient |
| Thé glacé à la citronnelle | Incomplète | Boissons sans alcool, Desserts glacés, Cocktails sans alcool | ingrédients, étapes, allergènes confirmés, conservation, température, coût de revient |
| Thé glacé à la menthe | Incomplète | Boissons sans alcool, Desserts glacés, Cocktails sans alcool | ingrédients, étapes, allergènes confirmés, conservation, température, coût de revient |
| Thé glacé au gingembre | Incomplète | Boissons sans alcool, Desserts glacés, Cocktails sans alcool | ingrédients, étapes, allergènes confirmés, conservation, température, coût de revient |
| Triple burger | Incomplète | Plats | ingrédients, étapes, allergènes confirmés, conservation, température, coût de revient |
| Triple cheese burger | Incomplète | Plats | ingrédients, étapes, allergènes confirmés, conservation, température, coût de revient |
| Vintense Bellini sans alcool | Incomplète | Boissons sans alcool, Cocktails sans alcool | ingrédients, étapes, allergènes confirmés, conservation, coût de revient |
| Bananes plantains frites | Incomplète | Accompagnements | 2 quantité(s), temps, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Colombo de poulet | Incomplète | Plats | 2 quantité(s), temps, allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| Gratin de bananes plantains | Incomplète | Plats, Accompagnements | 1 quantité(s), temps, conservation, coût de revient, prix conseillé |
| Haricots rouges mijotés | Incomplète | Accompagnements | 2 quantité(s), temps, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Légumes sautés du jour | Incomplète | Accompagnements | 1 quantité(s), temps, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Poulet au lait de coco | Incomplète | Plats | 3 quantité(s), temps, conservation, température, coût de revient, prix conseillé |
| Poulet boucané | Incomplète | Plats | 2 quantité(s), temps, allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| Riz au lait de coco | Incomplète | Accompagnements | 2 quantité(s), temps, allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| Riz djon-djon | Incomplète | Accompagnements | 1 quantité(s), temps, allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| Accras | Incomplète | Entrées et salades, Plats, Buffets | ingrédients, étapes, rendement ou nombre de parts, temps, allergènes confirmés, conservation, coût de revient |
| Bacabana | Incomplète | Plats | ingrédients, étapes, rendement ou nombre de parts, temps, allergènes confirmés, conservation, coût de revient |
| Blanc-manger coco | Incomplète | Desserts | 2 quantité(s), temps, conservation, coût de revient |
| Lentilles cuisinées | Incomplète | Plats, Accompagnements | ingrédients, étapes, rendement ou nombre de parts, temps, allergènes confirmés, conservation, coût de revient |
| Marinades de morue (beignets frits) | Incomplète | Entrées et salades, Plats, Sauces et marinades, Buffets | ingrédients, étapes, rendement ou nombre de parts, temps, allergènes confirmés, conservation, température, coût de revient |
| Sauce citron-miel Bella’Food | Incomplète | Sauces et marinades | 1 quantité(s), temps, conservation, coût de revient |
| 6 marinades pour pilons de poulet | Incomplète | Plats, Sauces et marinades | 6 quantité(s), allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| Accras de morue | Incomplète | Entrées et salades, Plats, Buffets | 3 quantité(s), allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| Acras de morue | Incomplète | Entrées et salades, Plats, Buffets | 2 quantité(s), temps, conservation, température, coût de revient, prix conseillé |
| Barquette de frites au poulet boucané | Incomplète | Plats, Accompagnements | 3 quantité(s), temps, conservation, température, coût de revient, prix conseillé |
| Barres coco enrobées de chocolat au lait | Incomplète | Pâtisseries, Chocolaterie et confiserie | étapes, conservation, coût de revient, prix conseillé |
| Basbousa orientale | Incomplète | Pâtisseries | 1 quantité(s), allergènes confirmés, conservation, coût de revient, prix conseillé |
| Bœuf au brocoli | Incomplète | Plats | étapes, conservation, coût de revient, prix conseillé |
| Bœuf aux champignons | Incomplète | Plats | étapes, conservation, coût de revient, prix conseillé |
| Bœuf chili-ail | Incomplète | Plats | étapes, conservation, coût de revient, prix conseillé |
| Bœuf croustillant aigre-doux | Incomplète | Plats | étapes, conservation, coût de revient, prix conseillé |
| Bœuf curry rouge | Incomplète | Plats | étapes, conservation, coût de revient, prix conseillé |
| Bœuf mongol | Incomplète | Plats | étapes, conservation, coût de revient, prix conseillé |
| Bœuf sauté au gingembre et aux noix de cajou | Incomplète | Plats | étapes, conservation, coût de revient, prix conseillé |
| Bœuf sauté au sésame et aux poivrons | Incomplète | Plats | étapes, conservation, coût de revient, prix conseillé |
| Bœuf teriyaki | Incomplète | Plats | étapes, conservation, coût de revient, prix conseillé |
| Boisson à l’ananas | Incomplète | Boissons sans alcool | 2 quantité(s), temps, conservation, coût de revient, prix conseillé |
| Boisson à la cerise pays | Incomplète | Boissons sans alcool | 2 quantité(s), temps, conservation, coût de revient, prix conseillé |
| Boisson à la goyave | Incomplète | Boissons sans alcool | 2 quantité(s), temps, conservation, coût de revient, prix conseillé |
| Boisson à la pomme rosa | Incomplète | Boissons sans alcool | 2 quantité(s), temps, conservation, coût de revient, prix conseillé |
| Boisson à la prune de cythère | Incomplète | Boissons sans alcool | 2 quantité(s), temps, conservation, coût de revient, prix conseillé |
| Boisson artisanale à la mangue | Incomplète | Boissons sans alcool | 2 quantité(s), temps, conservation, coût de revient, prix conseillé |
| Boisson au corossol | Incomplète | Boissons sans alcool | 2 quantité(s), temps, conservation, coût de revient, prix conseillé |
| Boisson au cupuaçu | Incomplète | Boissons sans alcool | 2 quantité(s), temps, conservation, coût de revient, prix conseillé |
| Boisson au gingembre | Incomplète | Boissons sans alcool | 1 quantité(s), temps, conservation, coût de revient, prix conseillé |
| Boisson au maracuja | Incomplète | Boissons sans alcool | 2 quantité(s), temps, conservation, coût de revient, prix conseillé |
| Boisson au pitaya | Incomplète | Boissons sans alcool | 2 quantité(s), temps, conservation, coût de revient, prix conseillé |
| Boisson de groseille pays | Incomplète | Boissons sans alcool | 1 quantité(s), temps, conservation, coût de revient, prix conseillé |
| Boisson fraîche à la pastèque | Incomplète | Boissons sans alcool | 1 quantité(s), temps, conservation, coût de revient, prix conseillé |
| Brioche à tête ou parisienne | Incomplète | Viennoiseries et boulangerie, Petits-déjeuners et brunchs | 3 quantité(s), rendement ou nombre de parts, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Brioche Nanterre | Incomplète | Viennoiseries et boulangerie, Petits-déjeuners et brunchs | 2 quantité(s), allergènes confirmés, conservation, coût de revient, prix conseillé |
| Brioche tressée | Incomplète | Viennoiseries et boulangerie, Petits-déjeuners et brunchs | 3 quantité(s), rendement ou nombre de parts, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Bûche coco-maracuja | Incomplète | Desserts, Pâtisseries, Menus événementiels | 1 quantité(s), temps, conservation, coût de revient, prix conseillé |
| Bûche de Noël | Incomplète | Pâtisseries, Menus événementiels | 3 quantité(s), allergènes confirmés, conservation, coût de revient, prix conseillé |
| Cake aux amandes | Incomplète | Pâtisseries | 1 quantité(s), allergènes confirmés, conservation, coût de revient, prix conseillé |
| Caramel au beurre salé à la crème de marrons | Incomplète | Crèmes et garnitures | étapes, conservation, coût de revient, prix conseillé |
| Caramel au beurre salé au chocolat | Incomplète | Crèmes et garnitures, Pâtisseries | étapes, conservation, coût de revient, prix conseillé |
| Caramel au beurre salé au miel | Incomplète | Crèmes et garnitures, Pâtisseries | étapes, conservation, coût de revient, prix conseillé |
| Caramel au beurre salé classique | Incomplète | Crèmes et garnitures, Pâtisseries | étapes, conservation, coût de revient, prix conseillé |
| Caramel au beurre salé façon bretonne | Incomplète | Crèmes et garnitures, Pâtisseries | étapes, conservation, coût de revient, prix conseillé |
| Chausson aux pommes | Incomplète | Viennoiseries et boulangerie, Petits-déjeuners et brunchs | 17 quantité(s), rendement ou nombre de parts, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Cheesecake citron | Incomplète | Pâtisseries | ingrédients, rendement ou nombre de parts, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Cheesecake spéculoos sans cuisson | Incomplète | Desserts, Pâtisseries | 1 quantité(s), temps, conservation, température, coût de revient, prix conseillé |
| Chili douce | Incomplète | Sauces et marinades | étapes, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Chouquette | Incomplète | Pâtisseries, Mignardises | 1 quantité(s), rendement ou nombre de parts, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Cigarette russe | Incomplète | Pâtisseries, Mignardises | rendement ou nombre de parts, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Cocktail cerise citronnée | Incomplète | Boissons sans alcool, Cocktails sans alcool | étapes, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Cocktail framboise litchi | Incomplète | Boissons sans alcool, Cocktails sans alcool | étapes, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Cocktail hibiscus rose | Incomplète | Boissons sans alcool, Cocktails sans alcool | étapes, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Cocktail pétillant fruits rouges (Virgin Berry Sprite) | Incomplète | Boissons sans alcool, Cocktails sans alcool | étapes, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Cocktail pétillant pêche, orange et framboise — Bellini sans alcool | Incomplète | Boissons sans alcool, Cocktails sans alcool | étapes, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Cocktail pink sunrise | Incomplète | Boissons sans alcool, Cocktails sans alcool | étapes, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Cocktail rose coco | Incomplète | Boissons sans alcool, Cocktails sans alcool | étapes, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Cocktail rose litchi | Incomplète | Boissons sans alcool, Cocktails sans alcool | étapes, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Cocktail rose pamplemousse | Incomplète | Boissons sans alcool, Cocktails sans alcool | étapes, allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| Cocktail rose tropical passion | Incomplète | Boissons sans alcool, Cocktails sans alcool | étapes, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Cocktail rose vanille | Incomplète | Boissons sans alcool, Cocktails sans alcool | étapes, conservation, coût de revient, prix conseillé |
| Cornet | Incomplète | Viennoiseries et boulangerie | ingrédients, rendement ou nombre de parts, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Cosmopolitan sans alcool | Incomplète | Boissons sans alcool, Cocktails sans alcool | étapes, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Crème de cupuaçu | Incomplète | Desserts, Crèmes et garnitures | ingrédients, étapes, allergènes confirmés, conservation, coût de revient |
| Crêpes au chocolat | Incomplète | Pâtisseries | étapes, conservation, coût de revient, prix conseillé |
| Crêpes classiques | Incomplète | Pâtisseries | étapes, conservation, coût de revient, prix conseillé |
| Crêpes légères à l’eau gazeuse | Incomplète | Pâtisseries | étapes, conservation, coût de revient, prix conseillé |
| Croquettes coco-noisette chocolat au lait | Incomplète | Pâtisseries, Chocolaterie et confiserie | étapes, conservation, température, coût de revient, prix conseillé |
| Croustillant praliné chocolat | Incomplète | Chocolaterie et confiserie | rendement ou nombre de parts, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Cupcakes nature décorés | Incomplète | Pâtisseries, Cake design, Mignardises | 1 quantité(s), temps, conservation, coût de revient, prix conseillé |
| Dessert glacé façon banoffee | Incomplète | Desserts glacés | étapes, conservation, température, coût de revient, prix conseillé |
| Dessert glacé façon brownie | Incomplète | Pâtisseries, Desserts glacés | étapes, conservation, température, coût de revient, prix conseillé |
| Dessert glacé façon cheesecake | Incomplète | Pâtisseries, Desserts glacés | étapes, conservation, température, coût de revient, prix conseillé |
| Dessert glacé façon cookie dough | Incomplète | Desserts glacés | étapes, conservation, température, coût de revient, prix conseillé |
| Dessert glacé façon crème brûlée | Incomplète | Crèmes et garnitures, Desserts glacés | étapes, conservation, température, coût de revient, prix conseillé |
| Dessert glacé façon forêt noire | Incomplète | Desserts glacés | étapes, conservation, température, coût de revient, prix conseillé |
| Dessert glacé façon tarte au citron | Incomplète | Pâtisseries, Desserts glacés | étapes, conservation, température, coût de revient, prix conseillé |
| Dessert glacé façon tiramisu | Incomplète | Desserts glacés | étapes, conservation, température, coût de revient, prix conseillé |
| Dinde au beurre d'herbes | Incomplète | Plats, Menus événementiels | 4 quantité(s), allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| Dinde au citron et à l'ail | Incomplète | Plats, Menus événementiels | 4 quantité(s), allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| Dinde épicée cajun | Incomplète | Plats, Menus événementiels | 4 quantité(s), allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| Dinde fumée | Incomplète | Plats, Menus événementiels | 5 quantité(s), allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| Dinde glacée à l'érable | Incomplète | Plats, Menus événementiels | 7 quantité(s), allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| Dinde rôtie | Incomplète | Plats, Menus événementiels | 5 quantité(s), allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| Entremets framboise–chocolat blanc | Incomplète | Pâtisseries, Menus événementiels | 2 quantité(s), temps, conservation, coût de revient, prix conseillé |
| Financier | Incomplète | Pâtisseries, Mignardises | 1 quantité(s), rendement ou nombre de parts, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Flan pâtissier ou tarte au flan | Incomplète | Desserts, Pâtisseries | 1 quantité(s), rendement ou nombre de parts, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Frites | Incomplète | Accompagnements | 2 quantité(s), temps, conservation, coût de revient, prix conseillé |
| Fruits secs caramélisés | Incomplète | Chocolaterie et confiserie | rendement ou nombre de parts, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Gâteau aux fraises | Incomplète | Pâtisseries | 1 quantité(s), temps, conservation, coût de revient, prix conseillé |
| Gaufres maison sans repos | Incomplète | Pâtisseries | étapes, conservation, coût de revient, prix conseillé |
| Glaces au lait chocolaté en sachet | Incomplète | Desserts glacés | étapes, conservation, température, coût de revient, prix conseillé |
| Glaces banane-fraise en sachet | Incomplète | Desserts glacés | étapes, conservation, température, coût de revient, prix conseillé |
| Glaces crémeuses à la fraise en sachet | Incomplète | Desserts glacés | étapes, conservation, température, coût de revient, prix conseillé |
| Glaces crémeuses à la mangue en sachet | Incomplète | Desserts glacés | étapes, conservation, température, coût de revient, prix conseillé |
| Huile pimentée à l’ail | Incomplète | Sauces et marinades | étapes, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Jus d'orange | Incomplète | Boissons sans alcool, Petits-déjeuners et brunchs | 1 quantité(s), étapes, rendement ou nombre de parts, temps, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Jus de pomme d'amour | Incomplète | Boissons sans alcool | 1 quantité(s), étapes, rendement ou nombre de parts, temps, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Jus de wasaï | Incomplète | Boissons sans alcool | 1 quantité(s), étapes, rendement ou nombre de parts, temps, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Les croissants | Incomplète | Viennoiseries et boulangerie, Petits-déjeuners et brunchs | 1 quantité(s), allergènes confirmés, conservation, coût de revient, prix conseillé |
| Limonade rose à la framboise | Incomplète | Boissons sans alcool, Cocktails sans alcool | étapes, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Macarons caramel salé | Incomplète | Crèmes et garnitures, Pâtisseries, Mignardises, Coffrets gourmands | étapes, conservation, température, coût de revient, prix conseillé |
| Macarons chocolat | Incomplète | Pâtisseries, Mignardises, Coffrets gourmands | étapes, conservation, coût de revient, prix conseillé |
| Macarons citron | Incomplète | Pâtisseries, Mignardises, Coffrets gourmands | étapes, conservation, coût de revient, prix conseillé |
| Macarons framboise | Incomplète | Pâtisseries, Mignardises, Coffrets gourmands | étapes, conservation, coût de revient, prix conseillé |
| Macarons pistache | Incomplète | Pâtisseries, Mignardises, Coffrets gourmands | étapes, conservation, coût de revient, prix conseillé |
| Macarons vanille | Incomplète | Pâtisseries, Mignardises, Coffrets gourmands | étapes, conservation, coût de revient, prix conseillé |
| Marinade créole au citron | Incomplète | Sauces et marinades | 1 quantité(s), temps, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Milkshake ananas | Incomplète | Boissons sans alcool | 2 quantité(s), étapes, rendement ou nombre de parts, temps, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Milkshake avocat | Incomplète | Boissons sans alcool | 2 quantité(s), étapes, rendement ou nombre de parts, temps, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Milkshake corossol | Incomplète | Boissons sans alcool | 2 quantité(s), étapes, rendement ou nombre de parts, temps, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Milkshake cupuaçu | Incomplète | Boissons sans alcool | 2 quantité(s), étapes, rendement ou nombre de parts, temps, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Milkshake gingembre | Incomplète | Boissons sans alcool | 2 quantité(s), étapes, rendement ou nombre de parts, temps, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Milkshake mangue | Incomplète | Boissons sans alcool | 2 quantité(s), étapes, rendement ou nombre de parts, temps, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Milkshake maracuja | Incomplète | Boissons sans alcool | 2 quantité(s), étapes, rendement ou nombre de parts, temps, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Milkshake rose | Incomplète | Boissons sans alcool | étapes, conservation, coût de revient, prix conseillé |
| Milkshake wasaï | Incomplète | Boissons sans alcool | 2 quantité(s), étapes, rendement ou nombre de parts, temps, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Millefeuille traditionnel | Incomplète | Pâtisseries | 20 quantité(s), rendement ou nombre de parts, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Mocktail bubble gum rose | Incomplète | Boissons sans alcool, Cocktails sans alcool | étapes, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Mocktail fraise basilic | Incomplète | Boissons sans alcool, Cocktails sans alcool | étapes, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Mocktail fruits rouges | Incomplète | Boissons sans alcool, Cocktails sans alcool | étapes, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Mocktail grenade citron | Incomplète | Boissons sans alcool, Cocktails sans alcool | étapes, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Mocktail pastèque menthe | Incomplète | Boissons sans alcool, Cocktails sans alcool | étapes, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Mocktail rose délice | Incomplète | Boissons sans alcool, Cocktails sans alcool | étapes, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Moelleux au caramel beurre salé | Incomplète | Crèmes et garnitures, Pâtisseries | rendement ou nombre de parts, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Mojito fraise sans alcool | Incomplète | Boissons sans alcool, Cocktails sans alcool | étapes, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Mojito rose sans alcool | Incomplète | Boissons sans alcool, Cocktails sans alcool | étapes, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Mousse poire (Meringue italienne) | Incomplète | Pâtes et biscuits de base, Crèmes et garnitures | ingrédients, rendement ou nombre de parts, allergènes confirmés, conservation, coût de revient, prix conseillé |
| New york roll’s framboise | Incomplète | Viennoiseries et boulangerie | 1 quantité(s), rendement ou nombre de parts, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Nougatine | Incomplète | Chocolaterie et confiserie | 1 quantité(s), allergènes confirmés, conservation, coût de revient, prix conseillé |
| Œuf à la neige, île flottante | Incomplète | Pâtisseries | 2 quantité(s), rendement ou nombre de parts, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Oranais | Incomplète | Viennoiseries et boulangerie | 2 quantité(s), rendement ou nombre de parts, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Pain au chocolat | Incomplète | Viennoiseries et boulangerie, Petits-déjeuners et brunchs | 1 quantité(s), rendement ou nombre de parts, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Pain au lait | Incomplète | Viennoiseries et boulangerie, Petits-déjeuners et brunchs | 1 quantité(s), rendement ou nombre de parts, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Pain aux raisins | Incomplète | Viennoiseries et boulangerie, Petits-déjeuners et brunchs | 2 quantité(s), rendement ou nombre de parts, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Palmier | Incomplète | Viennoiseries et boulangerie, Petits-déjeuners et brunchs | 2 quantité(s), rendement ou nombre de parts, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Pavlova coco | Incomplète | Pâtisseries | 7 quantité(s), rendement ou nombre de parts, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Piña colada rose sans alcool | Incomplète | Boissons sans alcool, Cocktails sans alcool | étapes, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Pintade rôtie aux pommes | Incomplète | Plats, Menus événementiels | 1 quantité(s), allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| Poulet aigre-doux | Incomplète | Plats | étapes, allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| Poulet au citron | Incomplète | Plats | étapes, allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| Poulet au sésame | Incomplète | Plats | étapes, conservation, température, coût de revient, prix conseillé |
| Poulet croustillant à l’orange | Incomplète | Plats | étapes, allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| Poulet General Tso | Incomplète | Plats | étapes, allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| Poulet Kung Pao | Incomplète | Plats | étapes, conservation, température, coût de revient, prix conseillé |
| Poulet miel-ail et gingembre | Incomplète | Plats | étapes, allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| Poulet mijoté à la moutarde | Incomplète | Plats | 1 quantité(s), allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| Poulet orange-miel | Incomplète | Plats | étapes, allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| Riz à la tomate méditerranéen | Incomplète | Plats | étapes, allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| Riz ail beurre | Incomplète | Accompagnements | étapes, conservation, température, coût de revient, prix conseillé |
| Riz au curry et lait de coco | Incomplète | Plats | étapes, allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| Riz au thon rapide | Incomplète | Plats | étapes, conservation, température, coût de revient, prix conseillé |
| Riz aux légumes grillés | Incomplète | Accompagnements | étapes, allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| Riz blanc nature | Incomplète | Accompagnements | 2 quantité(s), temps, allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| Riz citronné aux herbes | Incomplète | Accompagnements | étapes, conservation, température, coût de revient, prix conseillé |
| Riz crémeux aux champignons | Incomplète | Accompagnements | étapes, conservation, température, coût de revient, prix conseillé |
| Riz frit au bœuf | Incomplète | Plats | étapes, conservation, température, coût de revient, prix conseillé |
| Riz frit au curry | Incomplète | Plats | étapes, allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| Riz frit au poulet | Incomplète | Plats | étapes, conservation, température, coût de revient, prix conseillé |
| Riz frit au saumon | Incomplète | Plats | étapes, conservation, température, coût de revient, prix conseillé |
| Riz frit coréen au kimchi | Incomplète | Plats | étapes, conservation, température, coût de revient, prix conseillé |
| Riz frit épicé Szechuan | Incomplète | Plats | étapes, conservation, température, coût de revient, prix conseillé |
| Riz frit teriyaki | Incomplète | Plats | étapes, conservation, température, coût de revient, prix conseillé |
| Riz frit végétarien | Incomplète | Plats | étapes, conservation, température, coût de revient, prix conseillé |
| Riz mexicain épicé | Incomplète | Plats | étapes, allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| Riz sauté au poulet asiatique | Incomplète | Plats | étapes, conservation, température, coût de revient, prix conseillé |
| Riz sucré à la cannelle | Incomplète | Pâtisseries | étapes, allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| Rochers coco-chocolat | Incomplète | Pâtisseries, Chocolaterie et confiserie | étapes, conservation, coût de revient, prix conseillé |
| Rose fizz sans alcool | Incomplète | Boissons sans alcool, Cocktails sans alcool | étapes, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Roses en pate d’amande | Incomplète | Cake design | rendement ou nombre de parts, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Roulé à la confiture de fraises | Incomplète | Pâtisseries | étapes, conservation, coût de revient, prix conseillé |
| Roulé à la crème de marrons | Incomplète | Crèmes et garnitures, Pâtisseries | étapes, conservation, température, coût de revient, prix conseillé |
| Roulé citron meringué | Incomplète | Pâtes et biscuits de base, Pâtisseries | étapes, conservation, coût de revient, prix conseillé |
| Roulé framboise mascarpone | Incomplète | Pâtisseries | étapes, conservation, température, coût de revient, prix conseillé |
| Roulé praliné | Incomplète | Pâtisseries | étapes, conservation, coût de revient, prix conseillé |
| Roulé tout chocolat | Incomplète | Pâtisseries | étapes, conservation, coût de revient, prix conseillé |
| Sacristain | Incomplète | Viennoiseries et boulangerie | 1 quantité(s), rendement ou nombre de parts, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Salade crémeuse de pommes de terre | Incomplète | Entrées et salades | étapes, conservation, coût de revient, prix conseillé |
| Salade de betteraves, orange et feta | Incomplète | Entrées et salades | étapes, conservation, coût de revient, prix conseillé |
| Salade de chou rouge aux pommes | Incomplète | Entrées et salades | étapes, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Salade de Noël à la grenade | Incomplète | Entrées et salades, Menus événementiels, Buffets | étapes, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Salade de Noël au saumon fumé | Incomplète | Entrées et salades, Menus événementiels, Buffets | étapes, conservation, température, coût de revient, prix conseillé |
| Salade de Noël aux pommes et noix | Incomplète | Entrées et salades, Menus événementiels, Buffets | étapes, conservation, coût de revient, prix conseillé |
| Salade de pâtes de Noël | Incomplète | Entrées et salades, Menus événementiels, Buffets | étapes, conservation, coût de revient, prix conseillé |
| Salade de poire, roquefort et noix | Incomplète | Entrées et salades | étapes, conservation, coût de revient, prix conseillé |
| Salade festive au poulet et cranberries | Incomplète | Entrées et salades, Plats, Menus événementiels, Buffets | étapes, allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| Salade fraîche d’accompagnement | Incomplète | Entrées et salades, Accompagnements, Buffets | 1 quantité(s), temps, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Salade Waldorf festive | Incomplète | Entrées et salades, Menus événementiels, Buffets | étapes, conservation, coût de revient, prix conseillé |
| Sangria rose sans alcool | Incomplète | Boissons sans alcool, Cocktails sans alcool | étapes, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Sauce aigre-douce | Incomplète | Sauces et marinades | étapes, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Sauce ail | Incomplète | Sauces et marinades | étapes, conservation, coût de revient, prix conseillé |
| Sauce algérienne | Incomplète | Sauces et marinades | étapes, conservation, coût de revient, prix conseillé |
| Sauce BBQ | Incomplète | Sauces et marinades | étapes, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Sauce blanche | Incomplète | Sauces et marinades | étapes, conservation, coût de revient, prix conseillé |
| Sauce burger | Incomplète | Plats, Sauces et marinades | étapes, conservation, température, coût de revient, prix conseillé |
| Sauce chien | Incomplète | Sauces et marinades | 1 quantité(s), temps, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Sauce coco aromatisée | Incomplète | Sauces et marinades | 1 quantité(s), temps, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Sauce curry | Incomplète | Sauces et marinades | étapes, conservation, coût de revient, prix conseillé |
| Sauce fromagère | Incomplète | Sauces et marinades | étapes, conservation, coût de revient, prix conseillé |
| Sauce miel et ail | Incomplète | Sauces et marinades | étapes, conservation, coût de revient, prix conseillé |
| Sauce miel moutarde | Incomplète | Sauces et marinades | étapes, conservation, coût de revient, prix conseillé |
| Sauce orange épicée | Incomplète | Sauces et marinades | étapes, conservation, coût de revient, prix conseillé |
| Sauce piquante | Incomplète | Sauces et marinades | étapes, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Sauce samouraï | Incomplète | Sauces et marinades | étapes, conservation, coût de revient, prix conseillé |
| Sauce teriyaki | Incomplète | Sauces et marinades | étapes, conservation, coût de revient, prix conseillé |
| Sauce thaïe aux cacahuètes | Incomplète | Sauces et marinades | étapes, conservation, coût de revient, prix conseillé |
| Sauce Yum Yum | Incomplète | Sauces et marinades | étapes, conservation, coût de revient, prix conseillé |
| Saumon en croûte feuilletée | Incomplète | Plats, Menus événementiels | 2 quantité(s), allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| Sirop de Gingembre | Incomplète | Boissons sans alcool, Crèmes et garnitures | ingrédients, étapes, allergènes confirmés, conservation, coût de revient |
| Smoothie ananas | Incomplète | Boissons sans alcool, Petits-déjeuners et brunchs | 2 quantité(s), étapes, rendement ou nombre de parts, temps, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Smoothie avocat | Incomplète | Boissons sans alcool, Petits-déjeuners et brunchs | 2 quantité(s), étapes, rendement ou nombre de parts, temps, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Smoothie fruits rouges | Incomplète | Boissons sans alcool, Petits-déjeuners et brunchs | 2 quantité(s), étapes, rendement ou nombre de parts, temps, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Smoothie mangue | Incomplète | Boissons sans alcool, Petits-déjeuners et brunchs | 2 quantité(s), étapes, rendement ou nombre de parts, temps, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Smoothie mangue-ananas | Incomplète | Boissons sans alcool, Petits-déjeuners et brunchs | 3 quantité(s), étapes, rendement ou nombre de parts, temps, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Smoothie rose tropical | Incomplète | Boissons sans alcool, Petits-déjeuners et brunchs | étapes, conservation, coût de revient, prix conseillé |
| Spritz | Incomplète | Pâtisseries, Mignardises, Coffrets gourmands | rendement ou nombre de parts, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Spritz de Noël — biscuits sablés enrobés de chocolat | Incomplète | Pâtisseries, Mignardises, Menus événementiels, Coffrets gourmands | étapes, conservation, coût de revient, prix conseillé |
| Tarte à l’ananas | Incomplète | Desserts, Pâtisseries | 1 quantité(s), temps, conservation, coût de revient, prix conseillé |
| Tarte bourdaloue | Incomplète | Pâtisseries | 3 quantité(s), rendement ou nombre de parts, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Tarte citron meringuée | Incomplète | Pâtisseries | 4 quantité(s), temps, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Tarte crumble pomme banane, coulis de fruits rouges | Incomplète | Desserts, Crèmes et garnitures, Pâtisseries | 7 quantité(s), rendement ou nombre de parts, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Tarte fine aux pommes | Incomplète | Pâtisseries | 6 quantité(s), rendement ou nombre de parts, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Tarte gourmande aux framboises | Incomplète | Pâtisseries | 2 quantité(s), rendement ou nombre de parts, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Tarte normande | Incomplète | Pâtisseries | 1 quantité(s), allergènes confirmés, conservation, coût de revient, prix conseillé |
| Tartelette chocolat caramel | Incomplète | Crèmes et garnitures, Pâtisseries, Mignardises | 1 quantité(s), allergènes confirmés, conservation, coût de revient, prix conseillé |
| Thé glacé à l'atoumo | Incomplète | Boissons sans alcool, Desserts glacés, Cocktails sans alcool | 2 quantité(s), étapes, rendement ou nombre de parts, temps, allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| Thé glacé à la cannelle | Incomplète | Boissons sans alcool, Desserts glacés, Cocktails sans alcool | 2 quantité(s), étapes, rendement ou nombre de parts, temps, allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| Thé glacé à la citronnelle | Incomplète | Boissons sans alcool, Desserts glacés, Cocktails sans alcool | 1 quantité(s), temps, allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| Thé glacé à la mélisse | Incomplète | Boissons sans alcool, Desserts glacés, Cocktails sans alcool | 2 quantité(s), étapes, rendement ou nombre de parts, temps, allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| Thé glacé citron-gingembre | Incomplète | Boissons sans alcool, Desserts glacés, Cocktails sans alcool | 3 quantité(s), étapes, rendement ou nombre de parts, temps, allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| Tropézienne | Incomplète | Pâtisseries | 6 quantité(s), rendement ou nombre de parts, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Truffes coco-chocolat blanc | Incomplète | Pâtisseries, Chocolaterie et confiserie | étapes, conservation, coût de revient, prix conseillé |
| Verrine mangue-coco | Incomplète | Desserts, Mignardises, Buffets | 1 quantité(s), temps, conservation, coût de revient, prix conseillé |
| Appareil à crème prise | Incomplète | Crèmes et garnitures | 2 quantité(s), allergènes confirmés, conservation, coût de revient, prix conseillé |
| Appareil à flan | Incomplète | Desserts, Crèmes et garnitures | rendement ou nombre de parts, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Biscuit Dacquoise | Incomplète | Pâtes et biscuits de base | rendement ou nombre de parts, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Biscuit Joconde | Incomplète | Pâtes et biscuits de base | rendement ou nombre de parts, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Biscuit moelleux amandes | Incomplète | Pâtes et biscuits de base, Pâtisseries | rendement ou nombre de parts, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Chantilly mascarpone | Incomplète | Crèmes et garnitures, Pâtisseries | 1 quantité(s), temps, conservation, température, coût de revient, prix conseillé |
| Craquelin | Incomplète | Pâtes et biscuits de base | 1 quantité(s), rendement ou nombre de parts, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Crème Chantilly | Incomplète | Crèmes et garnitures | 1 quantité(s), rendement ou nombre de parts, allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| Crème chantilly/Mascarpone coco | Incomplète | Crèmes et garnitures | 1 quantité(s), rendement ou nombre de parts, allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| Crème diplomate | Incomplète | Crèmes et garnitures, Pâtisseries | 1 quantité(s), temps, conservation, température, coût de revient, prix conseillé |
| Crème madame | Incomplète | Crèmes et garnitures | 1 quantité(s), rendement ou nombre de parts, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Crème mousseline — fiche Massena | Incomplète | Crèmes et garnitures | 3 quantité(s), allergènes confirmés, conservation, coût de revient, prix conseillé |
| Crème mousseline aromatisée au praliné | Incomplète | Crèmes et garnitures | 8 quantité(s), étapes, rendement ou nombre de parts, allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| Crème pâtissière | Incomplète | Crèmes et garnitures, Pâtisseries | 1 quantité(s), temps, conservation, température, coût de revient, prix conseillé |
| Crème pâtissière aromatisée au chocolat | Incomplète | Crèmes et garnitures | rendement ou nombre de parts, allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| Foisonner de la crème | Incomplète | Crèmes et garnitures | rendement ou nombre de parts, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Foisonner des œufs | Incomplète | Crèmes et garnitures | rendement ou nombre de parts, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Fond de biscuit reconditionné aux spéculoos | Incomplète | Pâtes et biscuits de base | rendement ou nombre de parts, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Ganache montée | Incomplète | Crèmes et garnitures | 1 quantité(s), rendement ou nombre de parts, allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| Glaçage rocher | Incomplète | Crèmes et garnitures, Chocolaterie et confiserie, Mignardises | rendement ou nombre de parts, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Glaçage royal | Incomplète | Crèmes et garnitures, Cake design | 2 quantité(s), rendement ou nombre de parts, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Mise au point « tempérage » du chocolat | Incomplète | Chocolaterie et confiserie | rendement ou nombre de parts, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Pâte à écriture | Incomplète | Pâtes et biscuits de base, Cake design | rendement ou nombre de parts, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Pâte à savarin/Baba | Incomplète | Pâtes et biscuits de base, Pâtisseries | 2 quantité(s), rendement ou nombre de parts, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Réaliser un coulis de fruits | Incomplète | Crèmes et garnitures | 2 quantité(s), rendement ou nombre de parts, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Réaliser un sirop | Incomplète | Crèmes et garnitures | 1 quantité(s), rendement ou nombre de parts, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Réaliser une marmelade, une compote | Incomplète | Crèmes et garnitures | 2 quantité(s), rendement ou nombre de parts, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Réaliser une pâte à crêpes | Incomplète | Pâtes et biscuits de base, Petits-déjeuners et brunchs | 2 quantité(s), rendement ou nombre de parts, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Barquette de frites maison + merguez | En attente de validation alimentaire | Plats, Accompagnements | ingrédients, étapes, allergènes confirmés, conservation, coût de revient |
| Barquette de frites maison + saucisse de poulet | En attente de validation alimentaire | Plats, Accompagnements | ingrédients, étapes, allergènes confirmés, conservation, température, coût de revient |
| Barquette de frites nature + merguez | En attente de validation alimentaire | Plats, Accompagnements | ingrédients, étapes, allergènes confirmés, conservation, coût de revient |
| Barquette de frites nature + saucisse de poulet | En attente de validation alimentaire | Plats, Accompagnements | ingrédients, étapes, allergènes confirmés, conservation, température, coût de revient |
| Barquette duo saucisse et merguez (frites maison) | En attente de validation alimentaire | Plats, Accompagnements | ingrédients, étapes, allergènes confirmés, conservation, coût de revient |
| Barquette duo saucisse et merguez (frites nature) | En attente de validation alimentaire | Plats, Accompagnements | ingrédients, étapes, allergènes confirmés, conservation, coût de revient |
| Beignets de crevettes | En attente de validation alimentaire | Plats, Buffets | 5 quantité(s), temps, conservation, température, coût de revient, prix conseillé |
| Dombrés aux crevettes | En attente de validation alimentaire | Accompagnements, Buffets | 1 quantité(s), temps, conservation, température, coût de revient, prix conseillé |
| Barquette de frites aux merguez | En attente de validation alimentaire | Plats, Accompagnements | 3 quantité(s), temps, conservation, coût de revient, prix conseillé |
| Bavaroise à la mangue | En attente de validation alimentaire | Pâtisseries | 2 quantité(s), allergènes confirmés, conservation, coût de revient, prix conseillé |
| Bœuf au basilic thaï | En attente de validation alimentaire | Plats | étapes, conservation, coût de revient, prix conseillé |
| Bœuf au poivre noir | En attente de validation alimentaire | Plats | étapes, conservation, coût de revient, prix conseillé |
| Bœuf aux brocolis – variante rumsteck | En attente de validation alimentaire | Plats | étapes, conservation, coût de revient, prix conseillé |
| Bœuf aux oignons et gingembre | En attente de validation alimentaire | Plats | étapes, conservation, coût de revient, prix conseillé |
| Bœuf loc lac | En attente de validation alimentaire | Plats | étapes, conservation, coût de revient, prix conseillé |
| Caramel crémeux beurre salé | En attente de validation alimentaire | Crèmes et garnitures | rendement ou nombre de parts, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Charlotte saveurs des îles | En attente de validation alimentaire | Pâtisseries | 2 quantité(s), rendement ou nombre de parts, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Choux craquelin à la crème pistache | En attente de validation alimentaire | Pâtes et biscuits de base, Crèmes et garnitures, Pâtisseries | 2 quantité(s), rendement ou nombre de parts, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Crémeux aromatisé à la cacahuète | En attente de validation alimentaire | Crèmes et garnitures | rendement ou nombre de parts, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Crémeux aromatisé aux fruits de la passion | En attente de validation alimentaire | Crèmes et garnitures | rendement ou nombre de parts, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Dessert glacé façon panna cotta fruits rouges | En attente de validation alimentaire | Desserts glacés | étapes, conservation, température, coût de revient, prix conseillé |
| Émotion poire cacahuète | En attente de validation alimentaire | Pâtisseries | 1 quantité(s), rendement ou nombre de parts, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Entremets chocolat « Royal chocolat » | En attente de validation alimentaire | Pâtisseries, Menus événementiels | 6 quantité(s), allergènes confirmés, conservation, coût de revient, prix conseillé |
| Gélifié fruits rouges | En attente de validation alimentaire | Crèmes et garnitures | rendement ou nombre de parts, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Gratin de crevettes et purée à l'ail | En attente de validation alimentaire | Plats | 2 quantité(s), allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| Macarons aux fruits rouges | En attente de validation alimentaire | Pâtisseries, Mignardises, Coffrets gourmands | 1 quantité(s), rendement ou nombre de parts, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Mousse cheesecake citron | En attente de validation alimentaire | Crèmes et garnitures, Pâtisseries | rendement ou nombre de parts, allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| Mousse chocolat à base de crème liquide et de lait | En attente de validation alimentaire | Crèmes et garnitures | 3 quantité(s), allergènes confirmés, conservation, coût de revient, prix conseillé |
| Opéra | En attente de validation alimentaire | Pâtisseries, Menus événementiels | 2 quantité(s), rendement ou nombre de parts, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Religieuse café | En attente de validation alimentaire | Pâtisseries | 4 quantité(s), rendement ou nombre de parts, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Riz frit aux crevettes | En attente de validation alimentaire | Plats | étapes, conservation, température, coût de revient, prix conseillé |
| Riz frit aux crevettes – variante | En attente de validation alimentaire | Plats | étapes, conservation, température, coût de revient, prix conseillé |
| Riz frit aux fruits de mer | En attente de validation alimentaire | Plats | étapes, conservation, température, coût de revient, prix conseillé |
| Riz frit deluxe | En attente de validation alimentaire | Plats | étapes, conservation, température, coût de revient, prix conseillé |
| Riz frit suprême gourmand | En attente de validation alimentaire | Plats | étapes, conservation, température, coût de revient, prix conseillé |
| Riz frit thaï à l’ananas | En attente de validation alimentaire | Plats | étapes, conservation, température, coût de revient, prix conseillé |
| Saint-Honoré | En attente de validation alimentaire | Pâtisseries, Menus événementiels | 5 quantité(s), allergènes confirmés, conservation, coût de revient, prix conseillé |
| Salade de Noël aux crevettes et avocat | En attente de validation alimentaire | Entrées et salades, Menus événementiels, Buffets | étapes, conservation, température, coût de revient, prix conseillé |
| Crème Chiboust | En attente de validation alimentaire | Crèmes et garnitures | 3 quantité(s), allergènes confirmés, conservation, coût de revient, prix conseillé |
| Crème diplomate aromatisée à la pistache | En attente de validation alimentaire | Crèmes et garnitures | 3 quantité(s), rendement ou nombre de parts, allergènes confirmés, conservation, température, coût de revient, prix conseillé |
| Glaçage miroir brillant | En attente de validation alimentaire | Crèmes et garnitures, Cake design | rendement ou nombre de parts, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Glaçage neutre | En attente de validation alimentaire | Crèmes et garnitures | rendement ou nombre de parts, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Chandon Brut (Argentine) | Archivée ou non éligible | Boissons sans alcool | ingrédients, étapes, allergènes confirmés, conservation, coût de revient |
| Crêpe Jambon + Fromage | Archivée ou non éligible | Plats, Desserts, Petits-déjeuners et brunchs | allergènes confirmés, conservation, coût de revient |
| Crêpe Jambon + Fromage + Béchamel | Archivée ou non éligible | Plats, Desserts, Petits-déjeuners et brunchs | allergènes confirmés, conservation, coût de revient |
| Crêpe Lardon + Fromage + Béchamel | Archivée ou non éligible | Plats, Desserts, Petits-déjeuners et brunchs | allergènes confirmés, conservation, coût de revient |
| JP. Chenet Ice Edition (demi-sec) | Archivée ou non éligible | Boissons sans alcool | ingrédients, étapes, allergènes confirmés, conservation, coût de revient |
| Liqueur d'Ananas | Archivée ou non éligible | Cocktails sans alcool | ingrédients, étapes, allergènes confirmés, conservation, coût de revient |
| Liqueur de Cerise | Archivée ou non éligible | Cocktails sans alcool | ingrédients, étapes, allergènes confirmés, conservation, coût de revient |
| Liqueur de Maracudja | Archivée ou non éligible | Cocktails sans alcool | ingrédients, étapes, allergènes confirmés, conservation, coût de revient |
| Lot de 4 crêpes Jambon + Fromage | Archivée ou non éligible | Desserts, Petits-déjeuners et brunchs, Coffrets gourmands | allergènes confirmés, conservation, coût de revient |
| Lot de 4 crêpes Jambon + Fromage + Béchamel | Archivée ou non éligible | Desserts, Petits-déjeuners et brunchs, Coffrets gourmands | allergènes confirmés, conservation, coût de revient |
| Lot de 4 crêpes Lardon + Fromage + Béchamel | Archivée ou non éligible | Desserts, Petits-déjeuners et brunchs, Coffrets gourmands | allergènes confirmés, conservation, coût de revient |
| Punch Coco | Archivée ou non éligible | Cocktails sans alcool | ingrédients, étapes, allergènes confirmés, conservation, coût de revient |
| Fôh (copie) | Archivée ou non éligible | Entrées et salades | allergènes confirmés |
| Fraisier | Archivée ou non éligible | Pâtisseries, Menus événementiels | 10 quantité(s), allergènes confirmés, conservation, coût de revient, prix conseillé |
| Hachis de canard confit | Archivée ou non éligible | Plats, Accompagnements | allergènes confirmés, conservation, coût de revient, prix conseillé |
| La Galette des Rois | Archivée ou non éligible | Pâtisseries, Menus événementiels | 4 quantité(s), allergènes confirmés, conservation, coût de revient, prix conseillé |
| Quatre-quart aux raisins secs et au rhum | Archivée ou non éligible | Pâtisseries | allergènes confirmés, conservation, coût de revient, prix conseillé |
| Savarin au rhum | Archivée ou non éligible | Pâtisseries | 5 quantité(s), rendement ou nombre de parts, allergènes confirmés, conservation, coût de revient, prix conseillé |
| Biscuit Cuillère | Archivée ou non éligible | Pâtes et biscuits de base | allergènes confirmés, conservation, coût de revient, prix conseillé |
| Frangipane | Archivée ou non éligible | Crèmes et garnitures | 3 quantité(s), allergènes confirmés, conservation, coût de revient, prix conseillé |
| Mise au point du fondant | Archivée ou non éligible | Cake design, Chocolaterie et confiserie | 2 quantité(s), rendement ou nombre de parts, allergènes confirmés, conservation, coût de revient, prix conseillé |
