# 1. Audit et cartographie de l'architecture actuelle (15/12/2026)

Les chiffres viennent d'un calcul sur le code, pas d'une estimation. Ils sont produits par `cartographie()` dans `src/modules/one/one.ts` et vérifiés par `t_bellaia_one.js`.

## 1.1 Structure de navigation en production (Bellaïa Signature)

```
Barre du bas (5)  : Accueil · Pôles · Bellaïa · Fichiers · Compte
Accueil (6 tuiles): Import Studio · Pilotage · Organisation · Création · Univers interactifs · Automatisations
Hubs (7)          : sig_pilotage · sig_organisation · sig_creation · sig_automatisations · sig_poles · sig_fichiers · sig_compte
Pôles (7)         : BSH · Odyssée · Éditions · Food · Events · Vil'Dor (indépendant) · Vilo'Assistance
Pages propres     : 18 (brief, voix, guardian, caisse, courrier fiscal, print studio, cahier GS-CP…)
```

| Mesure | Valeur |
|---|---|
| Liens de navigation (tuiles, hubs, pôles) | **73** |
| Écrans distincts derrière ces liens | **60** |
| Écrans présents à plusieurs endroits | **12** |
| Écrans du code non joignables depuis la navigation | **2** : `food_equipe`, `mtp` |
| Choix proposés sur l'accueil actuel | 6 tuiles + 5 onglets = **11** |
| Chargement des modules | À la demande, par `ModuleEquipe` (nom → import) |

## 1.2 Écrans répétés

| Écran | Fois | Emplacements |
|---|---|---|
| Notifications | 3 | Organisation, Automatisations, Compte |
| Import Studio | 2 | Accueil, Fichiers |
| Brief du jour | 2 | Pilotage, Automatisations |
| Core · Rapports | 2 | Pilotage, Automatisations |
| Accès & permissions | 2 | Organisation, Compte |
| Bellaïa Voice (réglages) | 2 | Organisation, Compte |
| Éditions, Atelier pédagogique, GS-CP, Mo Ti-Péyi | 2 chacun | Création, Pôle Éditions |
| Diagnostic | 2 | Automatisations, Compte |
| Bellaïa Library | 2 | Fichiers, Pôle Éditions |

Ces répétitions sont des **portes multiples vers un même écran**. Il ne s'agit pas de doublons de code. Bellaïa One les ramène à **une seule place par écran** dans les quatre entrées ; un test vérifie qu'aucun raccourci n'est en double.

## 1.3 Doublons fonctionnels probables (à arbitrer, rien n'est supprimé)

| Écran A | Écran B | Recouvrement | Proposition |
|---|---|---|---|
| `crm` Clientes | `crm_central` CRM central | Mêmes personnes, deux portes | Garder Clientes (fiche 360°) en Essentiel ; CRM central en Expert. Fusion éventuelle à décider. |
| `stocks` | `stock_central` | Stock par pôle et stock consolidé | Même principe |
| `documents` Fichiers | `documents_bib` Bellaïa Documents | Fichiers déposés et modèles et pièces | Un seul point « Documents » avec deux onglets (phase 3) |
| `library` | `biblio` | Bellaïa Library et Bibliothèque | Vérifier l'usage réel avant toute fusion |
| `calendrier` | `planning` | Agenda et planning d'équipe | Agenda en Essentiel ; planning en Professionnel |

## 1.4 Briques réutilisées (rien n'est recréé)

| Besoin Bellaïa One | Brique existante |
|---|---|
| Libellés, icônes, écrans | `signature/navigation.ts` (catalogue) et `IconeSignature` |
| Demande écrite | `assistant/intentions.ts` → `comprendre()` (moteur de règles de Bellaïa Voice) |
| Briefing | `autopilot/brief.ts` → `lireBrief`, `composerBrief`, `texteBrief` |
| Reprendre | `lib/versionApp.ts` → `ecranMemorise("f:fondatrice")` |
| Ouvrir un écran | `memoriserEcran` puis retour à l'application (même mécanisme que la reprise) |
| Accès à l'aperçu | `portails/GardeApercu` (fondatrice vérifiée par `mes_acces`, désactivé en production) |
| Voix | `/?ouvrir=voix` : ouvre Bellaïa Voice existante |
