# Point de reprise : Mon grand cahier GS-CP (14/12/2026)

## Fichiers
- **Code** : `src/modules/editions/gscp/{regles.ts,CahierGSCP.tsx}`, `src/app/api/pedago/gscp/{route.ts,verifier/route.ts,fichier/route.ts}`, `src/lib/pedagoServeur.ts`, `src/modules/signature/navigation.ts`, `src/components/BellaiaApp.tsx`.
- **Base** : `supabase/migrations/0172_pedago_cahiers.sql` (et son retour arrière), `supabase/tests/0172_pedago/`.
- **Scripts** : `scripts/pedago/{importer_gscp.js,controler_gscp.py,matrice_gscp.py}`.
- **Tests** : `tests/unit/t_gscp.js`, `tests/iphone/t_gscp.js`.
- **Documentation** : `docs/editions/gscp/GSCP_INTEGRATION.md`.

## Tests
- Unitaires : 24/24, et 26/26 avec le vrai catalogue.
- Base jetable : 26/26.
- Simulateur : 22/22.
- Non-régression : OK.
- TypeScript : 0 erreur.

## Progression
- **Développé et testé** : écran, routes, migration, import, contrôle automatique.
- **Non fait** :
  - application de 0172 sur bellaia-test (l'outil Supabase demande une confirmation) ;
  - dépôt des fichiers dans le compartiment privé ;
  - préversion privée ;
  - iPhone physique.

## Blocages
- Google Doc joint par la fondatrice inaccessible : il n'est pas visible depuis le compte Drive connecté.
- Le SQL d'import fait 292 Ko : il passe par psql (base jetable), pas par l'outil MCP.

## Prochaine action
1. Une fois l'autorisation obtenue, appliquer 0172 sur bellaia-test.
2. Importer, en lots, puis déposer les fichiers avec la clé de service de bellaia-test côté serveur.
3. Préparer une préversion privée et faire la recette sur iPhone.

## Reprise du 15/12/2026 (nuit), autorisation « récupérer les 117 fiches et reprendre les corrections »

**Accès au Drive : vérifié.** Le dossier GS-CP est lisible. Il contenait 5 fichiers : matrice (doc), import SQL privé, inventaire CSV, PDF source, corrigés (adultes).

**Corrections faites (fiches v2 ; chaque original est conservé)**

| Constat | Fiches | État |
|---|---|---|
| Bloquant `reponse_visible` : le mot écrit donne la première lettre | 001 à 026, exercice 3 | **26/26 corrigées.** Le mot est caviardé réellement et remplacé par une illustration vectorielle originale ; il n'est plus extractible (contrôle 26/26). |
| À compléter `cursive` : pas de modèle cursif | 041, 042 | **2/2 corrigées.** Modèle en cursive scolaire française attachée (Playwrite France Trad, OFL) posé sur la ligne de base ; hauteur des minuscules = un interligne ; liaisons mises en forme par Chromium ; police incorporée. |

- Illustrations : 26 SVG originales dans `scripts/pedago/illustrations_alphabet/` : 6 du pilote et 20 nouvelles (D domino → Z zèbre).
- Scripts :
  - `scripts/pedago/corriger_alphabet.py`, inchangé ;
  - `scripts/pedago/corriger_cursive.py`, nouveau ;
  - `scripts/pedago/rendre_svg_pdf.js`, nouveau.
- Anomalie trouvée et corrigée : l'insertion directe du texte par PyMuPDF n'applique pas les liaisons, donc les lettres n'étaient **pas attachées**. Le passage par Chromium règle ce point. Playwrite France *Moderne* a été écartée : elle n'attache pas toutes les lettres.

**Déposé sur le Drive privé (dossier GS-CP)**
- 04 : zip des 26 fiches alphabet v2 et de leur rapport.
- 05 : zip des 117 fiches A4 v1 (originales).
- 06 : catalogue des activités JSON (**contient les corrigés**, privé).
- 07 : zip des fiches 041 et 042 v2 et de leur rapport.

**Fichiers encore absents du Drive** (présents seulement dans l'espace de travail éphémère) :
- les **113 images de référence** (`references_privees/`, droits non vérifiés) ;
- les 3 PDF par niveau (`Fiches_GS`, `Fiches_CP`, `Fiches_Passerelle_GS_CP`) ;
- la consigne `Consigne_Claude_Bellaia_GS_CP.txt`.

Ces fichiers viennent de l'archive fournie par la fondatrice. À redéposer si l'original n'est plus disponible.

**Points restants (décision humaine nécessaire, rien n'est inventé)**
- 043 à 049, 103 et 107 : toutes les syllabes sont de forme consonne + voyelle. Il faut des structures V, CVC et CCV dans la progression ; la liste des syllabes est à valider pédagogiquement.
- 083 et 084 (monnaie) : choisir entre des reproductions conformes aux règles BCE et un jeu explicitement fictif. C'est une décision de la fondatrice.
- Consigne de l'exercice 3 des fiches 001 à 026 : « Trouve la première lettre du mot » pourrait devenir « … du mot de l'image ». Proposition seulement, non appliquée.
- Validation graphique des 26 illustrations et de la cursive par la fondatrice. Publication : **non** (aperçu privé uniquement).
- 0172 (cahiers pédagogiques) : toujours en attente d'un GO distinct.

## 15/12/2026 (nuit, suite) — Refonte de la direction artistique (décision de la fondatrice)
- Les 26 pictogrammes vectoriels sont **refusés**. Ils sont archivés dans `scripts/pedago/archives/illustrations_alphabet_vectorielles_REFUSEES/`, et le zip 04 du Drive est renommé « ARCHIVE REFUSÉE ».
- Charte et registre : `docs/editions/direction_artistique/`.
- **6 pilotes réalistes** générés avec Canva (quota inclus, sans dépense) : ananas, banane, citron, iguane, tortue charbonnière, zèbre. Originaux de 2048 à 2496 px dans le compte Canva ; page Canva DAHd1m8OeXc.
- Archives Drive fouillées : **aucune illustration réaliste validée** n'existe dans les anciens travaux.
- Hôtes ajoutés à l'environnement, avec l'accord de la fondatrice à l'invite : `media.canva.com`, `export-download.canva.com`.
- Les banques de photos libres (Wikimedia Commons, Openverse) restent bloquées par le réseau ; leur ajout n'a pas été demandé.
- **Blocage** : le téléchargement du PDF exporté depuis Canva (pleine définition) a été refusé par le mode automatique de la session. Seuls des aperçus de 200 px sont disponibles ici.
- Nouveau script `scripts/pedago/illustrer_fiche_realiste.py` :
  - caviardage réel du mot et pose d'une image détourée ;
  - **refus automatique sous 300 dpi effectifs** (testé : les aperçus sont refusés, de 185 à 240 dpi) ;
  - option `--epreuve` pour une épreuve écran filigranée.
- Épreuves écran faites pour les fiches 001, 002, 003, 009, 020 et 026, non imprimables.
- Proposition : agrandir le cadre d'image de l'exercice 3 (aujourd'hui environ 21 mm) en refaisant la mise en page des fiches alphabet. Cela demande une validation, car ce serait une modification du gabarit.
- **Prochaines étapes, après validation des pilotes** :
  - récupérer les originaux en haute définition ;
  - produire les 20 autres images ;
  - générer les fiches v3 (contrôle 300 dpi) ;
  - appliquer la charte aux pièces des jeux : l'agouti, la tortue et la crique des jeux sont aujourd'hui vectoriels et doivent devenir réalistes.
