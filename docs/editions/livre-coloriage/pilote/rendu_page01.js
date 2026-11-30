const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
(async () => {
  const d = process.argv[2]; const svg = fs.readFileSync(path.join(d, 'page01_perle_clair_de_lune.svg'), 'utf8');
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 2480, height: 3508 } });
  await p.setContent(`<html><body style="margin:0;background:#fff">${svg.replace('width="210mm" height="297mm"', 'width="2480" height="3508"')}</body></html>`);
  await p.screenshot({ path: path.join(d, 'page01_perle_300dpi.png'), clip: { x: 0, y: 0, width: 2480, height: 3508 } });
  await p.setContent(`<html><body style="margin:0">${svg}</body></html>`); await p.pdf({ path: path.join(d, 'page01_perle_A4.pdf'), format: 'A4', printBackground: true, margin: { top: 0, bottom: 0, left: 0, right: 0 } });
  await b.close();
})();
