// Non-régression PWA en mode PRODUCTION (simulateur iPhone 13, base SIMULÉE tests/iphone/mockapp.js, jamais la base réelle).
// Usage : node tests/iphone/mockapp.js & ; VERCEL_ENV=production NEXT_PUBLIC_SUPABASE_URL=http://localhost:54337 next dev -p 3160 ; node tests/iphone/t_pwa_production.js
const { chromium, devices } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:3160';
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; console.log(v ? '✅' : '❌', nom); };
const F = '00000000-0000-0000-0000-0000000000f0', C = '00000000-0000-0000-0000-0000000000a0';
const jwt = sub => { const b = o => Buffer.from(JSON.stringify(o)).toString('base64url'); return `${b({ alg: 'HS256' })}.${b({ role: 'authenticated', sub, iss: 'http://localhost:54337/auth/v1', exp: Math.floor(Date.now() / 1000) + 7200 })}.x`; };
const connecte = async (b, u) => { const ctx = await b.newContext({ ...devices['iPhone 13'] }); await ctx.addInitScript(([u, tk]) => { localStorage.setItem('bellaia_user', JSON.stringify(u)); localStorage.setItem('bellaia_token', tk); localStorage.setItem('bellaia_brief_vu', new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10)); localStorage.setItem('bellaia_expiry', String(Math.floor(Date.now() / 1000) + 7000)); }, [u, jwt(u.id)]); return ctx; };
(async () => {
  const b = await chromium.launch();
  { const p = await (await b.newContext({ ...devices['iPhone 13'] })).newPage(); await p.goto(BASE + '/');
    t('production : manifeste historique', (await p.getAttribute('link[rel="manifest"]', 'href')) === '/manifest.json');
    t('production : nom « Bellaïa » inchangé', (await p.getAttribute('meta[name="apple-mobile-web-app-title"]', 'content')) === 'Bellaïa');
    t('production : icône historique', (await p.getAttribute('link[rel="apple-touch-icon"]', 'href')) === '/apple-touch-icon.png');
    const m = await (await p.request.get(BASE + '/manifest.json')).json();
    t('production : id « / » conservé (installations existantes)', m.id === '/' && m.start_url === '/' && m.scope === '/');
    await p.waitForSelector('input[type="email"]', { timeout: 120000 }).catch(() => {});
    t('production : aucun avertissement de test', (await p.getByTestId('connexion-avertissement-test').count()) === 0);
    t('production : lien Diagnostic sur l\'écran de connexion', (await p.getByTestId('connexion-diagnostic').count()) === 1);
    await p.getByTestId('connexion-diagnostic').click(); await p.waitForSelector('[data-testid="diagnostic-bellaia"]');
    t('production : diagnostic « Production »', /^Production/.test(await p.getByTestId('diag-env').innerText()));
    t('production : pas de bandeau de test dans le diagnostic', (await p.getByTestId('diag-avertissement-test').count()) === 0);
    await p.context().close(); }
  { const ctx = await connecte(b, { id: F, role: 'fondatrice', prenom: 'Fondatrice' }); const p = await ctx.newPage();
    await p.goto(BASE + '/'); await p.waitForSelector('text=Centre de direction', { timeout: 120000 }).catch(() => {});
    const r = await p.evaluate(() => (localStorage.getItem('bellaia-diagnostic') || '').includes('session_autre_base_ecartee'));
    t('fondatrice : session de la base servie conservée (pas de déconnexion)', !r && !!(await p.evaluate(() => localStorage.getItem('bellaia_token'))));
    await p.locator('button', { hasText: 'Accueil' }).first().tap().catch(() => {}); await p.waitForTimeout(800);
    const bt = p.locator('button', { hasText: 'Paramètres · Diagnostic' }).first();
    t('fondatrice : rubrique « Paramètres · Diagnostic » dans Accueil', (await bt.count()) === 1);
    if (await bt.count()) { await bt.tap(); await p.waitForTimeout(1500); }
    t('fondatrice : page Paramètres avec le diagnostic', (await p.getByTestId('diagnostic-bellaia').count()) === 1 && (await p.getByTestId('diag-session').innerText()) === 'Connectée');
    await p.screenshot({ path: process.argv[2] ? process.argv[2] + '/4_fondatrice_parametres.png' : '/dev/null' }).catch(() => {});
    await ctx.close(); }
  { const ctx = await connecte(b, { id: C, role: 'cliente', prenom: 'Cliente' }); const p = await ctx.newPage();
    await p.goto(BASE + '/'); await p.waitForTimeout(6000);
    const lien = p.locator('button', { hasText: 'Diagnostic de Bellaïa' }).first();
    t('cliente : « Diagnostic de Bellaïa » dans Mon compte', (await lien.count()) === 1);
    if (await lien.count()) { await lien.tap(); await p.waitForTimeout(1500); }
    t('cliente : page Diagnostic ouverte', (await p.getByTestId('diagnostic-bellaia').count()) === 1);
    await ctx.close(); }
  await b.close(); console.log(`RÉSULTAT : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
