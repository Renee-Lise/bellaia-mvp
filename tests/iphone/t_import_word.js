// Import d'un document Word (.docx) dans Documents & factures — SIMULATEUR iPhone 13 (pas un iPhone réel). Données SYNTHÉTIQUES.
const { chromium, devices } = require('playwright'); const zlib = require('zlib');
const BASE = process.env.BASE || 'http://localhost:3160'; const MOCK = 'http://localhost:54337';
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; console.log(v ? '✅' : '❌', nom); };
const F = '00000000-0000-0000-0000-0000000000f0';
const jwt = sub => { const b = o => Buffer.from(JSON.stringify(o)).toString('base64url'); return `${b({ alg: 'HS256' })}.${b({ role: 'authenticated', sub, iss: MOCK + '/auth/v1', exp: Math.floor(Date.now() / 1000) + 7200 })}.x`; };
function zip(fichiers) { const loc = [], cen = []; let off = 0;
  for (const [nom, texte] of Object.entries(fichiers)) { const d = Buffer.from(texte), c = zlib.deflateRawSync(d), nm = Buffer.from(nom);
    const h = Buffer.alloc(30); h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(8, 8); h.writeUInt32LE(c.length, 18); h.writeUInt32LE(d.length, 22); h.writeUInt16LE(nm.length, 26); loc.push(h, nm, c);
    const ce = Buffer.alloc(46); ce.writeUInt32LE(0x02014b50, 0); ce.writeUInt16LE(8, 10); ce.writeUInt32LE(c.length, 20); ce.writeUInt32LE(d.length, 24); ce.writeUInt16LE(nm.length, 28); ce.writeUInt32LE(off, 42); cen.push(ce, nm); off += 30 + nm.length + c.length; }
  const cd = Buffer.concat(cen), e = Buffer.alloc(22); e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(Object.keys(fichiers).length, 8); e.writeUInt16LE(Object.keys(fichiers).length, 10); e.writeUInt32LE(cd.length, 12); e.writeUInt32LE(off, 16);
  return Buffer.concat([...loc, cd, e]); }
const p = s => `<w:p><w:r><w:t>${s}</w:t></w:r></w:p>`; const tr = (...c) => `<w:tr>${c.map(x => `<w:tc>${p(x)}</w:tc>`).join('')}</w:tr>`;
const docx = zip({ 'word/document.xml': `<w:document><w:body>${p('DEVIS')}${p('Devis n° DV-2025-031')}${p('Date : 02/09/2025')}${p('CLIENTE')}${p('Cliente Word')}<w:tbl>${tr('Désignation', 'Qté', 'P.U.', 'Montant')}${tr('Atelier', '2', '40,00 €', '80,00 €')}</w:tbl>${p('TOTAL  80,00 €')}</w:body></w:document>` });
(async () => {
  const b = await chromium.launch(); const c = await b.newContext({ ...devices['iPhone 13'] });
  await c.addInitScript(([u, tk]) => { localStorage.setItem('bellaia_user', JSON.stringify(u)); localStorage.setItem('bellaia_token', tk); localStorage.setItem('bellaia_brief_vu', new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10)); localStorage.setItem('bellaia_expiry', String(Math.floor(Date.now() / 1000) + 7000)); localStorage.setItem('bellaia-nav', JSON.stringify({ 'f:fondatrice': { v: 'administratif', t: Date.now() } })); }, [{ id: F, role: 'fondatrice', prenom: 'Fondatrice' }, jwt(F)]);
  const pg = await c.newPage(); await pg.goto(BASE + '/');
  await pg.waitForSelector('[data-testid="admin-importer-pdf"]', { timeout: 60000 });
  t('libellé : PDF, Word, Excel', /Word, Excel/.test(await pg.getByTestId('admin-importer-pdf').innerText()));
  await pg.getByTestId('admin-importer-pdf').tap();
  await pg.getByTestId('import-fichiers').setInputFiles({ name: 'ancien_devis.docx', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', buffer: docx });
  await pg.waitForFunction(() => /DV-2025-031/.test(document.querySelector('[data-testid="import-element"]')?.textContent || ''), null, { timeout: 30000 }).catch(() => {});
  const el = await pg.getByTestId('import-element').first().innerText();
  t('Word lu sans ressaisie : numéro, client, total', /DV-2025-031/.test(el) && /Cliente Word/.test(el) && /80,00/.test(el));
  t('nature reconnue : devis (modifiable)', (await pg.getByTestId('import-type').inputValue()) === 'devis');
  await pg.getByTestId('import-valider').tap(); await pg.waitForTimeout(1500);
  const rows = await (await fetch(MOCK + '/rest/v1/bellaia_pieces?select=*')).json();
  const r = rows.find(x => x.numero === 'DV-2025-031');
  t('archivé comme devis, numéro d\'origine conservé, origine Word tracée', r && r.type === 'devis' && r.source_table === 'import_pdf_archive' && /Word/.test(r.objet));
  await b.close(); console.log(`${ok}/${n} import Word (simulateur iPhone 13)`); process.exit(ok === n ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
