// ═══════════════════════════════════════════════════════════
// Anti-robot Cloudflare Turnstile (gratuit) pour l'authentification Supabase — règles pures.
// • Actif seulement si la clé de site PUBLIQUE est configurée (NEXT_PUBLIC_TURNSTILE_SITE_KEY) ; la clé
//   secrète se saisit UNIQUEMENT dans le tableau de bord Supabase (jamais dans le dépôt ni dans Vercel).
// • Ordre sûr : 1) déployer l'application avec la clé de site (le jeton est envoyé, ignoré tant que Supabase
//   n'exige rien) ; 2) seulement ensuite activer le CAPTCHA dans Supabase.
// • Le jeton est à usage unique : le composant est réinitialisé après chaque tentative.
// Testé : tests/unit/t_captcha.js ; parcours : tests/iphone/t_auth_turnstile.js
// ═══════════════════════════════════════════════════════════
export const cleSiteTurnstile = () => process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "";
export const captchaActif = () => !!cleSiteTurnstile();

/** Corps d'un appel direct au service d'authentification (GoTrue), avec le jeton si présent. */
export function avecCaptcha<T extends Record<string, unknown>>(corps: T, jeton?: string | null): T & { gotrue_meta_security?: { captcha_token: string } } {
  return jeton ? { ...corps, gotrue_meta_security: { captcha_token: jeton } } : corps;
}
/** Avant l'envoi : si l'anti-robot est actif, un jeton est obligatoire. */
export function controleCaptcha(actif: boolean, jeton: string | null | undefined): { ok: true } | { ok: false; message: string } {
  return !actif || jeton ? { ok: true } : { ok: false, message: "Validez d'abord la vérification anti-robot (case « Je suis humain »)." };
}
/** Traduction des refus du service d'authentification liés au CAPTCHA (messages GoTrue). */
export function messageAuth(brut: string | null | undefined): string {
  const m = (brut || "").toLowerCase();
  if (/captcha/.test(m)) return "La vérification anti-robot a échoué ou a expiré. Recommencez la vérification puis réessayez.";
  if (/invalid login credentials/.test(m)) return "Adresse e-mail ou mot de passe incorrect.";
  if (/email not confirmed/.test(m)) return "Confirmez d'abord votre adresse e-mail (lien reçu par e-mail).";
  if (/rate limit|too many/.test(m)) return "Trop de tentatives. Patientez quelques minutes puis réessayez.";
  return brut || "Authentification échouée.";
}
