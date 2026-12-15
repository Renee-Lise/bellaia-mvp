# Mon grand cahier GS-CP : intégration dans Bellaïa (V1 de travail, 14/12/2026)

> **Le dépôt est public.** Ce document ne contient aucun extrait du cahier, aucun corrigé, aucune référence tierce.
> Contenu, corrigés, matrice et contrôles détaillés : Drive privé, « Bellaïa — Archives privées » → « Éditions — Mon grand cahier GS-CP (privé, V1 de travail) ».

## État : développé et testé (base jetable + simulateur). Ni déployé, ni importé sur un serveur, ni publié.

| Élément | État |
|---|---|
| Écran Éditions › Pédagogie GS-CP (Accueil → Création → Pédagogie GS-CP) | Développé, testé au simulateur iPhone 13 (22/22). Branche de travail uniquement |
| Migration 0172 (5 tables, compartiment privé `pedago-cahiers`) | Préparée, testée en base jetable PG16 (26/26, retour arrière, réapplication). **Non appliquée** (ni bellaia-test, ni production) |
| Import des 117 fiches | Script idempotent prêt et vérifié (2 exécutions = 117 fiches, 0 doublon). Pas encore exécuté sur un serveur |
| Fichiers (PDF complet, 117 fiches A4, guide adulte) | Générés et archivés sur le Drive privé. Pas encore déposés dans le compartiment privé Supabase |
| Publication | Impossible tant que la fondatrice n'a pas renseigné la compétence et validé chaque fiche (contrôlé par la base) |

## Architecture (réutilise l'existant)
- **Écran** : `src/modules/editions/gscp/CahierGSCP.tsx`, chargé à la demande par `ModuleEquipe` (`cahier_gscp`), lien dans Création › Éditions et dans le pôle Éditions.
- **Règles pures** : `src/modules/editions/gscp/regles.ts`
  - 3 parcours (GS, passerelle GS-CP, CP) et 20 domaines ;
  - séparation public/privé **par liste blanche et par type** (un type inconnu = « PDF seulement », aucune donnée exposée) ;
  - vérification des réponses ;
  - circuit éditorial.
- **Routes serveur** : `src/app/api/pedago/gscp/`
  - catalogue filtré par la RLS ;
  - `verifier` renvoie vrai/faux uniquement ;
  - `fichier` donne un lien signé de 2 minutes ;
  - outils communs : `src/lib/pedagoServeur.ts`.
- **Base** : `supabase/migrations/0172_pedago_cahiers.sql`
  - `pedago_corriges` n'est lisible par **aucun** rôle du navigateur ;
  - un brouillon est invisible pour les autres comptes ;
  - publication par la fondatrice seule, refusée sans compétence ni PDF ;
  - chaque compte ne voit que sa propre progression.
- **Scripts** (lisent le dossier privé hors dépôt) : `scripts/pedago/importer_gscp.js` (fiches A4, SQL idempotent, `public.json`), `controler_gscp.py` (contrôle déterministe), `matrice_gscp.py` (matrice privée).

## Répartition des 200 exercices de la V1
- **71 interactifs** : vérifiés par le serveur.
- **64 « observation »** : écriture, graphisme, oral, création. Aucune correction automatique inventée.
- **29 « avec l'adulte »** : dictées, mots à lire par l'adulte. La liste reste privée.
- **36 « sur la fiche imprimée »** : non transposés ; le PDF est proposé plutôt qu'une interface fictive.

## Tests

