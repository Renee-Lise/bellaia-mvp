# Checkpoint : intervention prioritaire du 04/12/2026

## Fait
- Confinement : bellaia-1.1. en « Standard Protection » (réglé ~00 h 39 UTC). Contrôle anonyme de 501 adresses : seuls les domaines officiels répondent ; anciens déploiements 302, 404 ou 410. Preuves dans le dépôt privé (`securite/preuves/`).
- bellaia-test : connexion OK. Structure chargée (203 tables, 0 sans RLS, 333 politiques, 94 fonctions, 43 déclencheurs). 8 comptes fictifs avec leur rôle, 8 compartiments, 0 fichier, 0 compte réel.
- Routes IA : garde commune `src/lib/gardeIA.ts` (plafond réservé avant l'appel, fermé par défaut, taille des entrées), commit `a386fa5`, tests 22/22.
- Vague 2 lancée sur bellaia-test (commit a386fa5) ; étape « migrations » ajoutée au workflow privé.

## En cours
- Correctif SumUp verify-status (authentification + propriété).
- 0158 et scénarios sur bellaia-test.

## Prochaine action
Lire le résultat de la vague 2, lancer `etape=migrations liste=0158_voice_studio scenarios=0158_voice_studio`, puis le correctif SumUp.
