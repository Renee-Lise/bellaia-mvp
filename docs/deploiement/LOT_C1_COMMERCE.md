# Lot C1 : commerce V1 (réservations, paiements, demandes, offre du jour). Fiche de préparation au 21/12/2026

**Statut : aucune de ces migrations n'est appliquée en production.** Chacune exige un GO spécifique, et une sauvegarde COMPLET avant puis après son application.

**État réel des essais**

| Essai | Contenu | Résultat |
|---|---|---|
| Copie de production n° 1 (run 49783983019, sauvegarde `2026-12-16-1055`) | les cinq migrations | 0140, 0131, 0143 et 0139 appliquées deux fois sans erreur ; **0149 en échec** (`est_suspendu` absente : dépend de 0136) |
| Copie de production n° 2 (run 49797907321), après révision | 0140, 0131, 0143 v2, 0139 | appliquées deux fois sans erreur ; **retours arrière 4/4** ; structure identique à l'origine ; réapplication 4/4 |
| bellaia-test, transaction annulée (GO test du 21/12) | 0143 v2 | **8/8** |

Précisions sur la copie n° 2 :
- **Une seule table change de nombre de lignes**, et c'est attendu : la table d'association du verrou de maintenance, qui reçoit les nouvelles tables. Après retour arrière, 0 différence.
- **Révisions faites sur la branche** (non appliquées) :
  - 0143 réécrite (v2), avec son retour arrière ;
  - pose du verrou de maintenance (0178) sur les nouvelles tables de 0140, 0131, 0139 et 0149.

## Les cinq migrations

| | 0140 Tables manquantes | 0131 Disponibilités | 0143 v2 Offre du jour Food | 0139 Demandes clientes | 0149 Paiements par entreprise |
|---|---|---|---|---|---|
| **Objectif** | Créer trois tables que l'application utilise déjà sans qu'elles existent : `notifications`, `webhook_logs` (journal et anti-doublon des paiements SumUp), `pre_comptabilite` | Enregistrer en base les disponibilités hebdomadaires et les indisponibilités, aujourd'hui gardées sur l'appareil | N'afficher au public que les plats de l'offre **publiée** du jour | Demandes d'aide et droits RGPD (accès, rectification, effacement, portabilité, opposition), avec suivi et réponse | Chaque entreprise relie son propre compte marchand (SumUp d'abord) ; Vil'Dor reste séparée de Bella'Studio |
| **Périmètre** | 3 tables, 3 politiques ; lecture et écriture réservées à la fondatrice et aux comptes « accès complet » ; le serveur écrit avec sa clé | 2 tables ; chacun gère les siennes, la fondatrice voit tout ; aucune réservation créée | 1 fonction et 2 vues redéfinies, mêmes colonnes ; modèle 0164 conservé (`security_invoker`) | 1 table, 3 politiques, 2 déclencheurs (contrôle, notification de la fondatrice) | 11 tables, jetons chiffrés sans accès navigateur, statuts écrits par le serveur seulement |
| **Dépendances** | aucune | aucune | 0164 (en production) ; `food_menu_jour` | aucune | **0136** (statut des permissions) et **0147** (fonction de dirigeante d'entreprise), du lot Q1 ; application SumUp à enregistrer par la fondatrice |
| **Risques** | faibles, purement additive | faibles, additive | **le catalogue Food public passe de 116 produits à 0** tant qu'aucune offre du jour n'est publiée (0 offre publiée à ce jour) | une demande d'effacement n'efface rien automatiquement : la fondatrice vérifie d'abord les obligations de conservation | migration la plus large du lot ; impossible sans 0136 et 0147 ; aucun encaissement réel avant votre validation |
| **Tests** | copie de production 2/2, retour arrière identique | copie de production 2/2 ; déjà appliquée sur bellaia-test | bellaia-test 8/8 (voir ci-dessous) ; copie de production 2/2 | copie de production 2/2 | **à refaire après 0136 et 0147** ; tests de règles serveur déjà verts (14/12) |
| **Retour arrière** | supprime les 3 tables (journaux vides à ce stade) | supprime les 2 tables | remet les vues 0164 à l'identique, supprime la fonction | supprime la table et ses fonctions | supprime les tables de paiement (vides avant activation) |
| **Pour les utilisateurs** | rien de visible ; centre des notifications et journaux de paiement fiables | vos créneaux suivent votre compte d'un appareil à l'autre | les clientes ne voient plus que l'offre du jour ; vous gardez la vue complète | bouton « Ma demande » ; échéance légale d'un mois affichée | le paiement en ligne devient possible entreprise par entreprise, **après** votre accord d'activation |

**Détail de l'essai 0143 v2 sur bellaia-test** (deux produits fictifs, tout annulé à la fin) :
- sans offre publiée : 0 plat visible du public ;
- la fondatrice voit les 2 produits ;
- après publication du plat A, le public voit A seul ;
- la variante de B reste cachée ;
- le retour arrière rétablit l'affichage des 2 produits ;
- l'option `security_invoker` est conservée.

## Ordre proposé

1. **C1a**, dans cet ordre : 0140 → 0131 → 0139.
   - Ce sont les trois sans risque visible.
   - Un GO par migration est possible, ou un GO groupé, chacune avec sauvegarde avant et après.
2. **0143 v2**, **seulement quand vous serez prête à publier une offre du jour**. Sinon, le catalogue Food public se vide.
3. **0149**, **après le lot Q1** (0136, 0147) et l'enregistrement de l'application SumUp.

## Parcours commerciaux des quatre pôles : état mesurable

| Pôle | Ce qui existe | Ce qui manque pour la mise en service |
|---|---|---|
| Bella'Secret Home | boutique, panier, commandes, stock, contrôle d'âge | parcours complet testé de bout en bout ; paiement autorisé (0149) ; fidélité (0161, lot C2) |
| Bella'Odyssée | prestations | disponibilités (0131), réservation testée de bout en bout, paiement, fidélité |
| Bella'Food | catalogue, commandes, allergènes | offre du jour (0143 v2), retrait et livraison testés, paiement |
| Bella'Studio Éditions | Library, catalogue | boutique numérique (0148, lot C2), téléchargements protégés, acquisition testée |

Aucun produit incomplet ou non validé n'est publié. Les parcours se testent sur bellaia-test, avec paiements fictifs isolés.
