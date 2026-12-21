// ═══════════════════════════════════════════════════════════
// Application installée (PWA) : règles pures (04/12/2026).
//
// Anomalie constatée : l'icône Bellaïa de l'écran d'accueil de l'iPhone ouvrait la PRÉVERSION de test
// (base de test isolée, comptes fictifs uniquement) ; les identifiants réels y étaient refusés
// (« Adresse e-mail ou mot de passe incorrect »), alors qu'ils fonctionnent sur l'application officielle.
// Une application installée garde l'adresse depuis laquelle elle a été ajoutée : elle ne « suit » pas la production.
//
// Correctifs durables :
//  • la préversion a sa propre identité d'application (nom « Bellaïa TEST », manifeste distinct) : elle ne peut
//    plus être confondue avec l'application officielle sur l'écran d'accueil ;
//  • un refus d'identifiants hors production l'explique et renvoie vers l'application officielle ;
//  • une session enregistrée pour une AUTRE base que celle servie est écartée au démarrage (anciennes configurations) ;
//  • la réinitialisation du cache ne supprime que ce qui est reconnu comme cache : brouillons, session,
//    panier, parties en cours et préférences sont conservés ;
//  • les mises à jour arrivent sans réinstallation (le service worker ne met rien en cache ; /api/version détecte
//    une nouvelle mise en ligne et propose de recharger).
// Testé : tests/unit/t_pwa.js
// ═══════════════════════════════════════════════════════════
import type { Environnement } from "./environnement";

/** Adresse de l'application officielle (production). Modifiable par variable publique si un domaine propre est ajouté. */
export const URL_PRODUCTION = process.env.NEXT_PUBLIC_URL_PRODUCTION || "https://bellaia-11-azure.vercel.app";

// Identifiants PUBLICS des projets Supabase (ils figurent déjà dans le code envoyé au navigateur).
const REF_PRODUCTION = "juewoennvtumkgbrbhme";
const REF_TEST = "ypxqpecnrxxpqqmnngkz";

export type Base = "production" | "test" | "locale" | "inconnue";

/** Identifiant de projet Supabase d'une adresse (« xxxx.supabase.co » → « xxxx »), sinon null. */
export function refSupabase(url: string | null | undefined): string | null {
  const m = String(url || "").match(/^https?:\/\/([a-z0-9]{20})\.supabase\.co/i);
  return m ? m[1].toLowerCase() : null;
}

/** Base réellement utilisée par cette version de l'application. */
export function baseDe(url: string | null | undefined): Base {
  const u = String(url || "");
  if (!u) return "inconnue";
  if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i.test(u)) return "locale";
  const r = refSupabase(u);
  if (r === REF_PRODUCTION) return "production";
  if (r === REF_TEST) return "test";
  return "inconnue";
}

export function libelleBase(b: Base): string {
  return b === "production" ? "Base réelle (production)" : b === "test" ? "Base de test isolée (comptes fictifs uniquement)" : b === "locale" ? "Base locale (poste de développement)" : "Base non identifiée";
}

/** Libellé court de l'environnement pour le diagnostic. */
export function libelleEnv(env: Environnement, base: Base): string {
  if (env === "production") return "Production (application officielle)";
  if (env === "preversion") return base === "test" ? "Test (préversion reliée à la base de test)" : "Préversion";
  return "Développement (local)";
}

/**
 * Message affiché quand les identifiants sont refusés. Hors production, il dit clairement que les comptes réels
 * n'existent pas ici et donne l'adresse de l'application officielle. Le message d'origine n'est jamais masqué.
 */
export function messageConnexionRefusee(message: string, env: Environnement, base: Base, urlProduction = URL_PRODUCTION): string {
  const refus = /mot de passe incorrect|invalid login credentials/i.test(message);
  if (!refus || env === "production") return message;
  const ici = base === "test" ? "la version de TEST de Bellaïa (base de test isolée, comptes fictifs uniquement)" : "une préversion de Bellaïa, pas l'application officielle";
  return `${message} Attention : vous êtes sur ${ici}. Vos identifiants habituels ne fonctionnent que sur l'application officielle : ${urlProduction}`;
}

// ── Session enregistrée pour une autre base ────────────────────────────
/** Lit la charge utile d'un jeton (sans vérifier la signature : sert seulement à savoir de quelle base il vient). */
export function chargeJeton(jeton: string | null | undefined): Record<string, unknown> | null {
  const p = String(jeton || "").split(".")[1];
  if (!p) return null;
  try {
    const b64 = p.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(p.length / 4) * 4, "=");
    const txt = typeof atob === "function" ? atob(b64) : Buffer.from(b64, "base64").toString("binary");
    return JSON.parse(txt);
  } catch { return null; }
}

