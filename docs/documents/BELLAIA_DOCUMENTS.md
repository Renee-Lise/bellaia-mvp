# Bellaïa Documents : état au 30/11/2026

## Mise à jour : lot 1 importé (zip transmis le 30/11)
- **10 modèles Markdown** (DOC-001 à DOC-010) importés. Le Markdown est identique au catalogue JSON (vérifié). Les modèles sont en brouillon à vérifier et non publiés.
- Format `{{variables}}` désormais reconnu par le moteur, en plus des `[CHAMPS]`.
- **Catalogue fusionné : 25 modèles, sans doublon.**
  - Les modèles génériques DOC sont les modèles de référence.
  - Les 5 modèles du pack proches d'un DOC deviennent des **variantes** liées : contrat événementiel, confidentialité BSH, candidature hôte, ordre de mission BSH, autorisation d'image BSH.
  - Contrôle automatique : identifiants uniques, aucun doublon de titre, aucune variante orpheline.
  - Les modèles du pack s'appellent désormais PACK-xx.
- **Familles attendues : 13 modèles présents sur 41.** 28 restent à rédiger, puis à vérifier sur les sources officielles.
- Tests : moteur 41/41 ; simulateurs iPhone et Android 28/28.


## Source importée
- Pack importé à sa place : **« Bellaia_pack_documents_et_catalogue_brouillon.zip »** (Drive privé, 23/11). Il contient 18 modèles DOCX originaux, non signés et à contrôler juridiquement. Ils ont été convertis en Markdown, sans retour à la ligne, en rétablissant les champs `[ENTRE CROCHETS]`.
  - **15 modèles importés.**
  - **Devis, bon de commande et facture exclus** : ils existent déjà dans le module Administratif (`bellaia_pieces`), qui n'est pas dupliqué.
  - Le catalogue CSV de 13 produits joint au pack n'est pas importé : prix en brouillon, à valider.

## Compatibilité avec l'architecture existante (relevé en production, lecture seule)
| Besoin | Table existante réutilisée | Remarque |
|---|---|---|
| Informations juridiques par pôle de Bella'Studio | `bellaia_emetteurs` | Seule la fiche « GENERAL » est remplie, sans mention de TVA. Les autres pôles sont vides : leurs champs restent « à compléter » |
| Informations propres à une entreprise partenaire (Vil'Dor) | `bellaia_organisations` | Jamais de repli vers Bella'Studio |
| Clients | `clients` | — |
| Documents générés et versions | `bellaia_documents` + `bellaia_document_versions` | Tables existantes ; aucune nouvelle table |
| Modèles enregistrés en base | `document_templates` (vide) | Les 15 modèles sont pour l'instant livrés dans le code ; leur copie en base viendra avec la personnalisation par entreprise |

## Fonctions opérationnelles (testées sur simulateur)
- **Bibliothèque** :
  - recherche, y compris sans accents ;
  - filtres par famille et par pôle ;
  - statut « brouillon à vérifier » ou « vérifié », version et source de chaque modèle.
- **Familles attendues** : présence réelle de chaque modèle demandé (9 présents sur 41). Les absents sont marqués « à rédiger » ; aucun contenu n'est inventé.
- **Générateur** :
  - choix de l'entreprise émettrice (pôle de Bella'Studio ou entreprise partenaire), du client, de la date, du montant, du lieu et de la référence ;
  - préremplissage à partir des données réelles ;
  - une donnée absente est listée et surlignée, jamais inventée ;
  - saisie des champs libres.
- **Finalisation bloquée** tant qu'il reste un champ à compléter, ou que le modèle juridique n'est pas vérifié.
- **Enregistrement** du brouillon (document et version 1), **export** HTML et Markdown, **impression / PDF** par le navigateur.
- **Règles du moteur** (`src/modules/documents/moteur.ts`, testées) :
  - versions, avec historique, comparaison avant/après et restauration ;
  - document signé non modifiable : toute évolution passe par un **avenant** lié ;
  - empreinte du contenu, pour détecter toute altération ;
  - duplication ;
  - isolation des modèles par entreprise.
- **Signature** : quatre niveaux distingués.
  - Disponibles : signature dessinée, acceptation électronique.
  - **Non disponibles sans prestataire** : signature électronique avancée et qualifiée (règlement eIDAS).

## Non fait, ou limites
- Export **DOCX généré** : aucune bibliothèque DOCX dans l'application. Les fichiers DOCX d'origine restent dans le Drive.
- **Validation juridique** : tous les modèles juridiques sont « brouillon à vérifier ». La vérification sur Légifrance, Service-Public, CNIL, URSSAF et DGCCRF, avec sources, dates et versions, reste à faire modèle par modèle.
- **Immuabilité en base** du document signé : appliquée par le moteur dans l'application. Un verrou en base (déclencheur) exigera une migration.
- **Logos, signatures dessinées, annexes et images** : à brancher sur le stockage privé existant.
- **Partage et suivi de signature** : à faire.
- **Accès des espaces professionnels** (hors fondatrice) selon les permissions : à faire.

## Tests
- `tests/unit/t_documents.js` : 31/31.
- `tests/iphone/t_documents.js` (iPhone 13 et Pixel 7 : recherche, filtres, préremplissage, données manquantes, isolation Vil'Dor, enregistrement, export, coupure réseau) : 28/28.
