// ═══════════════════════════════════════════════════════════
// Arbitrages éditoriaux (Writing Studio) — règles pures, identiques aux gardes de la migration 0152.
// Les versions concurrentes sont TOUJOURS conservées ; la décision en désigne une, avec justification et historique.
// Comparaison mot à mot (plus longue sous-séquence commune), sans service externe ni IA.
// Testé : tests/unit/t_arbitrages.js
// ═══════════════════════════════════════════════════════════
export type VersionConcurrente = { cle: string; libelle: string; texte: string; source?: string };
export type Arbitrage = { id: string; oeuvre_id: string; sujet: string; contexte?: string | null; options: VersionConcurrente[]; statut: "ouvert" | "tranche" | "reporte"; decision?: string | null; justification?: string | null; decide_le?: string | null; historique?: any[]; priorite?: number };
export type Segment = { type: "commun" | "retire" | "ajoute"; texte: string };

const MAX_MOTS = 4000;
const decouper = (t: string) => (t || "").match(/\S+|\s+/g) || [];

/** Différences mot à mot entre deux versions (a → b). Au-delà de 4 000 mots par version : comparaison par paragraphe. */
export function comparer(a: string, b: string): Segment[] {
  const A = decouper(a), B = decouper(b);
  if (A.length > MAX_MOTS * 2 || B.length > MAX_MOTS * 2) return comparerUnites((a || "").split(/\n{2,}/), (b || "").split(/\n{2,}/), "\n\n");
  return comparerUnites(A, B, "");
}
function comparerUnites(A: string[], B: string[], sep: string): Segment[] {
  const n = A.length, m = B.length; const L: Uint32Array[] = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = A[i] === B[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const r: Segment[] = []; const pousser = (type: Segment["type"], t: string) => { const d = r[r.length - 1]; if (d && d.type === type) d.texte += sep + t; else r.push({ type, texte: t }); };
  let i = 0, j = 0;
  while (i < n && j < m) { if (A[i] === B[j]) { pousser("commun", A[i]); i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) pousser("retire", A[i++]); else pousser("ajoute", B[j++]); }
  while (i < n) pousser("retire", A[i++]); while (j < m) pousser("ajoute", B[j++]);
  return r;
}
export function statsComparaison(s: Segment[]) {
  const mots = (t: string) => (t.match(/\S+/g) || []).length;
  const c = s.filter(x => x.type === "commun").reduce((n, x) => n + mots(x.texte), 0);
  const ret = s.filter(x => x.type === "retire").reduce((n, x) => n + mots(x.texte), 0);
  const aj = s.filter(x => x.type === "ajoute").reduce((n, x) => n + mots(x.texte), 0);
  return { communs: c, retires: ret, ajoutes: aj, similarite: c + Math.max(ret, aj) ? Math.round(c / (c + Math.max(ret, aj)) * 100) : 100 };
}

/** Décision : version existante, au moins deux versions, justification conseillée ; aucune version supprimée. */
export function trancher(a: Arbitrage, cle: string, justification: string, par: string | null, maintenant: string): { ok: true; arbitrage: Arbitrage } | { ok: false; raison: string } {
  if (a.options.length < 2) return { ok: false, raison: "Un arbitrage exige au moins deux versions concurrentes." };
  if (!a.options.some(o => o.cle === cle)) return { ok: false, raison: "La décision doit désigner une version existante." };
  if (!justification.trim()) return { ok: false, raison: "Indiquez la raison du choix (elle reste dans l'historique)." };
  const trace = { le: maintenant, par, statut_avant: a.statut, statut: "tranche", decision_avant: a.decision || null, decision: cle, justification };
  return { ok: true, arbitrage: { ...a, statut: "tranche", decision: cle, justification, decide_le: maintenant, historique: [...(a.historique || []), trace] } };
}
export function ajouterVersion(a: Arbitrage, v: Omit<VersionConcurrente, "cle">): Arbitrage {
  const prises = new Set(a.options.map(o => o.cle)); let k = 0; let cle = "A";
  while (prises.has(cle)) { k++; cle = k < 26 ? String.fromCharCode(65 + k) : `V${k + 1}`; }
  return { ...a, options: [...a.options, { cle, ...v }] };
}
export function rouvrir(a: Arbitrage, par: string | null, maintenant: string, raison: string): Arbitrage {
  return { ...a, statut: "ouvert", historique: [...(a.historique || []), { le: maintenant, par, statut_avant: a.statut, statut: "ouvert", decision_avant: a.decision || null, justification: raison }] };
}
export const resumeArbitrages = (l: Arbitrage[]) => ({ ouverts: l.filter(a => a.statut === "ouvert").length, tranches: l.filter(a => a.statut === "tranche").length, reportes: l.filter(a => a.statut === "reporte").length });
