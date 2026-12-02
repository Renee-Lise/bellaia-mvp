# Écarts de structure conservés après les retours arrière — détail (02/12/2026)

Chaîne complète sur la réplique de production : après les 27 retours arrière, 7 734 objets sont comparés à l'état initial. Les écarts restants sont **des conservations volontaires** : un retour arrière ne supprime jamais une donnée saisie entre-temps. Aucun n'affecte le fonctionnement de l'application en production (colonnes et tables supplémentaires inutilisées par le code de production).

| Migration | Lignes | Raison |
|---|---|---|
| 0133 | 3 | traçabilité des conversations conservée, sans effet sur l'existant |
| 0138 | 6 | retour arrière privé (Drive) : écart nul quand il est appliqué |
| 0141 | 35 | données saisies dans Secret Agenda conservées |
| 0147 | 2 | pôle des fonctions conservé |
| 0148 | 65 | pièces comptables (droits d'accès et téléchargements achetés) : jamais supprimées |
| 0150 | 20 | données des actions conservées (retour complet facultatif : REVERSIBILITE_0150.md) |

**Total : 131 lignes dans la chaîne publique ; 125 une fois le retour arrière privé de 0138 appliqué (étape 5 bis).**

Format : type · objet (table.colonne, ou nom pour les index, contraintes et règles) · état après retour arrière.

## 0133 — 3 lignes

| N° | Type | Objet | État |
|---|---|---|---|
| 1 | colonne | `bellaia_conversations.cree_par` | conservé |
| 2 | colonne | `bellaia_conversations.type` | conservé |
| 3 | contrainte | `bellaia_conversations.bconv_type_valide` | conservé |

## 0141 — 35 lignes

| N° | Type | Objet | État |
|---|---|---|---|
| 1 | colonne | `bsh_agenda_reglages.continuite_active` | conservé |
| 2 | colonne | `bsh_agenda_reglages.continuite_horizon_jours` | conservé |
| 3 | colonne | `bsh_agenda_reglages.continuite_note` | conservé |
| 4 | colonne | `bsh_agenda_reglages.continuite_principal` | conservé |
| 5 | colonne | `bsh_agenda_reglages.continuite_remplacant` | conservé |
| 6 | colonne | `bsh_communications.historique` | conservé |
| 7 | colonne | `bsh_communications.nature` | conservé |
| 8 | colonne | `bsh_communications.plateforme` | conservé |
| 9 | colonne | `bsh_communications.valide_le` | conservé |
| 10 | colonne | `bsh_communications.valide_par` | conservé |
| 11 | colonne | `bsh_missions.animation_id` | conservé |
| 12 | colonne | `bsh_missions.communication_id` | conservé |
| 13 | colonne | `bsh_missions.compte_rendu` | conservé |
| 14 | colonne | `bsh_missions.compte_rendu_le` | conservé |
| 15 | colonne | `bsh_missions.espace` | conservé |
| 16 | colonne | `bsh_missions.execute_par` | conservé |
| 17 | colonne | `bsh_missions.motif` | conservé |
| 18 | colonne | `bsh_missions.remplacant_id` | conservé |
| 19 | colonne | `bsh_missions.reporte_au` | conservé |
| 20 | colonne | `bsh_missions.ressources` | conservé |
| 21 | colonne | `bsh_missions.statut_execution` | conservé |
| 22 | colonne | `bsh_musique.auteurs` | conservé |
| 23 | colonne | `bsh_musique.paroles` | conservé |
| 24 | colonne | `bsh_rewards_campagnes.categorie` | conservé |
| 25 | contrainte | `bsh_agenda_reglages.bsh_agenda_reglages_continuite_principal_fkey` | conservé |
| 26 | contrainte | `bsh_agenda_reglages.bsh_agenda_reglages_continuite_remplacant_fkey` | conservé |
| 27 | contrainte | `bsh_communications.bsh_communications_nature_check` | conservé |
| 28 | contrainte | `bsh_communications.bsh_communications_plateforme_check` | conservé |
| 29 | contrainte | `bsh_missions.bsh_missions_animation_id_fkey` | conservé |
| 30 | contrainte | `bsh_missions.bsh_missions_communication_id_fkey` | conservé |
| 31 | contrainte | `bsh_missions.bsh_missions_espace_check` | conservé |
| 32 | contrainte | `bsh_missions.bsh_missions_execution_check` | conservé |
| 33 | contrainte | `bsh_missions.bsh_missions_remplacant_distinct` | conservé |
| 34 | contrainte | `bsh_missions.bsh_missions_remplacant_id_fkey` | conservé |
| 35 | contrainte | `bsh_rewards_campagnes.bsh_rewards_categorie_check` | conservé |

## 0147 — 2 lignes

| N° | Type | Objet | État |
|---|---|---|---|
| 1 | colonne | `bellaia_roles.pole` | conservé |
| 2 | contrainte | `bellaia_roles.bellaia_roles_pole_fkey` | conservé |

## 0148 — 65 lignes

| N° | Type | Objet | État |
|---|---|---|---|
| 1 | colonne | `boutique_droits.accorde_le` | conservé |
| 2 | colonne | `boutique_droits.facture_id` | conservé |
| 3 | colonne | `boutique_droits.id` | conservé |
| 4 | colonne | `boutique_droits.motif_revocation` | conservé |
| 5 | colonne | `boutique_droits.paiement_stripe_id` | conservé |
| 6 | colonne | `boutique_droits.prix_paye_cts` | conservé |
| 7 | colonne | `boutique_droits.produit_id` | conservé |
| 8 | colonne | `boutique_droits.revoque_le` | conservé |
| 9 | colonne | `boutique_droits.user_id` | conservé |
| 10 | colonne | `boutique_droits.version_achetee` | conservé |
| 11 | colonne | `boutique_telechargements.droit_id` | conservé |
| 12 | colonne | `boutique_telechargements.id` | conservé |
| 13 | colonne | `boutique_telechargements.le` | conservé |
| 14 | colonne | `boutique_telechargements.user_id` | conservé |
| 15 | colonne | `catalogue_produits.apercu_chemin` | conservé |
| 16 | colonne | `catalogue_produits.fichier_chemin` | conservé |
| 17 | colonne | `catalogue_produits.format_fichier` | conservé |
| 18 | colonne | `catalogue_produits.licence` | conservé |
| 19 | colonne | `catalogue_produits.nb_pages` | conservé |
| 20 | colonne | `catalogue_produits.public_age` | conservé |
| 21 | colonne | `catalogue_produits.type_produit` | conservé |
| 22 | colonne | `catalogue_produits.version_fichier` | conservé |
| 23 | contrainte | `boutique_droits.boutique_droits_facture_id_fkey` | conservé |
| 24 | contrainte | `boutique_droits.boutique_droits_paiement_stripe_id_fkey` | conservé |
| 25 | contrainte | `boutique_droits.boutique_droits_pkey` | conservé |
| 26 | contrainte | `boutique_droits.boutique_droits_prix_paye_cts_check` | conservé |
| 27 | contrainte | `boutique_droits.boutique_droits_produit_id_fkey` | conservé |
| 28 | contrainte | `boutique_droits.boutique_droits_user_id_fkey` | conservé |
| 29 | contrainte | `boutique_telechargements.boutique_telechargements_droit_id_fkey` | conservé |
| 30 | contrainte | `boutique_telechargements.boutique_telechargements_pkey` | conservé |
| 31 | droit | `boutique_droits.anon.DELETE` | conservé |
| 32 | droit | `boutique_droits.anon.INSERT` | conservé |
| 33 | droit | `boutique_droits.anon.REFERENCES` | conservé |
| 34 | droit | `boutique_droits.anon.SELECT` | conservé |
| 35 | droit | `boutique_droits.anon.TRIGGER` | conservé |
| 36 | droit | `boutique_droits.anon.TRUNCATE` | conservé |
| 37 | droit | `boutique_droits.anon.UPDATE` | conservé |
| 38 | droit | `boutique_droits.authenticated.DELETE` | conservé |
| 39 | droit | `boutique_droits.authenticated.INSERT` | conservé |
| 40 | droit | `boutique_droits.authenticated.REFERENCES` | conservé |
| 41 | droit | `boutique_droits.authenticated.SELECT` | conservé |
| 42 | droit | `boutique_droits.authenticated.TRIGGER` | conservé |
| 43 | droit | `boutique_droits.authenticated.TRUNCATE` | conservé |
| 44 | droit | `boutique_droits.authenticated.UPDATE` | conservé |
| 45 | droit | `boutique_telechargements.anon.DELETE` | conservé |
| 46 | droit | `boutique_telechargements.anon.INSERT` | conservé |
| 47 | droit | `boutique_telechargements.anon.REFERENCES` | conservé |
| 48 | droit | `boutique_telechargements.anon.SELECT` | conservé |
| 49 | droit | `boutique_telechargements.anon.TRIGGER` | conservé |
| 50 | droit | `boutique_telechargements.anon.TRUNCATE` | conservé |
| 51 | droit | `boutique_telechargements.anon.UPDATE` | conservé |
| 52 | droit | `boutique_telechargements.authenticated.DELETE` | conservé |
| 53 | droit | `boutique_telechargements.authenticated.INSERT` | conservé |
| 54 | droit | `boutique_telechargements.authenticated.REFERENCES` | conservé |
| 55 | droit | `boutique_telechargements.authenticated.SELECT` | conservé |
| 56 | droit | `boutique_telechargements.authenticated.TRIGGER` | conservé |
| 57 | droit | `boutique_telechargements.authenticated.TRUNCATE` | conservé |
| 58 | droit | `boutique_telechargements.authenticated.UPDATE` | conservé |
| 59 | index | `boutique_droits_pkey` | conservé |
| 60 | index | `boutique_droits_un_actif` | conservé |
| 61 | index | `boutique_telechargements_pkey` | conservé |
| 62 | règle d'accès | `boutique_droits.boutique_droits_lecture` | conservé |
| 63 | règle d'accès | `boutique_telechargements.boutique_telechargements_lecture` | conservé |
| 64 | protection par ligne | `boutique_droits` | conservé |
| 65 | protection par ligne | `boutique_telechargements` | conservé |

## 0150 — 20 lignes

| N° | Type | Objet | État |
|---|---|---|---|
| 1 | colonne | `bellaia_actions.archive_le` | conservé |
| 2 | colonne | `bellaia_actions.avancement` | conservé |
| 3 | colonne | `bellaia_actions.etape_livraison` | conservé |
| 4 | colonne | `bellaia_actions.identifiant` | conservé |
| 5 | colonne | `bellaia_actions.origine` | conservé |
| 6 | colonne | `bellaia_actions.pole` | conservé |
| 7 | colonne | `bellaia_actions.preuves` | conservé |
| 8 | colonne | `bellaia_actions.prochaine_action` | conservé |
| 9 | colonne | `bellaia_actions.projet` | conservé |
| 10 | colonne | `bellaia_actions.recurrence` | conservé |
| 11 | colonne | `bellaia_actions.responsable` | conservé |
| 12 | colonne | `bellaia_actions.verifie_le` | conservé |
| 13 | colonne | `bellaia_actions.verifie_par` | conservé |
| 14 | contrainte | `bellaia_actions.bellaia_actions_etape_check` | conservé |
| 15 | contrainte | `bellaia_actions.bellaia_actions_origine_check` | conservé |
| 16 | contrainte | `bellaia_actions.bellaia_actions_recurrence_check` | conservé |
| 17 | contrainte | `bellaia_actions.bellaia_actions_responsable_fkey` | conservé |
| 18 | contrainte | `bellaia_actions.bellaia_actions_verifie_par_fkey` | conservé |
| 19 | index | `bellaia_actions_identifiant_unique` | conservé |
| 20 | index | `bellaia_actions_responsable_idx` | conservé |

