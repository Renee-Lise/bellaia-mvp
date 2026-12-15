// ═══════════════════════════════════════════════════════════
// « Bellaïa, prépare une facture pour Audélise avec deux crèmes ADEUS à 35 € l'unité. »
// Analyse déterministe (sans IA) d'une demande de devis ou de facture, puis résolution sur les données RÉELLES :
// client retrouvé dans les documents ou le CRM, prix dicté ou prix du catalogue en cas de correspondance unique.
// Rien n'est inventé : une information absente ou ambiguë est listée dans « manquants ». Rien n'est émis :
// le résultat ouvre un BROUILLON dans Documents & factures.
// Testé : tests/unit/t_demande_facture.js
// ═══════════════════════════════════════════════════════════

export type LigneDemandee = { designation: string; qte: number; pu: number | null };
export type DemandeFacture = { type: "facture" | "devis"; client: string | null; lignes: LigneDemandee[]; bu: string | null; texte: string };

const sa = (s: string) => (s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[’']/g, " ");
const NOMBRES: Record<string, number> = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10, douze: 12, quinze: 15, vingt: 20 };
const POLES: [RegExp, string][] = [[/secret home|\bbsh\b/, "BSH"], [/odyssee/, "ODYSSEE"], [/bella ?food|\bfood\b/, "FOOD"], [/even ?s\b|bella events/, "EVENTS"], [/vilo/, "VILO"], [/editions?/, "EDITIONS"]];

/** null si la phrase n'est pas une demande de préparation de devis ou de facture. */
export function analyserDemande(texte: string): DemandeFacture | null {
  const brut = (texte || "").replace(/^\s*(ok |dis |hey )?bella[iïy]a?\s*,?\s*/i, "").trim();
  const s = sa(brut);
  const m = /\b(prepare|cree|fais|redige|etablis)\b[^.]*?\b(une |un |la |le )?(facture|devis)\b/.exec(s);
  if (!m) return null;
  const type = m[3] === "devis" ? "devis" : "facture";
  // Client : après « pour » (dans le texte original, accents et majuscules conservés), jusqu'à « avec », une virgule ou la fin.
  let client: string | null = null;
  const cm = /\bpour\s+(?:la cliente\s+|le client\s+|madame\s+|monsieur\s+|mme\s+|m\.\s+)?(.+?)(?=\s+avec\b|\s*[,;.:]|\s+(?:chez|sur|en)\s+bella|$)/i.exec(brut);
  if (cm) client = cm[1].trim().replace(/\s+/g, " ") || null;
  // Lignes : après « avec »
  const lignes: LigneDemandee[] = [];
  const am = /\bavec\s+(.+)$/i.exec(brut);
  if (am) {
    const corps = am[1].replace(/[.!?]\s*$/, "").replace(/[,;]?\s*\b(?:chez|sur|pour|de)\s+(?:bella|vilo)\S*.*$/i, "");
    for (const seg of corps.split(/\s*(?:,(?!\d)|;|\bet\b(?=\s+(?:\d|un|une|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|douze|quinze|vingt)\b))\s*/i)) {
      const x = seg.trim(); if (!x) continue;
      const q = /^(\d+(?:[.,]\d+)?|un|une|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|douze|quinze|vingt)\s+(.+)$/i.exec(x);
      let qte = 1, reste = x;
      if (q) { const w = q[1].toLowerCase(); qte = NOMBRES[w] ?? Number(w.replace(",", ".")); reste = q[2]; }
      const p = /^(.+?)\s+(?:a|à|au prix de|pour)\s+(\d+(?:[.,]\d{1,2})?)\s*(?:€|euros?)(?:\s+(?:l\s*'?\s*unite|l’unité|l'unité|piece|pièce|chacune?|chaque))?\s*$/i.exec(reste);
      const designation = (p ? p[1] : reste).replace(/^(de |d'|des |du )/i, "").trim();
      const pu = p ? Number(p[2].replace(",", ".")) : null;
      if (designation) lignes.push({ designation: designation.charAt(0).toUpperCase() + designation.slice(1), qte: Number.isFinite(qte) && qte > 0 ? qte : 1, pu });
    }
  }
  const bu = POLES.find(([re]) => re.test(s))?.[1] || null;
  return { type, client, lignes, bu, texte: brut };
}

/** Singulier approximatif pour comparer « crèmes ADEUS » et « Crème ADEUS ». */
const cle = (s: string) => sa(s).split(/\s+/).map(w => w.replace(/(x|s)$/, "")).filter(Boolean).join(" ");

export type ResolutionClient = { statut: "unique"; destinataire: any; source: string } | { statut: "ambigu"; candidats: string[] } | { statut: "inconnu" };
/** Client retrouvé dans les destinataires des documents existants et dans les fiches CRM (aucune fusion, aucune création). */
export function resoudreClient(nom: string | null, pieces: any[], fichesCrm: any[] = []): ResolutionClient {
  if (!nom) return { statut: "inconnu" };
  const mots = sa(nom).split(/\s+/).filter(w => w.length >= 3);
  if (!mots.length) return { statut: "inconnu" };
  const ok = (n: string) => { const c = sa(n); return mots.every(w => new RegExp(`\\b${w}`).test(c)); };
  const cands = new Map<string, { destinataire: any; source: string }>();
  for (const p of pieces || []) { const d = p?.destinataire; if (d?.nom && ok(d.nom)) { const k = sa(d.nom).trim(); const prev = cands.get(k); if (!prev || (!prev.destinataire.adresse && d.adresse)) cands.set(k, { destinataire: { ...d }, source: "documents" }); } }
  for (const f of fichesCrm || []) { const n = [f?.prenom, f?.nom].filter(Boolean).join(" "); if (n && ok(n)) { const k = sa(n).trim(); if (![...cands.keys()].some(x => x === k || cle(x) === cle(k) || sa(x).split(" ").sort().join(" ") === k.split(" ").sort().join(" "))) cands.set(k, { destinataire: { nom: n, ville: f?.preferences?.commune || undefined, client_crm: f.id }, source: "CRM" }); } }
  if (cands.size === 1) { const [v] = cands.values(); return { statut: "unique", ...v }; }
  if (cands.size > 1) return { statut: "ambigu", candidats: [...cands.values()].map(v => v.destinataire.nom) };
  return { statut: "inconnu" };
}

/** Prix : celui dicté ; sinon celui du catalogue si UN SEUL produit correspond (jamais deviné). */
export function prixLigne(l: LigneDemandee, catalogue: any[] = []): { pu: number | null; source: "dicte" | "catalogue" | null; designation: string } {
  if (l.pu !== null) return { pu: l.pu, source: "dicte", designation: l.designation };
  const k = cle(l.designation);
  const c = (catalogue || []).filter(p => p?.nom && (cle(p.nom) === k || cle(p.nom).includes(k)) && Number(p.prix) > 0);
  if (c.length === 1) return { pu: Number(c[0].prix_promotion) > 0 ? Number(c[0].prix_promotion) : Number(c[0].prix), source: "catalogue", designation: c[0].nom };
  return { pu: null, source: null, designation: l.designation };
}

export type Brouillon = { piece: any; manquants: string[]; resume: string };
export function construireBrouillon(d: DemandeFacture, pieces: any[], fichesCrm: any[], catalogue: any[], aujourdhui: string): Brouillon {
  const manquants: string[] = [];
  const rc = resoudreClient(d.client, pieces, fichesCrm);
  let destinataire: any = {};
  if (rc.statut === "unique") destinataire = rc.destinataire;
  else if (rc.statut === "ambigu") { destinataire = { nom: d.client }; manquants.push(`Cliente ou client à préciser (plusieurs fiches : ${rc.candidats.join(", ")})`); }
  else if (d.client) { destinataire = { nom: d.client }; manquants.push(`« ${d.client} » n'existe pas encore dans vos documents ni dans le CRM : vérifiez le nom (aucune fiche n'est créée automatiquement)`); }
  else manquants.push("Nom de la cliente ou du client");
  if (!destinataire.adresse) manquants.push("Adresse de facturation");
  if (!destinataire.ville) manquants.push("Commune");
  const lignes = d.lignes.map(l => { const r = prixLigne(l, catalogue); if (r.pu === null) manquants.push(`Prix de « ${l.designation} »`); return { designation: r.designation, qte: l.qte, unite: "pièce", pu: r.pu ?? 0, tva_pct: 0, ...(r.source === "catalogue" ? { detail: "Prix du catalogue" } : {}) }; });
  if (!lignes.length) manquants.push("Articles ou prestations (quantité, désignation, prix)");
  if (!d.bu) manquants.push("Enseigne émettrice (pôle)");
  if (d.type === "facture") manquants.push("Date de la vente");
  const total = Math.round(lignes.reduce((s, l) => s + l.qte * l.pu, 0) * 100) / 100;
  const piece = { type: d.type, bu: d.bu || "GENERAL", statut: "brouillon", objet: "", date_document: aujourdhui, destinataire, lignes,
    remise_pct: 0, acompte: 0, champs: { mode_paiement: "", date_prestation: "", preparation_vocale: { demande: d.texte, le: new Date().toISOString() } },
    notes: "", mentions: "", historique: [{ le: new Date().toISOString(), action: `Brouillon préparé par Bellaïa à partir de la demande : « ${d.texte} » (rien n'est émis)` }] };
  const lib = d.type === "devis" ? "devis" : "facture";
  const resume = `Brouillon de ${lib} préparé${destinataire.nom ? ` pour ${destinataire.nom}` : ""} : ${lignes.map(l => `${l.qte} × ${l.designation}${l.pu ? ` à ${l.pu.toFixed(2).replace(".", ",")} €` : ""}`).join(", ") || "aucune ligne"}${total ? ` — total ${total.toFixed(2).replace(".", ",")} €` : ""}. Rien n'est émis ni envoyé.`;
  return { piece, manquants, resume };
}

export const CLE_BROUILLON_PIECE = "bellaia_brouillon_piece";
