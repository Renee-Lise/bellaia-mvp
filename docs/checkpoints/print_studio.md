# Checkpoint : Bellaïa Print Studio (12/12/2026)

## Fichiers
- Moteur : `src/modules/printStudio/{formats,imposition,qualite,svg,bibliotheques}.ts`.
- Collection BSH : `src/modules/printStudio/collections/bsh.ts`.
- Générateur : `scripts/printStudio/generer.js`.
- Tests : `tests/unit/t_print_studio.js`.
- Dossier du chantier : `docs/print-studio/PRINT_STUDIO.md`.
- Dépendances gratuites ajoutées : `qrcode` (MIT) ; polices `@fontsource` Cormorant Garamond, Pinyon Script et Montserrat (OFL).

## Tests
- t_print_studio 33/33 ; TypeScript 0.
- Fichiers générés et contrôlés visuellement (aperçu de la collection et planche A4).

## Progression
- **v1 BSH** : 11 supports, conservés dans l'historique (`collections/bsh.ts`).
- **v2 BSH « Signature »** (12/12, d'après les 6 références) : 87 supports, dans `collections/bshSignature.ts`.
  - 22 supports BSH.
  - 9 cartes de fidélité : 5, 10, 15 et 20 tampons, points, VIP, QR, numérique, prestation. Champ « Votre récompense » libre.
  - 7 coffrets × 8 supports. Secret Duo et Secret Couple sont marqués provisoires.
- Emblème officiel extrait de `public/bsh-logo.png` (600 px, au moins 300 dpi jusqu'à 50,8 mm).
- Logo BSH Members retrouvé (`public/bsh-members-logo.png`) : identité enregistrée.
- Générateur : `node scripts/printStudio/generer.js <sortie> bshs`. Il produit les SVG, PDF, PNG, PDF imprimeur, la planche A4, la galerie et un ZIP par groupe.
- Tests : `t_print_studio` 47/47 et TypeScript sans erreur.
- Corrections visuelles faites :
  - arc du sceau ;
  - QR de la carte contact ;
  - grille de la carte 15 tampons ;
  - cadre QR de la carte de fidélité.
- Reste à faire : phases 1 Odyssée, Food et Éditions, puis l'écran Print Studio.

## État au 14/12/2026 (branche, non déployé)
- Collections des pôles (`collections/poles.ts`) : Food 15, Vil'Dor 10, Odyssée 10, Éditions 10, Mo Ti-Péyi 8 = 53 supports. Livrées sur le Drive privé avec les 87 BSH.
- Écran Print Studio : Accueil → Création → Print Studio (`PrintStudio.tsx`). Choix de l'entreprise, collections, fiche éditable, SVG, SVG imprimeur, planche A4, variantes enregistrées sur l'appareil.
- Bellaïa Voice → Print Studio (`intentions.ts`, `demandePrintStudio`) : « prépare-moi les stickers BSH pour mes coffrets », « crée une planche A4 de mes étiquettes de jus de pitaya ». Ouvre l'écran sur la bonne entreprise. Rien n'est imprimé ni commandé ; la préparation à partir des commandes est signalée comme non reliée.
- Tests : `t_print_studio` 59/59 ; `t_assistant_intentions` 40/40 ; simulateur iPhone 13 `tests/iphone/t_print_studio.js` 15/15 (simulateur, pas un iPhone réel) ; TypeScript 0 erreur.

## Blocages
- Produits des coffrets (Miel Vital Honey, Black Horse, Rhino Choco, Pink Pussycat) absents du catalogue et des stocks. Compositions et prix non vérifiés. Conformité réglementaire à vérifier sur RappelConso, l'ANSM et la DGCCRF, inaccessibles depuis la session.
- Adresse de retour neutre manquante. Programme Loyalty non ouvert : le QR reste désactivé.
- Identités Ti-Colibri, P'tit Lion, BSH Edit et Sweet Food : recherchées (Drive, Canva, dépôts) sans résultat ; restent « à confirmer ».

## Prochaine action
- Recherche des identités manquantes.
- Collection Bella'Food : étiquettes de jus reliées aux fiches recettes, avec blocage des mentions obligatoires.
- Puis Odyssée et Éditions.
- Puis l'écran (extension de l'atelier Events).
