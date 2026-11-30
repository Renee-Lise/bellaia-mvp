// Parcours d'authentification avec anti-robot Turnstile — SIMULATEURS iPhone 13 et Pixel 7.
// Un faux service d'authentification (port 54337) EXIGE le jeton, comme Supabase une fois le CAPTCHA activé ;
// le widget Turnstile est simulé (aucun appel à Cloudflare) ; les vraies routes /api/auth/* sont exécutées.
// Usage : NEXT_PUBLIC_TURNSTILE_SITE_KEY=1x00000000000000000000AA NEXT_PUBLIC_SUPABASE_URL=http://localhost:54337 next dev -p 3160
//         puis node tests/iphone/t_auth_turnstile.js
const http = require('http'); const { chromium, devices } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:3160';
const JETON = 'XXXX.DUMMY.TOKEN.XXXX'; // jeton factice documenté par Cloudflare pour les clés de test
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; else console.log('ÉCHEC', nom); };
const recu = []; // requêtes reçues par le faux service d'authentification
const UID = '00000000-0000-0000-0000-00000000ab01';
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
const jwt = `${b64({ alg: 'HS256' })}.${b64({ sub: UID, role: 'authenticated', email: 'test@exemple.invalid', exp: Math.floor(Date.now() / 1000) + 3600 })}.x`;
const session = { access_token: jwt, token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, refresh_token: 'r1', user: { id: UID, email: 'test@exemple.invalid', aud: 'authenticated', role: 'authenticated' } };
const serveur = http.createServer((req, res) => {
  let corps = ''; req.on('data', c => corps += c); req.on('end', () => {
    const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,OPTIONS' };
    if (req.method === 'OPTIONS') { res.writeHead(204, cors); return res.end(); }
    const u = new URL(req.url, 'http://x'); let j = {}; try { j = JSON.parse(corps || '{}'); } catch {}
    const envoyer = (s, o) => { res.writeHead(s, { ...cors, 'Content-Type': 'application/json' }); res.end(JSON.stringify(o)); };
    if (u.pathname.startsWith('/auth/v1/')) {
      const jeton = j.gotrue_meta_security?.captcha_token;
      recu.push({ chemin: u.pathname + u.search, jeton, email: j.email });
      if (!jeton) return envoyer(400, { code: 400, error_code: 'captcha_failed', msg: 'captcha protection: request disallowed (no captcha response)' });
      if (jeton !== JETON) return envoyer(400, { code: 400, error_code: 'captcha_failed', msg: 'captcha protection: request disallowed (captcha verification process failed)' });
      if (u.pathname === '/auth/v1/token') return j.password === 'Bon-Mot-De-Passe-2026' ? envoyer(200, session) : envoyer(400, { code: 400, error_code: 'invalid_credentials', msg: 'Invalid login credentials' });
      if (u.pathname === '/auth/v1/signup') return envoyer(200, { ...session.user, identities: [{ id: 'i1' }], confirmation_sent_at: new Date().toISOString() });
      if (u.pathname === '/auth/v1/recover') return envoyer(200, {});
      return envoyer(404, {});
    }
    if (u.pathname.startsWith('/rest/v1/profiles')) return envoyer(200, [{ id: UID, prenom: 'Test', nom: 'Fictif', role: 'cliente', statut: 'actif' }]);
    if (u.pathname.startsWith('/rest/v1/rpc/mes_acces')) return envoyer(200, { fondatrice: false, roles: [], permissions: [] });
    return envoyer(200, []);
  });
});
const FAUX_TURNSTILE = `window.turnstile = { render(el, o) { const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Je suis humain (simulé)'; b.setAttribute('data-test', 'ts-valider'); b.style.minHeight = '44px';
  b.onclick = () => o.callback(window.__jetonTs || '${JETON}'); el.appendChild(b); return 'w' + Math.random(); }, remove() {}, reset() {}, getResponse() { return null; } };`;

