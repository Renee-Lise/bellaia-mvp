# Registre central de production Bellaïa : état au 30/11/2026

**Légende des statuts :**
- Présent : existe et fonctionne dans le code ;
- Incomplet : existe, avec des manques ;
- Absent : n'existe pas ;
- En développement ;
- Bloqué : la cause est indiquée ;
- Testé : simulateur ou base isolée ; le type de test est précisé ;
- Déployé : en production, version **0b3c20a** du 25/11 ;
- Validé sur appareil réel.

**Règle :** un bouton, une maquette ou un écran de démonstration ne fait pas un module terminé. Rien n'est indiqué « validé sur appareil réel » sans test fait par la fondatrice sur son appareil.

**Production :** aucune migration depuis 0128. Les migrations 0129 à 0149 et 0134a sont préparées, non appliquées. Condition préalable : une sauvegarde complète **restaurée** avec le verdict « COMPLET ».

## P0 : sécurité, sauvegardes, restauration, permissions, infrastructure

| Élément | Statut | Détail et action nécessaire |
|---|---|---|
| Sauvegarde complète et restauration vérifiée | **Bloqué** | Fondatrice : créer le dépôt privé `bellaia-sauvegardes` et ses 4 secrets (procédure `docs/deploiement/sauvegarde-iphone/PROCEDURE_IPHONE.md`) |
| 0134a, correctif d'urgence des inscriptions | Testé (réplique) · **décision de la fondatrice** | Fiche présentée séparément ; fichiers dans le Drive privé |
| Chaîne des migrations 0129 → 0149 | Testé (réplique de la structure de production, 20 migrations, retours arrière comparés) | Application après sauvegarde restaurée et accord, migration par migration |
| Paiements par entreprise (SumUp de Vil'Dor indépendant) | En développement · Testé (règles 61/61, service 56/56, base 40/40, simulateurs iPhone et Android 44/44) | Fondatrice : enregistrer l'application OAuth chez SumUp, demander la portée `payments`, saisir les variables dans Vercel. Voir `docs/paiements/SUMUP_PAR_ENTREPRISE.md` |
| Robustesse réseau de l'application | Corrigé (non déployé) | Une coupure réseau sur un chargement de fond n'affiche plus l'écran « Erreur capturée » |
| Elsa : accès et fonctions par pôle (0147) | Testé (réplique) · Non déployé | Après sauvegarde. Ne pas modifier son compte ni son mot de passe |
| Clés Stripe de test (boutique) | **Bloqué** | Fondatrice : clés de test dans Vercel (Preview) |

## P1 : interfaces, ergonomie, navigation

| Élément | Statut | Détail |
|---|---|---|
| Vil'Dor Pâtisse, refonte de l'accueil en espace professionnel | **Incomplet** | 8 onglets existants, dont « Paramètres · Moyens de paiement », ajouté le 30/11. Cartes interactives, atelier, recettes, stocks, achats, planning, statistiques : à construire. Suivi des autorisations à déplacer dans un espace dédié |
| Chevauchement du titre et de « Mes espaces » (Android réel) | **Incomplet** | Correction des en-têtes iPhone faite le 25/11 ; la cause Android réelle n'est pas reproduite sur simulateur. Capture de l'appareil utile |
| Espace fondatrice, centre de commandement | Absent (nouvelle version) | Tableau de bord personnalisable, recherche globale, briefing : à concevoir |
| Menus déroulants communs à tous les pôles | Absent | Composant commun à créer (Design System `src/design/`) |
| Design System (thème clair, icônes, jetons) | Présent (partiel) | `src/design/tokens.ts`, `Icone.tsx`, `base.tsx` |

## P2 : production éditoriale, graphique, commerciale et culinaire

| Élément | Statut | Détail |
|---|---|---|
| Writing Studio (atelier d'écriture centralisé) | **Absent** | Aucun module dédié dans le code. Existent : Éditions (`editions/`), Histoires (`histoires/`), générateur éditorial (`editorial/`), Secret Stories |
| Secret Stories : 9 rubriques de « Votre atelier » | Incomplet · Testé (simulateur 12/12) | Navigation câblée ; « Sagas et collections » et « Couvertures » n'ont pas d'espace dédié ; enregistrement en base après 0129 |
| Série *Entre deux hommes et un secret* | En développement (privé) | Structure vérifiée : 11 + 11 épisodes présents ; 6 incohérences signalées (Drive privé) ; décision de la fondatrice attendue |
| Livre de coloriage (20 pages) | En développement | Dossier de production ; couverture candidate générée par Canva ; page intérieure pilote à produire ; validation du style attendue |
| Sélection des moteurs de création | Présent · Testé (10/10) | `src/modules/creation/moteurs.ts` ; aucun achat |
| Bella'Events : référentiel de 58 événements | Présent · Testé (17/17) | Liens avec devis, planning, budget, fournisseurs : incomplets |
| Boutique numérique | Testé (simulateur 26/26, base 24/24) · Non déployé | Bloqué par les clés Stripe de test et par 0148 |
| Recettes : consolidation (familles, fiches complètes) | **Incomplet** | Fiches existantes en base. Consolidation, coûts et marges à faire ; dolcedita.fr refuse la lecture automatique (403) : reprendre les recettes depuis vos captures ou sur autorisation |
| Mo Ti-Péyi : lot pilote GS (20 fiches) | En développement | Police cursive sous licence à confirmer |

## Mise à jour du 30/11 (second lot)
| Élément | Statut | Détail |
|---|---|---|
| 0134a : sauvegarde ciblée et tests | Testé (réplique) · **décision de la fondatrice** | Sauvegarde du 30/11 identique à celle du 25/11. Faille confirmée puis fermée sur la réplique, avec restauration et réapplication. Aucun compte n'a obtenu de privilège anormal (Drive privé) |
| Compteur de 60 actions | Analysé · Corrigé (non déployé) | 60 = 60 actions réelles « à faire ». Badge et écran résistent désormais aux coupures réseau. Vues du centre de missions ajoutées (`docs/actions/RAPPROCHEMENT_COMPTEUR_60.md`) |
| Protection contre les mots de passe compromis | **Inactive en production** | Alerte Supabase toujours présente le 30/11, alors qu'une action la marque « faite ». À activer par la fondatrice (réglages d'authentification Supabase) |
| Bellaïa Documents | Présent · Testé (31/31, simulateurs 28/28) · Non déployé | 15 modèles ; `Bellaia_documents_lot1.zip` introuvable (`docs/documents/BELLAIA_DOCUMENTS.md`) |
| Bellaïa Library | Présent · Testé (23/23, simulateurs 30/30) · Non déployé | 35 ouvrages réels (5 collections), lecture, favoris, étagères, reprise, filtres, tableau de bord |
| Arbitrages éditoriaux de la série 18+ | **Bloqué** | Le texte privé ne peut pas être placé dans le code public. Il faut une table privée réservée aux majeurs (migration à préparer). Les 6 incohérences sont décrites dans le Drive privé |

## P3 : intelligence artificielle et Bellaïa Core

| Élément | Statut | Détail |
|---|---|---|
| Bellaïa Core (intelligence centrale) | Incomplet | Module `core/` présent ; briefing quotidien, centre de pilotage : à concevoir |
| Assistant d'écriture IA (accepter, modifier ou refuser) | Absent | Dépend de Writing Studio |

## Interventions de la fondatrice

1. Créer le dépôt `bellaia-sauvegardes` et ses 4 secrets, puis lancer la sauvegarde et la restauration de vérification.
2. Décider de 0134a (fiche séparée).
3. SumUp :
   - enregistrer l'application OAuth ;
   - demander la portée `payments` ;
   - saisir les variables dans Vercel (Preview) ;
   - Elsa connecte d'abord un compte de test.
4. Valider le style du livre de coloriage (couverture candidate) avant les 19 autres pages.
5. Série : trancher les 6 incohérences de structure (Drive privé).
6. Clés Stripe de test dans Vercel (Preview).
7. Photographies Nathan et textes BSH : toujours non reçus.
