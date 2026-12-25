# Atelier de production pédagogique : Bella'Studio Éditions jeunesse

État au 09/12/2026, branche `claude/session-sdcuy0`.

**Synthèse :** l'atelier est **développé et testé** (unitaires, simulateur iPhone 13, base isolée bellaia-test). Il n'est **pas déployé**. La migration 0159 est appliquée **uniquement sur bellaia-test**. Il n'a pas été testé sur un iPhone physique.

## Où le trouver

- **Fondatrice :** pôle Éditions › onglet « Atelier pédagogique » (entre « Éditions & ebooks » et « Mo Ti-Péyi »).
- **Assistante éditoriale :** Mon espace › « Atelier pédagogique (idées, bibliothèque, import) ».
  - Visible seulement avec la permission `editions.fiches.creer` (pôle EDITIONS).
- **Personne sans permission Éditions :** l'outil n'apparaît pas. Un accès direct affiche un refus.

## Fichiers

| Rôle | Chemin |
|---|---|
| Écran (5 onglets) | `src/modules/editions/atelier/AtelierPedagogique.tsx` |
| Règles pures (référentiels, circuit, classement, contrôles, conformité, rappels) | `src/modules/editions/atelier/regles.ts` |
| Import (archives, découpage, empreintes, plan, versions, reprise) | `src/modules/editions/atelier/importLib.ts` |
| Données navigateur (dépôt privé, liens signés, miniatures, exécution) | `src/modules/editions/atelier/donnees.ts` |
| Migration et retour arrière | `supabase/migrations/0159_atelier_pedagogique.sql`, `supabase/migrations/rollback/0159_atelier_pedagogique_rollback.sql` |
| Branchements | `src/components/BellaiaApp.tsx` (ModuleEquipe, page `atelier_pedago`, vue assistante) ; `src/modules/portails/PortailAssistante.tsx` |
| Lecteur PDF pour les miniatures | `public/pdfjs/pdf.worker.min.mjs` (pdf.js « legacy », compatible avec les anciens iPhone) |
| Tests | `tests/unit/t_atelier_pedagogique.js`, `tests/unit/t_atelier_import.js`, `tests/iphone/t_atelier_pedagogique.js`, `tests/iphone/mock_atelier.js` |
| Captures (données de démonstration uniquement) | `docs/editions/atelier_pedagogique/captures/` |

## Réutilisé ou nouveau

**Réutilisé :**
- tables `editions_ressources` (colonnes ajoutées), `bellaia_missions`, `profiles` ;
- permissions `editions.*` du rôle « assistante éditoriale » ;
- `mes_acces`, `is_fondatrice`, `a_permission` ;
- Voice Studio ;
- générateurs GS de Mo Ti-Péyi ;
- outils REST (`eventsAtelierLib`) ;
- calcul d'empreinte (`equipeLib`).

**Nouveau :**
- table `editions_idees` ;
- compartiment privé `editions-pedago` ;
- fonction `atelier_transition_permise` ;
- deux déclencheurs de garde.

**Coût : 0 €.**
- Aucune API payante.
- Dictée et lecture à voix haute : fonctions de l'appareil.
- pdf.js, pdf-lib et fflate : bibliothèques libres, exécutées dans le navigateur.

## État par fonctionnalité

| Fonctionnalité | Développée | Unitaire | Simulateur iPhone 13 | Base isolée bellaia-test | Appareil physique | Déployée | % | Reste à faire |
|---|---|---|---|---|---|---|---|---|
| 1. Boîte à idées (écrite, dictée, photos, liens, fichiers, exemples, demandes) | oui | — | oui | oui (droits) | non | non | 85 | Dictée réelle à vérifier sur l'iPhone (le simulateur n'a pas de micro) |
| 1. Idée → mission (consignes, références, échéance, priorité, personne) | oui | — | oui | oui (4/4, transaction annulée) | non | non | 85 | Référentiel des pôles vide dans bellaia-test (présent en production) |
| 2. Bibliothèque (niveau, âge, cycle, matière, compétence, thématique, collection, support, statut, recherche, miniatures, aperçu privé) | oui | oui | oui | oui (droits) | non | non | 85 | Recette physique |
| 3. Création, modification, duplication, personnalisation | partielle | oui | oui | oui | non | non | **45** | Voir « Limites » |
| 3. Règles Mo Ti-Péyi (cursive, lignage, capitales, consigne, laïcité, impression, droits) | contrôle avant validation | oui | oui | — | non | non | 70 | Le respect de la règle est attesté par une coche, pas mesuré dans le fichier |
| 4. Import PDF multipages, ZIP, Word, images | oui | oui (41/41) | oui | dépôt réel non testé (voir « Limites ») | non | non | 80 | Essai réel sur bellaia-test avec un lot fourni par la fondatrice |
| 5. Assistante : dicter, Voice Studio, missions, écouter, transmettre, corrections | oui | — | oui | oui (droits) | non | non | 75 | Recette physique par l'assistante |
| 6. Circuit en 10 statuts, validation et publication réservées | oui (serveur et écran) | oui | oui | oui (18/18) | non | non | 95 | — |
| 7. Automatisations sans IA (8 points) | oui | oui | oui | — | non | non | 90 | Les packs sont des propositions, sans prix |
| 8. Séparation Éditions jeunesse / BSH Edit | oui (serveur et écran) | oui | oui | oui | — | non | 95 | — |

