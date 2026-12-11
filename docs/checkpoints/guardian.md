# Checkpoint : Bellaïa Guardian (10/12/2026)

## Fichiers
- `supabase/tests/restauration/verifier_restauration.sh` : classement des erreurs, seconde passe limitée aux déclencheurs, métadonnées du stockage, fidélité de la structure.
- `supabase/sauvegarde/references_production.sh`, avec `structure.csv` et `publication.txt`.
- `supabase/tests/restauration/jeu_essai/` et `tester_classement.sh`.
- `src/lib/guardian/evaluation.ts` et `client.ts`.
- `src/app/api/guardian/route.ts`.
- `src/modules/guardian/TableauGuardian.tsx`.
- Intentions et cerveau de l'assistante (question `guardian`), navigation (`guardian`), `BellaiaApp` et registre des fonctionnalités.
- Dépôt privé : `sauvegarde.yml`, qui épingle les outils sur b85616a et contient le job `etat`, avec le fichier `etat/guardian.json`.

## Tests
- `tests/unit/t_guardian.js` : 34/34. Simulateur iPhone 13 `tests/iphone/t_guardian.js` : 13/13 (captures `docs/guardian/captures/`). Non-régression : `t_voix` 21/21, `t_signature` 23/23.
- Intentions : 31/31. Navigation : 12/12. Mémoire : 14/14. Moteur interne : 67/67.
- `tester_classement.sh` : conforme.
- `tsc` : 0 erreur.
- Sauvegardes réelles : 48609410407 (ÉCARTS : 29, défauts du contrôle mis au jour), puis 48622913279 (COMPLET).

## Progression
- FAIT :
  - audit des erreurs de restauration ;
  - correction de l'erreur 403 (environnement « Bellaïa Guardian » et nouvelle tâche planifiée) ;
  - écran Guardian, questions vocales et documentation ;
  - dossier du lot A2.
- RESTE :
  - jeton `GUARDIAN_GITHUB_TOKEN` (action de la fondatrice) ;
  
  - lecture des quotas en direct ;
  - contrôle des droits par entreprise.

## Prochaine action
Reprise des chantiers bellaia-test.

## 11/12/2026
- G1 validé. Guardian : 8 questions de plus, solutions et missions, jeton « Contents » seul, expiration surveillée (53/53).
- A2-0 : interrupteur fondatrice ; recettes production avec et sans interrupteur. A2 sur bellaia-test : 12 migrations appliquées.
- Prochaine action : sur GO A2-0 et A2-1, appliquer la procédure commune ; sinon, parcours métier des 4 pôles.

## 11/12/2026 (production)
- A2-0, A2-1 et A2-2 déployés : cf35a27, migrations 0155, 0157, 0162 et 0163, jeux chargés. Preuves : MISE_EN_PRODUCTION_A2_0_1_2_2026-12-11.md.
- Prochaine action : recette iPhone (fondatrice) ; parcours métier des 4 pôles.
