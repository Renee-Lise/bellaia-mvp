# Checkpoint : Bellaïa Caisse (11/12/2026)

## Fichiers
- `src/modules/caisse/regles.ts`, `donnees.ts`, `CaisseTactile.tsx`.
- Migration `0165_bellaia_caisse.sql` et son retour arrière.
- Tests : `tests/unit/t_caisse.js`, `tests/iphone/t_caisse.js`, `supabase/tests/0165_caisse/scenarios.sql`.

## Tests
- Règles : 30/30.
- bellaia-test : 19/19.
- Simulateur iPhone 13 en configuration production : 13/13 (entraînement forcé en production, 0 écriture vers la base).
- Dossier fiscal : `docs/caisse/DOSSIER_FISCAL_CAISSE.md` et demande écrite `docs/caisse/DEMANDE_CONFIRMATION_SIE_COMPTABLE.md`.

## Reste à faire
- Liaison au terminal SumUp, après 0149 et l'application OAuth.
- Décrément des stocks à la vente.
- Remises saisies à l'écran.
- Statistiques de caisse.
- Envoi du ticket par e-mail.
- Avis de l'expert-comptable (NF525).

## Prochaine action
Brief quotidien automatique et centre des actions, puis Loyalty relié à la caisse.