### Détail des automatisations (point 7)

Les règles pures sont testées. Elles sont affichées dans l'onglet « Tableau ».
- **Classement** : à partir du nom, du chemin et des codes (`MTP-L01-GS-NN` ⇒ niveau certain). Tout le reste est « probable » et soumis à confirmation, avec les raisons affichées.
- **Doublons** : par empreinte SHA-256, dans la bibliothèque et dans le lot importé.
- **Informations manquantes** : titre, niveau, matière, compétence, support, droits d'une source externe.
- **Rappels** : échéances en retard, du jour et à 7 jours.
- **Collections incomplètes** : numéros manquants.
- **Liste des productions à réaliser** : copiable.
- **Missions** : suivi des missions en cours.
- **Packs** : au moins 5 ressources validées d'un même niveau et d'une même matière. Ce sont des propositions, sans prix.

## Import : garanties et limites

**Garanties :**
- **Extraction sûre** :
  - extensions acceptées : pdf, png, jpg, webp, doc, docx ;
  - refus des chemins remontants, des fichiers cachés, de `__MACOSX` et des exécutables ;
  - au plus 1 500 entrées, 50 Mo par fichier et 400 Mo décompressés au total ;
  - les tailles sont contrôlées avant et après décompression ;
  - une « bombe » de 60 Mo compressée en quelques Ko est refusée.
- **Original conservé** : le PDF source et l'archive ZIP sont déposés, et les pages ou fichiers extraits leur sont reliés (`original_id`, `page`).
- **Découpage déterministe** : une même page donne toujours la même empreinte (défaut trouvé et corrigé pendant la recette).
- **Reprise** : chaque fichier déposé est noté. En cas de coupure, on resélectionne les mêmes fichiers : ce qui est déjà déposé est reconnu et sauté (simulateur : « 0 à déposer, 10 déjà présents »).
- **Versions** : un nom déjà pris reçoit `-v2`, `-v3`, etc.
- **Quota** : 1 Go (offre gratuite). Alerte à 80 %, refus au-delà.
- **Confidentialité** : tout dépôt est « À étudier » et non publié. Les fichiers vont dans le dossier privé `<identifiant>/…`. Ils s'ouvrent par un lien signé d'une heure.

**Limites, dites franchement :**
- **Pas de reprise à l'intérieur d'un fichier.** Le fractionnement se fait fichier par fichier : un fichier unique de plus de 50 Mo est refusé, c'est la limite de l'offre gratuite.
- **Mémoire de l'iPhone.** Une archive est décompressée dans le téléphone : au-delà de 200 Mo environ, préférer l'ordinateur.
- **Word** : pas de miniature, une icône s'affiche à la place.
- **Aperçu** : sur iPhone, l'onglet est ouvert au moment du toucher puis reçoit le lien, sinon Safari le bloquerait. Le comportement réel reste à vérifier sur l'appareil.

### Limites de l'atelier de création (point 3, 45 %)

**Fait :**
- duplication d'une fiche pour la personnaliser (copie « En cours », reliée à la source) ;
- modification des métadonnées ;
- gestion des versions par import ;
- liste de conformité Mo Ti-Péyi, qui bloque la validation tant qu'elle n'est pas complète ;
- lien vers les 6 générateurs GS existants de Mo Ti-Péyi (graphisme, cursive, nombres…), réservés à la fondatrice.

**Non fait :**
- générateurs graphiques pour lecture, sciences, histoire-géographie, étude de la langue, logique, Guyane et projets ;
- éditeur visuel de fiche hors GS ;
- génération de cursive au-delà des modèles GS existants.

Ces rubriques **ne sont pas** présentées comme terminées.

## Résultats des tests

### Unitaires

- `node tests/unit/t_atelier_pedagogique.js` : **47/47**.
- `node tests/unit/t_atelier_import.js` : **41/41**.

### Simulateur Chromium iPhone 13 (pas un iPhone réel) : 59/59

Commande : `MOCK_ATELIER=1 node tests/iphone/mockapp.js` puis `next start -p 3160` puis `node tests/iphone/t_atelier_pedagogique.js`. La base simulée reproduit les règles de 0159.

