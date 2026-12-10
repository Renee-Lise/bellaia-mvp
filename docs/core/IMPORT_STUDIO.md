# Bellaïa Import Studio : centre universel d'importation et de classement

État au 10/12/2026. Ce chantier fait partie de Bellaïa Core.

**Ce que le Studio n'est pas :** une bibliothèque de plus. **Ce qu'il est :** un aiguilleur.
1. Il reçoit les fichiers.
2. Il les reconnaît, sans IA.
3. Il les envoie vers l'atelier **existant** du pôle concerné.

Tout reste privé. Rien n'est publié, vendu ni transmis.

## 1. Inventaire de l'existant réutilisé

| Brique existante | Fichier | Ce qu'elle apporte au Studio |
|---|---|---|
| Import Bella'Food / Vil'Dor (moteur unique) | `src/modules/food/importLib.ts`, `AtelierImport.tsx`, `/api/food/import/traiter` | File persistante (`bibliotheque_fiches`) avec verrou et reprise ; ZIP sûr ; Word vers texte ; rubriques Food (`rubriqueParNom`) ; séparation stricte Vil'Dor |
| Atelier pédagogique (0159) | `src/modules/editions/atelier/*` | PDF multipages découpés, empreintes, versions, quota, reprise, miniatures, circuit en 10 statuts, `classer()` |
| Extraction de texte PDF | `src/lib/pdfTexte.ts` | Texte des PDF numériques, côté serveur, 0 € |
| BSH Edit (0129) | `secretStories`, `ss_*` | Manuscrits adultes, versions, personnages, chronologie (fondatrice seule) |
| Bellaïa Documents | `src/modules/documents/*`, `bellaia_pieces` | Pièces administratives, modèles, versions |
| Voice Studio | `src/modules/voix/*` | Dictée (idées), couches de texte |
| Missions, permissions | `bellaia_missions`, `a_permission`, `mes_acces` | Transformation en mission, droits côté serveur |

## 2. Développé dans ce tour

**Moteur de reconnaissance et d'aiguillage** : `src/modules/core/importStudio/routage.ts`. Ce sont des règles pures, réutilisant `classer()` et `rubriqueParNom()`.

**Ce que le moteur reconnaît :**
- **Formats** : exploitables (PDF, Word, TXT/MD, CSV, ZIP, images par leur nom) ou **conservation seule** (Excel, ancien Word, audio). Les autres sont refusés.
- **Identification** : pôle, type de document, collection, niveau et matière (pédagogie), atelier de destination, chemin exact dans Bellaïa, droits nécessaires.

**Les trois niveaux de classement :**
- **certain** : code explicite (`MTP-…`, `FAC-…`) ou règle validée par la fondatrice. Rangement privé automatique.
- **probable** : un seul pôle indiqué par les mots-clés. La destination est proposée à la fondatrice.
- **indéterminé** : aucun indice, plusieurs pôles possibles, ou conflit. Le fichier va dans la boîte « À classer ».

**Séparation jeunesse / adulte :** un fichier qui porte des indices **adulte ET jeunesse** n'est **jamais** classé automatiquement. Une règle apprise ne peut pas faire passer de la jeunesse vers l'adulte.

**Extraction métier : uniquement ce qui est écrit, sensible toujours « à vérifier »**

| Type de document | Ce qui est extrait |
|---|---|
| Recettes | Portions, cuisson, ingrédients avec quantités, allergènes **écrits** ; ingrédients exclus (porc, alcool, canard, foie gras) signalés |
| Administratif | Référence, dates, montants, total TTC |
| Manuscrits | Tome, saison, chapitre, épisode |
| Catalogues | Lignes avec prix (prix toujours « proposition ») |

**Règles apprises :** une correction validée devient une règle sur le dossier ou le préfixe du nom. Seules les règles **validées** s'appliquent.

**Récapitulatif d'un lot :** comptes par confiance et par pôle, doublons par empreinte, alertes.

## 3. Tests

**Unitaires :** `node tests/unit/t_import_studio.js` donne **32/32**.

**Catalogue réel Mo Ti-Péyi** (139 fiches, fichier privé hors dépôt) : `CATALOGUE=… node tests/unit/t_import_studio.js` donne 33/33.
- 139 fiches sur 139 orientées vers Mo Ti-Péyi, avec un classement certain.
- 0 fiche classée adulte.
- Le niveau scolaire est signalé **manquant pour 139 fiches**, car le catalogue n'a pas de colonne de niveau : il n'est pas deviné.

## 4. À compléter, puis à développer

### À compléter : briques existantes à brancher

| Élément | État |
|---|---|
| Écran « Importer et classer » | **À développer.** Il réutilisera les composants de l'atelier pédagogique : choix des fichiers depuis Fichiers, Photos ou Google Drive (feuille iOS), progression, reprise, miniatures, filtres, correction des destinations, validation groupée, rapport d'anomalies, stockage |
| Accès depuis l'accueil fondatrice, Core, chaque pôle et les espaces autorisés | À brancher, comme l'atelier pédagogique |
| Envoi vers les ateliers | Pédagogie et Food : branchement direct sur leurs fonctions existantes. BSH Edit : après le GO 0129. Documents : pièces reçues |
| Excel (`.xlsx`) | Lecture des cellules à développer (fflate est déjà présent) |

### À développer, sur autorisation

| Élément | Détail |
|---|---|
| **Migration 0160 « journal d'import »** | Une table `import_elements` : provenance, empreinte, destination, confiance, règle appliquée, historique ; une table `import_regles` : règles validées. Ce **n'est pas** une bibliothèque : elle trace où chaque original a été rangé. Préparation, test sur base jetable puis bellaia-test, avant toute demande de production |
| **OCR local** (PDF scannés, photos) | À étudier : Tesseract dans le navigateur, gratuit mais lourd sur iPhone (environ 10 à 20 s par page). Aucun service payant sans votre accord |
| **Audio** | Conservation ; transcription locale à étudier dans le Voice Studio |

## 5. Coûts

0 €. Pas d'API payante : Anthropic, OpenAI et les autres ne sont pas utilisés. L'OCR et la transcription ne seront ajoutés qu'en version locale et gratuite, ou sur votre autorisation.

## 6. Recette prévue sur bellaia-test (avant toute production)

**Un lot mixte :**
- recettes ;
- fiches pédagogiques (les 140 pages Mo Ti-Péyi transmises le 10/12) ;
- un manuscrit de test (jamais l'ouvrage réel) ;
- factures et catalogue fictifs ;
- documents d'événement.

**Vérifications pour chaque fichier :**
- la bonne bibliothèque et le chemin exact pour le retrouver ;
- aucun doublon, aucune perte ;
- aucun accès non autorisé (assistante, cliente, partenaire) ;
- aucun mélange jeunesse / adulte.

## 7. Conditions de mise en production

Le cycle complet s'applique :

> Cahier des charges → Développement → Unitaires → Sécurité → Base isolée → Préversion → Recette iPhone → Autorisation → Production → Vérification.

La migration 0160 n'ira en production qu'avec une sauvegarde restaurée « COMPLET » et votre GO.
