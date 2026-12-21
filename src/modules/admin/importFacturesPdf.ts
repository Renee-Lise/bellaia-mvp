// ═══════════════════════════════════════════════════════════
// Administratif — import d'anciennes factures PDF (sans ressaisie, sans IA)
// 1. Extraction : texte positionné (pdfjs) + champs de formulaire (pdf-lib).
// 2. Analyse déterministe : numéro, date, client, lignes, remise, total,
//    mention de TVA ; contrôle arithmétique (lignes − remise = total).
// 3. L'écran propose ensuite : « archive » (facture déjà émise : numéro
//    d'origine conservé, aucun compteur consommé) ou « brouillon ».
// Limite : un PDF scanné (image sans texte) n'est pas lisible ici (pas d'OCR).
// ═══════════════════════════════════════════════════════════
import type { Ligne } from "./piecesTypes";

export type Segment = { x: number; t: string };
export type LigneTexte = { y: number; segments: Segment[] };

export type TypeImporte = "facture" | "facture_acompte" | "avoir" | "devis" | "recu" | "bon_livraison" | "bon_commande";
export type FactureAnalysee = {
  typeDoc: TypeImporte;
  numero: string | null;
  date: string | null;             // AAAA-MM-JJ
  client: string | null;
  lignes: Ligne[];
  avantRemise: number | null;
  remise: number;
  total: number | null;
  mentionTva: string | null;
  modePaiement: string | null;
  alertes: string[];
  lisible: boolean;
};

const MONTANT = /^-?\s*\d{1,3}(?:[\s  .]\d{3})*(?:,\d{2})\s*€?$|^-?\s*\d+(?:,\d{2})\s*€?$/;
export const lireMontant = (s: string): number | null => {
  const m = String(s || "").replace(/[\s  ]/g, "").replace("€", "").replace(/\.(?=\d{3}(\D|$))/g, "");
  if (!/^-?\d+(,\d{1,2})?$/.test(m)) return null;
  return Math.round(Number(m.replace(",", ".")) * 100) / 100;
};
const r2 = (n: number) => Math.round(n * 100) / 100;
const dateIso = (s: string) => { const m = /(\d{2})\/(\d{2})\/(\d{4})/.exec(s); return m ? `${m[3]}-${m[2]}-${m[1]}` : null; };
const texteLigne = (l: LigneTexte) => l.segments.map(s => s.t).join("  ").replace(/\s+$/, "");

/** Regroupe des éléments de texte positionnés (x, y depuis le haut) en lignes. */
export function regrouperLignes(elements: { x: number; y: number; t: string }[], tolerance = 3): LigneTexte[] {
  const tries = elements.filter(e => e.t && e.t.trim()).sort((a, b) => a.y - b.y || a.x - b.x);
  const out: LigneTexte[] = [];
  for (const e of tries) {
    const l = out.find(x => Math.abs(x.y - e.y) <= tolerance);
    if (l) l.segments.push({ x: e.x, t: e.t.trim() }); else out.push({ y: e.y, segments: [{ x: e.x, t: e.t.trim() }] });
  }
  out.forEach(l => l.segments.sort((a, b) => a.x - b.x));
  return out;
}

