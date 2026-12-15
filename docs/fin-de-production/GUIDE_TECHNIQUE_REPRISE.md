# Guide technique de reprise (pour un autre assistant ou un développeur)

## Architecture
- **Next.js 15 / React 19 / TypeScript** (`strict: false`, 0 erreur exigée). Application principale : `src/components/BellaiaApp.tsx`. Les modules sont chargés à la demande par `ModuleEquipe` (nom → `import(...)`).
- **Interface Signature** (fondatrice) :
  - navigation dans `src/modules/signature/navigation.ts` (5 entrées : Accueil, Pôles, Bellaïa, Fichiers, Compte) ;
  - les pages sont déclarées dans `PAGES_SIGNATURE`.
- **Modules** : `src/modules/<domaine>`. Règles métier pures dans `src/lib/*` et `src/modules/*/[règles].ts`, testées par `tests/unit/*.js` (chargeur `tests/unit/charger_ts.js`).
- **Routes serveur** : `src/app/api/**/route.ts`. Les routes fondatrice vérifient le jeton puis `profiles.role = 'fondatrice'`.

## Environnements
| Environnement | Où |
|---|---|
| Production | branche `main` → Vercel projet **bellaia-1.1.** → bellaia-11-azure.vercel.app ; Supabase `juewoennvtumkgbrbhme` (PostgreSQL 17) |
| Test | Supabase **bellaia-test** `ypxqpecnrxxpqqmnngkz` |
| Développement | branche de session ; prévisualisations Vercel |

Le second projet Vercel « bellaia-mvp » échoue à chaque déploiement : il n'est **pas** la production.

## Variables d'environnement (noms seulement, aucune valeur ici)
- **Publiques** : NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, NEXT_PUBLIC_APP_URL, NEXT_PUBLIC_URL_PRODUCTION, NEXT_PUBLIC_VERSION_APP, NEXT_PUBLIC_VERSION_DATE, NEXT_PUBLIC_ENVIRONNEMENT, NEXT_PUBLIC_VERCEL_ENV, NEXT_PUBLIC_SIGNATURE_FONDATRICE, NEXT_PUBLIC_CAISSE_VISIBLE, NEXT_PUBLIC_CAISSE_REELLE, NEXT_PUBLIC_BSH_CARTE_EN_LIGNE, NEXT_PUBLIC_VAPID_PUBLIC_KEY, NEXT_PUBLIC_TURNSTILE_SITE_KEY, NEXT_PUBLIC_WA_NUMBER, NEXT_PUBLIC_TEL_DISPLAY, NEXT_PUBLIC_NOM_ENT, NEXT_PUBLIC_EMAIL, NEXT_PUBLIC_ADRESSE, NEXT_PUBLIC_VILLE, NEXT_PUBLIC_PAYS, NEXT_PUBLIC_BRANCHE, NEXT_PUBLIC_SQUARE_BOOKING_URL.
- **Serveur (secrets, jamais affichés)** : SUPABASE_SERVICE_ROLE_KEY, CRON_SECRET, ANTHROPIC_API_KEY, OPENAI_API_KEY, VAPID_PRIVATE_KEY, GUARDIAN_GITHUB_TOKEN, STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, STRIPE_BOUTIQUE_SECRET_KEY, STRIPE_BOUTIQUE_WEBHOOK_SECRET, SUMUP_ACCESS_TOKEN, SUMUP_CLIENT_ID, SUMUP_CLIENT_SECRET, SUMUP_MERCHANT_CODE, SUMUP_API_URL, SUMUP_CALLBACK_URL, SUMUP_SUCCESS_URL, SUMUP_CANCEL_URL.
- **Commutateurs** : STRIPE_ACTIF, BOUTIQUE_ACTIVE, BOUTIQUE_VENTE_REELLE, BSH_MEMBERS_WA_LINK, BSH_LOUNGE_WA_LINK, CONCORDE_*.
- **Tests uniquement** : BELLAIA_HORLOGE_TEST, lue seulement hors Vercel.

## Migrations
- Fichiers : `supabase/migrations/NNNN_*.sql`, retour arrière dans `rollback/`. **Ne jamais lancer `supabase db push`.**
- Production : jusqu'à 0168 (plus les migrations historiques).
- Préparées et testées, non appliquées : 0169, 0170, 0171, ainsi que les vagues A2 (`docs/deploiement/DOSSIER_LOT_A2.md`).
- Méthode :
  1. essai sur bellaia-test, retour arrière et réexécution ;
  2. sauvegarde complète avec verdict COMPLET ;
  3. GO de la fondatrice ;
  4. application ;
  5. contrôles.

## Déploiement (protocole du 15/12, `docs/deploiement/PROTOCOLE_MISE_EN_PRODUCTION.md`)
1. Constituer le lot sur `origin/main` par reprise des commits un par un (`cherry-pick -x`), en excluant la documentation de la branche.
2. Contrôles : TypeScript 0 après chaque lot, tests unitaires, build de simulation, tests simulateur sur ce build, recherche de secrets.
3. Avance rapide de `main` (`git push origin <lot>:main`). Jamais de réécriture d'historique.
4. Vérifier : déploiement Vercel READY, `/api/version` = commit attendu, erreurs d'exécution, routes protégées (401).
5. Consigner dans le registre.

## Sauvegarde et restauration
- Workflow GitHub de sauvegarde quotidienne (dépôt privé), chiffré. Restauration : `.github/workflows/restore-bellaia.yml`.
- Preuve de référence : exécution 48907248105 (COMPLET).

## Tests
- Unitaires : `node tests/unit/<fichier>.js`.
- Simulateur :
  1. `NEXT_PUBLIC_SUPABASE_URL=http://localhost:54337 … npx next build` ;
  2. `node tests/iphone/mockapp.js &` ;
  3. `npx next start -p 3160` ;
  4. `node tests/iphone/<test>.js`.
- Obsolètes, à réécrire : `t_exig`, `t_boutons` (interface antérieure à Signature).

## Règles intangibles
Elles sont dans `CLAUDE.md` :
- aucune migration ni mise en production sans GO ;
- aucune dépense ;
- aucun secret ni texte 18+ dans le dépôt ;
- adultes et jeunesse séparés ;
- produits sous alerte sanitaire bloqués ;
- caisse réelle fermée ;
- distinguer simulateur et iPhone réel.
