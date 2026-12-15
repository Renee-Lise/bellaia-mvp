# 5. Décisions, risques, anomalies

## Registre des décisions

| Date | Décision | Source |
|---|---|---|
| 15/12/2026 | Bellaïa One se construit **sur l'existant**, sans reconstruction intégrale | Fondatrice |
| 15/12/2026 | Les modes Essentiel, Professionnel et Expert sont des **préférences d'affichage**, jamais des rôles de sécurité | Fondatrice |
| 15/12/2026 | Aperçu fonctionnel privé avant toute mise en production ; aucun déploiement sans validation | Fondatrice |
| 15/12/2026 | Aucune suppression d'écran ; les doublons sont listés et arbitrés plus tard | Fondatrice (pas de retrait sans justification ni autorisation) |
| 15/12/2026 | La demande écrite est présentée comme un **moteur de règles** (pas d'IA générative) | Règle « ne pas présenter un moteur de règles comme une intelligence générative » |
| 15/12/2026 | Ouvrir un écran depuis l'aperçu = mémoriser l'écran puis revenir à l'application (mécanisme de reprise existant) | Claude, réversible |

## Risques

| Risque | Gravité | Parade |
|---|---|---|
| Un mode « Expert » pris pour un droit | Élevée | Écrans filtrés par `pagesJoignables()` ; droits contrôlés par la base ; mention visible ; tests 07 et 08 |
| Deux accueils coexistent : confusion | Moyenne | Badge « Aperçu privé · non déployé » ; en phase 2, accueil One proposé seulement en option |
| Un écran disparaît d'un mode et paraît supprimé | Moyenne | Chaque écran reste joignable en Expert et par la recherche ; test 03 |
| La demande écrite comprend mal | Moyenne | Elle propose seulement d'ouvrir ; rien n'est exécuté ; une demande inconnue renvoie « Rien n'a été exécuté » |
| Erreur réseau affichée comme « 0 » | Élevée | Dernière donnée connue, datée, sinon « Données indisponibles » ; testé hors ligne |
| Données personnelles conservées sur l'appareil | Faible | Seul le résumé chiffré du briefing est gardé localement : pas de nom ni de contenu |
| Taille de la page | Faible | 45,5 kB (163 kB au premier chargement), à cause de `comprendre()` : acceptable pour un aperçu, à surveiller en phase 2 |
| Le micro masque une carte pendant le défilement | Faible | Effet passager pendant le défilement ; en bas de page rien n'est masqué (vérifié) |

## Anomalies relevées pendant l'audit

1. `food_equipe` et `mtp` existent dans l'application mais ne sont joignables depuis aucun menu : usage à vérifier.
2. Notifications présentes dans 3 hubs.
3. Cinq paires d'écrans qui se recouvrent (voir 01).
4. Pendant le développement : le briefing hors ligne n'était pas reconnu. Le contrôle reposait sur le nombre de sections au lieu des lectures ; c'est corrigé et testé.
5. Pendant le développement : sur Pixel 7, le champ de saisie recouvrait le bouton d'envoi. La largeur minimale manquait ; c'est corrigé et testé.
