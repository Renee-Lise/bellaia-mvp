# Point de reprise : Mon grand cahier GS-CP (14/12/2026)

## Fichiers
- **Code** : `src/modules/editions/gscp/{regles.ts,CahierGSCP.tsx}`, `src/app/api/pedago/gscp/{route.ts,verifier/route.ts,fichier/route.ts}`, `src/lib/pedagoServeur.ts`, `src/modules/signature/navigation.ts`, `src/components/BellaiaApp.tsx`.
- **Base** : `supabase/migrations/0172_pedago_cahiers.sql` (et son retour arrière), `supabase/tests/0172_pedago/`.
- **Scripts** : `scripts/pedago/{importer_gscp.js,controler_gscp.py,matrice_gscp.py}`.
- **Tests** : `tests/unit/t_gscp.js`, `tests/iphone/t_gscp.js`.
- **Documentation** : `docs/editions/gscp/GSCP_INTEGRATION.md`.

## Tests
- Unitaires : 24/24, et 26/26 avec le vrai catalogue.
- Base jetable : 26/26.
- Simulateur : 22/22.
- Non-régression : OK.
- TypeScript : 0 erreur.

## Progression
- **Développé et testé** : écran, routes, migration, import, contrôle automatique.
- **Non fait** :
  - application de 0172 sur bellaia-test (l'outil Supabase demande une confirmation) ;
  - dépôt des fichiers dans le compartiment privé ;
  - préversion privée ;
  - iPhone physique.

## Blocages
- Google Doc joint par la fondatrice inaccessible : il n'est pas visible depuis le compte Drive connecté.
- Le SQL d'import fait 292 Ko : il passe par psql (base jetable), pas par l'outil MCP.

## Prochaine action
1. Une fois l'autorisation obtenue, appliquer 0172 sur bellaia-test.
2. Importer, en lots, puis déposer les fichiers avec la clé de service de bellaia-test côté serveur.
3. Préparer une préversion privée et faire la recette sur iPhone.