/** Analyse déterministe d'une facture à partir de ses lignes de texte et de ses champs de formulaire. */
export function analyserFacture(lignes: LigneTexte[], champs: Record<string, string> = {}): FactureAnalysee {
  const alertes: string[] = [];
  const textes = lignes.map(texteLigne);
  const tout = textes.join("\n");
  const lisible = tout.replace(/\s/g, "").length > 40;
  if (!lisible) return { typeDoc: "facture", numero: null, date: null, client: null, lignes: [], avantRemise: null, remise: 0, total: null, mentionTva: null, modePaiement: null, alertes: ["PDF sans texte lisible (scan ?) : saisie manuelle nécessaire."], lisible };

  // Numéro : champ de formulaire, sinon libellé « N° de facture », sinon motif connu.
  let numero: string | null = (champs.Numero || champs.numero || "").trim() || null;
  if (!numero) {
    const m = /(?:N[°o]\s*(?:de\s+|du\s+|d.)?(?:facture|devis|avoir|re[çc]u|bon)|(?:facture|devis|avoir|re[çc]u)\s*n[°o])\s*[:#]?\s*([A-Z0-9][A-Z0-9\-\/_.]{2,})/i.exec(tout);
    if (m && /\d/.test(m[1])) numero = m[1];
  }
  if (!numero) {
    const m = /\b(BF\d{3,}|FAC-\d{4}-\d{3,}|F-?\d{4}-?\d{2,}|FA\d{4,})\b/.exec(tout);
    if (m) numero = m[1];
  }
  // Valeur sous l'en-tête « N° DE FACTURE » (même colonne, ligne suivante)
  const valeurSous = (motif: RegExp): string | null => {
    for (let i = 0; i < lignes.length - 1; i++) {
      const seg = lignes[i].segments.find(s => motif.test(s.t));
      if (!seg) continue;
      for (const j of [i + 1, i + 2]) {
        const v = lignes[j]?.segments.find(s => Math.abs(s.x - seg.x) < 45 && !/^[A-ZÉÈ’'\s]+$/.test(s.t));
        if (v) return v.t;
      }
    }
    return null;
  };
  if (!numero) { const v = valeurSous(/^N[°o]\s*DE\s*FACTURE$/i); if (v && /\d/.test(v)) numero = v; }
  if (!numero) alertes.push("Numéro de facture introuvable : la facture sera importée en brouillon (numéro attribué par Bellaïa à la validation).");

  const dEm = valeurSous(/DATE\s+D.?[ÉE]MISSION/i) || valeurSous(/^DATE$/i);
  const date = (dEm && dateIso(dEm)) || dateIso((/(?:date|émise? le|du)\s*:?\s*(\d{2}\/\d{2}\/\d{4})/i.exec(tout) || [])[1] || "") || dateIso(tout);
  if (!date) alertes.push("Date d'émission introuvable.");

  const client = valeurSous(/^CLIENTE?$|^DESTINATAIRE$|^FACTUR[ÉE]\s+À$/i);
  if (!client) alertes.push("Nom du client introuvable.");

  // Lignes d'articles : désignation, quantité, (P.U. initial), P.U. net / « Offert », montant
  const articles: Ligne[] = [];
  for (const l of lignes) {
    const s = l.segments.map(x => x.t);
    if (s.length < 3) continue;
    const montant = lireMontant(s[s.length - 1]);
    const qte = Number(String(s[1]).replace(",", "."));
    if (montant === null || !Number.isFinite(qte) || qte <= 0 || !/^\d+([.,]\d+)?$/.test(s[1]) || /total|remise|tva|avant/i.test(s[0])) continue;
    const net = s.length >= 4 ? s[s.length - 2] : "";
    const initial = s.length >= 5 ? lireMontant(s[2]) : null;
    const offert = /offert|gratuit/i.test(net) || (montant === 0);
    const pu = offert ? 0 : (lireMontant(net) ?? r2(montant / qte));
    const detail = [initial !== null && initial !== pu ? `P.U. initial ${s[2]}` : "", offert ? "Offert" : ""].filter(Boolean).join(" · ") || undefined;
    articles.push({ designation: s[0], qte, unite: "pièce", pu, tva_pct: 0, ...(detail ? { detail } : {}) });
  }
  if (!articles.length) alertes.push("Aucune ligne d'article reconnue : à compléter dans l'éditeur.");

  const chercher = (re: RegExp) => { for (let i = textes.length - 1; i >= 0; i--) { const m = re.exec(textes[i]); if (m) return lireMontant(m[1]); } return null; };
  const total = chercher(/(?:total\s*(?:à\s*payer|ttc|net)?|net\s*à\s*payer)\s+(-?[\d\s  .]+,\d{2})\s*€?\s*$/i);
  const avantRemise = chercher(/avant\s*remise\s+(-?[\d\s  .]+,\d{2})\s*€?/i);
  const rem = chercher(/remise\s+-?\s*([\d\s  .]+,\d{2})\s*€?\s*$/i);
  const remise = rem ? Math.abs(rem) : 0;
  if (total === null) alertes.push("Total introuvable.");

  const somme = r2(articles.reduce((s, l) => s + l.qte * l.pu, 0));
  const sommeInitiale = avantRemise ?? somme;
  if (total !== null && articles.length) {
    const attendu = r2((avantRemise !== null ? avantRemise - remise : somme));
    if (Math.abs(attendu - total) > 0.01 && Math.abs(somme - total) > 0.01) alertes.push(`Contrôle arithmétique : lignes ${somme.toFixed(2)} €, remise ${remise.toFixed(2)} €, total imprimé ${total.toFixed(2)} € — à vérifier.`);
    if (avantRemise !== null && Math.abs(sommeInitiale - remise - total) > 0.01) alertes.push("Remise incohérente avec le total imprimé — à vérifier.");
  }

  const mentionTva = textes.find(t => /tva/i.test(t) && !/total\s*tva/i.test(t)) || null;
  const modePaiement = (champs.Reglement || champs.reglement || "").trim() || valeurSous(/MODE\s+DE\s+R[ÈE]GLEMENT/i);
  return { typeDoc: typeDocument(textes), numero, date, client, lignes: articles, avantRemise, remise, total, mentionTva: mentionTva ? mentionTva.trim() : null, modePaiement: modePaiement || null, alertes, lisible };
}

/** Nature du document d'après son titre (premières lignes) ; facture par défaut. */
export function typeDocument(textes: string[]): TypeImporte {
  const t = textes.slice(0, 8).join(" ").toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  if (/FACTURE D.?ACOMPTE/.test(t)) return "facture_acompte";
  if (/\bAVOIR\b/.test(t)) return "avoir";
  if (/\bDEVIS\b/.test(t)) return "devis";
  if (/\bRECU\b/.test(t)) return "recu";
  if (/BON DE LIVRAISON/.test(t)) return "bon_livraison";
  if (/BON DE COMMANDE/.test(t)) return "bon_commande";
  return "facture";
}

/** Doublons : même fichier (empreinte) ou même numéro déjà présent. */
export function doublons(a: { sha256: string; numero: string | null }, existantes: any[]): string[] {
  const out: string[] = [];
  if (existantes.some(p => (p.source_table === "import_pdf" || p.source_table === "import_pdf_archive") && p.source_id === a.sha256)) out.push(MESSAGE_DEJA_IMPORTE);
  if (a.numero && existantes.some(p => p.numero === a.numero)) out.push(`Le numéro ${a.numero} existe déjà dans Bellaïa.`);
  return out;
}
export const MESSAGE_DEJA_IMPORTE = "Ce fichier a déjà été importé.";
/** Fichier déjà importé (même empreinte) dont l'original peut encore être conservé, SANS créer de nouveau brouillon.
 *  Faux dès qu'un autre motif bloque (numéro déjà existant…) ou que le contenu n'a pas été lu. */
export function originalSeulPossible(x: { doublons: string[]; octets?: Uint8Array; sha256?: string; erreur?: string }): boolean {
  return !x.erreur && !!x.octets && /^[0-9a-f]{64}$/.test(x.sha256 || "") && x.doublons.length > 0 && x.doublons.every(m => m === MESSAGE_DEJA_IMPORTE);
}

// ── Extraction (navigateur) ─────────────────────────────────
let pdfjs: any = null;
async function chargerPdfjs() {
  if (pdfjs) return pdfjs;
  const m: any = await import("pdfjs-dist/legacy/build/pdf.mjs");
  if (typeof window !== "undefined") m.GlobalWorkerOptions.workerSrc = "/pdfjs/pdf.worker.min.mjs";
  return (pdfjs = m);
}

export async function extraireFacturePdf(octets: Uint8Array): Promise<{ lignes: LigneTexte[]; champs: Record<string, string> }> {
  const m = await chargerPdfjs();
  const doc = await m.getDocument({ data: octets.slice(), isEvalSupported: false }).promise;
  const elements: { x: number; y: number; t: string }[] = [];
  let decalage = 0;
  for (let i = 1; i <= Math.min(doc.numPages, 5); i++) {
    const page = await doc.getPage(i); const h = page.getViewport({ scale: 1 }).height;
    const c = await page.getTextContent();
    for (const it of c.items as any[]) if (it.str) elements.push({ x: it.transform[4], y: decalage + h - it.transform[5], t: it.str });
    decalage += h;
  }
  await doc.destroy();
  const champs: Record<string, string> = {};
  try {
    const { PDFDocument } = await import("pdf-lib");
    const d = await PDFDocument.load(octets, { ignoreEncryption: true });
    for (const f of d.getForm().getFields()) { const v = (f as any).getText?.(); if (typeof v === "string" && v.trim()) champs[f.getName()] = v.trim(); }
  } catch { /* pas de formulaire */ }
  return { lignes: regrouperLignes(elements), champs };
}
