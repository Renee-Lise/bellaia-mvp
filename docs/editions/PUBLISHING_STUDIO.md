# Publishing Studio et Audio Studio : état réel, récupération et pilotes (03/12/2026)

Rattaché aux exigences existantes : Éditions (bloc 5), Library et Writing Studio (bloc 1), Secret Stories (E13), Mo Ti-Péyi (E6.33 à E6.36). **Aucune exigence nouvelle.**
- Aucune migration, aucune écriture en production et aucune dépense dans ce document.
- Les contenus 18+ restent au Drive privé.

## 1. État réel (vérifié le 03/12)

| Source | Contenu réel |
|---|---|
| Base de production (`histoires_tomes`, `histoires_scenes`) | 35 fiches. Texte réel dans 7 seulement : P'tit Lion tomes 1 à 4 (1 231 à 1 914 mots chacun) et 3 tomes Ti-Colibri (40 à 58 mots, des planches). 0 couverture, 0 audio. 4 fiches « Titre à retrouver ». |
| Drive : `Bellaia_Ti_Colibri_Tomes_01_04/05_08/09_12/13_16_Developpes.zip` | **Récits intégraux développés des 16 tomes Ti-Colibri** (tome 1 : 709 mots ; tomes 2 à 4 : 594 à 625 mots), statut « manuscrit développé, à relire ». |
| Drive : `Bellaia_Ptit_Lion_Tomes_05_07` et `_08_10` | Récits développés des tomes 5 à 7 (1 146 à 1 233 mots) et 8 à 10, plus la source intégrale des tomes 1 à 4 (8 118 mots). |
| Drive : `Bellaia_Ti_Colibri_Kit_Graphique_Editorial_16_Tomes.zip` (3 parties), `Dossier_Maitre_16_Tomes`, `Corrections_Editoriales_Tomes_04_10_11` | Kit graphique, dossier éditorial, corrections à arbitrer. |
| Drive privé : « Entre deux hommes et un secret — source intégrale » et « vérification structure S1-S2 » | Manuscrit adulte (environ 21 400 mots recensés) : **reste au Drive privé** jusqu'à 0129 (vague V12). |
| ElevenLabs (connecteur) | Compte « paiement à l'usage », 10 000 caractères par mois, 0 utilisé. **L'accès par connecteur n'est pas une API intégrée à l'application.** Le premier pilote audio (environ 7 000 caractères) demande votre accord, car le coût au-delà du quota n'est pas confirmé. |

## 2. Récupération sans doublon (préparée, non exécutée)

1. Lecture des archives du Drive, puis rapprochement avec les 35 fiches existantes : lien explicite, sinon titre normalisé et collection (règles `synchro.ts` déjà testées).
   - Aucune nouvelle fiche si une fiche existe.
   - Les 4 « Titre à retrouver » sont proposées au rattachement, jamais supprimées.
2. **Aperçu à valider** : pour chaque tome, texte actuel en base, texte du Drive, différence et nombre de mots. Les versions concurrentes (corrections éditoriales des tomes 4, 10 et 11) sont soumises à votre arbitrage, aucune n'est écrasée.
3. Après votre GO : import en **nouvelle version** de chaque scène. L'ancienne version est conservée, et le retour arrière se fait par réimport de la version précédente.

## 3. Trois pilotes, avant toute généralisation

| Pilote | Ce qui existe | Ce qui sera livré, avec preuves | Dépendances |
|---|---|---|---|
| **1. Le P'tit Lion et la nuit des étoiles** : lecture illustrée et audio | Texte en base (1 231 mots, 4 scènes) | Lecteur page par page (iPhone et Android) ; audio par chapitre avec lecture, pause, vitesse, reprise et progression mémorisée ; lien audio ↔ version du texte | Illustrations : à fournir ou à produire (outil gratuit, choix tracé) ; narration : accord sur ElevenLabs ou import de vos MP3 ; stockage privé : clé dédiée et sauvegarde des fichiers privés |
| **2. Ti-Colibri, tome 1** : album mis en page et export imprimable | Récit intégral au Drive (709 mots), kit graphique | Mise en page album (format KDP au choix), PDF intérieur et couverture complète, contrôles de résolution, polices intégrées, fonds perdus | Validation pédagogique (cursive scolaire française en attaché pour Mo Ti-Péyi) ; illustrations du kit (droits) |
| **3. Entre deux hommes et un secret** : manuscrit, saisons, lecture privée | Source intégrale et structure S1-S2 au Drive privé | Import intégral organisé en saisons et épisodes, lecture privée réservée au studio et à un majeur vérifié, versions concurrentes conservées | **0129 (V12)** ; d'ici là, aucune copie hors du Drive privé |

## 4. Studio d'écriture, mise en page, audio, lecture : socle réutilisé

Ce qui existe déjà et sera **réutilisé, pas recréé** :
- règles de la Library (avancement à partir de preuves, visibilité jeunesse / adulte, rapprochement) ;
- arbitrages (0152) ;
- générateur de documents (export Word) ;
- atelier papeterie (fonds perdus, marges, échelle).

Ce qui manque, à développer dans l'ordre des pilotes :
- éditeur riche avec historique ;
- import DOCX, TXT, MD, PDF avec contrôle de l'extraction (nombre de mots et différence) ;
- modèles de mise en page ;
- lecteur audio ;
- moteur d'export KDP.

## 5. Publishing Center Amazon KDP (spécifications à revérifier sur les pages officielles au moment du développement)

- Exports :
  - PDF intérieur (fonds perdus de 3,2 mm si des images touchent le bord, polices intégrées, images de 300 ppp) ;
  - PDF de couverture complète, dont la largeur dépend du nombre de pages et du papier (calculateur officiel KDP) ;
  - EPUB validé ;
  - DOCX modifiable ;
  - couverture ebook ;
  - dossier ZIP.
- **Pas de faux fichier KPF** : le passage par Kindle Create reste manuel et documenté.
- Assistant de configuration (format, pages, papier, reliure, fonds perdus, dos) et contrôles bloquants (résolution effective, débordements, pages manquantes, pagination).
- Fiche de commercialisation (titre, sous-titre, auteur, collection, résumé, mots-clés, catégories, ISBN s'il existe, prix envisagé, droits, déclaration IA).
- **Rien n'est publié automatiquement** sur Amazon, Etsy ou ailleurs.

## 6. Registre privé de provenance (correction 12 du plan médiathèque)

- Une ligne **par élément** (chapitre ou scène, illustration, couverture, narration, traduction), avec :
  - l'origine : **humaine**, **assistée par IA** (vous écrivez, l'IA corrige ou suggère), **générée par IA**, **ressource sous licence** ;
  - l'outil, la date, la version, le justificatif de licence.
- La déclaration KDP est **calculée élément par élément** et soumise à votre validation.
  - Selon la règle KDP, seul le contenu **généré** par IA se déclare ; le contenu assisté n'a pas à l'être.
  - Un ouvrage n'est jamais attribué en bloc à l'IA.
- Stockage privé (fiche d'ouvrage, accès fondatrice et studio).
