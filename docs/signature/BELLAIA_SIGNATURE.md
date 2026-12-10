# Bellaïa Signature : refonte de l'espace fondatrice (10/12/2026)

**Statut** : développé · testé (unitaire et simulateur iPhone 13) · en préversion · **non déployé**. Mise en production : lot A2 du dossier unique. Aucune migration nécessaire pour la navigation et Bellaïa Play.

## Ce qui change
- **Navigation principale en 5 entrées** : Accueil · Pôles · Bellaïa · Fichiers · Compte. Elle remplace les 12 onglets à émojis. Les icônes sont vectorielles et homogènes (`src/modules/signature/IconeSignature.tsx`).
- **Accueil** : six espaces de travail (Import Studio, Pilotage, Organisation, Création, Univers interactifs, Automatisations), au-dessus du centre de direction existant (indicateurs, actions, agenda, univers).
- **Espaces** : Pilotage, Organisation, Création et Automatisations regroupent les écrans existants par usage. Chaque écran a un bouton « Retour » vers l'espace d'origine.
- **Pôles** : une carte par pôle, à son identité (logo, couleurs de `marques.ts`). BSH porte la mention « Adultes · accès réservé » ; Vil'Dor celle d'« Indépendante ».
- **Bellaïa toujours accessible** : un bouton flottant permet de poser une question écrite ou dictée.
  - La réponse vient du moteur interne, sans crédit d'IA et avec les droits de la personne connectée.
  - Elle peut être lue à voix haute et propose un bouton qui ouvre l'écran concerné.
  - La conversation complète reste dans l'onglet « Bellaïa ».
- **Fichiers** : Import Studio, Bellaïa Documents, Fichiers, Library, Bibliothèque, Recherche.
- **Compte** : paramètres, accès, notifications, aperçus (client, assistante, hôte), déconnexion. Les aperçus lisent toujours avec les droits de la personne prévisualisée (v3.2).
- **Palette** : bleu nuit profond, doré champagne, blanc ivoire, rose poudré. Titres en serif, sans émoji dans la navigation.

**Aucune fonction retirée** : les 51 écrans de l'ancienne navigation restent joignables (test automatique). Les identifiants de pages ne changent pas. La production garde l'ancienne coque tant que le GO n'est pas donné : l'interrupteur est `PREMIUM_PRODUCTION` dans `src/design/premium.ts`.

## Import Studio (écran)
- **Entrées** : fichiers (PDF, Word, Excel, ZIP, texte, images, vidéos, audio), photo ou vidéo prise sur le moment, liens (Instagram, TikTok, Pinterest, YouTube, Internet), idée écrite ou dictée.
- **Analyse sans IA** (`routage.ts` + `entrees.ts`) :
  - nature, pôle et destination ;
  - informations manquantes ;
  - doublons par empreinte SHA-256 ;
  - séparation jeunesse / adultes.
- **Classement** :
  - « Classé » quand c'est certain ;
  - « Proposé » quand c'est probable ;
  - « À classer » sinon, avec un filtre dédié.
- **Liens** : enregistrés, **jamais lus à la place de la plateforme**, contenu jamais inventé. Une description est demandée pour pouvoir les classer.
- **Limite actuelle** : l'original s'enregistre dans l'atelier de destination (bouton « Ouvrir l'atelier »). Le dépôt direct dans Bellaïa demande la migration 0160 (lot A2). Seule la liste est gardée sur l'appareil.
- **Menu Partager de l'iPhone** : iOS ne le permet pas à une application web. Alternatives : « Enregistrer dans Fichiers » puis Import Studio, ou copier-coller du lien.

## Bellaïa Play
Voir `docs/jeux/INVENTAIRE_JEUX_ET_AUDIT_MOTIPY.md`.
- Deux espaces séparés : jeunesse (vert tropical) et adultes (noir, bordeaux, or).
- « Jouer » n'apparaît que pour les jeux jouables. Pour chaque jeu, l'état réel est détaillé : fonctions disponibles et manquantes, joueurs, appareils, sauvegarde, source. Les fonctions non développées sont listées « À développer », sans bouton inactif.

## Tests
| Test | Résultat |
|---|---|
| `tests/unit/t_signature_navigation.js` : 51 écrans joignables, aucun lien sans écran, retour, sections, aucun émoji | 12/12 |
| `tests/unit/t_jeux_catalogue.js` | 11/11 |
| `tests/unit/t_import_entrees.js` : vidéos, liens, idées, conflit jeunesse/adultes | 11/11 |
| `tests/unit/t_import_studio.js` (non-régression) | 32/32 |
| `tests/unit/t_moteur_interne.js` (Import Studio et Bellaïa Play désormais orientés) | 67/67 |
| `tests/iphone/t_signature.js` : parcours complet sur simulateur iPhone 13 | 23/23 |
| `tests/iphone/t_apercu_droits.js` (sécurité des aperçus, adapté à la nouvelle coque) | 9/9 |
| `tests/iphone/t_apercu_assistante.js` | 14/14 |
| `tests/iphone/t_ticode.js` | 7/7 |
| TypeScript | 0 erreur |

**Captures** (simulateur, pas un iPhone réel) : `docs/signature/captures/01_accueil.png` à `08_compte.png`.

## Reste à faire
- Mode clair : la coque reste en mode sombre. Les écrans historiques gardent leur propre style tant qu'ils ne sont pas refondus un par un.
- Refonte visuelle des écrans métier (Food, Odyssée, Éditions, BSH) à l'intérieur de chaque pôle.
- Brief quotidien automatique et relances (Automatisations).
- Recette sur iPhone réel par la fondatrice.
