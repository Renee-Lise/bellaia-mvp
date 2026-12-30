// ═══════════════════════════════════════════════════════════
// Coûts : règles communes à toutes les interfaces Bellaïa.
// Un coût absent, nul ou illisible n'est jamais affiché « 0 € » ni utilisé dans une marge :
// il est « À calculer » (calcul possible quand les données arriveront) ou « Non renseigné ».
// Marge sur prix de vente et taux de majoration du coût sont deux notions distinctes.
// ═══════════════════════════════════════════════════════════

export const A_CALCULER = "À calculer";
export const NON_RENSEIGNE = "Non renseigné";
/** Coût saisi à la main sur une recette, sans ticket ni fiche de coût : affiché mais toujours signalé. */
export const NON_VERIFIE = "saisi, non vérifié : à confirmer par vos tickets";

/** Coût réellement connu (> 0), sinon null. 0, vide, NaN, négatif = inconnu. */
export function coutConnu(v: unknown): number | null {
  if (v == null || v === "") return null;
  const n = typeof v === "number" ? v : Number(String(v).replace(",", "."));
  return isFinite(n) && n > 0 ? n : null;
}

export const euros = (n: number, decimales = 2) => n.toLocaleString("fr-FR", { style: "currency", currency: "EUR", minimumFractionDigits: decimales, maximumFractionDigits: Math.max(decimales, 2) });

/** Affiche un coût, ou le libellé d'absence (jamais « 0 € »). */
export function fmtCout(v: unknown, libelle: string = A_CALCULER, fmt: (n: number) => string = n => euros(n)): string {
  const c = coutConnu(v);
  return c == null ? libelle : fmt(c);
}

export type Ratios = { marge: number; tauxMargePct: number; tauxMajorationPct: number; coefficient: number };
/** Marge sur prix = (prix − coût) ÷ prix ; majoration = (prix − coût) ÷ coût ; coefficient = prix ÷ coût. null si l'un est inconnu. */
export function ratios(prix: unknown, cout: unknown): Ratios | null {
  const p = coutConnu(prix), c = coutConnu(cout);
  if (p == null || c == null) return null;
  const r1 = (n: number) => Math.round(n * 10) / 10;
  return { marge: Math.round((p - c) * 100) / 100, tauxMargePct: r1((p - c) / p * 100), tauxMajorationPct: r1((p - c) / c * 100), coefficient: Math.round(p / c * 100) / 100 };
}
/** Prix pour une marge cible sur prix de vente (60 % → coût × 2,5). */
export const prixPourMarge = (cout: number, margePct: number) => (margePct < 100 ? Math.round(cout / (1 - margePct / 100) * 100) / 100 : null);
/** Prix pour un taux de majoration du coût (150 % → coût × 2,5). */
export const prixPourMajoration = (cout: number, majorationPct: number) => Math.round(cout * (1 + majorationPct / 100) * 100) / 100;
export const majorationDepuisMarge = (margePct: number) => (margePct < 100 ? Math.round(margePct / (100 - margePct) * 1000) / 10 : null);
export const margeDepuisMajoration = (majorationPct: number) => Math.round(majorationPct / (100 + majorationPct) * 1000) / 10;
export const coefficientDepuisMarge = (margePct: number) => (margePct < 100 ? Math.round(100 / (100 - margePct) * 100) / 100 : null);

/** Somme de coûts connus : null dès qu'un coût obligatoire manque. */
export function sommeCouts(obligatoires: unknown[], facultatifs: unknown[] = []): number | null {
  let s = 0;
  for (const v of obligatoires) { const c = coutConnu(v); if (c == null) return null; s += c; }
  for (const v of facultatifs) s += coutConnu(v) ?? 0;
  return Math.round(s * 100) / 100;
}
