# Bellaïa Print Studio — Papeterie & Packaging

Chantier complémentaire, demandé le 12/12/2026. Il ne remplace pas les chantiers prioritaires en cours.
Il se poursuit sur **bellaia-test** : aucune migration de production, aucune dépense, aucune commande d'impression.

## 1. Inventaire de l'existant (réutilisé, pas dupliqué)

| Existant | Rôle dans Print Studio |
|---|---|
| `src/modules/events/EventsAtelierPapeterie.tsx` + `eventsAtelierLib.ts`, table `events_papeterie` | Éditeur de calques et créations enregistrées ; patrons réutilisables ; kits générés à partir d'une seule saisie (prénom, âge, date, thème) ; rendu canvas 300 dpi ; vrai PDF au format exact ; fond perdu ; zone sûre ; imposition A4 ; partage. Print Studio **étend** cet atelier : marque, collection, statut et moteur vectoriel. Aucun second atelier n'est créé. |
| `patronsBoites.ts`, `patronsOriginaux.ts` | Gabarits de boîtes paramétriques. Ils ne deviennent définitifs qu'avec les dimensions réelles de l'emballage. |
| `src/design/marques.ts` | Identités de marque : palettes, typographies, logos. C'est la source unique, jamais recopiée. |
| `public/branding/*`, `public/bsh-logo.png`, `public/bsh-members-logo.png` | Logos existants. Ce sont des fichiers matriciels : leur résolution est contrôlée par `resolutionSuffisante`. |
| Catalogue public (`catalogue_public_stocks`), fiches recettes, Loyalty, Événements | Sources des données validées, branchées à partir de la phase 3. |

## 2. Moteur (fonctions pures, testées : `tests/unit/t_print_studio.js`, 33/33)

- `formats.ts` :
  - ronds de 25 à 100 mm, carrés de 30 à 80 mm, 8 rectangles, A3 à A6, formats personnalisés ;
  - calcul des pixels nécessaires en 300 dpi.
- `imposition.ts` : planche intelligente.
  - Accepte des modèles mixtes, avec quantités.
  - Fait pivoter les supports quand cela fait tenir plus d'exemplaires.
  - Tient compte des marges, des espacements et du fond perdu.
  - Calcule le taux d'utilisation du papier et vérifie l'absence de chevauchement.
- `qualite.ts` : contrôle des supports et statuts (brouillon, à compléter, à vérifier, validé, prêt à imprimer, archivé). Cas bloquants :
  - champ obligatoire vide ;
  - QR code sans destination vérifiée ;
  - numéro de téléphone non officiel ;
  - mentions alimentaires obligatoires manquantes ;
  - élément hors de la zone sûre ;
  - texte inférieur à 1,6 mm.

  Les allégations de performance passent en « à vérifier ».
- `svg.ts` : rendu vectoriel en millimètres.
  - QR code vectoriel ; fond perdu configurable ; traits de coupe ; contour de découpe.
  - Planches A4 et A3 avec mire de contrôle (trait de 100 mm, carré de 20 mm).
- `bibliotheques.ts` : 18 bibliothèques d'entreprise.
  - Une marque sans identité enregistrée est marquée « à confirmer » et n'est jamais fusionnée avec une autre.
  - BSH et la jeunesse ne partagent jamais une collection.
- `collections/bsh.ts` : collection BSH, phase 1 (11 supports). Illustrations originales et vectorielles : cadenas en cœur, clé, dentelle festonnée, cadres ornés.
- `scripts/printStudio/generer.js` : génère, pour chaque support, les fichiers SVG modifiables, PDF imprimeur et PNG 300 dpi (transparent pour les ronds), puis la planche A4 en PDF, l'aperçu, le rapport qualité et une archive ZIP.
  - Outils gratuits : Chromium et Playwright, polices libres OFL (Cormorant Garamond, Pinyon Script, Montserrat), `qrcode` sous licence MIT.

## 3. Collection BSH, phase 1 : état au 12/12/2026

