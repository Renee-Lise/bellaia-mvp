# Bellaïa — Finalisation commerciale Food (28/12/2026)

Ce dossier couvre les cinq priorités du GO fondatrice du 28/12.
- Aucune suppression. Aucune publication. Aucune IA payante.
- Les autres pôles ne sont pas modifiés.
- Légende des données :
  - **V** : vérifié en base ;
  - **E** : estimation à confirmer ;
  - **M** : manquant, non inventé.

## P1 — Sécurisation du catalogue (fait en production le 28/12)

| Élément | Avant | Après |
|---|---:|---:|
| Produits publics `catalogue_public_food` | 116 | **96** |
| Variantes publiques `catalogue_public_variantes` | 21 | **17** |
| Produits supprimés | — | 0 |
| Commandes (`food_commandes`) | 2 | 2 |
| Recettes | 563 | 563 |

**Masquage réversible de 20 produits.** Le statut, le prix et la disponibilité sont inchangés. Seule `visible_client` passe à false. L'état d'avant est conservé dans `metadata.masquage`, sous le lot `M-2026-12-28`.

- **Porc (6)** : crêpes jambon et lardons, en portion et en lot de 4.
- **Alcool (6)** : 3 liqueurs, Punch Coco, Chandon Brut, JP. Chenet Ice.
- **Composition incertaine (6)** :
  - 4 barquettes merguez ou saucisse, en attendant la confirmation « sans porc » ;
  - 2 barquettes « saucisse de poulet », car le boyau n'est pas confirmé (souvent porcin).
- **Crustacés (2)** : Beignets de crevettes, Dombrés aux crevettes.
- **Variantes rendues indisponibles (4)** : « + Merguez » et « + Saucisse de poulet » sur Frites maison et Frites nature. L'état d'avant est conservé dans `attributs.masquage`.

**Sauvegarde et retour arrière.**
- Une sauvegarde de l'état d'avant a été faite dans le dépôt privé (commit d53fead).
- Le retour arrière est prêt : un ordre SQL par lot, joint à la sauvegarde, qui rétablit l'état d'avant et garde l'historique dans `masquages_passes`.
- Les 2 produits « saucisse de poulet » vont au-delà des « 12 + merguez » cités. Ils relèvent de « saucisses… concernées ». Vous pouvez les rétablir seuls dès que le boyau est confirmé.

### Gélatine : 18 recettes, origine inconnue partout

Aucune fiche n'indique l'origine de la gélatine (porcine, bovine ou poisson). Elles donnent seulement « feuille », « 200 bloom » et un poids. La gélatine du commerce est le plus souvent porcine : **aucune de ces recettes n'est commercialisable sans preuve d'origine**. Aucune n'est au catalogue.

**Recettes concernées :**
- Bavaroise à la mangue ;
- Caramel crémeux beurre salé ;
- Charlotte saveurs des îles ;
- Choux craquelin pistache ;
- Crème Chiboust ;
- Crème diplomate pistache ;
- Crémeux cacahuète ;
- Crémeux passion ;
- Dessert glacé façon panna cotta ;
- Émotion poire cacahuète ;
- Entremets « Royal chocolat » ;
- Gélifié fruits rouges ;
- Glaçage miroir brillant ;
- Glaçage neutre ;
- Macarons fruits rouges ;
- Mousse cheesecake citron ;
- Mousse chocolat crème et lait ;
- Saint-Honoré.

**Alternatives proposées.** Ce sont des propositions à valider, sans aucun remplacement automatique. Chacune demande un essai en cuisine.

| Alternative | Usages adaptés | Points d'attention |
|---|---|---|
| Gélatine bovine certifiée halal | Toutes : remplacement le plus fidèle | Exiger fiche technique et certificat ; même force (bloom) pour garder les grammages |
| Gélatine de poisson | Mousses, bavaroises, crémeux | **Ajoute l'allergène « poissons »** ; force à vérifier sur la fiche |
| Agar-agar | Gélifiés, inserts fruits, panna cotta | Doit bouillir ; texture plus cassante ; dosage à retrouver par essai ; tient mal la congélation-décongélation |
| Pectine NH | Glaçage neutre, nappages, gélifiés fruits | Réversible à la chaleur ; dosage selon fiche fournisseur |
| Carraghénane (iota / kappa) | Crémeux, panna cotta, entremets lactés | Texture différente ; dosage par essai |

**Action fondatrice.** Choisissez une option par famille, ou demandez la fiche fournisseur de la gélatine utilisée. L'écran Pilotage des fiches classe déjà ces 18 recettes en « attente de validation alimentaire ».

## P2 — Food › Pilotage des fiches (développé, testé sur simulateur)

**Contenu de l'écran.** Pour chaque recette :
- univers, rubriques et catégorie ;
- état (10 états) et priorité ;
- informations manquantes et validations nécessaires, dans l'ordre ;
- restrictions et point sanitaire ;
- potentiel commercial (qualitatif, sans chiffre inventé) ;
- coût par portion et marge, seulement si les données existent ; sinon la raison est affichée ;
- allergènes enregistrés, et allergènes **suspectés d'après les noms d'ingrédients**, signalés « à confirmer ».

