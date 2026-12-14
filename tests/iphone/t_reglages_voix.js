// Compte → Réglages → Bellaïa Voice. SIMULATEUR Chromium iPhone 13 (pas un iPhone réel).
// Les routes /api/assistant/appareils sont simulées ici (page.route) : on vérifie l'écran, pas la base (0170 testée à part).
const { chromium, devices } = require('playwright'); const path = require('path');
const BASE = process.env.BASE || 'http://localhost:3160'; const MOCK = 'http://localhost:54337';
const CAP = path.join(__dirname, '../../docs/assistant/captures'); require('fs').mkdirSync(CAP, { recursive: true });
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; console.log(v ? '✅' : '❌', nom); };
const F = '00000000-0000-0000-0000-0000000000f0';
const jwt = sub => { const b = o => Buffer.from(JSON.stringify(o)).toString('base64url'); return `${b({ alg: 'HS256' })}.${b({ role: 'authenticated', sub, iss: MOCK + '/auth/v1', exp: Math.floor(Date.now() / 1000) + 7200 })}.x`; };
const JETON = 'bla_' + 'Z'.repeat(43);
(async () => {
  const b = await chromium.launch(); const c = await b.newContext({ ...devices['iPhone 13'] });
  await c.addInitScript(([u, tk]) => { localStorage.setItem('bellaia_user', JSON.stringify(u)); localStorage.setItem('bellaia_token', tk); localStorage.setItem('bellaia_expiry', String(Math.floor(Date.now() / 1000) + 7000)); localStorage.setItem('bellaia_brief_vu', new Date().toISOString().slice(0, 10)); }, [{ id: F, role: 'fondatrice', prenom: 'Renée-Lise' }, jwt(F)]);
  const p = await c.newPage(); const err = []; p.on('pageerror', e => err.push(String(e))); const T = s => p.locator(`[data-test="${s}"]`);
  let appareils = []; const appels = [];
  await p.route('**/api/assistant/appareils**', async r => {
    const m = r.request().method(); appels.push(m + ' ' + r.request().url());
    if (m === 'GET') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ appareils }) });
    if (m === 'POST') { appareils = [{ id: '11111111-1111-1111-1111-111111111111', libelle: 'iPhone', portees: ['brief', 'notifications', 'commandes', 'actions'], cree_le: new Date().toISOString(), expire_le: new Date(Date.now() + 90 * 864e5).toISOString(), revoque_le: null, dernier_usage: null, nb_usages: 0 }]; return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ appareil: appareils[0], jeton: JETON }) }); }
    if (m === 'DELETE') { appareils = appareils.map(a => ({ ...a, revoque_le: new Date().toISOString() })); return r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' }); }
  });
  await p.goto(BASE + '/'); await p.waitForSelector('[data-test="coque-signature"]', { timeout: 90000 }); await p.waitForTimeout(1000);
  await T('sig-nav-compte').click(); await T('sig-lien-reglages_voix').first().click();
  await p.waitForSelector('[data-test="reglages-voix"]', { timeout: 30000 }); await p.waitForTimeout(800);
  t('chemin Compte → Réglages → Bellaïa Voice', await T('reglages-voix').count() === 1);
  { let tout = true; for (const x of ['rv-voix', 'rv-brief', 'rv-notifications', 'rv-appareils', 'rv-raccourcis']) tout = tout && (await T(x).count()) === 1; t('sections : voix, brief, notifications, appareils, raccourcis', tout); }
  t('réglages du brief (horaires) intégrés', await p.locator('[data-test="brief-heure"]').count() >= 1);
  t('6 raccourcis distincts', await p.locator('[data-test^="rv-raccourci-"]').count() === 6);
  const urlBrief = await T('rv-raccourci-brief').locator('code').innerText();
  t('adresse du brief : mode résumé et discret par défaut, jamais de jeton dans l\'adresse', /q=brief&mode=resume&discret=1$/.test(urlBrief) && !/bla_/.test(urlBrief));
  await T('rv-mode-complet').click(); await T('rv-discret').uncheck(); await p.waitForTimeout(200);
  // Exigence renforcée le 14/12 : par raccourci, la lecture reste discrète même si l'option est décochée dans Bellaïa.
  t('le niveau de détail modifie l\'adresse ; le mode discret y reste toujours (détails = connexion à Bellaïa)', /q=brief&mode=complet&discret=1$/.test(await T('rv-raccourci-brief').locator('code').innerText()) && /toujours discrète/.test(await T('rv-discret-raccourcis').innerText()));
  t('conversation : ouvre /voix', /\/voix$/.test(await T('rv-raccourci-conversation').locator('code').innerText()));
  t('« Dis Bellaïa » par les Raccourcis vocaux, sans écoute permanente par Bellaïa', /Raccourcis vocaux/.test(await T('rv-raccourcis').innerText()) && /n'écoute pas le micro en permanence/.test(await T('rv-raccourcis').innerText()));
  await T('rv-tester').click(); await p.waitForTimeout(1500);
  t('tester le briefing : texte produit à partir des données (ou lecture impossible dite)', /Bonjour|Bonsoir|Lecture impossible/.test(await T('rv-essai').innerText()));
  t('aucun appareil au départ', /Aucun appareil associé/.test(await T('rv-appareils').innerText()));
  await T('rv-associer').click(); await p.waitForSelector('[data-test="rv-jeton"]');
  t('association : jeton affiché une seule fois, avec consigne de confidentialité', (await T('rv-jeton').innerText()).includes(JETON) && /une seule fois/.test(await T('rv-jeton').innerText()));
  t('le jeton n\'est pas conservé par l\'application Bellaïa (il ne vit que dans les raccourcis)', await p.evaluate(j => !Object.keys(localStorage).some(k => (localStorage.getItem(k) || '').includes(j)), JETON));
  await p.screenshot({ path: path.join(CAP, 'reglages_voix.png'), fullPage: true });
  await T('rv-revoquer').first().click(); await p.waitForTimeout(500);
  t('révocation : appel DELETE et appareil affiché « révoqué »', appels.some(a => a.startsWith('DELETE')) && /révoqué le/.test(await T('rv-appareils').innerText()));
  t('aucun débordement horizontal', await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
  t('aucune erreur JavaScript', err.length === 0); if (err.length) console.log(err.slice(0, 3));
  console.log(`réglages Bellaïa Voice (simulateur iPhone 13) : ${ok}/${n}`); await b.close(); process.exit(ok === n ? 0 : 1);
})();