async function scenario(nom, appareil) {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...appareil }); const p = await ctx.newPage();
  const erreurs = []; p.on('pageerror', e => erreurs.push(String(e)));
  await p.route('https://challenges.cloudflare.com/**', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: FAUX_TURNSTILE }));
  const appelsLogin = []; p.on('request', r => { if (r.url().includes('/api/auth/')) appelsLogin.push({ url: r.url(), corps: r.postData() }); });
  const T = s => `[${nom}] ${s}`;
  await p.goto(BASE + '/'); await p.addStyleTag({ content: 'nextjs-portal{display:none!important}' }).catch(() => {});
  // Atteindre l'écran de connexion
  if (!(await p.$('input[type="email"]'))) { const l = await p.$('text=/Se connecter|Connexion|Mon compte/i'); if (l) await l.click(); }
  await p.waitForSelector('input[type="email"]', { timeout: 90000 });
  await p.waitForSelector('[data-test="ts-valider"]', { timeout: 20000 });
  t(T('widget anti-robot affiché sur la connexion (clé de site configurée)'), await p.isVisible('[data-test="captcha"]'));
  await p.fill('input[type="email"]', 'test@exemple.invalid'); await p.fill('input[type="password"]', 'Mauvais-2026');
  const valider = () => p.click('[data-test="auth-valider"]', { timeout: 5000 });
  const nAv = appelsLogin.length; await valider().catch(() => {}); await p.waitForTimeout(600);
  t(T('sans vérification : envoi bloqué côté application, message clair'), appelsLogin.length === nAv && (await p.textContent('body')).includes('anti-robot'));
  await p.click('[data-test="ts-valider"]'); await valider(); await p.waitForTimeout(1500);
  t(T('mauvais mot de passe : jeton transmis jusqu\'au service, message traduit'), recu.some(x => x.chemin.includes('/token') && x.jeton === JETON) && (await p.textContent('body')).includes('incorrect'));
  const nAv2 = appelsLogin.length; await valider().catch(() => {}); await p.waitForTimeout(600);
  t(T('jeton à usage unique : nouvelle vérification exigée après une tentative'), appelsLogin.length === nAv2);
  // Jeton refusé par le service (vérification Cloudflare échouée)
  await p.evaluate(() => { window.__jetonTs = 'jeton-invalide'; }); await p.click('[data-test="ts-valider"]');
  await p.fill('input[type="password"]', 'Bon-Mot-De-Passe-2026'); await valider(); await p.waitForTimeout(1500);
  t(T('jeton refusé par le service : message « vérification anti-robot a échoué »'), (await p.textContent('body')).includes('anti-robot a échoué'));
  await p.evaluate(() => { window.__jetonTs = undefined; }); await p.click('[data-test="ts-valider"]'); await valider();
  await p.waitForFunction(() => !document.querySelector('input[type="password"]'), null, { timeout: 20000 }).catch(() => {});
  const nTok = recu.filter(x => x.chemin.includes('/token') && x.jeton === 'XXXX.DUMMY.TOKEN.XXXX').length;
  t(T('bon mot de passe + jeton valide : connexion réussie'), nTok >= 2 && !(await p.$('input[type="password"]')));
  t(T('aucun débordement horizontal'), !(await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)));
  t(T('aucune erreur JavaScript'), erreurs.length === 0); if (erreurs.length) console.log(erreurs.slice(0, 3));
  await b.close();
}
async function inscriptionEtOubli(nom, appareil) {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...appareil }); const p = await ctx.newPage();
  await p.route('https://challenges.cloudflare.com/**', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: FAUX_TURNSTILE }));
  const T = s => `[${nom}] ${s}`;
  await p.goto(BASE + '/'); if (!(await p.$('input[type="email"]'))) { const l = await p.$('text=/Se connecter|Connexion|Mon compte/i'); if (l) await l.click(); }
  await p.waitForSelector('input[type="email"]', { timeout: 90000 });
  // Inscription
  await p.click('text=/Créer un compte|Inscription|S.inscrire/i');
  await p.waitForSelector('input[type="date"]', { timeout: 10000 }).catch(() => {});
  await p.fill('input[type="email"]', 'nouvelle@exemple.invalid'); await p.fill('input[type="password"]', 'Cheval-Lune-Pomme-7491');
  const date = await p.$('input[type="date"]'); if (date) await date.fill('1990-05-12');
  await p.waitForSelector('[data-test="ts-valider"]'); await p.click('[data-test="ts-valider"]');
  await p.click('[data-test="auth-valider"]'); await p.waitForTimeout(3000);
  t(T('inscription : jeton transmis par la route serveur jusqu\'au service'), recu.some(x => x.chemin.startsWith('/auth/v1/signup') && x.jeton === JETON));
  t(T('inscription : confirmation affichée'), /Compte créé|Vérifiez votre boîte/.test(await p.textContent('body')));
  await b.close();
}
(async () => {
  await new Promise(r => serveur.listen(54337, r));
  try {
    await scenario('iPhone 13', devices['iPhone 13']);
    await scenario('Pixel 7', devices['Pixel 7']);
    await inscriptionEtOubli('iPhone 13', devices['iPhone 13']);
  } finally { serveur.close(); }
  console.log(`RÉSULTAT : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
