# Sous-lots prêts à autoriser : A2-8 (panier BSH), A2-9 (moindre privilège), A2-10 (brief serveur)

Préparés le 12/12/2026 sur la branche `claude/session-sdcuy0`.

- **Rien de ce qui suit n'est en production.**
- Chaque sous-lot est indépendant et peut recevoir son propre GO.
- Les tests sont faits sur simulateur (Chromium iPhone 13) ou sur la base isolée bellaia-test : **pas sur un iPhone réel**.

## A2-8 : correction du panier BSH et parcours de commande (code seul, aucune migration)

**Anomalie corrigée.** Reproduite sur bellaia-test avec une cliente fictive.
- Le panier contenait 2 articles, mais l'écran n'en montrait **0 sur 2**.
- Cause : les fiches des articles étaient lues dans la table privée `stocks`, fermée aux clientes. Elles sont désormais lues dans le catalogue public : 2 sur 2.
- Les favoris souffraient du même défaut ; ils sont corrigés aussi.

**Parcours désormais complet.**
1. Consultation et ajout au panier.
2. Quantités : ajout, retrait, suppression.
3. Taille exigée quand l'article en propose plusieurs.
4. Statuts commerciaux :
   - Disponible ;
   - Épuisé : bloqué et exclu du total ;
   - Sur commande et Précommande : acceptés, avec une mention.
5. Total.
6. Code de réduction, vérifié par le serveur.
7. Mode de règlement : carte en ligne (SumUp), virement ou au retrait.
8. Validation par la route serveur `/api/bsh/commandes/create`.
9. Confirmation avec référence.
10. Paiement en ligne facultatif, au montant calculé par le serveur. Si SumUp est indisponible, un message clair le dit et la commande reste enregistrée.
11. Historique, avec l'étape « Demande reçue ».

**Sécurité de la route serveur.**
- **Identité et prix** :
  - l'identité vient du jeton de connexion, jamais du contenu de la demande ;
  - les prix et statuts sont relus dans le catalogue public ;
  - un prix envoyé par le navigateur est ignoré.
- **Garde-fous** :
  - un double envoi ne crée pas de doublon ;
  - un article épuisé ou non public est refusé ;
  - sans connexion, la demande est refusée.
- **Confidentialité** :
  - la réponse ne contient aucune donnée interne ;
  - seuls les articles commandés sont retirés du panier, et seulement celui de la cliente ;
  - aucune écriture dans les stocks.
- **Règles de base vérifiées sur bellaia-test** :
  - la cliente B ne voit, ne modifie ni n'écrit dans le panier de la cliente A ;
  - la cliente ne lit aucune ligne de stock.

**Tests.**

| Test | Résultat |
|---|---|
| Règles (`tests/unit/t_commande_bsh.js`) | **17/17** |
| Parcours complet (`tests/iphone/t_panier_bsh.js`) | **27/27** |
| Non-régression (boutique, signature, voix, caisse) | 26/26, 23/23, 21/21, 13/13 |

**Dépendances.**
- Déjà en production : la projection publique 0164 et la table `bellaia_commandes` (dont la règle « chacune lit les siennes »).
- La route de paiement SumUp existante n'est pas modifiée.

**Rétablissement.** Revenir au déploiement précédent. Aucune donnée n'est à reprendre ; les commandes déjà créées restent visibles par la fondatrice.

**Point à connaître.** Le numéro de commande utilise le compteur `prochaine_reference('BSH')`. S'il n'existait pas en production, une référence de secours `BSH-<horodatage>` est utilisée. À contrôler au premier essai réel.

## A2-9 : moindre privilège sur les tables sources du catalogue (migration 0166)

**Constat en production** (lecture seule, 12/12).
- Les rôles `anon` et `authenticated` détiennent **tous** les droits sur `stocks`, `catalogue_produits` et `catalogue_variantes`, y compris TRUNCATE, qui échappe aux règles de lignes.
- Seules les règles de lignes protègent aujourd'hui ces données.

**Correctif.**
- `anon` : plus aucun droit sur ces trois tables.
- `authenticated` : retrait de TRUNCATE, TRIGGER et REFERENCES.
- La lecture, l'écriture et la suppression restent possibles pour la fondatrice, sous ses règles.

