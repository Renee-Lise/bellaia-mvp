# Rapprochement du compteur « 60 actions »

Relevé en production le 30/11/2026, en lecture seule. **Aucune action n'a été supprimée ni modifiée.** Le détail ligne par ligne se consulte dans l'écran « Actions requises » (vues par catégorie).

## Origine exacte du chiffre
| Contrôle | Constat |
|---|---|
| Requête du badge | `bellaia_actions` (règle unique `src/lib/actionsRequises.ts`, corrigée le 23/11) : compte les actions au statut `a_faire`, hors ligne technique |
| Contenu de la table | 76 lignes : **60 à faire**, 3 en cours (dont la ligne technique du registre), 13 faites |
| Le compteur est-il juste ? | **Oui.** 60 = exactement les 60 lignes « à faire ». Il n'y a ni plafond, ni cache, ni erreur de synchronisation à l'origine du chiffre |
| Pourquoi il ne bouge pas | **Aucune action créée depuis le 23/11 et aucune clôture depuis le 20/11.** Les travaux réalisés depuis n'ont pas mis à jour les statuts |
| Doublons | 1 seul : « Activer la protection contre les mots de passe compromis » existe en double (une copie « faite » le 20/11, une copie « à faire ») |
| Contradiction | L'alerte de sécurité Supabase signale **toujours**, le 30/11, que cette protection est désactivée. La copie marquée « faite » est donc inexacte et la copie « à faire » est juste |
| Terminées ou archivées comptées | Aucune. Les statuts `fait`, `annule`, `abandonne` et `sans_objet` sont exclus. Le statut « archivé » n'existe pas dans la table |
| Récurrentes | Pas de colonne de récurrence dans la table : aucune |
| Attribuées à d'autres personnes | Pas de colonne d'attribution : toutes les actions concernent la fondatrice |
| Permissions | Une seule règle d'accès : la fondatrice uniquement. C'est cohérent |
| Échues | 1, échéance au 21/11 |
| Blocages et dépendances | 39 actions indiquent ce qu'elles bloquent ; 9 dépendent d'une autre action |

## Actions qui semblent obsolètes (preuves), à confirmer par la fondatrice
- **« Valider la migration P1 (pôles de mission évolutifs) »** : la colonne créée par cette migration (0116) est présente en production. La migration est donc appliquée.
- **« Anciens fichiers non chargés (402 erreurs TypeScript) »** et **« Valider le plan de correction TypeScript (5 lots) »** : la vérification TypeScript du projet donne aujourd'hui 0 erreur.

Je ne les ai pas clôturées moi-même : ce sont des décisions inscrites à votre nom. Un clic « Fait » dans l'écran les retire du compteur.

## Corrections apportées (sans migration)
- **Badge** : une erreur réseau n'affiche plus jamais « 0 ». La dernière valeur connue est conservée et marquée « (non synchronisé) ».
- **Écran Actions requises** : en cas de coupure, les dernières données connues s'affichent, datées, avec un avertissement. L'écran est actualisé au retour du réseau.
- **Centre de missions** : vues distinctes avec compteurs : Mes actions, Mes validations, Documents attendus, Travaux en cours, Bloquées, Échues, Terminées. Le badge principal reste le total « à faire » qui vous concerne.
- **Tests** :
  - `tests/unit/t_centre_missions.js` : 14/14 ;
  - `tests/unit/t_actions_requises.js` : 8/8 ;
  - simulateur iPhone `tests/iphone/t_compteur_actions_prod.js` : 12/12 (coupure réseau et reconnexion comprises).

## Reste à faire (migration à préparer, non appliquée)
Ajouter dans `bellaia_actions` :
- l'attribution (personne concernée) ;
- l'origine (fondatrice, collaboratrice, Claude, Bellaïa Core) ;
- la récurrence ;
- l'archivage ;
- la vérification de clôture (qui, quand, preuve).

Cela permettra les vues « Missions déléguées », « Travaux de Claude », « Missions Bellaïa Core », « Tâches des collaborateurs », « Récurrentes » et « Archives » sur des données réelles, ainsi que le compteur distinct de l'ensemble des projets.
