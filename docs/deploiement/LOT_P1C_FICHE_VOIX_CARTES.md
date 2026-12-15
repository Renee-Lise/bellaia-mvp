# Lot P1-C : fiche cliente, voix intermodule, brief, anciennes anomalies, cartes Mo Ti-Péyi (code seul)

- **GO** : fondatrice, 15/12/2026, « GO PRODUCTION — Code uniquement ».
- **Base** : `main` 07beacf. Le déploiement servi avant ce lot est `dpl_CELayD7vvEKMto3wqWfs7gZ8D9kQ` ; c'est le candidat au retour arrière.
- **Migrations** : aucune. **Dépendances** : aucune nouvelle (pdf-lib déjà présent). **Dépense** : aucune.

## Commits (cherry-pick -x depuis `claude/session-sdcuy0`)
| Branche | Contenu |
|---|---|
| 80443f0 | Les trois anciennes anomalies : conflit d'intention entre Guardian et le Centre des actions, test du centre des missions, preuve du partage d'erreurs. |
| 8f049a0 | Fiche 360° : actions en attente, message préparé, rendez-vous, bouton « Créer une commande » (bon de commande en brouillon), fidélité affichée honnêtement. |
| 636c915 | Commandes vocales intermodules. |
| 501a406 | Brief : relances des factures émises non soldées. |
| 535c31b | Cartes Mo Ti-Péyi, série 1, dans l'onglet du jeu (aperçu réservé à la fondatrice). |
| 0387c5e | Confirmation explicite avant toute création effective de rendez-vous. |

## Garanties
- **Messages** : aucun n'est envoyé automatiquement. WhatsApp et Mail s'ouvrent avec le texte ; l'envoi reste un geste de la fondatrice.
- **Rendez-vous** : la fenêtre de confirmation s'affiche avant l'écriture ; un refus n'enregistre rien.
- **Commande** : un bon de commande en brouillon s'ouvre dans Documents & factures ; il n'est enregistré que par la fondatrice.
- **Jeu de cartes** : onglet existant, réservé à la fondatrice. Absent du compte Famille (test 16).

## Tests du paquet
- TypeScript : 0 erreur. 18 suites unitaires vertes, dont fiche 360° 23/23, actions 16/16, voix-fiche 26/26, brief 33/33 et 24/24, cartes 14/14, intentions 46/46, Guardian 53/53, voix 113/113.
- Simulateur iPhone 13 : t_crm_360 27/27, t_voix_fiche 14/14, t_jeu_cartes 19/19, t_documents_clients 17/17, t_factures_import 21/21, t_signature 23/23, t_voix 21/21.

## Retour arrière
Promouvoir de nouveau `dpl_CELayD7vvEKMto3wqWfs7gZ8D9kQ`. Ce lot ne touche aucune garde de sécurité : revenir en arrière ne réintroduit aucune faille.
