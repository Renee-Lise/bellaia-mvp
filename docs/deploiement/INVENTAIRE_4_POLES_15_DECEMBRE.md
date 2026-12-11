# Inventaire des quatre pôles prioritaires : échéance du 15/12/2026 (état au 11/12)

**Statuts**, du moins au plus avancé : Non commencé · En développement · Développé · Testé (unitaires, base jetable, simulateur ou bellaia-test) · En préversion · Déployé · Accessible · Opérationnel (utilisé avec des données réelles) · Validé sur appareil réel.

**Aucune fonctionnalité n'est encore « Validé sur appareil réel ».** La recette iPhone de la fondatrice est à faire : voir `MISE_EN_PRODUCTION_A2_0_1_2_2026-12-11.md`, dernière section. « À vérifier » signifie que l'état n'a pas été mesuré récemment ; aucun statut n'est attribué par défaut.

## Bella'Secret Home (BSH)

| Fonctionnalité | Statut | Preuve ou blocage |
|---|---|---|
| BSH Edit (17 rubriques, ouvrage « Entre deux hommes et un secret ») | **Déployé, accessible** (fondatrice) | 0129 en production le 10/12 ; test production 10/10 |
| Secret Games | **Opérationnel** | 8 jeux, 93 cartes, tirages en base (02/12) |
| Commandes et stock BSH | **Opérationnel** | écrans de production ; 30 produits masqués de façon réversible (GO) |
| Secret Agenda (programmation, réglages) | Opérationnel (partie existante) ; continuité et studio : **Testé** | 0141 testée (44/44), non appliquée |
| Espace hôte, documents des hôtes | **Testé** | 0132 appliquée sur bellaia-test le 11/12 (sous-lot A2-4) |
| Private Club, nominations | **Testé** | 0144 testée (117/117), non appliquée |
| Secret World | **En développement** (phase 1 : maquette) | fondatrice joueuse, collections, instances à faire ; multijoueur **non opérationnel** |
| Moovii | **En développement** (conception graphique) | — |
| Boutique numérique | **Testé**, fermé | 0148 non appliquée ; routes fermées |
| Arbitrages éditoriaux 18+ | **Testé** | 0152 sur bellaia-test (A2-3) ; studio seul, jamais la jeunesse |

## Bella'Odyssée

| Fonctionnalité | Statut | Preuve ou blocage |
|---|---|---|
| Module Odyssée (production historique) | **Déployé** ; fonctionnement **à vérifier** | non vérifié depuis le 25/11 |
| Jeu « L'Odyssée guyanaise » V7 | **Déployé, accessible** (fondatrice) | A2-1 le 11/12 ; empreinte vérifiée en base |
| Contrôle parental | **Testé** (simulateur) | `t_odyssee_parental` |
| Réservations et encaissements Odyssée | **À vérifier** | aucune mesure récente |

## Bella'Food

| Fonctionnalité | Statut | Preuve ou blocage |
|---|---|---|
| Catalogue, recettes, commandes | **Opérationnel** | 306 recettes et des commandes en base (02/12) |
| Import de recettes (photo, PDF, Word, ZIP) | **Opérationnel** | en production |
| Allergènes (0125, 0126) | **Opérationnel** | migrations en production |
| Offre du jour et pilotage | **Testé** | 0143 testée (8/8), non appliquée |
| Inventaire physique, correction des stocks | **Déployé** | GO du lot inventaire |
| Fidélité (Loyalty) | **Testé** | 0161 sur bellaia-test (A2-5) ; recette à faire ; non certifiée |
| Encaissement SumUp par entreprise | **Testé**, fermé | 0149 non appliquée ; application OAuth à enregistrer ; aucun encaissement réel |
| Caisse (POS), encaissement en espèces | **En développement** | interface à finaliser (priorité suivante) |

## Bella'Studio Éditions

| Fonctionnalité | Statut | Preuve ou blocage |
|---|---|---|
| Éditions et histoires (35 tomes, 47 scènes) | **Opérationnel** | données en base (02/12) |
| Bellaïa Library (35 ouvrages) | **Déployé, accessible** (fondatrice) | A2-0 le 11/12 |
| Atelier pédagogique (écran, bibliothèque, missions) | **Déployé, accessible** | A2-0 ; boîte à idées indisponible jusqu'à 0159 (A2-3), absence signalée à l'écran |
| Voice Studio | **Déployé** (écran, dictée sur l'appareil) | enregistrement serveur jusqu'à 0158 (A2-3) |
| Versions des scènes Ti-Colibri | **Testé** | 0130 sur bellaia-test (A2-3) |
| Mo Ti-Péyi (atelier GS, cartes) | **Déployé** partiellement | lot pilote de 20 fiches à faire ; licence de la police cursive |
| Ti-Code Guyane V3 | **Déployé, accessible** (fondatrice) | A2-1 |
| Ti-Code Péyi | **Testé** (simulateur `t_ticode`) | état de déploiement à vérifier |
| Livre de coloriage | **En développement** | page pilote faite ; 19 pages après validation |
| Ti-Colibri, Le P'tit Lion | **Opérationnel** (tomes en base) ; production à poursuivre | — |

## Fonctions communes (aux quatre pôles)

| Fonction | Statut |
|---|---|
| Documents commerciaux et administratifs | **Opérationnel** : 17 documents. Signature, verrou et partage **déployés** (A2-2) ; 25 modèles « à compléter » |
| CRM | **Déployé** (écran CRM fondatrice) ; utilisation réelle à vérifier |
| Stocks, commandes | **Opérationnel** (Food, BSH) |
| Réservations, disponibilités | **Testé** (0131, A2-4) |
| Encaissements | **Non opérationnel** : aucun encaissement réel ; caisse et espèces en développement |
| Fidélisation | **Testé** (A2-5) |
| Centre des actions | **Opérationnel** (version simple) ; version complète **Testé** (0150, A2-4) |
| Brief quotidien | **Développé** (sur demande, à la voix) ; envoi automatique **en développement** |
| Collaborateurs, permissions | **Opérationnel** (partiel) |
| Statistiques | **À vérifier** |
| Import Studio | **Déployé, accessible** (fondatrice) ; OCR, transcription et analyse de contenu **en développement** : l'enregistrement d'un fichier n'est pas une analyse |
| Automatisations (sauvegardes, alertes, Guardian) | **Opérationnel** (sauvegardes et alertes) ; Guardian **déployé**, lecture en direct après G2 |
