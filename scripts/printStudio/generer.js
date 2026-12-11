// Bellaïa Print Studio — générateur de fichiers d'impression (outil gratuit : Chromium + Playwright déjà installés).
// Usage : node scripts/printStudio/generer.js <dossier_sortie> [bsh]
// Produit pour chaque support : SVG modifiable (polices intégrées), PDF vectoriel à taille réelle (fond perdu 3 mm +
// traits de coupe), PNG 300 dpi (transparent pour les formats ronds) ; puis la planche A4 (PDF + PNG d'aperçu),
// une planche contact d'aperçu, le rapport de contrôle qualité et une archive ZIP.
const path = require('path'); const fs = require('fs');
const { charger } = require('../../tests/unit/charger_ts');
const { chromium } = require('playwright');
const { zipSync } = require('fflate');
const R = p => path.join(__dirname, '../../src/modules/printStudio', p);
const S = charger(R('svg.ts')), Q = charger(R('qualite.ts')), B = charger(R('collections/bsh.ts'));

const sortie = path.resolve(process.argv[2] || 'print-studio-sortie'); fs.mkdirSync(sortie, { recursive: true });
const fonte = (pkg, fichier) => fs.readFileSync(path.join(__dirname, '../../node_modules/@fontsource', pkg, 'files', fichier)).toString('base64');
const ff = (famille, pkg, fichier, graisse = 400, style = 'normal') => `@font-face{font-family:'${famille}';font-weight:${graisse};font-style:${style};src:url(data:font/woff2;base64,${fonte(pkg, fichier)}) format('woff2');}`;
const POLICES = [
  ff('Cormorant Garamond', 'cormorant-garamond', 'cormorant-garamond-latin-400-normal.woff2', 400), ff('Cormorant Garamond', 'cormorant-garamond', 'cormorant-garamond-latin-400-italic.woff2', 400, 'italic'),
  ff('Cormorant Garamond', 'cormorant-garamond', 'cormorant-garamond-latin-600-normal.woff2', 600), ff('Cormorant Garamond', 'cormorant-garamond', 'cormorant-garamond-latin-700-normal.woff2', 700),
  ff('Pinyon Script', 'pinyon-script', 'pinyon-script-latin-400-normal.woff2', 400),
  ff('Montserrat', 'montserrat', 'montserrat-latin-400-normal.woff2', 400), ff('Montserrat', 'montserrat', 'montserrat-latin-600-normal.woff2', 600),
].join('');

