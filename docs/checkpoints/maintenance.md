# Checkpoint — Mode maintenance et disponibilité (16/12/2026, nuit)
- PROD : 0177 appliquée (sauvegardes avant/après COMPLET) ; code déployé `main` 3ccfad5 (lot B1) ; contrôle serveur INACTIF (aucune variable BELLAIA_DISPONIBILITE_* dans Vercel ; /api/disponibilite/etat = actif false).
- Tests : unitaires 50/50 ; simulateur 64/64 (branche et lot) ; bellaia-test 40/40 ; copie réelle 2/2 + retours 2/2 ; 14/14 comptes identifiés en production.
- Fichiers clés : src/middleware.ts, src/lib/disponibilite{Service,Routes}.ts, src/lib/sessionServeur.ts, src/modules/disponibilite/*, src/app/maintenance/connexion, src/app/api/disponibilite/etat, supabase/migrations/0177_*.
- Blocages : activation réelle = autorisation spécifique de la fondatrice (poser BELLAIA_DISPONIBILITE_ACTIVE=1 puis redéployer) ; verrou des écritures directes au niveau base = migration dédiée (GO) si souhaité ; test sur iPhone physique non fait.
- Prochaine action : recette de la fondatrice sur iPhone (Compte → Administration → Disponibilité et maintenance), puis décision d'activation.
