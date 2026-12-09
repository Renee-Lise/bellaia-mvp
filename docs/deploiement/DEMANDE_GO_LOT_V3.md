# Demande d'autorisation : mise en production du lot v3 (09/12/2026)

**Décision demandée à la fondatrice :** autoriser le dépôt du commit candidat **`2b4ee8c`** sur `main`, c'est-à-dire la production.
Ce lot est **inchangé** depuis sa recette. Il ne contient **aucune migration**.

## Contenu du lot (rien d'autre)

| Élément | Effet attendu en production |
|---|---|
| Partage réel des documents PDF (WhatsApp, Mail) | Le vrai fichier PDF part par la feuille de partage de l'iPhone. Plus de faux « PDF en pièce jointe » ni de « devis envoyé » automatique |
| Corrections PWA | Identité distincte des préversions, mise à jour signalée, « Diagnostic de Bellaïa », message de connexion en français |
| Garde IA | Budget réservé puis soldé ; refus clair si le crédit est épuisé |
| Correctif SumUp | Vérification de paiement authentifiée |
| Accès permanent à BSH Edit | Fondatrice → Bella'Secret Home → BSH Edit (carte et onglet) |
| Moteur interne sans crédits IA | Agenda, rendez-vous, retards, actions, commandes, paiements, stocks, manuscrits, documents et échéances, sous les droits de la personne connectée |

**Limite connue de BSH Edit :** sans la migration 0129, BSH Edit s'ouvre mais affiche un message explicite, sans contenu. La migration 0129 et l'import de l'ouvrage font l'objet d'une demande **séparée**.

## Contrôles

| Contrôle | Résultat | Preuve |
|---|---|---|
| Le candidat contient la production actuelle | oui : `661ef1f` est un ancêtre de `2b4ee8c` | `git merge-base --is-ancestor` |
| La production n'a pas bougé depuis la recette | oui : `main` = `661ef1f` | `git fetch` du 09/12 |
| Sauvegarde complète restaurée | **COMPLET** : sauvegarde, vérification, conservation et rétablissement réussis | Dépôt privé, exécution 48208697390 (09/12, 01 h 54 UTC) ; exécutions de 14 h 51 et 19 h 26 réussies |
| Dépendances en production | présentes : `ia_reserver`, `ia_solder`, `mes_acces`, `fondatrice_equipe`, `is_fondatrice`, `a_permission` | Lecture seule du 09/12 |
| Migrations | aucune | Diff du lot |
| Unitaires | 236/236 | Fiche `LOT_V3_PARTAGE_BSH_EDIT_SANS_IA.md` |
| Simulateur iPhone 13, compilation de production | partage 21/21 ; BSH Edit 10/10 ; sans IA 8/8 ; non-régression P0 19/19 ; connexion 4/4 ; PWA 11/13 | Même fiche |
| TypeScript | 0 erreur ajoutée : 1 418, comme en production | Même fiche |
| Appareil physique | **non testé** | Recette prévue après déploiement (voir ci-dessous) |

Détail des deux écarts PWA : ils sont connus et sans rapport avec ce lot (entrée Diagnostic de l'espace cliente).

## Retour arrière

- **Méthode :** « Promote to Production » du déploiement `dpl_HkUnJsqTQBAewHEVvyX8MPwQW7Lp` (661ef1f).
- **Effet :** retour immédiat, sans perte de données, puisqu'aucune migration n'est appliquée.

## Ce qui ne change pas

- Aucune migration.
- Aucun paramètre de production modifié.
- Aucune dépense.
- Aucune clé d'IA réactivée.

## Recette sur iPhone après déploiement (10 minutes)

1. **Partage par WhatsApp.** Gestion → Documents & factures → un devis → « Partager le document (PDF) » → WhatsApp, vers un contact de test.
   - Le PDF doit apparaître dans la conversation.
   - Ensuite, « Copier le message » puis coller ce message sous le PDF.
2. **Partage par Mail.** Même chose avec Mail : le PDF doit être joint automatiquement.
3. **Statut du devis.** Le devis reste « brouillon » jusqu'à « Marquer comme envoyé ».
4. **BSH Edit.** Bella'Secret Home → carte « BSH Edit » visible, avec le message sur la migration 0129.
5. **Moteur sans IA.** Studio → IA → « Quels sont mes prochains événements ? ». La réponse vient de l'agenda, avec la mention « sans IA payante ».

## Successeur

- **Hors de ce lot :** les correctifs postérieurs de la branche. Ce sont l'aperçu d'une assistante (`cc52092`) et l'atelier pédagogique, qui demande la migration 0159.
- **Prochain lot :** ils formeront un lot v4, présenté après validation de leur préversion sur bellaia-test.
