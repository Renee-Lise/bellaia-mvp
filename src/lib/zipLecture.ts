// ═══════════════════════════════════════════════════════════
// Lecture d'archives ZIP (fichiers Word .docx et Excel .xlsx) SANS dépendance ni service externe :
// répertoire central lu à la main, décompression « deflate » native (DecompressionStream : Safari iOS 16.4+,
// navigateurs récents, Node 18+). Lecture seule ; aucun fichier n'est modifié.
// ═══════════════════════════════════════════════════════════

const u16 = (b: Uint8Array, o: number) => b[o] | (b[o + 1] << 8);
const u32 = (b: Uint8Array, o: number) => (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0;

async function inflerBrut(donnees: Uint8Array): Promise<Uint8Array> {
  const DS = (globalThis as any).DecompressionStream;
  if (!DS) throw new Error("Décompression indisponible sur cet appareil (mettre à jour iOS).");
  const flux = new Blob([donnees as unknown as BlobPart]).stream().pipeThrough(new DS("deflate-raw"));
  return new Uint8Array(await new Response(flux).arrayBuffer());
}

export type EntreeZip = { nom: string; methode: number; taille: number; tailleCompressee: number; decalage: number };

export function lireRepertoire(b: Uint8Array): EntreeZip[] {
  let eocd = -1;
  for (let i = b.length - 22; i >= Math.max(0, b.length - 65557); i--) if (u32(b, i) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new Error("Fichier illisible : ce n'est pas un document Word ou Excel valide.");
  const n = u16(b, eocd + 10); let o = u32(b, eocd + 16);
  const out: EntreeZip[] = [];
  for (let i = 0; i < n; i++) {
    if (u32(b, o) !== 0x02014b50) throw new Error("Répertoire de l'archive corrompu.");
    const methode = u16(b, o + 10), tailleCompressee = u32(b, o + 20), taille = u32(b, o + 24);
    const ln = u16(b, o + 28), le = u16(b, o + 30), lc = u16(b, o + 32), decalage = u32(b, o + 42);
    const nom = new TextDecoder().decode(b.subarray(o + 46, o + 46 + ln));
    out.push({ nom, methode, taille, tailleCompressee, decalage });
    o += 46 + ln + le + lc;
  }
  return out;
}

export async function extraireFichier(b: Uint8Array, nom: string): Promise<string | null> {
  const e = lireRepertoire(b).find(x => x.nom === nom);
  if (!e) return null;
  const o = e.decalage;
  if (u32(b, o) !== 0x04034b50) throw new Error("Entrée de l'archive corrompue.");
  const debut = o + 30 + u16(b, o + 26) + u16(b, o + 28);
  const brut = b.subarray(debut, debut + e.tailleCompressee);
  const donnees = e.methode === 0 ? brut : e.methode === 8 ? await inflerBrut(brut) : null;
  if (!donnees) throw new Error("Compression non prise en charge dans ce fichier.");
  return new TextDecoder().decode(donnees);
}

const entites = (s: string) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, d) => String.fromCharCode(+d)).replace(/&amp;/g, "&");

export type Segment = { x: number; t: string };
export type LigneTexte = { y: number; segments: Segment[] };

/** Word (.docx) : paragraphes et lignes de tableaux (une cellule = un segment, dans l'ordre des colonnes). */
export async function lignesDocx(b: Uint8Array): Promise<LigneTexte[]> {
  const xml = await extraireFichier(b, "word/document.xml");
  if (!xml) throw new Error("Document Word sans contenu lisible.");
  const texte = (frag: string) => entites((frag.match(/<w:t[^>]*>[^<]*<\/w:t>/g) || []).map(t => t.replace(/<[^>]+>/g, "")).join("")).trim();
  const out: LigneTexte[] = []; let y = 0;
  const corps = xml.replace(/<w:tbl>[\s\S]*?<\/w:tbl>/g, t => `\u0001${encodeURIComponent(t)}\u0001`);
  for (const morceau of corps.split("\u0001")) {
    if (morceau.startsWith("%3Cw%3Atbl")) {
      const tbl = decodeURIComponent(morceau);
      for (const tr of tbl.match(/<w:tr[\s>][\s\S]*?<\/w:tr>/g) || []) {
        const cells = (tr.match(/<w:tc[\s>][\s\S]*?<\/w:tc>/g) || []).map(texte);
        const segs = cells.map((t, i) => ({ x: i * 120, t })).filter(s => s.t);
        if (segs.length) out.push({ y: y++ * 12, segments: segs });
      }
    } else for (const p of morceau.match(/<w:p[\s>][\s\S]*?<\/w:p>/g) || []) { const t = texte(p); if (t) out.push({ y: y++ * 12, segments: t.split(/\t+|\s{3,}/).map((x, i) => ({ x: i * 120, t: x.trim() })).filter(s => s.t) }); }
  }
  return out;
}

/** Excel (.xlsx) : première feuille, une ligne de tableur = une ligne, une cellule = un segment (colonne → position). */
export async function lignesXlsx(b: Uint8Array): Promise<LigneTexte[]> {
  const partages = await extraireFichier(b, "xl/sharedStrings.xml");
  const chaines = partages ? (partages.match(/<si>[\s\S]*?<\/si>/g) || []).map(si => entites((si.match(/<t[^>]*>[^<]*<\/t>/g) || []).map(t => t.replace(/<[^>]+>/g, "")).join(""))) : [];
  const feuille = await extraireFichier(b, "xl/worksheets/sheet1.xml");
  if (!feuille) throw new Error("Classeur Excel sans feuille lisible.");
  const col = (ref: string) => { let n = 0; for (const ch of ref.replace(/\d+/g, "")) n = n * 26 + (ch.charCodeAt(0) - 64); return n - 1; };
  const out: LigneTexte[] = [];
  for (const row of feuille.match(/<row[\s>][\s\S]*?<\/row>/g) || []) {
    const y = Number((/ r="(\d+)"/.exec(row) || [])[1] || out.length + 1) * 12;
    const segs: Segment[] = [];
    for (const c of row.match(/<c\s[^>]*?(?:\/>|>[\s\S]*?<\/c>)/g) || []) {
      const ref = (/ r="([A-Z]+\d+)"/.exec(c) || [])[1] || "A1"; const type = (/ t="(\w+)"/.exec(c) || [])[1];
      const v = (/<v>([\s\S]*?)<\/v>/.exec(c) || [])[1]; const is = (/<is>[\s\S]*?<t[^>]*>([\s\S]*?)<\/t>/.exec(c) || [])[1];
      let t = type === "s" && v !== undefined ? chaines[Number(v)] ?? "" : type === "inlineStr" ? entites(is || "") : v !== undefined ? entites(v) : "";
      if (type !== "s" && type !== "inlineStr" && type !== "str" && /^-?\d+(\.\d+)?$/.test(t) && t.includes(".")) t = Number(t).toFixed(2).replace(".", ",");   // nombre → format français
      if (t.trim()) segs.push({ x: col(ref) * 120, t: t.trim() });
    }
    if (segs.length) out.push({ y, segments: segs.sort((a, b) => a.x - b.x) });
  }
  return out;
}

export const TYPES_IMPORT: Record<string, { ext: string; mime: string; libelle: string }> = {
  pdf: { ext: "pdf", mime: "application/pdf", libelle: "PDF" },
  docx: { ext: "docx", mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", libelle: "Word" },
  xlsx: { ext: "xlsx", mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", libelle: "Excel" },
};
export const typeImport = (nom: string) => TYPES_IMPORT[(nom.split(".").pop() || "").toLowerCase()] || null;
