// ═══════════════════════════════════════════════════════════
// Interrupteur des nouveaux visuels premium.
// • Prévisualisation (branches Vercel) et développement local : ACTIFS.
// • Production : INACTIFS tant que la fondatrice n'a pas donné son GO
//   (passer PREMIUM_PRODUCTION à true après validation).
// Les corrections de sécurité (rôles, aperçus réservés) ne dépendent PAS
// de cet interrupteur.
// ═══════════════════════════════════════════════════════════
export const PREMIUM_PRODUCTION = false;
// Environnement fixé à la COMPILATION par next.config.js (VERCEL_ENV, toujours fourni par Vercel) ; NEXT_PUBLIC_VERCEL_ENV en secours.
const ENVIRONNEMENT_COMPILE = process.env.NEXT_PUBLIC_ENVIRONNEMENT || process.env.NEXT_PUBLIC_VERCEL_ENV;
export const PREMIUM_ACTIF = ENVIRONNEMENT_COMPILE !== "production" || PREMIUM_PRODUCTION;
// Caisse (A2-7) : encaissements RÉELS interdits en production tant que la fondatrice n'a pas donné son GO
// (NEXT_PUBLIC_CAISSE_REELLE=1 posé sur Vercel à ce moment-là). Ailleurs (préversions sur bellaia-test) : autorisés.
export const CAISSE_REELLE_AUTORISEE = ENVIRONNEMENT_COMPILE !== "production" || process.env.NEXT_PUBLIC_CAISSE_REELLE === "1";
/** Sous-lot A2-0 : Bellaïa Signature pour la FONDATRICE seule en production (clientes, assistante, hôtes inchangés).
 *  Activé uniquement par la variable Vercel NEXT_PUBLIC_SIGNATURE_FONDATRICE=1 (GO de la fondatrice) ; retrait = variable supprimée + redéploiement. */
export const SIGNATURE_FONDATRICE_PRODUCTION = process.env.NEXT_PUBLIC_SIGNATURE_FONDATRICE === "1";

/** Palette de la coque fondatrice premium (identité Bellaïa : nuit, or champagne, rose poudré). */
export const COQUE_PREMIUM = { fond: "#10142b", barre: "#171c3a", ligne: "rgba(215,192,143,0.2)", or: "#d7c08f", doux: "rgba(248,243,234,0.62)", texte: "#f8f3ea", serif: "'Cormorant Garamond', 'Playfair Display', Georgia, serif" };
