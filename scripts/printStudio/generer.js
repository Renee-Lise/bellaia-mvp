// Bellaïa Print Studio — générateur de fichiers d'impression (outil gratuit : Chromium + Playwright déjà installés).
// Usage : node scripts/printStudio/generer.js <dossier_sortie> [bsh]
// Produit pour chaque support : SVG modifiable (polices intégrées), PDF vectoriel à taille réelle (fond perdu 3 mm +
// traits de coupe), PNG 300 dpi (transparent pour les formats ronds) ; puis la planche A4 (PDF + PNG d'aperçu),
// une planche contact d'aperçu, le rapport de contrôle qualité et une archive ZIP.
const path = require('path'); const fs = require('fs');
const { charger } = require('../../tests/unit/charger_ts');
const { chromium } = require('playwright');
const { zipSync } = require('fflate');
const sharp = require('sharp'); const { PDFDocument } = require('pdf-lib');
const R = p => path.join(__dirname, '../../src/modules/printStudio', p);
const S = charger(R('svg.ts')), Q = charger(R('qualite.ts')), B = charger(R('collections/bsh.ts')), I = charger(R('imposition.ts'));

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
async function versFichiers(page, svg, Wmm, Hmm, base, transparent, boites) {
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>@page{size:${Wmm}mm ${Hmm}mm;margin:0}html,body{margin:0;padding:0;background:${transparent ? 'transparent' : '#fff'}}svg{display:block}</style></head><body>${svg}</body></html>`;
  await page.setContent(html); await page.evaluate(() => document.fonts.ready);
  const brut = await page.pdf({ width: `${Wmm}mm`, height: `${Hmm}mm`, printBackground: true, pageRanges: '1' });
  fs.writeFileSync(base + '.pdf', await pdfExact(brut, Wmm, Hmm, boites));
  await page.setViewportSize({ width: Math.ceil(Wmm * MM), height: Math.ceil(Hmm * MM) });
  const png = await page.screenshot({ omitBackground: !!transparent, clip: { x: 0, y: 0, width: Wmm * MM, height: Hmm * MM } });
  // Résolution 300 dpi inscrite dans le fichier (métadonnée pHYs), pas seulement implicite par le nombre de pixels.
  await sharp(png).withMetadata({ density: DPI }).png().toFile(base + '.png');
}

const PT = 72 / 25.4;
/** Planche A4 : chaque page ramenée à 210 × 297 mm exacts (contenu vectoriel inchangé). */
async function pdfA4(octets) {
  const src = await PDFDocument.load(octets); const doc = await PDFDocument.create();
  const embs = await doc.embedPdf(src, src.getPageIndices());
  for (const e of embs) { const p = doc.addPage([210 * PT, 297 * PT]); p.drawPage(e, { x: 0, y: 297 * PT - e.height }); }
  doc.setProducer('Bellaïa Print Studio (pdf-lib)'); return doc.save();
}
/**
 * Page PDF aux dimensions EXACTES (Chromium arrondit la taille de page au pixel) et boîtes d'impression :
 * MediaBox = CropBox = page ; TrimBox = format fini ; BleedBox = format fini + fond perdu. Le contenu vectoriel
 * est repris tel quel (aucune pixellisation), aligné sur le coin haut gauche.
 */
async function pdfExact(octets, Wmm, Hmm, boites) {
  const src = await PDFDocument.load(octets); const doc = await PDFDocument.create();
  const [emb] = await doc.embedPdf(src, [0]);
  const W = Wmm * PT, H = Hmm * PT; const p = doc.addPage([W, H]);
  p.drawPage(emb, { x: 0, y: H - emb.height });
  p.setMediaBox(0, 0, W, H); p.setCropBox(0, 0, W, H);
  if (boites) {
    const { marge, fondPerdu } = boites; // marge = distance bord de page → format fini (mm)
    p.setTrimBox(marge * PT, marge * PT, W - 2 * marge * PT, H - 2 * marge * PT);
    p.setBleedBox((marge - fondPerdu) * PT, (marge - fondPerdu) * PT, W - 2 * (marge - fondPerdu) * PT, H - 2 * (marge - fondPerdu) * PT);
  } else { p.setTrimBox(0, 0, W, H); p.setBleedBox(0, 0, W, H); }
  doc.setTitle('Bellaïa Print Studio'); doc.setProducer('Bellaïa Print Studio (pdf-lib)'); doc.setCreationDate(new Date());
  return doc.save();
}

const IMAGES = (() => {
  const pub = f => 'data:image/png;base64,' + fs.readFileSync(path.join(__dirname, '../../public', f)).toString('base64');
  return { '/print-studio/bsh-embleme-transparent.png': pub('print-studio/bsh-embleme-transparent.png'), '/bsh-members-logo.png': pub('bsh-members-logo.png'),
    '/print-studio/food-logo-600.png': pub('print-studio/food-logo-600.png'), '/print-studio/odyssee-logo-600.png': pub('print-studio/odyssee-logo-600.png'), '/print-studio/vildor-logo.png': pub('print-studio/vildor-logo.png') };
})();

/** Collections disponibles : clé → { titre, version, groupes: [{ dossier, supports, planche: [[id, quantité]] }] }. */
function collections(cle) {
  if (cle === 'bsh') {
    const col = B.collectionBsh();
    return { titre: "Bella'Secret Home — collection Signature (phase 1)", version: 'v1', groupes: [{ dossier: 'supports', supports: col,
      planche: [['bsh_sceau_officiel', 6], ['bsh_sticker_logo', 3], ['bsh_sticker_coeur_cadenas', 6], ['bsh_sticker_confidentialite', 3], ['bsh_etiquette_produit', 2]] }] };
  }
  if (cle === 'poles') {
    const P = charger(R('collections/poles.ts'));
    const groupes = P.COLLECTIONS_POLES.map(c => { const sup = c.supports(); const petits = sup.filter(x => x.largeur * x.hauteur <= 100 * 60).slice(0, 4);
      return { dossier: c.code.toLowerCase(), titre: c.titre, supports: sup, planche: petits.map(x => [x.id, x.forme === 'rond' ? 6 : 2]) }; });
    return { titre: 'Collections des pôles — première vague', version: 'v1', groupes };
  }
  const G = charger(R('collections/bshSignature.ts'));
  const groupes = [
    { dossier: 'signature', titre: "Bella'Secret Home — Signature v2", supports: G.collectionBshSignature(),
      planche: [['bshs_sceau_officiel_60', 4], ['bshs_sticker_rond_noir', 3], ['bshs_sticker_rond_rose', 3], ['bshs_sticker_monogramme', 3], ['bshs_sticker_cadenas', 4]] },
    { dossier: 'fidelite', titre: "Bella'Secret Home — cartes de fidélité", supports: G.collectionFideliteBsh(), planche: [['fidelite_tampons_10', 10]].map(([i, q]) => ['bshs_' + i, q]) },
    ...G.COFFRETS.map(c => ({ dossier: 'coffrets/' + c.code, titre: `Coffret ${c.nom}`, supports: G.supportsCoffret(c),
      planche: [['rond', 2], ['sceau', 6], ['suspendue', 1]].map(([s, q]) => [`bshs_coffret_${c.code}_${s}`, q]) })),
  ];
  return { titre: "Bella'Secret Home — Signature v2, coffrets et fidélité", version: 'v2', groupes };
}

async function galerie(nav, supports, titre, fichier) {
  const vignettes = supports.map(s => { const z = Math.min(2.4, 180 / Math.max(s.largeur, s.hauteur) * 1.0); const rond = s.forme === 'rond'; return `<figure style="margin:0;display:flex;flex-direction:column;align-items:center;gap:6px;width:${Math.max(150, s.largeur * z)}px"><div style="${rond ? 'border-radius:50%;overflow:hidden;' : ''}line-height:0">${S.rendreSupport(s, { polices: POLICES, images: IMAGES }).replace(/width="[0-9.]+mm" height="[0-9.]+mm"/, `width="${s.largeur * z}" height="${s.hauteur * z}"`)}</div><figcaption style="font:11px Montserrat,sans-serif;color:#3a2a30;text-align:center">${S.esc(s.nom)}<br><span style="color:#8a7a80">${s.largeur} × ${s.hauteur} mm · ${Q.LIBELLES_STATUT[Q.statutCalcule(Q.controler(s), 'a_verifier')]}</span></figcaption></figure>`; }).join('');
  const ctx = await nav.newContext({ deviceScaleFactor: 2, viewport: { width: 1300, height: 900 } }); const p = await ctx.newPage();
  await p.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>${POLICES}</style></head><body style="margin:0;background:#efe9e4;padding:26px"><h1 style="font:600 28px 'Cormorant Garamond';color:#3a0f1c;margin:0 0 4px">${S.esc(titre)}</h1><p style="margin:0 0 20px;color:#6b5a60;font:12px Montserrat">Bellaïa Print Studio · aperçu écran (les couleurs imprimées dépendent du papier et de l'imprimante) · statut issu des contrôles automatiques, à confirmer par la fondatrice</p><div style="display:flex;flex-wrap:wrap;gap:22px;align-items:flex-end">${vignettes}</div></body></html>`);
  await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300); await p.screenshot({ path: fichier, fullPage: true }); await ctx.close();
}

