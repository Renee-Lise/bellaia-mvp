# Bellaïa Core : moteur vocal commun (03/12/2026)

Objectif : une seule brique vocale, réutilisée par tous les pôles. Les pôles visés sont Voice Studio (Éditions), la dictée de recettes (Food), l’agenda (BSH) et l’assistant (Core). Sans dépense et sans écoute cachée.

## Couches (de la plus générique à la plus spécifique)

| Couche | Fichier | Rôle | Réutilisable |
|---|---|---|---|
| Capacités et moteurs | `src/modules/voix/moteurs.ts` | Détecter ce que l’appareil sait faire ; registre des moteurs (navigateur, clavier, enregistrement, Whisper local, payants désactivés) ; choix sans dépense | Oui, tel quel |
| **Moteur vocal** | `src/lib/voix/moteurVocal.ts` | Ouvrir et fermer la reconnaissance ; remonter les résultats provisoires et définitifs, les erreurs et la fin d’écoute. Aucune politique | **Oui, tel quel** (nouveau, branché sur le Voice Studio) |
| Session | `src/modules/voix/session.ts` | Machine d’états. Pause sur appel, arrière-plan ou coupure ; relances limitées au silence ; sauvegarde sur l’appareil ; reprise | Oui ; chaque pôle choisit sa clé de sauvegarde |
| Grammaire de commandes | `src/modules/voix/commandes.ts` | Dictée et commande séparées ; liste fermée ; confirmation des actions sensibles | À décliner par pôle (une grammaire par pôle, même interpréteur) |
| Couches de texte | `src/modules/voix/couches.ts` | Original jamais remplacé ; corrections en couches ; annulation par pile | Oui, pour tout texte dicté |
| Lexique | `src/modules/voix/lexique.ts` | Noms propres et termes guyanais ; créole « à vérifier » | Oui, avec un lexique par pôle |

## Règles communes (valables pour tout pôle)

1. Le micro s’ouvre **uniquement** sur un geste, avec un indicateur visible permanent.
2. Toute interruption met en pause et sauvegarde ; rien ne redémarre en arrière-plan.
3. Avant le premier usage, la personne est informée du prestataire de reconnaissance (Apple ou Google selon le navigateur).
4. Aucune commande n’agit pendant la dictée ; les actions sensibles demandent une confirmation.
5. Aucun moteur payant n’est utilisé sans autorisation explicite (`choisirMoteur`).
6. Une erreur réseau n’est jamais présentée comme « 0 » : on affiche les dernières données connues, datées.

## Prochaines intégrations proposées (sans dépense)

| Pôle | Usage | Prérequis |
|---|---|---|
| Bella’Food | Dicter une recette (ingrédients, étapes), relue avant enregistrement | Grammaire « recette » ; aucun enregistrement automatique en base |
| BSH Secret Agenda | Dicter une note de séance ou un rappel | Grammaire « agenda » ; séparation adulte respectée |
| Bellaïa Core | Commandes de navigation (« ouvre mes missions », « lis mes actions requises ») | Grammaire « navigation » ; lecture des actions requises par la synthèse vocale |

Tests : `tests/unit/t_voix.js` (88/88, dont 7 contrôles du moteur commun) ; `tests/iphone/t_voice_studio.js` (103/103 sur simulateurs).