const MM = 96 / 25.4, DPI = 300;
async function versFichiers(page, svg, Wmm, Hmm, base, transparent) {
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>@page{size:${Wmm}mm ${Hmm}mm;margin:0}html,body{margin:0;padding:0;background:${transparent ? 'transparent' : '#fff'}}svg{display:block}</style></head><body>${svg}</body></html>`;
  await page.setContent(html); await page.evaluate(() => document.fonts.ready);
  await page.pdf({ path: base + '.pdf', width: `${Wmm}mm`, height: `${Hmm}mm`, printBackground: true, pageRanges: '1' });
  await page.setViewportSize({ width: Math.ceil(Wmm * MM), height: Math.ceil(Hmm * MM) });
  await page.screenshot({ path: base + '.png', omitBackground: !!transparent, clip: { x: 0, y: 0, width: Wmm * MM, height: Hmm * MM } });
}

(async () => {
  const collection = B.collectionBsh();
  const nav = await chromium.launch();
  const ctx = await nav.newContext({ deviceScaleFactor: DPI / 96 }); const page = await ctx.newPage();
  const rapport = []; const fichiersZip = {};
  for (const s of collection) {
    const dossier = path.join(sortie, 'supports'); fs.mkdirSync(dossier, { recursive: true });
    const anomalies = Q.controler(s); const statut = Q.statutCalcule(anomalies, 'valide');
    // 1) Fichier source modifiable (SVG, polices intégrées), format fini.
    const svgSource = S.rendreSupport(s, { polices: POLICES });
    fs.writeFileSync(path.join(dossier, `${s.id}.svg`), svgSource);
    // 2) Imprimeur : fond perdu 3 mm + traits de coupe.
    const svgImp = S.rendreSupport(s, { polices: POLICES, fondPerdu: 3, traitsCoupe: true });
    const m = 3 + 8; await versFichiers(page, svgImp, s.largeur + 2 * m, s.hauteur + 2 * m, path.join(dossier, `${s.id}_imprimeur`), false);
    // 3) PNG 300 dpi au format fini (transparent hors du disque pour les ronds).
    const svgNet = S.rendreSupport(s, { polices: POLICES }).replace('<rect x="0" y="0"', '<rect x="0" y="0"');
    await versFichiers(page, s.forme === 'rond' ? svgNet.replace(/clip-path="url\(#ps-[^"]+\)"/, `clip-path="url(#rond-${s.id})"`).replace('<defs>', `<defs><clipPath id="rond-${s.id}"><circle cx="${s.largeur / 2}" cy="${s.hauteur / 2}" r="${s.largeur / 2}"/></clipPath>`) : svgNet, s.largeur, s.hauteur, path.join(dossier, s.id), s.forme === 'rond');
    for (const ext of ['.svg', '_imprimeur.pdf', '.png']) fichiersZip[`supports/${s.id}${ext}`] = fs.readFileSync(path.join(dossier, s.id + ext));
    rapport.push({ id: s.id, nom: s.nom, format: `${s.largeur} × ${s.hauteur} mm (${s.forme})`, statut: Q.LIBELLES_STATUT[statut], anomalies: anomalies.map(a => `${a.gravite === 'bloquant' ? '⛔' : '⚠️'} ${a.message}`) });
  }
  // Planche A4 mixte (stickers et étiquettes) — traits de coupe, mire de contrôle 100 mm.
  const cmd = [['bsh_sceau_officiel', 6], ['bsh_sticker_logo', 3], ['bsh_sticker_coeur_cadenas', 6], ['bsh_sticker_confidentialite', 3], ['bsh_etiquette_produit', 2]]
    .map(([id, q]) => ({ support: collection.find(s => s.id === id), quantite: q }));
  const { pages, planche } = S.rendrePlanches(cmd, { largeur: 210, hauteur: 297 }, { traitsCoupe: true, polices: POLICES, titre: "Bella'Secret Home — planche stickers et étiquettes", marge: 10, espacement: 5 });
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>@page{size:210mm 297mm;margin:0}html,body{margin:0}svg{display:block;page-break-after:always}</style></head><body>${pages.join('')}</body></html>`;
  await page.setContent(html); await page.evaluate(() => document.fonts.ready);
  await page.pdf({ path: path.join(sortie, 'planche_A4_bsh.pdf'), width: '210mm', height: '297mm', printBackground: true });
  fs.writeFileSync(path.join(sortie, 'planche_A4_bsh_page1.svg'), pages[0]);
  await page.setViewportSize({ width: Math.ceil(210 * MM), height: Math.ceil(297 * MM) });
  await page.setContent(`<!doctype html><html><body style="margin:0">${pages[0]}</body></html>`); await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: path.join(sortie, 'planche_A4_bsh_apercu.png'), clip: { x: 0, y: 0, width: 210 * MM, height: 297 * MM } });
  // Planche contact (aperçu de toute la collection, fond neutre).
  const vignettes = collection.map(s => `<figure style="margin:0;display:flex;flex-direction:column;align-items:center;gap:6px"><div style="width:${s.largeur * 2.2}px">${S.rendreSupport(s, { polices: POLICES }).replace(/width="[0-9.]+mm" height="[0-9.]+mm"/, `width="${s.largeur * 2.2}" height="${s.hauteur * 2.2}"`)}</div><figcaption style="font:12px Montserrat,sans-serif;color:#3a2a30;text-align:center;max-width:220px">${S.esc(s.nom)}<br><span style="color:#8a7a80">${s.largeur} × ${s.hauteur} mm</span></figcaption></figure>`).join('');
  await ctx.close(); const ctx2 = await nav.newContext({ deviceScaleFactor: 2, viewport: { width: 1200, height: 900 } }); const p2 = await ctx2.newPage();
  await p2.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>${POLICES}</style></head><body style="margin:0;background:#efe9e4;padding:28px;font-family:Montserrat"><h1 style="font:600 30px 'Cormorant Garamond';color:#3a0f1c;margin:0 0 4px">Bella'Secret Home — collection Signature (phase 1)</h1><p style="margin:0 0 22px;color:#6b5a60;font-size:13px">Bellaïa Print Studio · supports vectoriels · aperçu écran (les couleurs imprimées dépendent du papier et de l'imprimante)</p><div style="display:flex;flex-wrap:wrap;gap:26px;align-items:flex-end">${vignettes}</div></body></html>`);
  await p2.evaluate(() => document.fonts.ready); await p2.screenshot({ path: path.join(sortie, 'apercu_collection_bsh.png'), fullPage: true });
  await nav.close();
  for (const f of ['planche_A4_bsh.pdf', 'planche_A4_bsh_page1.svg', 'apercu_collection_bsh.png']) fichiersZip[f] = fs.readFileSync(path.join(sortie, f));
  const texteRapport = `# Contrôle qualité — collection BSH phase 1 (${new Date().toISOString().slice(0, 10)})\n\nPlanche A4 : ${planche.placements.length} supports, ${planche.pages} page(s), utilisation du papier ${planche.tauxUtilisation} %.\n\n` + rapport.map(r => `- **${r.nom}** (${r.format}) : ${r.statut}${r.anomalies.length ? '\n  ' + r.anomalies.join('\n  ') : ''}`).join('\n') + '\n';
  fs.writeFileSync(path.join(sortie, 'CONTROLE_QUALITE.md'), texteRapport); fichiersZip['CONTROLE_QUALITE.md'] = Buffer.from(texteRapport);
  fs.writeFileSync(path.join(sortie, 'collection_bsh_phase1.zip'), zipSync(Object.fromEntries(Object.entries(fichiersZip).map(([k, v]) => [k, new Uint8Array(v)]))));
  console.log(texteRapport);
})().catch(e => { console.error(e); process.exit(1); });