**Outils.**
- Filtres : état (tuiles), univers, rubrique, potentiel, « déjà en vente ».
- Recherche.
- Actions groupées non destructives : ajout ou retrait de 4 étiquettes `pilotage:*`, qui n'écrivent que la colonne `tags` ; export CSV.

**Tests.**
- Unitaires : 33/33 et 46/46.
- iPhone 13 simulé : 18/18, dont étiquetage et retrait réversibles, export, et panne réseau qui n'affiche jamais « 0 ».
- Non-régression Food : 24/24. Prestations : 16/16.
- Le test a révélé un défaut, corrigé : la marge s'affichait « 66.7 % » au lieu de « 66,7 % ».

## P3 — Assainissement de la bibliothèque

### Rattachement fait

La fiche « Crème Chantilly » 9331b79e (second fichier Drive) donne une extraction **identique** à la fiche 56821c12. Elle est rattachée à la recette existante 61647e11. La recette n'est pas modifiée, et l'opération est tracée dans `historique`.

### Véritables variantes ou versions conservées séparément (décision fondatrice)

| Paire | Constat | Proposition |
|---|---|---|
| Pâte à choux, Éclair au chocolat, Paris-Brest, Crème pâtissière (fiches Massena « doublon ») | La fiche Massena est **plus complète** que la recette active : sucre et dorure pour les choux ; composition détaillée de l'éclair au lieu de 3 renvois ; praliné et noisettes pour le Paris-Brest ; farine et amidon au choix pour la crème pâtissière | Garder la recette active. Rattacher la fiche comme **source documentaire** ou créer une version « fiche Massena » en brouillon. À choisir, rien d'automatique |
| Cookies (actif, **0 ingrédient**, lié au catalogue) / Cookies Massena (8 ingrédients, 6 étapes) | L'active est vide | Compléter l'active à partir de la fiche Massena, après votre validation |
| Thé glacé citronnelle (actif, **vide**, lié au catalogue) / version à valider (4 ingrédients, 4 étapes) | Idem | Idem |
| Crème pâtissière au chocolat ×2 (actives) | Vraies variantes : sucre 100 g ou 95 g, chocolat 100 g ou 130 g, maïzena ou fécule | Garder les deux ; renommer pour les distinguer (ex. « — 130 g chocolat ») |
| Crème mousseline (2 ingrédients) / « — fiche Massena » (10) | Version de base et version complète | Garder séparées |
| Ganache montée / Ganache montée chocolat blanc | Recettes différentes | Garder séparées |

### Anomalies restantes et corrections proposées (non appliquées)

1. **Noms d'ingrédients tronqués à l'extraction.**
   - « ousse de vanille » (gousse) apparaît dans 11 recettes.
   - On trouve aussi « itre de lait » (litre), « sel fi », « ousse de vanill » et « (grammes)de crème liquide ».
   - Correction proposée : script déterministe qui corrige seulement le libellé, sans toucher aux quantités.
2. **Tableaux de coût du document source fusionnés dans un ingrédient**, de la forme « 4TotalPUHT… Coût portion ».
   - Recettes concernées : Appareil à bombe, Crème anglaise, Meringue italienne, Glaçage miroir brillant.
   - Proposition : déplacer ce texte dans les notes. C'est le coût de l'école, pas un prix fournisseur Bellaïa.
3. **Étapes fusionnées dans des ingrédients** (libellés de plus de 80 caractères) : environ 20 recettes, dont Millefeuille ×9, Croissants, Pâte feuilletée, Génoise, Biscuits.
   - Proposition : relecture guidée. Ces cas ne se découpent pas automatiquement sans risque.
4. **Fôh** (statut « validée ») : allergènes enregistrés **vides**, alors que la recette contient œufs, céleri et « Nioc ».
   - Si « Nioc » désigne le nuoc-mâm, il faut ajouter **poissons**.
   - Coquilles à corriger : « Champion noir » pour champignon noir, « Chanson béni » pour chadon béni.
   - Correction prioritaire, sanitaire.
5. **Crêpe Nutella** : la pâte est écrite pour 250 g de farine, mais `nb_parts = 1`. Il faut peser le nombre de crêpes par fournée.
6. **Madeleine, Rochers coco, Meringue suisse** : `validee_le` est renseigné (20/11), mais les étiquettes disent `a_valider`. Statut contradictoire à trancher.
7. **Remises des lots de 4** : 5,50 € au lieu de 4 × 1,50 € (−8 %) ; 6,50 € au lieu de 4 × 2,00 € (−19 %). Remises incohérentes entre les deux lots, à valider.

## P4 — Fiches des produits vendus

**État des prix d'achat.**
- Il n'existe **aucun prix d'achat en base** : `stock_global` = 0 ligne, `food_stocks` = 0, `food_consommables` = 0.
- Le coût des ingrédients, de l'emballage et de la main-d'œuvre est donc **M** partout.
- Aucun chiffre n'a été estimé. Il faut vos tickets ou factures fournisseurs.

