# Paquet ciblé v2 : PWA, garde IA et SumUp (sur la production 661ef1f)

**Statut : soumis à validation, NON déployé.** Préparé le 08/12/2026 après la mise en ligne du correctif P0.

## Identification
- Base : `661ef1f` (production actuelle, correctif P0 de l'erreur au partage).
- Commit candidat : `2ccdb17` (branche locale `paquet-v2-sur-p0`, 4 commits, 35 fichiers, +1 322 / −95).
- Patch : `docs/deploiement/paquets/paquet_cible_pwa_garde_ia_sumup_sur_661ef1f.patch`. Il remplace `…_sur_0b3c20a.patch`, qui est conservé pour l'historique et ne doit plus être appliqué.
- **Aucune migration.** La garde IA réutilise `ia_reserver` et `ia_solder`. Leur présence en production a été vérifiée en lecture seule le 08/12 (signatures attendues).

## Contenu
1. **Garde IA** (`7254eb1`) : plafond de consommation commun (réservation avant l'appel, solde après), limite de taille des entrées sur les 5 routes qui n'en avaient pas. Si le budget ne peut pas être contrôlé, l'appel payant n'est pas lancé (« fermé par défaut »).
2. **SumUp verify-status** (`c83bd07`) : vérification du statut réservée aux personnes connectées ; la propriété du paiement est contrôlée par les règles d'accès ; limitation des appels ; mise à jour conditionnelle. Les pages « retour » et « succès » transmettent la session.
3. **PWA** (`888ae45`, `2ccdb17`) :
   - préversions identifiées « Bellaïa TEST » (manifeste et icônes distincts, production inchangée) ;
   - service worker à activation immédiate, qui supprime les anciens caches (mises à jour sans réinstaller) ;
   - `/api/version` et alerte « nouvelle version » ;
   - « Diagnostic de Bellaïa », avec les erreurs récentes anonymisées ;
   - session d'une autre base écartée ;
   - message de connexion en français.

## Tests (simulateur et base isolée, pas sur appareil physique)
| Test | Résultat |
|---|---|
| Unitaires : t_pwa / t_garde_ia / t_paiements_verification / t_environnement / t_erreurs_client | 52/52, 22/22, 21/21, 7/7, 36/36 |
| TypeScript (sources) | 0 erreur ajoutée (1 418 erreurs existantes, identiques à la production) |
| Compilation de production (`VERCEL_ENV=production`) | réussie |
| Simulateur iPhone 13, erreur au partage (non-régression du P0) | 19/19 |
| Simulateur iPhone 13, connexion de production | 4/4 |
| Simulateur iPhone 13, PWA de production | 11/13 : les 2 écarts sont connus (entrée « Diagnostic » dans « Mon compte » côté cliente : module hors paquet) |
| SumUp, scénarios de propriété sur base isolée | 7/7 (04/12, code inchangé depuis) |

## Effets visibles après déploiement
- Applications installées : la prochaine ouverture active le nouveau service worker et vide les anciens caches. Les brouillons (stockage local) sont conservés ; la session de la base de production est conservée.
- Routes IA : refusées (503) si la clé serveur Supabase manque, ou (429) au-delà du plafond. La clé Anthropic de production étant à renouveler, ces routes restent de toute façon inactives tant qu'elle n'est pas remplacée.
- Paiements SumUp : un statut ne peut plus être consulté sans être connecté ; aucun encaissement n'est activé.

## Retour arrière
Republier `dpl_HkUnJsqTQBAewHEVvyX8MPwQW7Lp` (commit 661ef1f) avec « Promote to Production » sur Vercel. Sans migration, le retour est immédiat et sans perte de données.

## Préalables au déploiement (à revérifier le jour même)
Sauvegarde du jour avec restauration vérifiée ; commit exact `2ccdb17` ; aucune autre modification de `main` depuis 661ef1f ; autorisation explicite de la fondatrice.
