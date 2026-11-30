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

## 4. Turnstile (Cloudflare, gratuit) — intégré le 30/11, NON activé

**Développé et testé** (simulateurs) ; **non déployé** ; **non activé** dans Supabase.

| Parcours | Transmission du jeton | Test |
|---|---|---|
| Connexion | `EcranConnexion` → `/api/auth/login` → `signInWithPassword({ options: { captchaToken } })` | Simulateurs 18/18 (avec faux service exigeant le jeton) |
| Inscription | `EcranConnexion` → `/api/auth/signup` → `signUp({ options: { captchaToken } })` | idem |
| Revérification avant changement de mot de passe | `verifierMotDePasseActuel` → `gotrue_meta_security.captcha_token` | Unitaire `t_captcha.js` 9/9 |
| Mot de passe oublié | `demanderReinitialisation` → `gotrue_meta_security.captcha_token` | idem |

Comportements vérifiés : sans vérification, l'envoi est bloqué côté application avec un message clair ; le jeton est à usage unique (le widget se réinitialise après chaque tentative) ; un jeton refusé par Supabase affiche « La vérification anti-robot a échoué… » ; **sans clé de site configurée, l'écran est strictement identique à aujourd'hui** (3/3 : aucun widget, aucun jeton, aucun appel à Cloudflare). Aucune dépendance npm ajoutée (script officiel `challenges.cloudflare.com/turnstile/v0/api.js?render=explicit`).

### Ordre d'activation (impératif, sinon plus personne ne peut se connecter)
1. Fondatrice : tableau de bord Cloudflare → Turnstile → créer un widget (gratuit) pour les domaines de production et de prévisualisation ; noter la **clé de site** (publique) et la **clé secrète**.
2. Vercel : variable `NEXT_PUBLIC_TURNSTILE_SITE_KEY` = clé de site (Preview d'abord, puis Production), puis déploiement de l'application (lot A). Contrôle : le widget apparaît sur l'écran de connexion ; on se connecte normalement (Supabase ignore le jeton tant que le CAPTCHA n'y est pas activé).
3. Seulement ensuite : Supabase → Authentication → Attack Protection → Enable CAPTCHA protection → Turnstile → coller la **clé secrète** (jamais dans le dépôt ni dans une conversation).
4. Contrôle : connexion, inscription, mot de passe oublié, changement de mot de passe depuis le téléphone. Retour arrière : désactiver le CAPTCHA dans Supabase (immédiat).

Clés de test officielles Cloudflare (documentation consultée le 30/11/2026) : site `1x00000000000000000000AA` (réussit toujours), secrète `1x0000000000000000000000000000000AA` ; jeton factice `XXXX.DUMMY.TOKEN.XXXX`.

## 5. Limites du contrôle « mots de passe divulgués » (Pwned Passwords) côté application

1. **Contournable par un appel direct** au service d'authentification (sans passer par l'application) : seul le réglage Supabase Pro « Prevent use of leaked passwords » est appliqué côté serveur d'authentification. Le CAPTCHA (§4) réduit les inscriptions automatisées mais n'empêche pas un humain de contourner l'application.
2. **Appliqué uniquement à l'inscription et au changement / à la réinitialisation du mot de passe** : les comptes existants ne sont pas contrôlés, et la connexion ne l'est pas.
3. **Fonctionnement en mode « ouvert » en cas de panne** : si le service ne répond pas (délai de 4 s), le mot de passe est accepté (« non vérifié ») et l'événement est journalisé côté serveur à l'inscription. Choix délibéré pour ne pas bloquer les inscriptions ; à revoir si la fondatrice préfère bloquer.
4. **Couverture limitée** au corpus de fuites connu du service : un mot de passe faible mais jamais divulgué passe ce contrôle (la règle de robustesse de l'application reste appliquée).
5. **Données transmises** : seuls les 5 premiers caractères de l'empreinte SHA-1, depuis le serveur (inscription) ou depuis le navigateur de la personne (changement de mot de passe). Aucun mot de passe ni empreinte complète. Conditions d'utilisation et limites de débit du service : **non vérifiées** (site haveibeenpwned.com non consulté dans cette session).
6. **Dépendance à un service tiers gratuit** sans engagement de disponibilité.
