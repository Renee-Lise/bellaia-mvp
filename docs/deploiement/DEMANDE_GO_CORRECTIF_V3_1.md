# Correctif v3.1 : anomalies bloquantes de la recette du 09/12

**Production actuelle :** `main` = `2b4ee8c` (lot v3), déployé le 10/12 à 00 h 58 UTC.
**Candidat :** `0e1835f` = `2b4ee8c` + 3 commits. Aucune migration.
**Patch :** `docs/deploiement/paquets/correctif_v3_1_sur_2b4ee8c.patch`.

## Anomalies corrigées, à la cause

### 1. Erreur bloquante React #300 sur la page Missions (constatée à 22 h 19)

**Cause exacte :** dans `src/modules/equipe/EspaceEquipe.tsx`, un `useMemo` était placé **après** le retour anticipé `if (edit) return <Editeur…/>`. À l'ouverture d'une mission (« ＋ Mission » ou appui sur une carte), le nombre de Hooks diminuait, ce qui déclenchait l'erreur #300.
- Reproduite sur la version de production compilée : écran « Une erreur est survenue — Minified React error #300 ».

**Correction :** le Hook est placé avant le retour anticipé. L'erreur n'est pas masquée : c'est la cause qui est supprimée.

**Vérification de tout le code :** une analyse syntaxique de l'ordre des Hooks sur les 157 composants de production (217 sur la branche) trouve **0** autre cas. Elle devient un test permanent : `tests/unit/t_ordre_hooks.js`.

**Tests :** `tests/iphone/t_missions_hooks.js` donne **13/13** pour la fondatrice et l'assistante :
- ouverture et fermeture d'une mission, trois fois de suite ;
- « ＋ Mission » ;
- les 4 onglets ;
- chargement lent ;
- session expirée ;
- coupure réseau.

### 2. « Où mettre mes fichiers et documents ? » affichait les factures en brouillon

**Cause :** le moteur interne ne connaissait que des consultations. Le mot « documents » déclenchait donc la liste des brouillons.

**Correction :**
- un **registre des fonctionnalités et de leurs chemins** (`src/lib/registreFonctionnalites.ts`) ;
- une intention « orientation », examinée **avant** les consultations ;
- des **boutons** qui ouvrent directement la rubrique, uniquement si elle existe dans l'application installée.

**Ce que le moteur distingue maintenant :**

| Question | Réponse |
|---|---|
| Où déposer un document | Dépôts par pôle |
| Où retrouver un document | Bellaïa Documents |
| Quels documents sont en brouillon | Consultation (inchangée) |
| Importer mes recettes | Bella'Food |
| Importer mes fiches pédagogiques | Atelier pédagogique, en préversion (Mo Ti-Péyi en production) |
| Ajouter une idée | Boîte à idées, en préversion |
| Créer une mission | Équipe › ＋ Mission |

L'Import Studio est annoncé honnêtement « en préparation », **sans bouton**.

**Tests :**
- unitaires **61/61** ;
- simulateur `t_orientation_interne.js` **9/9**, dont « le bouton Créer une mission ouvre Missions » et « aucun appel à l'IA ».

### 3. L'aperçu assistante affichait le prénom de la fondatrice

**Cause :** en production, l'aperçu titrait « Mes missions — » suivi du prénom de la personne **connectée**, c'est-à-dire vous.

**Correction :**
- le titre porte le nom de la personne **choisie** ;
- un **seul** bouton de retour, dans le bandeau fixe, de 44 pt ;
- le bouton flottant redondant, qui masquait le contenu, est supprimé.

**Tests :** 4/4 sur la version compilée.

**Hors de ce correctif :** le nouveau portail d'aperçu, qui reprend les permissions réelles de la personne choisie. Il est sur la branche et fera partie d'un lot suivant, car il s'appuie sur un écran qui n'existe pas encore en production.

## Non-régression sur la version compilée en mode production

| Test | Résultat |
|---|---|
| Partage des documents | 21/21 |
| BSH Edit | 10/10 |
| Sans IA | 8/8 |
| Unitaires (PWA 52, garde IA 22, partage 57, moteur 61, erreurs 36, paiements 21) | **249/249** |
| TypeScript | 1 418 erreurs, **identique** à la production : 0 ajoutée |

## Retour arrière

« Promote to Production » du déploiement actuel `dpl_DZc2AqfwFe1zbJH789HcMC9mVhtA` (2b4ee8c). Immédiat, sans donnée en jeu.

## Recette sur iPhone après déploiement

1. **Missions.** Organisation → Équipe → « ＋ Mission » : le formulaire s'ouvre sans erreur. Fermer, puis rouvrir.
2. **Orientation.** Studio → IA → « Où mettre mes fichiers et documents ? » : la liste des dépôts s'affiche, avec les boutons « Ouvrir ».
3. **Aperçu.** « Assistante » (aperçu) : le titre porte le nom de l'assistante, et il n'y a qu'un seul bouton « ← Retour fondatrice ».
4. **WhatsApp.** Envoyer le PDF à vous-même, puis vérifier qu'il est **reçu** et qu'il s'ouvre dans la conversation.