| Produit | Grammages / rendement | Procédé | Allergènes | Conservation / sanitaire | Coût | Prix |
|---|---|---|---|---|---|---|
| Crêpe Nutella | V pâte (250 g farine, 3 œufs, 50 cl lait, 30 g sucre, 25 g beurre) ; **M** nombre de crêpes par fournée ; E « 2 c. à soupe » de pâte à tartiner à convertir en grammes après pesée | V 3 étapes | E gluten, œufs, lait, fruits à coque (noisette) ; E soja selon l'étiquette de la pâte à tartiner | **M** | **M** | V 1,50 € (catalogue) |
| Crêpe Nutella + Chantilly | Idem + E « 1 c. à soupe » de chantilly | V 3 étapes | Idem | **M** (chantilly : froid positif) | **M** | V 2,00 € |
| Lot de 4 crêpes Nutella | V 4 crêpes | V | Idem | **M** | **M** | V 5,50 € |
| Lot de 4 crêpes Nutella + Chantilly | V 4 crêpes | V | Idem | **M** | **M** | V 6,50 € |
| Madeleine | V 7 ingrédients pesés ; V 16 à 18 pièces ; V 180 °C | V 9 étapes | E gluten, œufs, lait | **M** | **M** | **M** (pas au catalogue) |
| Rochers coco | V 60 g blancs, 120 g cassonade, 120 g coco ; V 15 × 20 g ; V 195 °C | V 3 étapes | E œufs | V boîte hermétique, à l'abri de la lumière ; **M** durée | **M** | **M** (pas au catalogue) |
| Meringue suisse | V 100/100/100 g ; V 6 à 8 portions ; V 110 °C | V 6 étapes | E œufs | **M** | **M** | **M** |
| Fôh | V 20 parts ; **M** grammages des bouquets | V 7 étapes | E œufs, céleri, poissons (si nuoc-mâm) — **base vide : à corriger** | V « 2 jours » ; **M** température | Saisi 50 € (source non indiquée) | V 13 € conseillé |

**Méthode de coût de revient** (prête à appliquer dès réception des prix) :

> coût de revient par portion = (Σ quantité × prix d'achat unitaire + emballage + temps actif × coût horaire) ÷ portions

La marge est calculée sur le prix de vente hors taxes. Le taux de TVA n'est pas affirmé ici ; il reste à confirmer avec la comptable.

**Ce qu'il faut fournir** :
- prix d'achat des 12 ingrédients de base (farine, œufs, lait, sucres, beurre, pâte à tartiner, crème 35 %, coco, cassonade, levure, sucre vanillé) ;
- prix des emballages (barquette, sachet, boîte) ;
- coût horaire retenu ;
- poids d'une crêpe et nombre de crêpes par fournée ;
- durées de conservation.

## P5 — Exploitation commerciale (brouillons, aucune publication)

**Aucune recette n'est « prête à commercialiser »** : 0 sur 563, faute de coût de revient. Les propositions ci-dessous partent donc des recettes **les plus proches de la finalisation**. Elles sont toutes « sous réserve de finalisation ». Aucun prix n'est inventé et rien n'est créé en base. Elles pourront être saisies dans Food › Prestations, en brouillon, après validation.

- **Bella'Food — formule goûter / stand** :
  - crêpes Nutella et Nutella + chantilly, à l'unité et en lot de 4 ;
  - boissons sans alcool déjà au catalogue.
- **Vil'Dor Pâtisse — coffret gourmand « petits gâteaux »** : madeleines, rochers coco et meringues suisses, avec une boîte hermétique (conservation déjà documentée pour les rochers).
- **Vil'Dor Pâtisse — buffet sucré** : mêmes pièces, plus les crêpes en format cocktail. Ce sont des recettes sans gélatine, prioritaires tant que l'origine de la gélatine n'est pas tranchée.
- **Bella'Events — buffet de réception** :
  - Fôh en plat chaud, après correction des allergènes ;
  - plateau sucré Vil'Dor ;
  - boissons sans alcool.

  Les variantes conformes déjà rédigées sont proposées en remplacement des produits masqués : crêpes au jambon de volaille, merguez de bœuf, punch coco sans alcool.
- **Catalogue** : il sera généré depuis Food › Prestations (cartes marquées BROUILLON) une fois les coûts saisis. La publication reste soumise à votre validation.

## Contrôles techniques

| Contrôle | Résultat |
|---|---|
| TypeScript | 0 erreur |
| Tests unitaires | 111/111 fichiers |
| Simulateur Pilotage des fiches | 18/18 |
| Non-régression Food | 24/24 |
| Non-régression Prestations | 16/16 |
| Base : public avant / après | 116 → 96 produits ; 21 → 17 variantes |
| Base : suppressions | 0 |
| Base : commandes | 2 → 2 |
| IA | aucun appel |

- Rien n'a été validé sur iPhone physique.
- Pas de migration.
