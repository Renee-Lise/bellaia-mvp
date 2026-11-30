# Protections de l'authentification sans offre Supabase Pro (30/11/2026)

Source : documentation officielle Supabase (Password security, Enable CAPTCHA Protection, Rate limits), consultée le 30/11/2026.
Seule la protection « Prevent use of leaked passwords » est réservée à l'offre Pro. Tout le reste ci-dessous est disponible sur l'offre gratuite.

## 1. Déjà en place dans le code (branche de travail, non déployé)

| Protection | Où | Test |
|---|---|---|
| **Mots de passe divulgués refusés (alternative gratuite à l'option Pro)** : service public Pwned Passwords, k-anonymat (seuls 5 caractères de l'empreinte SHA-1 sont envoyés ; jamais le mot de passe) | `src/lib/securiteCompte.ts` (`motDePasseCompromis`) ; inscription `api/auth/signup` ; changement et réinitialisation du mot de passe (`changerMotDePasse`) | `tests/unit/t_securite_compte.js` 18/18 |
| Robustesse : 12 caractères, lettres et chiffres, différent de l'e-mail et de l'ancien | `evaluerMotDePasse` (serveur et écran) | idem |
| Changement de mot de passe après vérification du mot de passe actuel ; limitation locale des essais ; sessions révoquées côté serveur | `securiteCompte.ts`, `SecuriteCompte.tsx` | idem |

**Limite à connaître :** une inscription envoyée directement au service d'authentification (sans passer par l'application) échappe au contrôle des fuites. Seule l'option Pro, ou un CAPTCHA (§2), réduit ce risque. Si le service Pwned Passwords ne répond pas, le contrôle renvoie « non vérifié » : l'inscription n'est pas bloquée et l'événement est journalisé côté serveur.

## 2. Réglages gratuits à activer par la fondatrice (tableau de bord Supabase, depuis le téléphone)

| Réglage | Chemin | Valeur conseillée | Risque pour les comptes existants |
|---|---|---|---|
| Longueur minimale | Authentication → Sign In / Providers → Email → Password security | **12** (même règle que l'application) | Aucun : s'applique aux nouveaux mots de passe |
| Caractères requis | même écran | **Letters and digits** | Aucun |
| Changement sécurisé du mot de passe | Authentication → Sign In / Providers → Email | Activer « Secure password change » | Faible : l'application revérifie déjà le mot de passe ; à tester une fois après activation |
| Limites de débit | Authentication → Rate Limits | Garder les valeurs par défaut | Aucun |
| CAPTCHA (Cloudflare Turnstile, gratuit) | Authentication → Attack Protection | **NE PAS activer avant le lot applicatif** : une fois actif, toute connexion sans jeton CAPTCHA est refusée, l'application actuelle serait bloquée | Élevé si activé trop tôt |

## 3. Prochain lot (préparé, non commencé)

Intégration de Turnstile dans les écrans d'inscription, de connexion et de réinitialisation (clé de site publique ; la clé secrète se saisit uniquement dans le tableau de bord Supabase, jamais dans le dépôt), puis activation du CAPTCHA.
