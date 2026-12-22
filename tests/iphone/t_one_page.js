// Bellaïa One dans l'application (page « one », fondatrice) — simulateur iPhone 13, PAS un iPhone réel.
const { chromium, devices } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:3160'; const MOCK = 'http://localhost:54337';
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; console.log(v ? '✅' : '❌', nom); };
const F = '00000000-0000-0000-0000-0000000000f0';
const jwt = sub => { const b = o => Buffer.from(JSON.stringify(o)).toString('base64url'); return `${b({ alg: 'HS256' })}.${b({ role: 'authenticated', sub, iss: MOCK + '/auth/v1', exp: Math.floor(Date.now() / 1000) + 7200 })}.x`; };
async function ouvrir(b, page) {
  const c = await b.newContext({ ...devices['iPhone 13'] });
  await c.addInitScript(([u, tk, pg]) => { if (window.top !== window) return; localStorage.setItem('bellaia_user', JSON.stringify(u)); localStorage.setItem('bellaia_token', tk); localStorage.setItem('bellaia_brief_vu', new Date().toISOString().slice(0, 10)); localStorage.setItem('bellaia_expiry', String(Math.floor(Date.now() / 1000) + 7000)); localStorage.setItem('bellaia-nav', JSON.stringify({ 'f:fondatrice': { v: pg, t: Date.now() } })); }, [{ id: F, role: 'fondatrice', prenom: 'Renée-Lise' }, jwt(F), page]);
  const p = await c.newPage(); const err = []; p.on('pageerror', e => err.push(String(e)));
  await p.goto(BASE + '/'); return { c, p, err };
}
(async () => {
  const b = await chromium.launch();
  let { c, p, err } = await ouvrir(b, 'one');
  await p.waitForSelector('[data-testid="one-accueil"]', { timeout: 90000 }).catch(() => {});
  t('page « one » ouverte dans l\'application', await p.locator('[data-testid="one-accueil"]').count() === 1);
  t('neuf espaces affichés', await p.locator('[data-testid^="one-espace-"]').count() >= 9);
  await p.locator('[data-testid="one-espace-academy"]').click().catch(() => {});
  await p.waitForSelector('[data-test="academy"]', { timeout: 30000 }).catch(() => {});
  t('espace Academy → écran Academy réel', await p.locator('[data-test="academy"]').count() === 1);
  t('aucun débordement horizontal', await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
  t('aucune erreur JavaScript', err.length === 0 || (console.log(err), false));
  await c.close();
  ({ c, p, err } = await ouvrir(b, 'dashboard'));
  await p.waitForTimeout(6000);
  t('accueil actuel inchangé (One n\'est pas l\'accueil par défaut)', await p.locator('[data-testid="one-accueil"]').count() === 0);
  await c.close(); await b.close();
  console.log(`\nt_one_page (simulateur) : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
})();
