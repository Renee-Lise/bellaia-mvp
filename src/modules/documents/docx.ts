// ═══════════════════════════════════════════════════════════
// Bellaïa Documents — export Word (.docx) sans dépendance : OOXML minimal + archive ZIP « stored » (CRC32).
// Titres (#, ##, ###), paragraphes, gras (**…**), listes (- …), tableaux Markdown (| … |),
// champs « [À COMPLÉTER : …] » surlignés, zone [SIGNATURES] rendue en tableau de signature (jamais préremplie),
// en-tête avec le nom de l'entreprise émettrice. Vérifié par zipfile (Python) et pandoc : tests/unit/t_documents.js
// ═══════════════════════════════════════════════════════════

// ── ZIP (méthode 0 : stockage) ──
const TABLE_CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
export function crc32(d: Uint8Array): number { let c = 0xffffffff; for (let i = 0; i < d.length; i++) c = TABLE_CRC[(c ^ d[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
const utf8 = (s: string) => new TextEncoder().encode(s);

export function zipStocke(fichiers: { nom: string; contenu: string | Uint8Array }[]): Uint8Array {
  const locaux: Uint8Array[] = []; const centraux: Uint8Array[] = []; let decalage = 0;
  const DATE_DOS = (1 << 5) | 1; // 01/01/1980 : archive reproductible (même contenu → même fichier)
  for (const f of fichiers) {
    const nom = utf8(f.nom); const data = typeof f.contenu === "string" ? utf8(f.contenu) : f.contenu; const crc = crc32(data);
    const l = new Uint8Array(30 + nom.length); const v = new DataView(l.buffer);
    v.setUint32(0, 0x04034b50, true); v.setUint16(4, 20, true); v.setUint16(6, 0x0800, true); v.setUint16(8, 0, true);
    v.setUint16(10, 0, true); v.setUint16(12, DATE_DOS, true); v.setUint32(14, crc, true); v.setUint32(18, data.length, true); v.setUint32(22, data.length, true);
    v.setUint16(26, nom.length, true); v.setUint16(28, 0, true); l.set(nom, 30);
    const c = new Uint8Array(46 + nom.length); const w = new DataView(c.buffer);
    w.setUint32(0, 0x02014b50, true); w.setUint16(4, 20, true); w.setUint16(6, 20, true); w.setUint16(8, 0x0800, true); w.setUint16(10, 0, true);
    w.setUint16(12, 0, true); w.setUint16(14, DATE_DOS, true); w.setUint32(16, crc, true); w.setUint32(20, data.length, true); w.setUint32(24, data.length, true);
    w.setUint16(28, nom.length, true); w.setUint32(42, decalage, true); c.set(nom, 46);
    locaux.push(l, data); centraux.push(c); decalage += l.length + data.length;
  }
  const tailleCentral = centraux.reduce((s, c) => s + c.length, 0);
  const fin = new Uint8Array(22); const e = new DataView(fin.buffer);
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, fichiers.length, true); e.setUint16(10, fichiers.length, true); e.setUint32(12, tailleCentral, true); e.setUint32(16, decalage, true);
  const tout = [...locaux, ...centraux, fin]; const out = new Uint8Array(tout.reduce((s, x) => s + x.length, 0)); let p = 0;
  for (const x of tout) { out.set(x, p); p += x.length; }
  return out;
}

// ── OOXML ──
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';

/** Texte en ligne → runs : **gras**, [À COMPLÉTER : …] surligné. */
function runs(texte: string, gras = false): string {
  return texte.split(/(\*\*[^*]+\*\*|\[À COMPLÉTER : [^\]]+\])/g).filter(Boolean).map(p => {
    const b = gras || /^\*\*/.test(p); const marque = /^\[À COMPLÉTER/.test(p); const t = p.replace(/^\*\*|\*\*$/g, "");
    return `<w:r><w:rPr>${b ? "<w:b/>" : ""}${marque ? '<w:highlight w:val="yellow"/>' : ""}</w:rPr><w:t xml:space="preserve">${esc(t)}</w:t></w:r>`;
  }).join("");
}
const para = (texte: string, style?: string, gras = false) => `<w:p>${style ? `<w:pPr><w:pStyle w:val="${style}"/></w:pPr>` : ""}${runs(texte, gras)}</w:p>`;
const bordures = '<w:tblBorders>' + ["top", "left", "bottom", "right", "insideH", "insideV"].map(b => `<w:${b} w:val="single" w:sz="4" w:space="0" w:color="999999"/>`).join("") + "</w:tblBorders>";
function tableau(lignes: string[][], entete = true): string {
  const n = Math.max(...lignes.map(l => l.length)); const largeur = Math.floor(9000 / n);
  const grille = `<w:tblGrid>${Array.from({ length: n }, () => `<w:gridCol w:w="${largeur}"/>`).join("")}</w:tblGrid>`;
  const rangs = lignes.map((l, i) => `<w:tr>${Array.from({ length: n }, (_, j) => `<w:tc><w:tcPr><w:tcW w:w="${largeur}" w:type="dxa"/></w:tcPr>${(l[j] || "").split("\n").map(x => para(x, undefined, entete && i === 0)).join("")}</w:tc>`).join("")}</w:tr>`).join("");
  return `<w:tbl><w:tblPr><w:tblW w:w="9000" w:type="dxa"/>${bordures}</w:tblPr>${grille}${rangs}</w:tbl><w:p/>`;
}
const SIGNATURE = tableau([["Partie A", "Partie B"], ["Nom et qualité :", "Nom et qualité :"], ["Date :", "Date :"], ["Signature :\n\n\n", "Signature :\n\n\n"]]);

/** Markdown (sortie de preremplir) → word/document.xml */
export function corpsDocx(md: string): string {
  const blocs = md.replace(/\r/g, "").split(/\n{2,}/).map(b => b.trim()).filter(Boolean);
  const xml = blocs.map(b => {
    if (/^\[SIGNATURES?\]$/i.test(b)) return SIGNATURE;
    const h = b.match(/^(#{1,3}) (.+)$/); if (h && !b.includes("\n")) return para(h[2], `Titre${h[1].length}`);
    const lignes = b.split("\n");
    if (lignes.every(l => /^\|.*\|$/.test(l.trim()))) {
      const cellules = lignes.filter(l => !/^\|[\s:|-]+\|$/.test(l.trim())).map(l => l.trim().slice(1, -1).split("|").map(c => c.trim()));
      return tableau(cellules);
    }
    if (lignes.every(l => /^[-*] /.test(l))) return lignes.map(l => para("• " + l.replace(/^[-*] /, ""), "Liste")).join("");
    return lignes.map(l => /^[-*] /.test(l) ? para("• " + l.replace(/^[-*] /, ""), "Liste") : para(l)).join("");
  }).join("");
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ${W}><w:body>${xml}<w:sectPr><w:headerReference w:type="default" r:id="rIdEntete"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1418" w:right="1134" w:bottom="1418" w:left="1134" w:header="709" w:footer="709" w:gutter="0"/></w:sectPr></w:body></w:document>`;
}

const STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles ${W}>
<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Georgia" w:hAnsi="Georgia" w:cs="Georgia"/><w:sz w:val="22"/><w:lang w:val="fr-FR"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="276" w:lineRule="auto"/><w:jc w:val="both"/></w:pPr></w:pPrDefault></w:docDefaults>
<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>
<w:style w:type="paragraph" w:styleId="Titre1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:before="240" w:after="160"/><w:jc w:val="center"/><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:b/><w:sz w:val="32"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Titre2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:before="200" w:after="80"/><w:jc w:val="left"/><w:outlineLvl w:val="1"/></w:pPr><w:rPr><w:b/><w:sz w:val="25"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Titre3"><w:name w:val="heading 3"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:pPr><w:keepNext/><w:outlineLvl w:val="2"/></w:pPr><w:rPr><w:b/><w:i/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Liste"><w:name w:val="List Paragraph"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:after="60"/><w:ind w:left="360"/><w:jc w:val="left"/></w:pPr></w:style>
<w:style w:type="paragraph" w:styleId="Entete"><w:name w:val="header"/><w:basedOn w:val="Normal"/><w:pPr><w:jc w:val="right"/></w:pPr><w:rPr><w:sz w:val="18"/><w:color w:val="666666"/></w:rPr></w:style>
</w:styles>`;

export type OptionsDocx = { titre: string; entreprise?: string | null; reference?: string | null };
/** Document Word complet (octets). L'en-tête porte l'entreprise émettrice et la référence ; jamais de donnée inventée. */
export function versDocx(md: string, o: OptionsDocx): Uint8Array {
  const entete = [o.entreprise || "[À COMPLÉTER : entreprise émettrice]", o.reference].filter(Boolean).join(" · ");
  const header = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:hdr ${W}>${para(entete, "Entete")}</w:hdr>`;
  return zipStocke([
    { nom: "[Content_Types].xml", contenu: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>` },
    { nom: "_rels/.rels", contenu: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>` },
    { nom: "docProps/core.xml", contenu: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${esc(o.titre)}</dc:title><dc:creator>Bellaïa Documents</dc:creator><dc:language>fr-FR</dc:language></cp:coreProperties>` },
    { nom: "word/_rels/document.xml.rels", contenu: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdStyles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rIdEntete" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header1.xml"/></Relationships>` },
    { nom: "word/document.xml", contenu: corpsDocx(md) },
    { nom: "word/styles.xml", contenu: STYLES },
    { nom: "word/header1.xml", contenu: header },
  ]);
}
