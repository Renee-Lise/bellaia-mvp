# Feuille de route unique jusqu'à la mise en service complète (état au 16/12/2026)

## Les sources

- **Source unique de l'état** : `src/modules/pilotage/registreFinalisation.ts`. Elle est affichée dans Pilotage → Bellaïa → Finalisation et mise en service, et l'inventaire détaillé en est généré (`INVENTAIRE_FINALISATION.md`).
- Ce document ne fixe que **l'ordre**, les **critères d'acceptation** et les **estimations**.

**Gel du périmètre** (consigne du 16/12) :
- aucun nouveau grand module ;
- on termine, corrige, teste et intègre l'existant ;
- tout passe par des lots ;
- aucune migration sans GO spécifique, aucune dépense, aucune activation de maintenance.

## Bases des estimations (mesures réelles, pas des intuitions)

| Opération | Durée mesurée | Source |
|---|---|---|
| Sauvegarde complète vérifiée | 4 à 7 min | exécutions des 15 et 16/12 |
| Répétition d'une migration sur copie de production | environ 1 min | exécutions 49695121519 et 49773007611 |
| Cycle d'une migration : sauvegarde avant, application, contrôles, sauvegarde après | **35 à 45 min** | 0176 + 0177 : de 01 h 42 à 02 h 57 le 16/12 |
| Lot de code avec build, tests et vérification de la version servie | **1 à 2 h** | lots L1–L4, P1-A, D1, B1 |
| Recette iPhone physique par la fondatrice | **15 à 30 min par parcours** (estimation fondée sur la recette du 08/12, 9 points) | registre de production |

**Ce qui ne dépend pas de Claude** : les GO, la recette iPhone, l'enregistrement de l'application SumUp, la réponse fiscale sur la caisse et la livraison des images ChatGPT. Les délais ci-dessous comptent **le travail**, pas l'attente des décisions.

## V1 : mise en service commerciale (4 pôles prioritaires)

Ordre et critères d'acceptation :

| # | Lot | Critères d'acceptation (tous mesurables) | Estimation de travail |
|---|---|---|---|
| 1 | **P1** Tableau de finalisation | Écran servi en production ; unitaires 29/29 ; simulateurs 19/19 ; décisions lues dans le centre des actions ; erreur réseau affichée et datée, jamais « 0 » | 1 h (lot de code) |
| 2 | **M2** Verrou de maintenance (0178) | Appliquée avec sauvegardes COMPLET avant et après ; `0178_controles.sql` vert ; interrupteur à faux ; empreintes des rôles identiques ; 0 erreur pendant 20 min | 45 min, puis 1 h pour le bouton du panneau (lot de code) |
| 3 | **S1** Sécurité restante (0142, 0133, 0138, 0156) | Une migration à la fois, avec répétition sur copie (application 2/2, retour identique) ; tests Red Team de la messagerie verts ; aucun droit modifié pour Elsa | 4 × 40 min |
| 4 | **C1** Commerce : 0140, 0149, 0131, 0143, 0139 | Parcours **inscription → commande ou réservation → confirmation serveur** réussi sur **bellaia-test** pour BSH, Odyssée et Food, paiement de test sur données isolées ; aucun encaissement réel | 5 × 40 min + 1 session de parcours de bout en bout |
| 5 | **E1** Cahier GS-CP (0172 + code) | Images en cadres de 35 à 45 mm à 300 dpi (`cadreGSCP` : `tient` = vrai sur les 117 fiches) ; corrigés invisibles pour un enfant (tests de fuite) ; 117 fiches publiées en brouillon seulement | 1 session de mise en page + 45 min de migration + 1 h de lot |
| 6 | **Éditions : Library, Atelier, Illustrations** | Registre d'illustrations initialisé (26 fiches) ; premières images importées avec origine, consigne, date et conditions ; parcours « commande d'un livre » réussi sur bellaia-test | 1 session |
| 7 | **O1** Bellaïa One phase 2 | Aperçu validé par la fondatrice ; accueil intelligent servi ; recherche universelle sur toutes les pages des hubs ; navigation ≤ 4 raccourcis en mode Essentiel | 1 à 2 sessions |
| 8 | **Recette iPhone V1** | Pour chaque projet V1 : étape « Validé sur iPhone physique » consignée par la fondatrice | 15 à 30 min par parcours (fondatrice) |
| 9 | **Ouverture commerciale** | Étape « Prêt à commercialiser » : parcours payant confirmé de bout en bout, mentions légales vérifiées, accord écrit de la fondatrice, par pôle | décision |

**Fonctions non terminées** : elles restent masquées, ou affichent un message d'indisponibilité via le panneau Disponibilité et maintenance (fermeture par fonctionnalité). Elles ne sont jamais présentées comme disponibles.

## V2 : productions et pôles

L'ordre suit la dépendance aux lots V1.

| Lot | Contenu | Critère d'acceptation |
|---|---|---|
| E2 | Mo Ti-Péyi série 3 ; intégration des 960 Mo de cartes | Cartes servies depuis le stockage privé, PDF à 300 dpi, licence de la police cursive vérifiée |
| E3 | Texte créole (0130), Voice Studio serveur (0158) | Sessions vocales enregistrées et isolées (contenu adulte jamais visible de la jeunesse) |
| B3 | Secret Agenda, Private Club, hôtes, arbitrages (0141, 0144, 0132, 0152) | Tests 44/44 et 117/117 rejoués sur copie ; contenus 18+ jamais visibles des mineurs |
| Q1 → V1 | Équipe et missions (0135 à 0150), puis Vil'Dor (0151, 0153) | Ordre du plan consolidé ; Vil'Dor isolé de Bella'Studio ; aucun droit global pour Elsa |
| C2 | Boutique numérique, caisse, fidélité | Caisse seulement après la réponse fiscale |
| Productions | Ti-Colibri, P'tit Lion, coloriage (19 pages), Ti-Code, L'Odyssée guyanaise, Secret Games, BSH World, Moovii, Print Studio V3 Luxe | Chaque ouvrage ou jeu passe les 6 étapes du registre ; BSH World et Moovii restent gelés tant que la V1 n'est pas ouverte |

## V3 : intelligence centrale

Voice, Intelligence, Memory, Vision/OCR, Autopilot, Executive, Learning, Creative, Research et automatisations entre modules.

- **Ce qui existe déjà** : Voice (déployé), Memory (0162 appliquée), Autopilot (brief, 0167).
- **Le reste n'est pas commencé.** Rien ne démarre avant l'ouverture de la V1.
- **Critère d'acceptation** : une seule intelligence, une seule expérience. Aucune automatisation n'envoie, ne publie, ne paie ni ne modifie un rôle sans confirmation de la fondatrice. Aucune dépense d'IA sans accord.