/**
 * Le jeton enregistré provient-il de la base actuellement servie ?
 * true = oui ; false = il vient d'une AUTRE base (session à écarter) ; null = impossible à dire (on ne touche à rien).
 */
export function jetonDeCetteBase(jeton: string | null | undefined, urlSupabase: string | null | undefined): boolean | null {
  const c = chargeJeton(jeton);
  const iss = c && typeof c.iss === "string" ? c.iss : "";
  if (!iss) return null;
  const refJeton = refSupabase(iss), refBase = refSupabase(urlSupabase);
  if (refJeton && refBase) return refJeton === refBase;
  try { return new URL(iss).host === new URL(String(urlSupabase)).host; } catch { return null; }
}

/** Clés de session de Bellaïa (conservées par la réinitialisation du cache, écartées si elles viennent d'une autre base). */
export const CLES_SESSION = ["bellaia_token", "bellaia_user", "bellaia_expiry", "bellaia_refresh"];

// ── Réinitialisation du cache ──────────────────────────────────────────
/** Seules ces clés sont des caches reconstruits automatiquement au prochain chargement. */
const CACHES: RegExp[] = [
  /^bellaia_centre_cache$/, /^bellaia_core_actions_cache$/, /^bellaia_library_cache$/,
  /^bellaia_badge_actions$/, /^bellaia_actions_liste$/, /^bellaia-voix-missions:/,
  /_cache$/i, /^cache[-_:]/i,
];
/** Toujours conservé, même si le nom contient « cache » : brouillons, session, saisies et sécurité. */
const PROTEGES: RegExp[] = [
  /^bellaia-voix:/,            // brouillons de l'espace vocal
  /brouillon|draft/i,          // tout brouillon, quel que soit le module
  /^bellaia_(token|user|expiry|refresh)$/, // session
  /^bellaia-panier$/,          // panier en cours
  /^bsh_(partie|duo_partie)_active$/, /^bsh-(club-local|monde)$/, /^bsh_salon_session$/, // parties et séances en cours
  /^ss_lecture_/,              // progression de lecture
  /^bellaia_mdp_echecs$/,      // compteur de sécurité
  /^bsh_age_verified$/,        // vérification d'âge
  /^bellaia-diagnostic$/,      // journal de diagnostic
  /^bellaia_voix_reglages_v1$/, // voix officielle de Bellaïa choisie et verrouillée
];

export type PlanReinitialisation = { supprimer: string[]; conserver: string[]; sessionsAutreBase: string[] };

/**
 * Plan de réinitialisation du stockage local : supprime les caches reconnus et les sessions d'une autre base Supabase
 * (« sb-<projet>-auth-token » d'un autre projet) ; conserve tout le reste, y compris les clés inconnues.
 */
export function planReinitialisation(cles: string[], urlSupabase: string | null | undefined): PlanReinitialisation {
  const refActuelle = refSupabase(urlSupabase);
  const supprimer: string[] = [], conserver: string[] = [], sessionsAutreBase: string[] = [];
  for (const k of cles) {
    const sb = k.match(/^sb-([a-z0-9]{20})-auth-token/i);
    if (sb && refActuelle && sb[1].toLowerCase() !== refActuelle) { supprimer.push(k); sessionsAutreBase.push(k); continue; }
    if (PROTEGES.some(r => r.test(k))) { conserver.push(k); continue; }
    if (CACHES.some(r => r.test(k))) { supprimer.push(k); continue; }
    conserver.push(k);
  }
  return { supprimer, conserver, sessionsAutreBase };
}

/** Nombre de brouillons conservés (affiché avant confirmation). */
export function nbBrouillons(cles: string[]): number {
  return cles.filter(k => /^bellaia-voix:/.test(k) || /brouillon|draft/i.test(k)).length;
}

// ── Mise à jour ────────────────────────────────────────────────────────
export type EtatVersion = "a_jour" | "mise_a_jour_disponible" | "inconnu";
/** Compare la version de l'écran à celle en ligne. « locale » ou absence de réponse : inconnu (jamais « à jour » par défaut). */
export function etatVersion(locale: string, serveur: string | null): EtatVersion {
  if (!serveur || serveur === "locale" || locale === "locale") return "inconnu";
  return serveur === locale ? "a_jour" : "mise_a_jour_disponible";
}

/** Mode d'ouverture : application installée (écran d'accueil) ou navigateur. */
export function modeAffichage(o: { standalone?: boolean; displayModeStandalone?: boolean }): "application_installee" | "navigateur" {
  return o.standalone === true || o.displayModeStandalone === true ? "application_installee" : "navigateur";
}
