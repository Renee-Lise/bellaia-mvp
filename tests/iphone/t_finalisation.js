// Pilotage → Bellaïa → Finalisation et mise en service — SIMULATEURS iPhone 13 et Pixel 7 (base simulée, mockapp).
// Usage : node tests/iphone/t_finalisation.js [dossier_captures]   (app sur :3160, mockapp sur :54337)
const { chromium, devices } = require('playwright');
const BASE = 'http://localhost:3160'; const OUT = process.argv[2];
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; else console.log('ÉCHEC', nom); };
const jwt = sub => { const b = o => Buffer.from(JSON.stringify(o)).toString('base64url'); return `${b({ alg: 'HS256' })}.${b({ role: 'authenticated', sub, exp: Math.floor(Date.now() / 1000) + 7200 })}.x`; };
const FONDATRICE = '00000000-0000-0000-0000-0000000000f0';
(async () => {
  const nav = await chromium.launch();
  for (const [nom, dev] of [['iPhone 13', devices['iPhone 13']], ['Pixel 7', devices['Pixel 7']]]) {
    const ctx = await nav.newContext({ ...dev }); const p = await ctx.newPage();
    await p.addInitScript(tok => localStorage.setItem('bellaia_token', tok), jwt(FONDATRICE));
    await p.goto(BASE + '/apercu/finalisation'); await p.waitForSelector('[data-testid="finalisation"]', { timeout: 90000 });
    await p.waitForSelector('[data-testid="fin-decisions-nombre"], [data-testid="fin-erreur"]', { timeout: 30000 });
    const corps = await p.textContent('body');
    t(`01 ${nom} : écran affiché, aucun pourcentage`, !/\d\s?%/.test(corps));
    t(`02 ${nom} : décisions lues dans le centre des actions (base simulée)`, /\d+ décisions? en attente dans le centre des actions/.test(await p.textContent('[data-testid="fin-decisions-nombre"]')));
    t(`03 ${nom} : synthèse par étapes prouvées`, /projets/.test(await p.textContent('[data-testid="fin-synthese"]')) && /Vérifié en production/.test(await p.textContent('[data-testid="fin-synthese"]')));
    t(`04 ${nom} : autorisations listées (dont GO 0172)`, (await p.textContent('[data-testid="fin-autorisations"]')).includes('GO 0172'));
    t(`04b ${nom} : en bref (prêts à déployer, blocages, livraisons, commercialisable)`, await p.isVisible('[data-testid="fin-en-bref"]') && (await p.textContent('[data-testid="fin-blocages"]')).includes('SumUp') && /aucune fonctionnalité à ce jour/.test(await p.textContent('[data-testid="fin-commercialisables"]')) && /C1/.test(await p.textContent('[data-testid="fin-prochaines"]')));
    const v1 = await p.textContent('[data-testid="fin-nombre-projets"]');
    await p.click('[data-testid="fin-filtre-V3"]'); const v3 = await p.textContent('[data-testid="fin-nombre-projets"]');
    t(`05 ${nom} : filtre par version`, v1 !== v3 && await p.isVisible('[data-testid="fin-projet-v3_voice"]'));
    await p.click('[data-testid="fin-filtre-V1"]');
    t(`06 ${nom} : avancement « n étapes sur 6 »`, /^\d étapes? sur 6/.test(await p.textContent('[data-testid="fin-avancement-verrou_base"]')));
    await p.click('[data-testid="fin-lien-prets-gscp"]'); await p.waitForTimeout(300);
    t(`07 ${nom} : lien direct vers un projet (détail, étape suivante, prochaine action)`, /Étape suivante : Déployé/.test(await p.textContent('[data-testid="fin-projet-gscp"]')) && /Prochaine action/.test(await p.textContent('[data-testid="fin-projet-gscp"]')));
    const larg = await p.evaluate(() => ({ iw: innerWidth, sw: document.documentElement.scrollWidth }));
    t(`08 ${nom} : aucun débordement horizontal`, larg.sw <= larg.iw + 1);
    t(`09 ${nom} : lots et migrations en attente`, (await p.textContent('[data-testid="fin-lots"]')).includes('M2') && (await p.textContent('[data-testid="fin-migrations"]')).includes('0172') && !(await p.textContent('[data-testid="fin-migrations"]')).includes('0178 '));
    if (OUT) await p.screenshot({ path: `${OUT}/finalisation_${nom.replace(/\s/g, '_')}.png`, fullPage: false });
    await ctx.close();
  }
  // Erreur réseau : jamais « 0 »
  const ctx = await nav.newContext({ ...devices['iPhone 13'] }); const p = await ctx.newPage();
  await p.addInitScript(tok => localStorage.setItem('bellaia_token', tok), jwt(FONDATRICE));
  await p.route('**/rest/v1/bellaia_actions**', r => r.abort());
  await p.goto(BASE + '/apercu/finalisation'); await p.waitForSelector('[data-testid="fin-erreur"]', { timeout: 90000 });
  t('10 réseau coupé : alerte, dernières données datées ou aucun nombre (jamais 0)', !(await p.isVisible('text=0 décision en attente')) && /injoignable/.test(await p.textContent('[data-testid="fin-erreur"]')));
  await nav.close();
  console.log(`RÉSULTAT : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
