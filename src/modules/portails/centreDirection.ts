// ═══════════════════════════════════════════════════════════
// Centre de direction de la fondatrice — personnalisation et données hors ligne (règles pures).
// • Blocs réordonnables et masquables, raccourcis choisis et ordonnés ; préférences sur l'appareil.
// • Réseau : une source en erreur n'est JAMAIS « 0 » ; dernière valeur connue affichée avec sa date, sinon « — ».
// Testé : tests/unit/t_centre_direction.js
// ═══════════════════════════════════════════════════════════
export const BLOCS: [string, string][] = [["indicateurs", "Indicateurs"], ["actions", "Actions requises"], ["raccourcis", "Mes raccourcis"], ["univers", "Mes univers"], ["stocks", "Stocks sous le seuil"], ["agenda", "Prochaines échéances"], ["core", "Bellaïa Core"]];
export const RACCOURCIS: [string, string, string][] = [
  ["commandes", "Commandes", "🧾"], ["administratif", "Administration", "📄"], ["food", "Bella'Food", "🍽"], ["bsh", "Secret Home", "🗝"], ["events", "Even's", "🎀"],
  ["actions", "Actions requises", "✓"], ["equipe", "Équipe", "👥"], ["agenda", "Agenda", "🗓"], ["documents", "Documents", "📚"], ["library", "Library", "📖"],
  ["core", "Core · Rapports", "🧭"], ["vildor", "Vil'Dor", "✨"], ["stocks", "Stocks", "📦"], ["clientes", "Clientes", "💗"],
];
export type Prefs = { blocs: { cle: string; visible: boolean }[]; raccourcis: string[] };
export const PREFS_DEFAUT: Prefs = { blocs: BLOCS.map(([cle]) => ({ cle, visible: true })), raccourcis: ["commandes", "administratif", "food", "bsh", "events", "actions"] };
export const CLE_PREFS = "bellaia_centre_prefs";
export const CLE_CACHE = "bellaia_centre_cache";

/** Lit les préférences (et reprend l'ancien réglage « bellaia_raccourcis ») ; ignore toute valeur inconnue. */
export function lirePrefs(stockage: { getItem(k: string): string | null } | null): Prefs {
  let p: any = null, ancien: any = null;
  try { p = JSON.parse(stockage?.getItem(CLE_PREFS) || "null"); } catch { p = null; }
  try { ancien = JSON.parse(stockage?.getItem("bellaia_raccourcis") || "null"); } catch { ancien = null; }
  const connus = new Set(BLOCS.map(b => b[0])); const rac = new Set(RACCOURCIS.map(r => r[0]));
  const blocs = Array.isArray(p?.blocs) ? p.blocs.filter((b: any) => b && connus.has(b.cle)).map((b: any) => ({ cle: b.cle, visible: b.visible !== false })) : [];
  for (const [cle] of BLOCS) if (!blocs.some((b: any) => b.cle === cle)) blocs.push({ cle, visible: true }); // nouveau bloc : ajouté en fin, visible
  const source = Array.isArray(p?.raccourcis) ? p.raccourcis : Array.isArray(ancien) ? ancien : PREFS_DEFAUT.raccourcis;
  const raccourcis = Array.from(new Set<string>(source.filter((k: any) => typeof k === "string" && rac.has(k))));
  return { blocs, raccourcis };
}
export function deplacer<T>(liste: T[], index: number, sens: -1 | 1): T[] {
  const j = index + sens; if (index < 0 || j < 0 || j >= liste.length) return liste;
  const l = [...liste]; [l[index], l[j]] = [l[j], l[index]]; return l;
}
export function basculerBloc(p: Prefs, cle: string): Prefs {
  const visibles = p.blocs.filter(b => b.visible).length;
  return { ...p, blocs: p.blocs.map(b => b.cle === cle ? { ...b, visible: !b.visible || visibles <= 1 } : b) }; // au moins un bloc reste visible
}
export function basculerRaccourci(p: Prefs, cle: string): Prefs {
  return { ...p, raccourcis: p.raccourcis.includes(cle) ? p.raccourcis.filter(k => k !== cle) : [...p.raccourcis, cle] };
}

// ── Données : dernière valeur connue, jamais « 0 » sur erreur ──
export type Source<T = any> = { valeur: T | null; le: string | null; perimee: boolean };
export function fusionSource<T>(prec: Source<T> | undefined, lecture: { ok: true; valeur: T } | { ok: false }, maintenant: string): Source<T> {
  if (lecture.ok) return { valeur: lecture.valeur, le: maintenant, perimee: false };
  if (prec && prec.valeur !== null && prec.valeur !== undefined) return { ...prec, perimee: true };
  return { valeur: null, le: null, perimee: true };
}
export const affiche = (v: number | null | undefined, format: (n: number) => string = n => String(n)) => v === null || v === undefined || Number.isNaN(v) ? "—" : format(v);
