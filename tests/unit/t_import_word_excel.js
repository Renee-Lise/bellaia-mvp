// Import Word (.docx) et Excel (.xlsx) sans dépendance : lecture ZIP native + analyse de facture (données SYNTHÉTIQUES).
const { charger } = require('./charger_ts');
const path = require('path'); const zlib = require('zlib');
const Z = charger(path.join(__dirname, '../../src/lib/zipLecture.ts'));
const A = charger(path.join(__dirname, '../../src/modules/admin/importFacturesPdf.ts'));
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; else console.log('ÉCHEC :', nom); };
// Petit créateur ZIP (méthode 8 = deflate, comme Word et Excel)
function zip(fichiers) {
  const loc = [], cen = []; let off = 0;
  for (const [nom, texte] of Object.entries(fichiers)) {
    const d = Buffer.from(texte, 'utf8'), c = zlib.deflateRawSync(d), nm = Buffer.from(nom);
    const crc = zlib.crc32 ? zlib.crc32(d) : 0;
    const h = Buffer.alloc(30); h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(8, 8); h.writeUInt32LE(crc, 14); h.writeUInt32LE(c.length, 18); h.writeUInt32LE(d.length, 22); h.writeUInt16LE(nm.length, 26);
    loc.push(h, nm, c);
    const ce = Buffer.alloc(46); ce.writeUInt32LE(0x02014b50, 0); ce.writeUInt16LE(20, 4); ce.writeUInt16LE(20, 6); ce.writeUInt16LE(8, 10); ce.writeUInt32LE(crc, 16); ce.writeUInt32LE(c.length, 20); ce.writeUInt32LE(d.length, 24); ce.writeUInt16LE(nm.length, 28); ce.writeUInt32LE(off, 42);
    cen.push(ce, nm); off += 30 + nm.length + c.length;
  }
  const cd = Buffer.concat(cen); const e = Buffer.alloc(22); e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(Object.keys(fichiers).length, 8); e.writeUInt16LE(Object.keys(fichiers).length, 10); e.writeUInt32LE(cd.length, 12); e.writeUInt32LE(off, 16);
  return new Uint8Array(Buffer.concat([...loc, cd, e]));
}
const p = (t) => `<w:p><w:r><w:t>${t}</w:t></w:r></w:p>`;
const tr = (...cells) => `<w:tr>${cells.map(c => `<w:tc>${p(c)}</w:tc>`).join('')}</w:tr>`;
const docx = zip({ 'word/document.xml': `<w:document><w:body>${p('FACTURE')}${p('Facture n° BF00012')}${p('Date : 05/10/2026')}${p('CLIENTE')}${p('Cliente Ancienne')}<w:tbl>${tr('Désignation', 'Qté', 'P.U.', 'Montant')}${tr('Produit X', '3', '5,00 €', '15,00 €')}${tr('Produit &amp; Y', '1', '10,00 €', '10,00 €')}</w:tbl>${p('TOTAL À PAYER  25,00 €')}${p('TVA non applicable, art. 294-1° du CGI.')}</w:body></w:document>` });
const sheet = `<worksheet><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c></row><row r="2"><c r="A2" t="s"><v>1</v></c><c r="B2" t="s"><v>2</v></c></row><row r="4"><c r="A4" t="s"><v>3</v></c><c r="B4"><v>2</v></c><c r="C4"><v>35.5</v></c><c r="D4"><v>71.0</v></c></row><row r="6"><c r="C6" t="s"><v>4</v></c><c r="D6"><v>71.0</v></c></row></sheetData></worksheet>`;
const ss = `<sst>${['DEVIS', 'Devis n°', 'DV-2025-07', 'Prestation Z', 'TOTAL'].map(s => `<si><t>${s}</t></si>`).join('')}</sst>`;
const xlsx = zip({ 'xl/sharedStrings.xml': ss, 'xl/worksheets/sheet1.xml': sheet });
(async () => {
  t('répertoire ZIP lu', Z.lireRepertoire(docx).length === 1);
  const ld = await Z.lignesDocx(docx);
  t('Word : paragraphes et lignes de tableau', ld.length >= 7 && ld.some(l => l.segments.length === 4 && l.segments[0].t === 'Produit X'));
  t('Word : entités XML décodées', ld.some(l => l.segments.some(s => s.t === 'Produit & Y')));
  const ad = A.analyserFacture(ld, {});
  t('Word → facture : numéro, date, total, 2 lignes', ad.numero === 'BF00012' && ad.date === '2026-10-05' && ad.total === 25 && ad.lignes.length === 2);
  const lx = await Z.lignesXlsx(xlsx);
  t('Excel : cellules partagées et nombres au format français', lx.some(l => l.segments.some(s => s.t === '35,50')) && lx.some(l => l.segments.some(s => s.t === 'DV-2025-07')));
  const ax = A.analyserFacture(lx, {});
  t('Excel → total 71 et ligne 2 × 35,50', ax.total === 71 && ax.lignes.length === 1 && ax.lignes[0].qte === 2 && ax.lignes[0].pu === 35.5);
  t('type de fichier reconnu', Z.typeImport('a.DOCX').libelle === 'Word' && Z.typeImport('b.xlsx').libelle === 'Excel' && Z.typeImport('c.txt') === null);
  let refus = false; try { await Z.lignesDocx(new Uint8Array([1, 2, 3])); } catch (e) { refus = /illisible/.test(e.message); }
  t('fichier invalide : refus explicite, rien d\'inventé', refus);
  console.log(`${ok}/${n} tests import Word/Excel`); process.exit(ok === n ? 0 : 1);
})();
