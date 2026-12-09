# Tableau de pilotage global Bellaïa : état au 09/12/2026, 23 h UTC

## Comment lire le niveau

L'échelle va de 1 à 10. Un niveau n'est compté que si **tous les niveaux précédents** sont atteints. Il ne se déduit jamais d'une estimation.

| Niveau | Signification |
|---|---|
| 1 | Spécifié |
| 2 | Maquetté |
| 3 | Développé |
| 4 | Testé unitairement |
| 5 | Testé sur simulateur |
| 6 | Testé sur base isolée |
| 7 | Testé sur appareil physique |
| 8 | Déployé |
| 9 | Accessible |
| 10 | Réellement opérationnel |

**Rappels :**
- Production : `main` = `661ef1f`.
- Préversion de la branche, reliée à bellaia-test : `bellaia-11-git-claude-session-sdcuy0-bella-studio-s-projects.vercel.app`.

## P0 : mise en service

| Fonctionnalité | Niveau | Preuve | Dépendance | Prochaine action | Qui |
|---|---|---|---|---|---|
| Correctif d'erreur au partage, connexion PWA, réouverture | 10 | Recette physique du 08/12 : 19/20 | — | « Données habituelles » : préciser ce qui manque | Fondatrice |
| Partage réel des PDF (WhatsApp, Mail) | 5 (6 sans objet) | Simulateur 21/21 | GO du lot v3 | Déploiement, puis recette iPhone | Fondatrice, puis Claude |
| Corrections PWA, garde IA, SumUp | 5 | Unitaires 138/138 ; simulateur 19/19 et 4/4 | GO du lot v3 | Déploiement | Fondatrice |
| Moteur interne sans crédits IA | 5 | Unitaires 48/48 ; simulateur 8/8 | GO du lot v3 | Déploiement | Fondatrice |
| Accès à BSH Edit (navigation) | 5 | Simulateur 10/10 | GO du lot v3 | Déploiement | Fondatrice |
| Contenu de BSH Edit (ouvrage) | 6 | bellaia-test : 3 œuvres, 51 chapitres | Migration 0129 (GO séparé) | Demande séparée, avec sauvegarde « COMPLET » | Fondatrice |

Dossier P0 : `docs/deploiement/DEMANDE_GO_LOT_V3.md`.

## P1 : refonte graphique

| Fonctionnalité | Niveau | Preuve | Prochaine action |
|---|---|---|---|
| 12 maquettes clair et sombre, identité par pôle | 2 | Artefact de maquettes | Vos retours, puis design system codé (jetons, icônes SVG, composants) |
| Aperçu d'une assistante : bonne identité, ses missions, ses outils, lecture seule | 5 | Simulateur 14/14 (`cc52092`) | Recette sur la préversion |
| Boutons de retour redondants et bouton flottant masquant le contenu (aperçus) | 5 | Simulateur 14/14 ; boutons 82, 30 et 50, 0 à corriger | Recette sur la préversion |
| Erreur réseau ≠ « 0 » dans le portail assistante | 5 | Simulateur : « — » et message affichés | Étendre à tous les tableaux de bord |
| Aperçu hôte et partenaire : identité de la personne choisie | 1 | L'aperçu hôte reçoit encore le compte de la fondatrice | Même correction que l'aperçu assistante |
| Design system, icônes, émojis réduits, menus iPhone, états chargement / erreur / vide | 1–2 | Maquettes seulement | Lot « refonte 1 » : fondatrice, assistante, cliente, puis les autres espaces |

## P1 : Bella'Studio Éditions et Mo Ti-Péyi

| Fonctionnalité | Niveau | Preuve | Prochaine action |
|---|---|---|---|
| Atelier : idées, bibliothèque, import, circuit, automatisations | 6 | Unitaires 47/47 et 41/41 ; simulateur 59/59 ; bellaia-test 22/22 | Recette iPhone sur la préversion |
| Migration 0159 et son retour arrière | 6 | Base jetable : 23/23, retour arrière identique ; bellaia-test : appliquée | GO production après recette |
| Lot 01 réel (20 fiches) | 5 | Simulateur avec fichiers réels : coupure et reprise 16/16, empreintes identiques | Import réel sur bellaia-test depuis l'iPhone (procédure ci-dessous) |
| Générateurs : grande section (6 modèles) | 6 | Existants, Mo Ti-Péyi | — |
| Générateurs : autres matières et niveaux | 1 | Cahier des charges | Lecture, logique, Guyane, puis les autres |
| Commercialisation et export des packs | 1 | Packs proposés sans prix | Après validation des fiches |

## P1 : BSH Edit

| Fonctionnalité | Niveau | Prochaine action |
|---|---|---|
| Studio commun (17 rubriques) | 5 | GO du lot v3, puis 0129 |
| Ouvrage « Entre deux hommes et un secret » (import privé) | 6 (bellaia-test) | Demande séparée : 0129 + import de production |
| Finalisation des saisons 1 et 2 | 1–3 | Travail sur le Drive privé ; arbitrages déjà validés conservés |
| Parité avec Éditions (Audio, Cinema, EPUB, KDP, droits, ventes) | 1–3 | Après la mise en service de BSH Edit |

## P2 et P3 : non commencés dans ce tour

Ces chantiers sont listés honnêtement, sans avancement inventé.

| Chantier | Niveau connu | Prochaine action |
|---|---|---|
| Secret World | 2 : maquette visuelle (phase 1) ; migration 0144 préparée, non appliquée | Étude des coûts (temps réel, voix) avant toute version jouable |
| Centre des jeux (Ti-Code Péyi, Odyssée guyanaise, Secret Games, Moovii, Secret World) | à auditer | Audit des 5 projets : chemin, captures réelles, jouabilité iPhone, progression |
| Vil'Dor Pâtisse : atelier de production | 3 : accueil refait ; migrations 0151 et 0153 préparées | Recette, puis GO des migrations |
| Core : brief quotidien, échéances, anomalies | 3 : moteur interne niveau 1 | Brief quotidien sans IA, construit sur le moteur interne |

## Décisions qui vous reviennent réellement

1. **GO du lot v3** (`2b4ee8c`) en production. Dossier : `docs/deploiement/DEMANDE_GO_LOT_V3.md`.
2. **Import réel du lot 01 sur bellaia-test**, fait par vous depuis l'iPhone, avec le compte fictif de fondatrice, sur la préversion.
3. **Ensuite seulement**, et séparément : la migration 0129 avec l'import de l'ouvrage, puis la migration 0159.
