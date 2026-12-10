# Mise en production du correctif v3.2 : 10/12/2026

**Autorisation.** GO explicite de la fondatrice le 10/12/2026, limité au correctif v3.2 (commit `aa16854`). Ce GO ne couvre aucune autre migration.

## Contrôles préalables (conditions du GO)
| Condition | Preuve | Résultat |
|---|---|---|
| Sauvegarde complète neuve, restauration vérifiée | Dépôt privé, exécution 48544124905 : jobs garde, sauvegarde, vérification, conservation et rétablissement en succès | OK |
| Intégrité du candidat | Empreinte du diff 0e1835f..aa16854 identique au correctif validé (`paquets/correctif_v3_2_sur_0e1835f.patch`, 9 fichiers) | OK |
| Permissions et sécurité | Aperçus : en-têtes remplacés par la clé publique, sauf 2 exceptions bornées (`fondatrice_equipe`, missions filtrées sur la personne prévisualisée). Tests 21/21 (unitaire) et 9/9 (simulateur, 5 exécutions de suite) | OK |
| Aucune régression bloquante | Paquet sur 0e1835f : écarts `t_erreurs_partage` 18/19 et `t_pwa_diagnostic` identiques sur la référence 0e1835f, donc antérieurs | OK |
| Retour arrière | `dpl_2fxbq18mroKWVqtv1vZvPqKriMZp` (0e1835f), READY | Disponible |
| Aucune dépense | Aucun service payant activé | OK |
| Aucune migration | Le correctif ne touche que le code de l'application | OK |

## Déploiement
- Avance rapide `main` 0e1835f → **aa16854**.
- Déploiement Vercel `dpl_Akk5Dekdjqp77tN2Gc6GWvVNPufd` : READY.

## Contrôles après déploiement
- `/api/version` répond `aa16854` (12:27 UTC).
- Erreurs d'exécution : 0.
- **Recette sur iPhone par la fondatrice : à faire.** Ouvrir un aperçu (assistante, client) et vérifier qu'il n'affiche que les données de la personne prévisualisée.

## Ce que v3.2 change en production
- Un aperçu lit avec des droits de visiteur, jamais avec ceux de la fondatrice.
- L'aperçu de l'espace équipe ne charge que les missions de la personne prévisualisée.
- Le catalogue BSH est lu par la vue publique pendant un aperçu.
- L'assistante indique « pas encore dans cette version de l'application » pour une rubrique absente de la production, au lieu d'y envoyer.

## Statut
Développé · testé (unitaire et simulateur) · aucune migration · **déployé** · accessible · recette sur appareil réel à faire.
