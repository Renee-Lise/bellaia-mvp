# Compte rendu — Migration 0173 (facturation : contrôles et protection de la numérotation dans la base)

Statut : **Déployé — contrôlé en production.** Recette utilisateur (validation réelle d'une facture) : à venir.

| Étape | Date (UTC) | Preuve |
|---|---|---|
| Autorisation | 14/12/2026 | GO explicite de la fondatrice, sous conditions |
| Tests base jetable (PG16) | 14/12 | `supabase/tests/0173_facturation/executer.sh` : 19/19, concurrence (20 appels, 10 factures, 10 numéros distincts, compteur +10), retour arrière sécurisé, réapplication idempotente |
| Tests bellaia-test | 14/12 | 16/16 en session fondatrice simulée, puis annulation ; retour arrière 3/3 ; empreinte de la fonction identique à la production (fd15677…) |
| Sauvegarde avant | 14/12 20:17 | run 49383014883 — COMPLET (auth 26/26, politiques 375/375, 0 orphelin) |
| Exécution | 14/12 ≈ 23:30 | `apply_migration` 0173_facturation_controles_serveur, avec en plus la révocation du droit anonyme hérité (testée sur bellaia-test) |
| Contrôle après | 14/12 | 7/7, sans trace (détail ci-dessous) |
| Sauvegarde après | 14/12 23:40 | run 49421697668 — COMPLET. Vérification indépendante : 233/233 tables, 26/26 auth, 0 erreur, 0 écart, 0 alerte |
| Contrôles fonctionnels finaux | 15/12 | Voir ci-dessous |

## Contenu

- **Contrôles dans `bellaia_numeroter_piece` (facture et acompte)** :
  - client, adresse et commune, date de vente, au moins une ligne ;
  - pas de date d'émission future ; date réelle pour un brouillon importé ;
  - continuité chronologique de la série ;
  - « numéro d'origine prévu » non confirmé : refus ;
  - Guardian : une ligne surveillée, même offerte, est refusée sauf opération passée documentée (remise du jour même ou antérieure, référence et lot).
- **Verrou par série et par année** contre les validations simultanées.
- **Garde `bellaia_pieces_garde_numero`** : le numéro s'écrit uniquement par le moteur. Seule exception : un import d'archive portant un numéro hors des séries Bellaïa.
- **Aucun numéro consommé** en cas de refus : l'exception survient avant le compteur et la transaction est annulée.
- **Guardian** : « Pussycat » associé à miel, honey ou chocolat est détecté même sans « Pink ». Aucun produit existant n'est concerné.
- **Droits** : exécution retirée au rôle anonyme ; le rôle authenticated la conserve, et la fonction exige la fondatrice.

## Contrôles en production

- **Brouillons** : Odyssée, BSH et Bella'Food refusés pour leurs motifs réels. Compteur inchangé.
- **Écriture directe** du numéro refusée.
- **Rôle anonyme** sans droit d'exécution.
- **Garde** active.
- **Guardian** : « Chocolat Pussycat » et « Black-Horse » détectés ; « Miel de Guyane » non bloqué.
- **Données** : 4 pièces, 0 numérotée, 0 compteur ; 153 produits au catalogue, inchangés.
- **Bilan au 15/12** : aucune erreur d'exécution sur Vercel depuis 6 h ; aucune transaction bloquée ; empreinte de la fonction stable.

## Retour arrière

`supabase/migrations/rollback/0173_facturation_controles_serveur_rollback.sql`. Il retire **uniquement** les contrôles métier et conserve :

- la garde du numéro ;
- la détection Guardian ;
- la révocation anonyme.

Aucune faille n'est réintroduite. Aucune donnée n'est à restaurer.

## Reste à faire

Première validation réelle d'une facture par la fondatrice, sur iPhone, une fois l'adresse saisie. C'est la recette utilisateur.