| Profil | Contrôles | Points vérifiés |
|---|---|---|
| Fondatrice | 41 | Tableau, import complet et reprise, bibliothèque, miniature réelle par pdf.js, aperçu signé, conformité, validation, correction, duplication, idée vers mission |
| Assistante éditoriale | 17 | Idées propres seulement, statuts réservés absents, transmission, lecture seule des fiches de la fondatrice, collection adulte refusée, dépôt privé à son nom, corrections, écoute des consignes, Voice Studio |
| Collaboratrice sans permission | 1 | Outil absent |

### Base isolée bellaia-test (PostgreSQL 17, migration 0159 appliquée sur cette base seulement)

**22/22**, toutes les écritures étant annulées.

| Profil | Contrôles | Résultats |
|---|---|---|
| Assistante éditoriale | 11 | Idée dictée autorisée ; idée « Validé » refusée ; À étudier → À produire refusé ; dépôt forcé en brouillon ; « Validé » et publication refusés ; collection BSH refusée ; dossier privé : le sien autorisé, celui d'une autre refusé |
| Fondatrice | 4 | Voit l'idée ; circuit complet ; saut hors circuit refusé ; historique tracé |
| Assistante sans permission, cliente, partenaire | 3 | 0 idée, création refusée, 0 ressource |
| Idée vers mission (fondatrice puis assistante) | 4 | Mission créée et assignée, idée reliée, vue par l'assistante ; aucun résidu |

### TypeScript

`npx tsc --noEmit -p .` : **0 erreur** sur la branche.

## Ce qui attend la fondatrice

1. **Recette sur iPhone** de l'atelier, une fois un lot de prévisualisation pointant vers bellaia-test disponible. À vérifier : dictée, ajout de photo, aperçu d'un PDF.
2. **Autorisation pour un essai d'import réel sur bellaia-test** avec un lot qu'elle choisit (par exemple Mo Ti-Péyi Lot01). Les fichiers restent dans le compartiment privé de la base de test.
3. **Production : rien n'est demandé à ce stade.** La migration 0159 suivra la règle générale : sauvegarde restaurée « COMPLET » puis accord explicite.

## V4 (25/12/2026) : gabarits originaux et contrôle qualité mesuré
- **Références** : les 101 références V4 ont été analysées une à une. L'analyse et les originaux sont dans le dépôt privé (`references_pedago/motipy_V4_2026-12-25/`). Aucune page, image, texte, marque ou QR code tiers n'est repris.
- **Gabarits** (`atelier/gabaritsV4.ts`) : 32 gabarits abstraits rattachent 89 références. Les 12 autres sont listées avec leur motif dans `REFERENCES_NON_CONVERTIES`.
- **Générateurs** : additions bornées, comparaisons, droite numérique, problèmes en 3 cases, euros réels, labyrinthe toujours soluble, heure (angles exacts), fractions à parts égales, lettres mobiles, imagier fr / en / es / créole.
- **Créole** : tout le créole est marqué « à vérifier ». Une relecture créolophone est obligatoire avant toute validation.
- **Contrôle qualité** (`atelier/controleQualite.ts`) : 10 contrôles mesurés.
  - Il vérifie notamment les consignes proscrites, l'orthographe connue, les bornes et les corrigés, la réponse unique et la solvabilité des labyrinthes.
  - Il contrôle aussi les fractions, les durées variables, le niveau (passerelle), la police liée vérifiée, les débordements, les sources tierces, les produits exclus et la laïcité.
  - Verdict : « bloquée », « vérification humaine » ou « prête à valider ». **Jamais « validée » automatiquement.**
  - Les 9 statuts de la mission sont affichés à partir du circuit 0159, sans migration.
- **Onglet « Gabarits et contrôle »** : aperçu par collection et par chapitre, nouvelle variante, contrôle d'un texte libre. Aucune écriture en base.
- **Fiches V4** : 18 fiches originales, produites par `scripts/editions/fiches_v4_donnees.js` puis `fiches_v4_pdf.py` (ReportLab ; écriture liée Playwrite FR Trad via HarfBuzz).
  - Répartition : 12 GS-CP, 3 Passerelle CE1-CE2, 3 langues.
  - PDF couleur, économie d'encre et corrigés. Statut « à valider ». Dépôt privé `editions_privees/motipy_V4_fiches_2026-12-25/`.
  - Les fiches V3 001–137 ne sont pas modifiées.
- **Tests** :
  - `tests/unit/t_atelier_v4.js` : 70/70 ;
  - `tests/iphone/t_atelier_gabarits.js` : 26/26 (simulateurs iPhone 13 et Pixel 7, pas un appareil réel) ;
  - non-régression atelier 59/59, unitaires 47/47 et 41/41.