(async () => {
  const cle = process.argv[3] || 'bsh'; const C = collections(cle); if (process.argv[4]) C.version = process.argv[4];
  const nav = await chromium.launch();
  const ctx = await nav.newContext({ deviceScaleFactor: DPI / 96 }); const page = await ctx.newPage();
  const rapport = []; const rapportPlanches = [];
  for (const g of C.groupes) {
    const base = path.join(sortie, g.dossier); const dSup = path.join(base, 'supports'); fs.mkdirSync(dSup, { recursive: true });
    const zip = {};
    for (const s of g.supports) {
      const nomF = `${s.id}_${C.version}`;
      const anomalies = Q.controler(s); const statut = Q.statutCalcule(anomalies, 'a_verifier');
      fs.writeFileSync(path.join(dSup, `${nomF}.svg`), S.rendreSupport(s, { polices: POLICES, images: IMAGES }));
      await versFichiers(page, S.rendreSupport(s, { polices: POLICES, images: IMAGES, fondPerdu: 3, traitsCoupe: true }), s.largeur + 22, s.hauteur + 22, path.join(dSup, `${nomF}_imprimeur`), false, { marge: 11, fondPerdu: 3 });
      let net = S.rendreSupport(s, { polices: POLICES, images: IMAGES });
      if (s.forme === 'rond') net = net.replace(/clip-path="url\(#ps-[^"]+\)"/, `clip-path="url(#rond-${s.id})"`).replace('<defs>', `<defs><clipPath id="rond-${s.id}"><circle cx="${s.largeur / 2}" cy="${s.hauteur / 2}" r="${s.largeur / 2}"/></clipPath>`);
      await versFichiers(page, net, s.largeur, s.hauteur, path.join(dSup, nomF), s.forme === 'rond' || s.forme === 'suspendue');
      for (const ext of ['.svg', '.pdf', '.png', '_imprimeur.pdf']) zip[`supports/${nomF}${ext}`] = fs.readFileSync(path.join(dSup, nomF + ext));
      rapport.push({ groupe: g.dossier, nom: s.nom, format: `${s.largeur} × ${s.hauteur} mm`, statut: Q.LIBELLES_STATUT[statut], anomalies: anomalies.map(a => `${a.gravite === 'bloquant' ? '⛔' : '⚠️'} ${a.message}`) });
    }
    let cmd = g.planche.map(([id, q]) => ({ support: g.supports.find(s => s.id === id), quantite: q })).filter(x => x.support);
    if (cmd.length) {
      // Imposition : la dernière page est complétée avec les mêmes modèles (aucune page ajoutée, quantités proposées).
      const OPT = { marge: 10, espacement: 5, fondPerdu: 2 };
      const ajust = I.completerDernierePage(cmd.map(c => ({ id: c.support.id, largeur: c.support.largeur, hauteur: c.support.hauteur, quantite: c.quantite })), { largeur: 210, hauteur: 297 - 22 }, OPT);
      cmd = cmd.map(c => ({ ...c, quantite: ajust.find(a => a.id === c.support.id).quantite }));
      const { pages, planche } = S.rendrePlanches(cmd, { largeur: 210, hauteur: 297 }, { traitsCoupe: true, polices: POLICES, images: IMAGES, titre: g.titre || C.titre, ...OPT });
      await page.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>@page{size:210mm 297mm;margin:0}html,body{margin:0}svg{display:block;page-break-after:always}</style></head><body>${pages.join('')}</body></html>`);
      await page.evaluate(() => document.fonts.ready);
      const fp = path.join(base, `planche_A4_${C.version}.pdf`); fs.writeFileSync(fp, await pdfA4(await page.pdf({ width: '210mm', height: '297mm', printBackground: true }))); zip[`planche_A4_${C.version}.pdf`] = fs.readFileSync(fp);
      const dec = S.decoupePlanches(planche, cmd, { largeur: 210, hauteur: 297 }, OPT.fondPerdu);
      dec.forEach((d, i) => { const fd = path.join(base, `planche_A4_${C.version}_decoupe_p${i + 1}.svg`); fs.writeFileSync(fd, d); zip[`planche_A4_${C.version}_decoupe_p${i + 1}.svg`] = fs.readFileSync(fd); });
      rapportPlanches.push({ groupe: g.dossier, pages: planche.pages, taux: planche.tauxUtilisation, quantites: cmd.map(c => `${c.support.nom} × ${c.quantite}`).join(', ') });
    }
    const ga = path.join(base, `galerie_${C.version}.png`); await galerie(nav, g.supports, g.titre || C.titre, ga); zip[`galerie_${C.version}.png`] = fs.readFileSync(ga);
    fs.writeFileSync(path.join(base, `${g.dossier.replace(/\//g, '_')}_${C.version}.zip`), zipSync(Object.fromEntries(Object.entries(zip).map(([k, v]) => [k, new Uint8Array(v)]))));
  }
  await nav.close();
  const texte = `# Contrôle qualité — ${C.titre} (${new Date().toISOString().slice(0, 10)})\n\nStatuts issus des contrôles automatiques : ils ne valent ni validation graphique ni impression réelle.\n\n` + rapport.map(r => `- [${r.groupe}] **${r.nom}** (${r.format}) : ${r.statut}${r.anomalies.length ? '\n  ' + r.anomalies.join('\n  ') : ''}`).join('\n') + '\n\n## Planches A4\n\n' + rapportPlanches.map(p => `- [${p.groupe}] ${p.pages} page(s), remplissage ${p.taux} % : ${p.quantites}`).join('\n') + '\n\nFichiers : PDF à dimensions exactes (TrimBox = format fini, BleedBox = fond perdu 3 mm), PNG 300 dpi (métadonnée inscrite), contours de découpe séparés pour les planches (SVG, tracé magenta).\n';
  fs.writeFileSync(path.join(sortie, `CONTROLE_QUALITE_${C.version}.md`), texte);
  console.log(`${rapport.length} supports générés.`); console.log(texte.split('\n').filter(l => /⛔|⚠️/.test(l)).length + ' ligne(s) d\'anomalies.');
})().catch(e => { console.error(e); process.exit(1); });
