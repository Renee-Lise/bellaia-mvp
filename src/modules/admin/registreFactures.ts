// ═══════════════════════════════════════════════════════════
// Registre des factures : par année et par entreprise (pôle), séries et
// contrôle de continuité. Règles pures (testées) — aucune écriture.
// • Facturé = factures et acomptes numérotés − avoirs.
// • Encaissé = seulement les documents dont le règlement est CONFIRMÉ
//   (statut « payé ») : jamais présumé à partir d'un mode de paiement prévu.
// • Reste à recevoir = facturé − encaissé.
// ═══════════════════════════════════════════════════════════

export type LigneRegistre = { id: string; numero: string; serie: string; type: string; date: string; bu: string; client: string; montant: number; regle: boolean; archive: boolean };
export type Bloc = { annee: string; bu: string; lignes: LigneRegistre[]; facture: number; encaisse: number; reste: number };
export type Serie = { serie: string; annee: string; nombre: number; premier: string; dernier: string; manquants: string[]; desordre: string[]; archive: boolean };

const r2 = (n: number) => Math.round(n * 100) / 100;
const COMPTABLES = ["facture", "facture_acompte", "avoir"];

/** Série d'un numéro : « FAC-2026-0003 » → « FAC-2026 » ; « BF00004 » → « BF ». */
export function serieDe(numero: string): { serie: string; rang: number | null; largeur: number } {
  const m = /^(.*?)(\d+)$/.exec(String(numero || "").trim());
  if (!m) return { serie: String(numero || ""), rang: null, largeur: 0 };
  return { serie: m[1].replace(/[-_/ ]$/, ""), rang: Number(m[2]), largeur: m[2].length };
}

export function lignesRegistre(pieces: any[]): LigneRegistre[] {
  return (pieces || []).filter(p => COMPTABLES.includes(p?.type) && p?.numero && p?.statut !== "annule").map(p => {
    const signe = p.type === "avoir" ? -1 : 1;
    return { id: p.id, numero: p.numero, serie: serieDe(p.numero).serie, type: p.type, date: String(p.date_document || "").slice(0, 10), bu: p.bu || "GENERAL",
      client: p.destinataire?.nom || p.destinataire?.societe || "", montant: r2(signe * (Number(p.total_ttc) || 0)), regle: p.statut === "paye",
      archive: p.source_table === "import_pdf_archive" };
  }).sort((a, b) => a.date.localeCompare(b.date) || a.numero.localeCompare(b.numero));
}

export function registreParAnneeEtPole(pieces: any[]): Bloc[] {
  const m = new Map<string, Bloc>();
  for (const l of lignesRegistre(pieces)) {
    const k = `${l.date.slice(0, 4)}|${l.bu}`;
    if (!m.has(k)) m.set(k, { annee: l.date.slice(0, 4), bu: l.bu, lignes: [], facture: 0, encaisse: 0, reste: 0 });
    const b = m.get(k)!; b.lignes.push(l); b.facture = r2(b.facture + l.montant); if (l.regle) b.encaisse = r2(b.encaisse + l.montant);
    b.reste = r2(b.facture - b.encaisse);
  }
  return [...m.values()].sort((a, b) => b.annee.localeCompare(a.annee) || a.bu.localeCompare(b.bu));
}

/** Séries réellement utilisées : trous de numérotation et ordre chronologique (informations, aucune correction automatique). */
export function controleSeries(pieces: any[]): Serie[] {
  const groupes = new Map<string, LigneRegistre[]>();
  for (const l of lignesRegistre(pieces)) { const k = `${l.serie}|${l.date.slice(0, 4)}`; if (!groupes.has(k)) groupes.set(k, []); groupes.get(k)!.push(l); }
  const out: Serie[] = [];
  for (const [k, ls] of groupes) {
    const [serie, annee] = k.split("|");
    const rangs = ls.map(l => ({ l, ...serieDe(l.numero) })).filter(x => x.rang !== null).sort((a, b) => (a.rang! - b.rang!));
    const manquants: string[] = [];
    for (let i = 1; i < rangs.length; i++) for (let r = rangs[i - 1].rang! + 1; r < rangs[i].rang!; r++) manquants.push(`${serie}${serie.endsWith("-") || /\d{4}$/.test(serie) ? "-" : ""}${String(r).padStart(rangs[i].largeur, "0")}`);
    const desordre: string[] = [];
    for (let i = 1; i < rangs.length; i++) if (rangs[i].l.date < rangs[i - 1].l.date) desordre.push(rangs[i].l.numero);
    out.push({ serie, annee, nombre: ls.length, premier: rangs[0]?.l.numero || "", dernier: rangs[rangs.length - 1]?.l.numero || "", manquants, desordre, archive: ls.every(l => l.archive) });
  }
  return out.sort((a, b) => b.annee.localeCompare(a.annee) || a.serie.localeCompare(b.serie));
}

export function csvRegistre(pieces: any[]): string {
  const e = (v: any) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const lignes = lignesRegistre(pieces).map(l => [l.date, l.numero, l.type, l.bu, l.client, l.montant.toFixed(2).replace(".", ","), l.regle ? "réglée (confirmé)" : "à recevoir", l.archive ? "archive importée" : "Bellaïa"].map(e).join(";"));
  return ["Date;Numéro;Type;Pôle;Client;Montant TTC;Règlement;Origine", ...lignes].join("\n");
}
