# Rapprochement des migrations en attente — 30/11/2026 (soir)

## 1. Inventaire : 27 en attente (et non 28 — erreur de comptage corrigée)
| Ensemble | Nombre | Détail |
|---|---|---|
| Dépôt public, testées dans la chaîne complète | **25** | 0129 à 0141, 0143 à 0153, 0155 (fichiers = liste `ORDRE` de `chaine_complete/executer.sh`, identité vérifiée) |
| Drive privé (sécurité, non publiées) | 2 | 0134a (fiche d'exécution, test réplique 7/7) ; 0142 |
| Numéro non utilisé | — | 0154 (aucune migration nécessaire pour la synchronisation Library/Studio) |

**Présence en production (lecture seule, 30/11 soir)** : pour les 25, le marqueur caractéristique (fonction ou table créée) est **absent** ; 0134 : ancienne version de `handle_new_user` en place ; 0138 : ancienne politique `stripe_fondatrice` en place ; 0147 : colonne `bellaia_roles.pole` absente. **Aucune n'est appliquée.**

## 2. Dépendances déclarées / ordre de la chaîne (contrôle automatique)
Toutes respectées : 0141→0128 (production) ; 0146→0137 ; 0147→0145 ; 0149→0136, 0147, 0148 ; 0151→0136, 0149, 0150 ; 0152→0129 ; 0153→0136, 0149, 0151.
Corrections d'en-tête : 0145 « indépendante de 0144 » (fausse alerte de lecture) ; **0155** annonçait « après 0152 » alors qu'elle n'utilise aucun objet de 0152 : en-tête corrigé en « après 0147 (seule dépendance) », ordre de la chaîne inchangé et valide.

## 3. Écarts après tous les retours arrière : 131 lignes, toutes expliquées (conservations volontaires)
| Migration | Lignes | Objets conservés | Raison |
|---|---|---|---|
| 0148 boutique | 65 | tables `boutique_droits` et `boutique_telechargements` (colonnes, contraintes, droits, index, politiques, RLS), 8 colonnes de `catalogue_produits` | pièces comptables : jamais supprimées |
| 0141 BSH | 35 | colonnes et contraintes ajoutées à `bsh_missions`, `bsh_communications`, `bsh_agenda_reglages`, `bsh_musique`, `bsh_rewards_campagnes` | données saisies intactes |
| 0150 centre de missions | 20 | 13 colonnes, 5 contraintes, 2 index de `bellaia_actions` | voir `REVERSIBILITE_0150.md` (retour complet facultatif : 0 écart) |
| 0138 droits par permission | 6 | 3 politiques (`stripe_payment_intents`, `reservations_experiences`) | retour arrière conservé dans le Drive privé, hors chaîne publique |
| 0133 messagerie | 3 | colonnes `cree_par`/`type` et contrainte de `bellaia_conversations` | sans effet sur l'existant |
| 0147 fonctions par pôle | 2 | colonne et contrainte `bellaia_roles.pole` | données saisies intactes |
| **Total** | **131** | | |

## 4. Résultats de la chaîne (30/11 soir)
25 migrations appliquées deux fois (idempotence), retours arrière en ordre inverse sans erreur, réapplication complète sans erreur ; scénarios conformes (0140 et 0141 : une ligne hors test chacune, connue) ; 0153 (44/44) et 0155 (59/59) dans leurs scripts dédiés.