**Dépendances auditées.**
- Les catalogues publics lisent les projections de 0164 et ne sont pas touchés.
- Ne sont pas touchés non plus :
  - le rafraîchissement des projections, qui s'exécute avec les droits du propriétaire ;
  - `food_produit_commandable` ;
  - les clés étrangères du panier.
- **Seul effet visible** : la boutique numérique `/boutique`, qui affichait déjà 0 produit au public, affichera « fermée ».

**Tests sur bellaia-test : 12/12.**
- `anon` est refusé sur les trois tables, en lecture comme en écriture.
- Les trois catalogues publics restent lisibles.
- Une cliente obtient 0 ligne de stock et ne peut pas faire de TRUNCATE.
- L'ajout au panier fonctionne toujours.
- La synchronisation des projections est intacte.
- Aucune colonne confidentielle n'est publique.

**Rétablissement.** `rollback/0166_moindre_privilege_catalogue_rollback.sql` rétablit les droits d'origine. Aucune ligne n'est exposée, les règles « false » restant en place.

## A2-10 : brief quotidien préparé côté serveur (migration 0167, code, tâches planifiées)

**Fonctionnement.**
- La route `/api/cron/brief` prépare le brief **même application fermée**.
- **Planification** :
  - heure du matin réglable de 5 h à 11 h, 8 h par défaut (Guyane) ;
  - récapitulatif du soir facultatif, de 17 h à 22 h.
- **Contenu**, en plus des 10 rubriques existantes :
  - fermetures par activité ;
  - rubrique « Sauvegardes et sécurité », reprise du rapport Guardian sans jamais être devinée ;
  - objectif d'encaissement du mois, seulement s'il est saisi.
- **Notification** :
  - **une seule** par jour et par type, garantie par l'unicité en base ;
  - aucune si toutes les activités sont fermées ;
  - la notification ouvre directement le brief.
- **À l'écran** : l'historique des briefs et les réglages. Lecture vocale et partage étaient déjà disponibles.
- **Sécurité** :
  - la route est **fermée sans `CRON_SECRET`**, elle ne s'exécute jamais sans lui ;
  - la réponse ne contient aucune donnée métier.
- **Planification technique** : 13 créneaux quotidiens Vercel dans `vercel.json`, de 5 h à 11 h et de 17 h à 22 h (Guyane). Ils réutilisent le moteur de tâches planifiées existant, sans dépense. La route n'agit qu'à l'heure réglée, une fois.

**Tests.**

| Test | Résultat |
|---|---|
| Règles du brief | 22/22 |
| Planification | **20/20** |
| Route serveur réelle, horloge simulée à 8 h puis à 19 h | **11/11** et **11/11** |
| Règles de 0167 sur bellaia-test | **8/8** |
| Écran du brief | 14/14 |

**Dépendances.**
1. Appliquer la migration 0167.
2. Ajouter la variable **`CRON_SECRET`** dans Vercel, de type « sensible ». Je peux la créer moi-même au moment du GO, sans jamais l'afficher. Sans elle, la route reste fermée.
3. Pour la rubrique « Sauvegardes » : le jeton Guardian G2, facultatif. Sans lui, le brief indique « Aucun rapport de sauvegarde disponible ».

**Points à vérifier au déploiement.**
- **Limite Vercel** : l'offre gratuite autorise des tâches quotidiennes, mais le nombre maximal de tâches n'a pas pu être confirmé dans la documentation consultée. Si le déploiement refusait 14 tâches, ne garder que 8 h (et 19 h).
- **Heure d'exécution** : l'offre gratuite peut décaler l'exécution jusqu'à une heure.

**Rétablissement.**
- Retirer les tâches de `vercel.json` et revenir au déploiement précédent.
- `rollback/0167_autopilot_brief_rollback.sql` supprime l'historique et les réglages : exporter avant.

## Demande d'autorisation groupée

- **GO A2-8** : panier BSH, code seul.
- **GO A2-9** : migration 0166, avec une sauvegarde complète vérifiée avant.
- **GO A2-10** : migration 0167, `CRON_SECRET` et tâches planifiées, avec une sauvegarde complète vérifiée avant.
