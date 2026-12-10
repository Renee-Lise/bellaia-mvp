# Lot v3 en production (10/12/2026, 00 h 58 UTC)

**Autorisation :** GO de la fondatrice du 09/12/2026, assorti de 6 conditions, toutes revérifiées juste avant le dépôt.

## Conditions revérifiées

| Condition | Résultat | Preuve |
|---|---|---|
| Sauvegarde récente et restauration vérifiée | **COMPLET** : sauvegarde, vérification, conservation et rétablissement réussis, à 23 h 21 UTC le 09/12 | Dépôt privé, exécution 48428666461 (lancée exprès avant le dépôt) |
| Intégrité du commit candidat | L'arbre de `2b4ee8c` (`cf1d96d4…`) est **identique octet pour octet** au paquet validé appliqué sur `661ef1f` ; `661ef1f` est un ancêtre de `2b4ee8c` | `git write-tree` comparé |
| Absence de régression bloquante | Rejoués sur le candidat compilé en mode production : partage 21/21, BSH Edit 10/10, sans IA 8/8 ; unitaires 236/236 | Simulateur iPhone 13, base simulée |
| Sécurité des permissions | Aucune migration ; aucun fichier `supabase/` ; aucune règle d'accès modifiée ; aucun nouveau secret (variables calculées par Vercel ou valeurs par défaut) | `git diff --name-only` |
| Retour arrière disponible | `dpl_HkUnJsqTQBAewHEVvyX8MPwQW7Lp` (661ef1f), état READY, marqué candidat au retour arrière par Vercel | Vercel |
| Aucune dépense | Une seule construction, comprise dans l'offre ; aucune API payante activée | — |

## Déploiement

- **Commit :** `main` = `2b4ee8c0b42c7793f3b81a95f0ef0255a1167d96`. La production est passée de 661ef1f à 2b4ee8c par avance rapide, sans réécriture d'historique.
- **Déploiement Vercel :** `dpl_DZc2AqfwFe1zbJH789HcMC9mVhtA`, état READY à 00 h 58 UTC.
- **Lien officiel :** https://bellaia-11-azure.vercel.app

### Vérifications faites après le déploiement

| Contrôle | Résultat |
|---|---|
| `/api/version` | `{"version":"2b4ee8c"}` |
| Accueil | 200 |
| Manifeste PWA | 200 (identifiant « / », 4 icônes) |
| Erreurs d'exécution sur la dernière heure | 0 |

## Retour arrière

Vercel → projet `bellaia-1.1.` → déploiement `dpl_HkUnJsqTQBAewHEVvyX8MPwQW7Lp` → « Promote to Production ». Le retour est immédiat, sans aucune donnée à restaurer.

## À vérifier sur l'iPhone

Ces vérifications ne sont pas encore faites sur un appareil physique.

1. Rouvrir l'application installée. Si un bandeau « Mise à jour disponible » apparaît, l'accepter.
   - Paramètres → Diagnostic de Bellaïa doit indiquer la version **2b4ee8c**.
2. Gestion → Documents & factures → ouvrir un devis → « Partager le document (PDF) » → WhatsApp → choisir un contact de test.
   - Le **fichier PDF** doit apparaître dans la conversation.
3. « Copier le message », puis le coller sous le PDF.
4. Faire la même chose avec **Mail** : le PDF doit être joint automatiquement.
5. Le devis reste « brouillon » jusqu'à « Marquer comme envoyé ».
6. Bella'Secret Home → carte et onglet **BSH Edit** visibles.
   - Le message indique que la migration 0129 n'est pas encore appliquée : c'est l'état attendu jusqu'au GO BSH Edit.
7. Studio → IA → « Quels sont mes prochains événements ? ».
   - La réponse vient de l'agenda, avec la mention « sans IA payante ».
