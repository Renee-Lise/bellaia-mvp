# Lot S — sécurité de l'authentification (autorisation SÉPARÉE, non déployé)

**Contenu** (`lot_S_securite.patch`, 4 fichiers, empreinte SHA-256 commençant par `06f2bbd500d03590`) :
- `src/lib/securiteCompte.ts` : robustesse des mots de passe, refus des mots de passe divulgués (Pwned Passwords, k-anonymat), revérification, réinitialisation.
- `src/lib/captcha.ts` : transmission du jeton anti-robot si présent (sans effet tant que l'écran n'envoie pas de jeton).
- `src/app/api/auth/signup/route.ts` : robustesse + mots de passe divulgués refusés à l'inscription.
- `src/app/api/auth/login/route.ts` : messages d'erreur traduits ; jeton anti-robot transmis s'il est présent.

**Ce que le lot S ne contient pas** : le widget Turnstile (écran de connexion, dans `BellaiaApp.tsx`, livré avec le lot A). **Ne pas activer le CAPTCHA dans Supabase avec le lot S seul.**

## Vérifications faites (30/11/2026, sur une copie de `main` 0b3c20a)
| Contrôle | Résultat |
|---|---|
| Application du correctif sur 0b3c20a | Sans conflit |
| TypeScript | 1 418 erreurs avant et après (aucune dans les 4 fichiers du lot) |
| Compilation de production (`next build`) | Réussie (code 0) |
| Tests unitaires du code du lot | `t_securite_compte` 18/18, `t_captcha` 9/9 |
| Variables d'environnement nécessaires | Aucune |
| Migration nécessaire | Aucune |

## Déploiement (UNIQUEMENT après « GO lot S » de la fondatrice)
1. Branche `deploiement/lot-S` créée depuis `main`, correctif appliqué, commit, prévisualisation Vercel.
2. Contrôles sur la prévisualisation depuis le téléphone : connexion normale ; inscription avec un mot de passe trop court refusée ; inscription avec un mot de passe très répandu refusée avec « figure dans des fuites de données publiques » ; inscription avec un mot de passe solide acceptée.
3. Fusion dans `main` (production) seulement après ces contrôles.

## Retour arrière
Vercel → Deployments → déploiement de production précédent → Promote to Production (immédiat), puis `git revert` du commit sur `main`. Aucune donnée touchée.
