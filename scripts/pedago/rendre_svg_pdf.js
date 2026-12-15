// Convertit un SVG pleine page A4 (unités pt) en PDF vectoriel via Chromium (mise en forme HarfBuzz :
// liaisons et substitutions contextuelles de la police cursive appliquées). Usage : node rendre_svg_pdf.js <entrée.svg> <sortie.pdf>
const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const [entree, sortie] = process.argv.slice(2);
  const b = await chromium.launch(); const p = await b.newPage();
  await p.setContent(`<html><head><style>@page{size:595.28pt 841.89pt;margin:0}html,body{margin:0;background:transparent}</style></head><body>${fs.readFileSync(entree, 'utf8')}</body></html>`);
  await p.evaluate(() => document.fonts.ready);
  await p.pdf({ path: sortie, width: '8.2678in', height: '11.6929in', printBackground: false, margin: { top: 0, right: 0, bottom: 0, left: 0 } });
  await b.close();
})();
