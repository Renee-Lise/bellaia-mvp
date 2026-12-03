# Médiathèque privée Bella'Events / Bella'Structure : plan de transfert, v2 (03/12/2026)

**Plan à valider. Aucun transfert, aucune suppression, aucune migration ni aucun déploiement** : la validation du 03/12 porte sur la préparation.
- v1 : principe validé par la fondatrice (classement, sécurisation, 7 étapes chacune sur accord).
- v2 : intègre les 12 corrections de la fondatrice, rattachées aux exigences existantes Events (bloc 6), Éditions (bloc 5) et Sauvegardes (bloc 2), sans nouvelle exigence.

## 1. Inventaire (lecture seule) : fichiers physiques distincts des fiches et des références (correction 1)

| Niveau | Nombre | Remarque |
|---|---|---|
| Fichiers physiques `events-medias` | 726 (235 Mo) | 7 sans fiche : 5 fonds, 1 modèle de papeterie, 1 logo d'émetteur |
| Fichiers physiques `stocks-images` | 7 (10 Mo) | dont 4 copies du même fichier |
| Fiches de médiathèque (`events_medias`) | 719 | une fiche pointe vers un fichier ; plusieurs fiches peuvent pointer vers le même |
| Références d'usage | 719 fiches, 24 papeteries, 1 émetteur, 7 visuels, 1 programme | une même image peut servir à plusieurs papeteries |

- **Doublons** : ils seront détectés par **empreinte SHA-256 du contenu** (calculée par la tâche de contrôle du dépôt privé, comme pour les 10 images contrôlées), jamais par le nom.
- Un doublon est **signalé** avec la liste de ses références. **Aucune suppression automatique.**

## 2. Classement à critères indépendants (corrections 2 et 3)

Chaque fiche porte 7 critères, indépendants les uns des autres :

| Critère | Valeurs |
|---|---|
| Thème | marques tierces, modèles de boîtes et papeterie, glaçages et textures, fonds, occasions, créations et photos, divers |
| Pôle | Events, Structure, Food, Éditions, commun |
| Type de création | **création originale Bella'Studio**, **modèle sous licence**, **inspiration**, **modèle personnalisable**, **création client**, **identité visuelle**, **archive** |
| Provenance | Bella'Studio, pack acheté (référence), cliente, banque d'images, inconnue |
| Droits d'utilisation | aucun établi, usage interne, licence commerciale (justificatif joint), propriété Bella'Studio |
| Confidentialité | privée (équipe autorisée), publique |
| Statut commercial | non commercialisable, à qualifier, commercialisable |

Règles déterministes, testées avant toute écriture :
- **Inspiration** ou **droits non établis** → confidentialité privée et statut non commercialisable. La boutique et l'atelier refusent de les utiliser dans un produit vendu (correction 4).
- Commercialisable seulement si le type est « création originale » ou « identité visuelle », ou si la licence commerciale est prouvée.
- Les 228 images de marques tierces sont des inspirations, quelle que soit la licence d'un pack.

## 3. Ce qui ne prouve pas la conformité (correction 5)

- La lecture automatique du texte des images (OCR) et des dimensions identiques **ne prouvent ni l'identité d'un fichier ni sa conformité**.
- L'identité se prouve par l'empreinte SHA-256 du fichier. La conformité se prouve par votre vérification visuelle et par un justificatif de droits.
- Le contrôle du 03/12 (OCR, dimensions) reste une aide au repérage.

## 4. Papeteries

- **Correction « 1 ans » → « 1 an » (correction 6) : FAITE le 03/12** :
  - 28 brouillons, 30 occurrences ; 0 papeterie finalisée ou modèle touché ;
  - contenu d'origine conservé dans le Drive privé (« papeteries avant correction », 136 504 octets) et dans la sauvegarde nocturne ;
  - empreinte vérifiée avant écriture ;
  - retour arrière : réécrire le contenu de chaque brouillon depuis ce fichier.
