# Checkpoint : intervention prioritaire du 04/12/2026

## Fait (vérifié)
- Confinement : 501 adresses contrôlées sans connexion (preuves privées). Domaine officiel seul public.
- bellaia-test : connexion, structure, 8 comptes fictifs, compartiments, vague 2, 0158 (39/39). 0 compte réel.
- Garde IA `a386fa5` (22/22) ; vérification de paiement `dd10fe3` (21/21 + 7 scénarios de propriété) : développés, non déployés.
- Espace vocal `392af19` + `ab4bdb3` : règles 29/29, voix 113/113, simulateurs 137/137.
- Rapport privé : `securite/INTERVENTION_2026-12-04.md` (dépôt privé).

## Bloqué (action fondatrice)
- Console Anthropic (usage depuis juin), création de la nouvelle clé directement dans Vercel ; autoriser le redéploiement de `0b3c20a`.
- bellaia-mvp : débrancher Git, retirer les variables, mettre en pause (suppression seulement sur accord).
- GitHub Pages : désactiver (Settings, Pages), puisque la branche main est publiée sur github.io.
- Sauvegardes : désactiver puis réactiver le workflow « Sauvegarde Bellaïa ».

## Prochaine action
Après la nouvelle clé : redéploiement ciblé, vérification, révocation. Puis paquet ciblé (garde IA + paiement) à construire sur `0b3c20a` et à tester.

## 04/12, 04 h 30 UTC : connexion PWA de la fondatrice
- Cause prouvée : l'icône de l'écran d'accueil ouvre la **préversion de la branche** (message français présent seulement sur la branche ; 10 échecs « Invalid login credentials » dans les journaux de **bellaia-test** entre 02 h 28 et 04 h 19 ; 0 échec en production). Le compte de production est intact.
- Fait : manifeste et icône « Bellaïa TEST » pour les préversions, message explicite, session d'une autre base écartée, service worker à activation immédiate, rubrique « Diagnostic de Bellaïa » (fondatrice, clientes, assistante, écran de connexion).
- Tests : t_pwa 52/52 ; t_pwa_diagnostic sur bellaia-test 38/38 ; t_pwa_production 13/13 ; paquet production 11/13 (écarts prévus) ; TS 0.
- Paquet de production (garde IA + SumUp + PWA, sur 0b3c20a, sans migration) : `docs/deploiement/paquets/paquet_cible_pwa_garde_ia_sumup_sur_0b3c20a.patch` (branche locale `paquet-cible-pwa`, non poussée). Attente de l'autorisation.
- Réseau de session : hôte de bellaia-test ajouté à l'environnement (tests serveur avec NODE_USE_ENV_PROXY=1).
- Prochaine action : désactivation Anthropic sans casse, plan bellaia-mvp, sauvegardes/404, GitHub Pages, D1–D8.

## 08/12, 21 h 45 UTC : GO P0 exécuté
- `main` 0b3c20a → 661ef1f (correctif indépendant de l'erreur au partage, sans migration). Vercel `dpl_HkUnJsqTQBAewHEVvyX8MPwQW7Lp` READY.
- Vérifié : manifeste, accueil, service worker, 0 erreur d'exécution. Non vérifié : appareil physique, notifications, Android.
- Retour arrière : `dpl_EEi4FJNrT2XWvyCKtYkqdHnyCZnH` (0b3c20a).
- Prochaine action : reconstruire le paquet PWA + garde IA + SumUp sur 661ef1f et le soumettre (sans déployer).
- 22 h UTC : paquet v2 reconstruit sur 661ef1f (`2ccdb17`, branche locale `paquet-v2-sur-p0`, patch dans `docs/deploiement/paquets/`). Tests : unitaires 138/138, TS 0 ajoutée, build OK, simulateur 19/19, 4/4, 11/13 (connus). Soumis à validation. Prochaine action : procédure de renouvellement des identifiants fictifs (sans rechargement de structure), décisions D1–D8, Mo Ti-Péyi lot 01.
- 22 h 15 UTC : workflow privé, étapes `verifier_comptes` et `renouveler_comptes` (1bbcea1), vérification réussie (ouvrage 51 chapitres, 0 session, 0 compte réel). Renouvellement non lancé (attente fondatrice). Fonction d'import absente de bellaia-test. Décisions D1–D8 sur le Drive privé. Mo Ti-Péyi lot 01 : 20 fiches découpées et inventoriées (scratchpad `motipeyi_lot01/`), intégration à la bibliothèque à faire.
- Prochaine action : intégration Mo Ti-Péyi lot 01 (statuts privés, base de test), analyse des 1 418 erreurs TS comme dette (risques réels), inventaire des jeux.

## 08/12, 23 h 15 UTC : retour de recette P0 (19/20), BSH Edit, accès fictifs
- Renouvellement exécuté (9 comptes, ouvrage intact), contrôles RLS par profil validés, fiches de recette écrites.
- BSH Edit : jamais déployé (pas une régression du P0). Candidat `31fa23d` (branche locale `paquet-bsh-edit-sur-v2`, patch dans `docs/deploiement/paquets/`), 10/10 sur la navigation de production.
- Visuels : prix du V 114,90 € appliqué ; pieuvre en attente (photo originale renvoyée).
- Prochaine action : GO de la fondatrice (paquet v2 + BSH Edit, puis migration 0129 avec sauvegarde « COMPLET »), finalisation éditoriale (Drive privé), Mo Ti-Péyi lot 01.

## 09/12, 02 h 45 UTC : partage des documents, sans IA, maquettes, lot v3
- Partage des documents (`3dd8c91`), moteur interne sans IA (`fc99d57`) : branche, tests verts.
- Lot v3 `2b4ee8c` (worktree `scratchpad/paquet`, branche locale `paquet-v3-partage-bsh-edit`) : tout est vert. Patch dans `docs/deploiement/paquets/`.
- v2 : poussée vers `main` refusée par la couche de sécurité (confirmation directe de la fondatrice nécessaire).
- Sauvegarde COMPLÈTE du 09/12 vérifiée et restaurée. Renouvellement des comptes fictifs avec empreintes : identique.
- Maquettes : https://claude.ai/artifact/8GKTtfzjKWaHrw7tNZnbLV
- Prochaine action : déploiement sur confirmation ; finalisation éditoriale ; Mo Ti-Péyi lot 01 ; dette TypeScript ; inventaire des jeux.

## 09/12, 12 h UTC : atelier de production pédagogique (Bella'Studio Éditions), en cours
- Fait :
  - règles pures `src/modules/editions/atelier/regles.ts` (16 niveaux, 11 matières, 9 supports, circuit en 10 statuts, classement par métadonnées avec confiance, doublons sha256, collections incomplètes, packs, quota 1 Go, droits des sources, contrôle des archives) ; tests 40/40 ;
  - migration `0159_atelier_pedagogique.sql` et son retour arrière ; **appliquée sur bellaia-test uniquement** (succès) ;
  - bibliothèques gratuites ajoutées : pdf-lib 1.17.1, fflate 0.8.2, pdfjs-dist 4.10.38 ; worker dans `public/pdfjs/`.
- En attente : scénarios d'accès par profil sur bellaia-test. Le serveur Supabase a demandé une confirmation, restée sans réponse ; le script est prêt (transaction annulée, aucune donnée conservée).
- Reste : écrans (boîte à idées, bibliothèque, import fractionné, production), raccordement à Voice Studio et aux missions, tests simulateur, retour arrière 0159 rejoué sur base jetable.
