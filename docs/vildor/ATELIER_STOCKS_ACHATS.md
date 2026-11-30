# Vil'Dor Pâtisse : atelier, stocks, ingrédients, achats, clients

**État au 30/11/2026 : développé et testé (simulateurs, base jetable). Non déployé. Migration 0151 préparée, non appliquée.**

## Ce qui existe

| Élément | Fichier | État |
|---|---|---|
| Règles pures | `src/modules/vildor/regles.ts` | Testé : unitaire 38/38 |
| Écrans (5 onglets) | `src/modules/vildor/AtelierVildor.tsx`, intégrés à `EspaceVildor.tsx` | Testé : simulateurs iPhone 13 et Pixel 7, 52/52 |
| Base de données | `supabase/migrations/0151_atelier_entreprise.sql` + retour arrière | Testé : base jetable, 42/42 scénarios |
| Non-régression accueil Vil'Dor | `tests/iphone/t_vildor_accueil.js` | 34/34 |

Onglets ajoutés dans l'espace Vil'Dor :
- **Atelier du jour** : préparations à faire aujourd'hui, avec la commande et la date de retrait ; retards signalés ; préparation notée « faite ».
- **Stocks** : stock courant ; alertes (sous le seuil, jamais inventorié, anomalie) ; entrées, sorties, pertes avec motif obligatoire, inventaires.
- **Ingrédients** : allergènes ; fournisseur ; prix réel avec sa source ; recettes (composition, coût matière, allergènes) ; fournisseurs.
- **Achats** : besoins = commandes confirmées − stock, regroupés par fournisseur ; estimation seulement si un prix réel et sourcé existe.
- **Clients** : clients professionnels (Bella'Studio, d'après les commandes réelles), clients directs (allergies déclarées, consentement de contact).

L'ancien onglet « Atelier & recettes » (import de fiches, moteur commun) devient « Fiches recettes ».

## Règles appliquées

- **Séparation stricte.** Nouvelles tables `atelier_*` avec `organisation_id` et des clés étrangères composées. Les tables `food_stocks`, `food_achats`, `food_fournisseurs` et `food_recettes` de Bella'Studio ne sont ni lues ni modifiées : elles n'ont pas de colonne d'entreprise.
- **Droits.** Accès réservé à la dirigeante (fonction « fondatrice_pole » sur l'organisation, comme pour 0149) ou à une personne qu'elle a autorisée (permission « atelier.consulter », « atelier.gerer » ou « atelier.achats », accordée par `atelier_accorder`).
  - La fondatrice générale n'a **aucun accès automatique** et ne peut pas s'accorder ces permissions.
  - Une personne suspendue (0136) perd l'accès.
  - Les visiteurs non connectés n'ont aucun accès.
- **Stock.**
  - Une sortie ou une perte supérieure au stock est refusée, dans l'écran et en base. On corrige par un inventaire.
  - Les mouvements ne se modifient ni ne se suppriment.
- **Prix et coûts.**
  - Un prix n'est accepté qu'avec sa source (facture, devis, ticket, catalogue fournisseur).
  - Un coût inconnu s'affiche « — », jamais 0.
  - Le montant d'un achat se reporte depuis la facture.
- **Exclusions.** Porc, alcool, canard et foie gras sont refusés, dans l'écran et en base. Gélatine d'origine non précisée, arôme rhum et extrait de vanille sont signalés « à vérifier ».
- **Réseau.**
  - Sans la migration 0151 : mode préparation, et rien n'est inventé.
  - En cas de coupure : dernières données connues, datées.
  - Sans aucune donnée enregistrée sur l'appareil : rien n'est affiché plutôt qu'un faux zéro.

## Tests de la migration 0151

Lancement :

`REPLIQUE=/tmp/pgrep/replique_tables_production.sql sh supabase/tests/0151_vildor_atelier/executer.sh /tmp/pgvildor`

Il s'exécute en tant qu'utilisateur postgres, sur le port 55451.

Résultats :
- appliquée deux fois sur la chaîne des 21 migrations en attente et la réplique de production : idempotente ;
- retour arrière sur base vide : structure **identique** à l'état d'avant (10 157 objets comparés), puis réapplication réussie ;
- scénarios : 42/42 ;
- retour arrière **avec données** : les tables non vides sont conservées, avec accès fermé (0 politique, 0 droit, 0 fonction restante) ; réapplication réussie.

La migration 0151 n'est pas encore dans `chaine_complete/executer.sh`. Il faut l'ajouter à `ORDRE`, après 0150.

## Blocages et limites

1. **Migration 0151** : elle sera appliquée après une sauvegarde restaurée avec le verdict « COMPLET » et l'accord de la fondatrice. Elle dépend de 0136 (suspensions, statut des permissions).
2. **Accès d'Elsa.** Il faut lui attribuer la fonction « fondatrice_pole » sur Vil'Dor ; c'est le même prérequis que pour 0149. C'est une **décision de la fondatrice** : les droits d'Elsa ne sont pas modifiés sans autorisation. Les rôles actuels d'assistante, d'hôtesse ou de collaboratrice ne donnent volontairement aucun accès à ces données.
3. **Commandes.** Pour l'instant, seules les commandes de revente reçues de Bella'Studio (`partenaire_mes_commandes`) alimentent l'atelier du jour et les besoins. Les commandes directes de clients (0149, `paiement_commandes`) seront reliées ensuite.
4. **Encore à construire :**
   - coût de revient complet (main-d'œuvre, énergie, emballages) et marges ;
   - traçabilité sanitaire (lots, dates limites, températures) ;
   - réception d'un achat qui crée automatiquement les entrées de stock.
5. Les tests ont été faits sur simulateur, pas sur un vrai téléphone.
