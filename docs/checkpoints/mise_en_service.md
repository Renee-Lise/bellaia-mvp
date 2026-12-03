# Checkpoint — sprint « mise en service » (30/11/2026, soir)

**Développements gelés** (consigne de la fondatrice) ; checkpoints et backlog conservés. En attente des autorisations.
Condition ajoutée avant migrations générales : tester 0142, 0134a et le retour arrière privé de 0138 avec la chaîne complète (non fait).

| Point | État | Preuve / fichier | Prochaine action |
|---|---|---|---|
| 1. Sauvegarde COMPLET | **FAIT le 02/12/2026 : COMPLET** (run 46804303025, dépôt privé) | `docs/checkpoints/sauvegarde.md` | Prochaine étape : 5 bis puis GO de la fondatrice |
| 2. 0134a puis lot S | Prêts, autorisations séparées | Drive privé (0134a) ; `lot_S/` inchangé depuis 2c03a3e ; production 0b3c20a | « GO 0134a », « GO lot S » |
| 3. Migrations | 27 en attente (25 testées + 0142 + 0134a), aucune en production, dépendances OK, 131 écarts attribués | `docs/deploiement/RAPPROCHEMENT_MIGRATIONS.md` | Après COMPLET : vagues |
| 4. Lot A + Turnstile | Prêts (contrôle : 0 sans garde, 34/34, TypeScript 0, compilation OK) | `LOTS_DEPLOYABLES.md`, `MISE_EN_SERVICE.md` §5 | « GO lot A », widget Cloudflare |
| 5. Activation progressive + tests réels | Plan et grille prêts | `MISE_EN_SERVICE.md` | Tests sur vos appareils |
| 6. 25 documents | Bloqués : 27 références non lisibles automatiquement | `docs/documents/REFERENCES_A_LIRE.md` | API PISTE (gratuite) ou lecture humaine |
| 7. Elsa + SumUp | Préparés, non exécutés | `docs/vildor/…`, `MISE_EN_SERVICE.md` §8 | Après migrations + accords |

## 02/12/2026 (soir) — reprise contrôlée
- Étape 5 bis conforme (27/27, 551/551, retours arrière 27/27) ; kit et détails au Drive privé.
- Plan des vagues : `docs/deploiement/VAGUES_MIGRATIONS.md` (V0 = 0134a ; lot A avant V1).
- Plan par pôle et calendrier : `docs/deploiement/MISE_EN_SERVICE.md`.
- Prochaine action : attendre « GO 0134a » puis « GO lot A ». Aucune migration appliquée.

## 03/12/2026 — V0 faite
- 0134a appliquée le 02/12 (23:54 UTC) après sauvegarde COMPLET ; contrôles conformes ; fiche et retour sûr au Drive privé.
- Répétition PostgreSQL 17 sur copie de sauvegarde : 25/25 ; lot A prêt (`RECETTE_LOT_A.md`) ; offre Food en brouillon.
- Prochaine action : attendre « GO lot A ». Aucune autre migration.

## 03/12/2026 — images publiques et médiathèque privée
- 10 images : vérification visuelle de la fondatrice + correspondance (dimensions, empreintes) et OCR : aucun prénom dans les images ; prénoms dans 24 papeteries privées (détail au Drive privé).
- Plan de transfert vers une médiathèque privée : `docs/events/PLAN_MEDIATHEQUE_PRIVEE.md` (à valider ; rien déplacé).
- Lot A : candidat inchangé (`4a91257`).
