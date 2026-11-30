// Sans clé Turnstile configurée : écran de connexion inchangé (aucun widget, aucun jeton envoyé) — SIMULATEUR iPhone 13.
// Usage : next dev -p 3160 SANS NEXT_PUBLIC_TURNSTILE_SITE_KEY, puis node tests/iphone/t_auth_sans_turnstile.js
const { chromium, devices } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:3160';
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; else console.log('ÉCHEC', nom); };
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ ...devices['iPhone 13'] })).newPage();
  let corps = null; let cloudflare = false;
  p.on('request', r => { if (r.url().includes('challenges.cloudflare.com')) cloudflare = true; });
  await p.route('**/api/auth/login', r => { corps = r.request().postDataJSON(); return r.fulfill({ status: 401, json: { error: 'Adresse e-mail ou mot de passe incorrect.' } }); });
  await p.goto(BASE + '/'); if (!(await p.$('input[type="email"]'))) { const l = await p.$('text=/Se connecter|Connexion|Mon compte/i'); if (l) await l.click(); }
  await p.waitForSelector('input[type="email"]', { timeout: 90000 });
  t('aucun widget anti-robot', !(await p.$('[data-test="captcha"]')));
  await p.fill('input[type="email"]', 'test@exemple.invalid'); await p.fill('input[type="password"]', 'Mauvais-2026');
  await p.click('[data-test="auth-valider"]'); await p.waitForTimeout(1500);
  t('connexion envoyée sans jeton, comme aujourd\'hui', corps && corps.email === 'test@exemple.invalid' && !('captchaToken' in corps));
  t('aucun appel à Cloudflare', !cloudflare);
  await b.close(); console.log(`RÉSULTAT : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