Validés par les contrôles automatiques, en attente de la relecture de la fondatrice :
- sceau officiel (40 mm) ;
- sticker logo (50 mm) ;
- sticker cœur et cadenas (30 mm) ;
- étiquette produit (70 × 40 mm, données réelles du catalogue public) ;
- carte de remerciement ;
- carte contact (QR vers la boutique, vérifié en HTTP 200 ; numéro officiel +33 7 69 76 34 97) ;
- étiquette de coffret ;
- carte cadeau ;
- sticker « Personnel & confidentiel ».

À compléter :
- **carte de fidélité** : programme Loyalty non ouvert (aucun QR fictif) ; avantage du 10ᵉ tampon à valider ;
- **étiquette d'expédition neutre** : adresse de retour sans nom de marque à fournir.

Limites et décisions :
- La dorure est rendue par un dégradé imprimé. Pour une vraie dorure métallique, un fichier séparé sera préparé pour l'imprimeur.
- Réseaux sociaux : aucun lien vérifié, donc rien n'est imprimé.
- Coffrets (Secret Elle, Lui, Duo, Couple, Nuit Secrète, Écrin Signature, Compose ton Secret) : ils n'ont pas été créés. Il faut d'abord comparer aux références et au catalogue (prix, composition), et vérifier si Secret Duo et Secret Couple sont le même coffret.
- Les visuels de référence annoncés n'étaient pas joints au message du 12/12.

## 4. Suite

- **Phase 1 (suite)** : collections Bella'Odyssée, Bella'Food (étiquettes reliées aux fiches recettes, blocage si une mention manque) et Bella'Studio Éditions.
- **Écran Print Studio** : Accueil → Création → Print Studio, et depuis chaque pôle. Il réutilise l'éditeur de l'atelier Events (calques, annulation, versions) et doit rester utilisable sur iPhone.
- **Phase 2** : Vil'Dor Pâtisse, Bella'Sweet Food, Bella'Events, Vilo'Assistance, BellaInvest, Bella'Structure.
- **Phase 3** : branchement au catalogue, aux recettes, aux commandes, à Loyalty et aux événements ; commandes vocales, avec aperçu et validation avant toute impression.
- **Migration à préparer (bellaia-test seulement)** : colonnes `marque`, `statut_validation` et `version` sur `events_papeterie`, ou une vue dédiée.

## Logo Bella'Secret Home : résolution effective (contrôle du 14/12/2026)

**Sources recherchées.** Aucune version plus grande que `public/bsh-logo.png` (700 × 700 px, déposé le 23/09/2026) n'a été retrouvée. Endroits contrôlés :
- l'historique Git de bellaia-mvp ;
- les dépôts bsh-secret-games, BellaStudio, bellastudio-marche-, Bella-a-, Bella-a-entreprise- et Bellaia (vide) ;
- le Drive privé ;
- Canva (l'affiche « Bella'Secret Home » ne contient pas l'emblème).

| Usage | Pixels disponibles | Largeur maximale à 300 dpi | Largeur maximale à 200 dpi |
|---|---|---|---|
| Emblème recadré (`print-studio/bsh-embleme-*.png`) | 600 px | 50,8 mm | 76,2 mm |
| Logo complet (`bsh-logo.png`) | 700 px | 59,3 mm | 88,9 mm |

- Tous les supports v2 respectent les 300 dpi : c'est contrôlé par les tests.
- Pour un grand format (affiche, kakémono, boîte de plus de 9 cm), l'emblème serait sous-résolu.
- Un agrandissement artificiel n'est **pas** une amélioration de résolution.

**Brouillon vectoriel automatique (VTracer, libre et gratuit) : écarté.** La comparaison agrandie montre une postérisation des dégradés satinés et une déformation des reliefs dorés. Il n'est pas fidèle et n'est pas utilisé.

**Options pour un vrai grand format :**
1. retrouver le fichier source d'origine (outil de création, export haute définition) ;
2. faire redessiner l'emblème en vectoriel par une personne, ce qui est une dépense soumise à l'accord de la fondatrice ;
3. limiter l'emblème à 76 mm maximum à 200 dpi, la typographie restant vectorielle.
