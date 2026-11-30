# Vil'Dor Pâtisse — coûts complets, marges, traçabilité, encaissements SumUp (30/11/2026)

Complète `ATELIER_STOCKS_ACHATS.md` (0151). **Développé et testé (simulateurs et base jetable), NON déployé, migration 0153 NON appliquée.**

| Élément | Développé | Testé | Déployé |
|---|---|---|---|
| Coût complet par recette et par unité : ingrédients (prix sourcés) + emballage + main-d'œuvre (temps × taux horaire saisi) + énergie (forfait par fournée) ; composante inconnue = « — », listée | Oui (`src/modules/vildor/gestion.ts`) | Unitaire | Non |
| Marge par unité et par commande ; prix de vente non validé = « proposition » ; produit exclu (porc, alcool, canard, foie gras) = refusé, aucune marge | Oui | Unitaire, simulateurs | Non |
| Taux horaire et validation des prix : **dirigeante seulement** (une permission « gerer » déléguée ne suffit pas) ; changer un prix le repasse en proposition | Oui (0153, déclencheur et politiques) | Base jetable | Non |
| Lots d'ingrédients (n° fournisseur, DLC/DDM, réception), lots de production et leur composition, alertes DLC dépassée / proche / DDM | Oui | Unitaire, base, simulateurs | Non |
| Relevés de température : journal non modifiable ; hors seuil = action corrective obligatoire | Oui | Base, simulateurs | Non |
| Rappel d'un lot : lots fabriqués → commandes directes → clients (fonction `atelier_rappel_lot`, droits de l'appelante) | Oui | Base, unitaire, simulateurs | Non |
| Réception d'un achat → entrée de stock automatique (une seule fois par ingrédient et par achat) + création du lot | Oui (déclencheur 0153 + bouton « Réceptionner ») | Base (rejeu sans doublon), unitaire, simulateurs | Non |
| Encaissements SumUp (0149) rapprochés des marges : opérations vérifiées côté serveur, dédoublonnées, remboursements déduits ; marge sur l'encaissé | Oui (onglet « Encaissements ») | Unitaire, simulateurs | Non |

Écrans (espace Vil'Dor) : onglets **💶 Coûts & marges**, **🧾 Traçabilité**, **💳 Encaissements** (`GestionVildor.tsx`) ; bouton **📥 Réceptionner** dans Achats. Sans 0151/0153 (ou 0149) : mode préparation ; coupure réseau : dernières données connues datées, sinon aucun chiffre.

## Migration 0153 (préparée, non appliquée)
Fichier `supabase/migrations/0153_atelier_couts_tracabilite.sql`, retour arrière `rollback/0153_atelier_couts_tracabilite_rollback.sql`. Dépend de 0151, 0149, 0136.
- Tables : `atelier_parametres`, `atelier_lots`, `atelier_lots_production`, `atelier_lots_composition`, `atelier_temperatures`, `atelier_commande_lignes` (toutes avec `organisation_id`, clés composées, RLS modèle 0151 ; fondatrice générale sans accès automatique ; suspension = perte d'accès ; anonyme : aucun accès).
- Colonnes ajoutées à `atelier_recettes` : temps, emballage, énergie, prix de vente, validation (date, auteur).
- Fonctions : `atelier_est_dirigeante`, `atelier_controle_prix`, `atelier_reception_achat`, `atelier_rappel_lot` ; index unique d'idempotence des entrées liées à un achat.
- Retour arrière : tables vides supprimées ; tables avec données **conservées, accès fermé** ; colonnes supprimées seulement si vides.

Test : `supabase/tests/0153_vildor_couts_tracabilite/executer.sh` (port 55451) — résultats `resultats_2026-11-30.txt` :
- chaîne des 23 migrations en attente (dont 0151) + 0153 appliquée deux fois : OK ;
- retour arrière sur base vide : structure identique (10 444 objets comparés) ; réapplication OK ;
- scénarios : **44/44** ; retour arrière avec données : 6 tables conservées, 0 politique, 0 droit, 0 fonction ; réapplication OK.

---

# Fiche d'autorisation — fonction « fondatrice_pole » d'Elsa, limitée à Vil'Dor (PRÉPARÉE, NON EXÉCUTÉE)

**Décision de la fondatrice requise.** Aucun compte n'a été modifié. Script : `supabase/dossiers/vildor/attribuer_fondatrice_pole_elsa.sql` ; retour arrière : `retirer_fondatrice_pole_elsa.sql`. Les identifiants (compte d'Elsa, organisation Vil'Dor) sont passés à l'exécution (`-v elsa_id=… -v vildor_org=…`) : aucun identifiant réel dans le dépôt public.

Prérequis : 0136, 0147, 0149, 0151, 0153 appliquées (après sauvegarde « COMPLET »).

**Ce que la fonction donne** (vérifié sur base jetable, comptes fictifs) : direction des données de Vil'Dor seulement — atelier (0151/0153), commandes directes et paiements de l'entreprise (0149) ; délégation à d'autres personnes de permissions « atelier.* » / « paiements.* » **de cette entreprise**.

**Ce qu'elle ne donne pas** (preuves, scénarios 0153) :
| N° | Contrôle | Résultat |
|---|---|---|
| 04-05 | Données de l'autre entreprise : lecture et écriture | Refusées |
| 06 | `is_fondatrice()` | Reste faux |
| 07 | Bella'Food (recettes, stocks) | Rien de visible |
| 08 | Commandes et factures globales de Bella'Studio | Rien de visible |
| 09 | Tableau de bord financier global (vue en « security invoker », comme en production) | 0 pour elle malgré une facture réelle |
| 10 | Bellaïa Core : rapports de développement | Aucun accès |
| 11 | Actions : seule celle dont elle est responsable | 1 sur 2 |
| 12-13 | S'attribuer une autre fonction ou une permission globale | Refusé |
| 14 | Se rendre fondatrice générale | Sans effet |
| 15-16 | Déléguer sur une autre entreprise, ou une permission arbitraire | Refusé |
| 19-20 | Une personne à qui elle délègue « gerer » ne valide pas les prix et ne change pas le taux horaire | Vérifié |
| 39-40 | Suspension (0136) : plus aucun accès ; levée : accès rétabli | Vérifié |
| 41-44 | Retrait (script de retour arrière) : plus aucun accès, révocation tracée (statut « revoque », motif), données conservées, pas de réattribution par elle-même | Vérifié |

Le compte, le mot de passe et les autres fonctions d'Elsa ne sont pas touchés. Le script refuse s'il vise le compte de la fondatrice générale, ou si l'organisation n'est pas Vil'Dor, et s'annule s'il ne trouve pas exactement une fonction active sur Vil'Dor.

## Limites
- Tests sur simulateur et base jetable, pas sur un vrai téléphone ni en production.
- La réplique de production ne contient pas l'option « security invoker » des vues de tableau de bord (relevée en production le 30/11) : le test 09 la rétablit comme en production.
- Coûts indirects (loyer, assurance, amortissement) non inclus ; ils peuvent être ajoutés comme forfait.
- La création des lots de production et de la composition se fait par la base et les données ; un formulaire dédié dans l'écran Atelier du jour reste à faire.
- Les commandes de revente reçues de Bella'Studio ne sont pas reliées aux lots (seules les commandes directes 0149 le sont).