| Test | Résultat |
|---|---|
| Règles (données synthétiques) `tests/unit/t_gscp.js` | 24/24 |
| Règles sur le vrai catalogue (dossier privé, `GSCP_DOSSIER=…`) | 26/26 : 117 identifiants et pages uniques, aucune solution textuelle dans les données publiques interactives |
| Base jetable `supabase/tests/0172_pedago/executer.sh` | 26/26 : import complet ×2 sans doublon, accès anon/cliente/fondatrice, corrigés inaccessibles, circuit, progression privée, compartiment privé ; retour arrière et réapplication |
| Simulateur iPhone 13 `tests/iphone/t_gscp.js` | 22/22 : filtres, recherche, favoris, PDF absent annoncé honnêtement, circuit, vue enfant, cibles ≥ 44 px, aucun corrigé reçu ni affiché |
| Non-régression | Atelier pédagogique 47/47, 41/41, simulateur 59/59 ; Print Studio 62/62 et 15/15 ; portails 12/12 ; réglages voix 15/15 ; Guardian 13/13 ; navigation 12/12 ; TypeScript 0 erreur |
| Contrôle des 117 fiches (`controler_gscp.py`) | Tous les corrigés calculables sont cohérents ; **26 bloquants**, 11 à vérifier, 2 à compléter (détail sur le Drive privé) |

**Non exécutés :**
- iPhone physique ;
- serveur réel (bellaia-test ou production) ;
- téléchargement, partage et impression d'un vrai PDF depuis l'application (fichiers pas encore déposés) ;
- lecteur d'écran (VoiceOver) ;
- relecture pédagogique humaine fiche par fiche.

## Constats principaux du contrôle (sans contenu)
1. **Bloquant, fiches 001 à 026, exercice 3** : le mot écrit sous l'exercice « première lettre » donne la réponse. Il faut le remplacer par une image originale, sans texte.
2. **À vérifier, 9 fiches de lecture** : les syllabes proposées sont uniquement de forme consonne + voyelle. Il faut prévoir d'autres structures dans la progression : V, CVC, CCV.
3. **À vérifier, monnaie (2 fiches)** : ce sont des représentations schématiques marquées « JEU ». Le réalisme demandé exige de respecter les règles de reproduction de la BCE pour les billets, et les règles applicables aux pièces.
4. **À compléter, cursive (2 fiches)** : elles sont guidées par l'adulte. La police Marelle (licence OFL) est à tester avant d'intégrer les 26 fiches cursives.
5. **Compétences** : aucune n'est enregistrée. Les rattachements proposés sont sur le Drive privé et restent à valider sur le texte officiel.
   - Arrêté MENE2415135A, BO n° 41 du 31/10/2024 : cycle 1 (langage, outils mathématiques) et cycle 2 (français, mathématiques), en vigueur depuis la rentrée 2025.
   - « Explorer le monde » relève d'un autre texte, à vérifier.
6. **Formulations proscrites** : « modèle », « repasse », « recopie », « continue seul » n'apparaissent ni dans les consignes ni dans le PDF enfant.

## Plan de complétion (ressources absentes ou embryonnaires)
- **Priorité 1, avant toute publication :**
  - images des 26 exercices « première lettre » ;
  - compétences validées ;
  - relecture humaine des 117 fiches.
- **Priorité 2 :**
  - 26 fiches cursives et correspondances capitale / script / cursive, après test de Marelle (licence, liaisons, accents, export PDF) ;
  - lecture progressive par graphème ;
  - évaluations GS, entrée CP et fin CP (repères non officiels).
- **Priorité 3 :**
  - tangram exact ;
  - jeu de l'oie ;
  - cartes syllabiques ;
  - imagiers thématiques ;
  - mots croisés ;
  - coloriages magiques ;
  - comptines originales ;
  - sciences ;
  - monnaie conforme.
- **Interactivité à étendre, par lots :**
  - choix et coloriage ;
  - mots mêlés ;
  - quadrillages ;
  - audio vérifié en voix française claire, sans aucune collecte vocale d'enfant.
- **Fêtes** : activités culturelles facultatives (laïcité de l'édition scolaire).

## Mise en service (étapes, chacune sur autorisation)
1. Appliquer 0172 sur bellaia-test, puis importer le SQL privé et déposer les fichiers dans `pedago-cahiers`.
2. Faire une recette sur une préversion privée pointant vers bellaia-test, puis sur iPhone physique.
3. Appliquer 0172 en production, après une sauvegarde COMPLET et l'accord explicite de la fondatrice.
4. Publier fiche par fiche, manuellement, après validation pédagogique et contrôle des licences.
