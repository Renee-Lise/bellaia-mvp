// ═══════════════════════════════════════════════════════════
// Vérification du statut d'un paiement SumUp : règles pures (04/12/2026).
// - Référence validée (format, longueur) avant toute requête.
// - Limitation des requêtes par compte (fenêtre glissante, mémoire de l'instance serveur :
//   protection de premier niveau, qui ne remplace pas une limitation centralisée).
// - Correspondance des statuts SumUp → Bellaïa.
// Testé : tests/unit/t_paiements_verification.js
// ═══════════════════════════════════════════════════════════

export const STATUT_MAP: Record<string, string> = {
  PAID: "reçu", PENDING: "en_attente",
  FAILED: "annulé", CANCELLED: "annulé",
  EXPIRED: "annulé", REFUNDED: "remboursé",
};
export const statutBellaia = (sumup: string | null | undefined) => STATUT_MAP[String(sumup || "").toUpperCase()] || "en_attente";

/** Référence acceptée : 1 à 128 caractères parmi lettres, chiffres, tiret, soulignement, point. */
export function referenceValide(v: string | null | undefined): boolean {
  return typeof v === "string" && /^[A-Za-z0-9._-]{1,128}$/.test(v);
}

/** Choisit le critère de recherche : la référence interne d'abord, sinon l'identifiant SumUp. */
export function critere(ref: string | null, checkoutId: string | null): { colonne: "reference" | "provider_ref"; valeur: string } | { erreur: string } {
  if (!ref && !checkoutId) return { erreur: "Paramètre requis : ref ou checkout_id." };
  const v = ref || checkoutId;
  if (!referenceValide(v)) return { erreur: "Référence invalide." };
  return ref ? { colonne: "reference", valeur: ref } : { colonne: "provider_ref", valeur: checkoutId as string };
}

export type Limiteur = { autoriser: (cle: string, maintenant?: number) => boolean };
/** Fenêtre glissante : au plus `max` requêtes par `fenetreMs` et par clé. */
export function creerLimiteur(max = 20, fenetreMs = 60_000): Limiteur {
  const traces = new Map<string, number[]>();
  return {
    autoriser(cle: string, maintenant = Date.now()) {
      const t = (traces.get(cle) || []).filter(x => maintenant - x < fenetreMs);
      if (t.length >= max) { traces.set(cle, t); return false; }
      t.push(maintenant); traces.set(cle, t);
      if (traces.size > 5000) { for (const k of traces.keys()) { traces.delete(k); if (traces.size <= 4000) break; } }
      return true;
    },
  };
}