- **Anonymisation avant partage public (correction 7)** : une fonction pure `anonymiserPapeterie(contenu, options)` produit une **copie** :
  - prénoms et noms remplacés par « [Prénom] », numéros de téléphone (formats français et Guyane) par « [Téléphone] », adresses et lieux par « [Lieu] », courriels par « [E-mail] », dates précises au choix ;
  - un rapport liste chaque remplacement pour relecture.
  - La papeterie privée n'est jamais modifiée.
  - Tests unitaires sur les 24 papeteries réelles (rapport seulement, aucune écriture). Développement dans le lot suivant le lot A.
- **Originaux privés conservés intacts (correction 8)** jusqu'à votre arbitrage.

## 5. Logo des devis et factures (correction 9) : vérifié dans le code

- Le PDF est produit dans le navigateur (`src/modules/admin/pdfPiece.ts`, `chargerLogo`). L'image est lue une fois puis **intégrée dans le fichier PDF**.
- La cliente qui reçoit le PDF n'a donc pas besoin d'accéder au logo.
- **Conclusion : aucun accès public nécessaire.** Le logo peut aller dans un compartiment privé, lu par un **lien signé** au moment de la génération : l'image est chargée en mode anonyme, et les liens signés Supabase l'autorisent.
- À tester sur simulateur et sur iPhone avant le transfert.

## 6. Transfert sécurisé sans casser les références (correction 10)

- Compartiment privé `mediatheque-privee`, lu par des **liens signés d'une heure**, générés à l'affichage, jamais enregistrés.
- **Repli public temporaire** :
  - tant qu'un fichier n'est pas copié, l'ancienne adresse publique reste utilisée ;
  - chaque repli est **daté et compté** ;
  - **après la validation du transfert (étape 6), le repli est désactivé** et les copies publiques des inspirations sont proposées à la suppression (étape 7, décision séparée).
- Les 10 images contrôlées sont conservées, conformément à votre décision.
- Étapes (chacune sur votre accord) :
  1. classement (fiches seulement) ;
  2. clé dédiée et sauvegarde COMPLET couvrant le privé ;
  3. migration (compartiment, règles, colonnes) testée sur base jetable et sur copie de sauvegarde ;
  4. code des liens signés avec repli ;
  5. **copie** des fichiers ;
  6. contrôles et fin du repli ;
  7. suppression des copies publiques après 7 jours sans anomalie.

## 7. Coût réel, quotas et sauvegardes (correction 11)

| Poste | Aujourd'hui | Après duplication (pire cas : tout copié) | Limite gratuite |
|---|---|---|---|
| Stockage Supabase | 245 Mo | ≤ 490 Mo (puis ≈ 245 Mo après l'étape 7) | 1 Go |
| Archives de sauvegarde complètes (releases GitHub) | ≈ 250 Mo par semaine, ≈ 10 conservées | ≈ 500 Mo par archive pendant la double période | pas de plafond de volume pour les releases ; 2 Go par fichier |
| Minutes GitHub Actions | ≈ 220-250 par mois | + ≈ 2 min par sauvegarde complète | 2 000 par mois |
| Bande passante Supabase | faible | liens signés : même volume qu'aujourd'hui | 5 Go par mois |

- **Coût : 0 €.**
- Les fichiers privés ne sont sauvegardés qu'**avec la clé dédiée** (étape 2). Sans elle, un fichier privé non sauvegardé déclenche un **ÉCART** et un ticket, jamais un oubli silencieux.
- La restauration des fichiers privés est contrôlée à chaque sauvegarde complète, par empreinte.

## 8. Registre de provenance des ouvrages Bella'Studio Éditions (correction 12)

Rattaché aux exigences Éditions et Library existantes, détaillé dans `docs/editions/PUBLISHING_STUDIO.md` §6 :
- origine notée **par élément** (texte d'un chapitre, illustration, couverture, narration) : création humaine, contenu assisté par IA, contenu généré par IA, ressource sous licence ;
- l'ouvrage n'est **jamais classé « IA » en bloc**. La fiche de déclaration Amazon KDP en est déduite élément par élément, et vous la validez.
