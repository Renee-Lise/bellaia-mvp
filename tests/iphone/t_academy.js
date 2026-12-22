// Bellaïa Academy — écran (simulateur iPhone 13, PAS un iPhone réel). Deux états : tables 0179 absentes, puis présentes (données fictives).
const { chromium, devices } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:3160'; const MOCK = 'http://localhost:54337';
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; console.log(v ? '✅' : '❌', nom); };
const F = '00000000-0000-0000-0000-0000000000f0';
const jwt = sub => { const b = o => Buffer.from(JSON.stringify(o)).toString('base64url'); return `${b({ alg: 'HS256' })}.${b({ role: 'authenticated', sub, iss: MOCK + '/auth/v1', exp: Math.floor(Date.now() / 1000) + 7200 })}.x`; };
async function scenario(b, tablesPresentes) {
  const c = await b.newContext({ ...devices['iPhone 13'] });
  await c.addInitScript(([u, tk]) => { if (window.top !== window) return; localStorage.setItem('bellaia_user', JSON.stringify(u)); localStorage.setItem('bellaia_token', tk); localStorage.setItem('bellaia_brief_vu', new Date().toISOString().slice(0, 10)); localStorage.setItem('bellaia_expiry', String(Math.floor(Date.now() / 1000) + 7000)); localStorage.setItem('bellaia-nav', JSON.stringify({ 'f:fondatrice': { v: 'academy', t: Date.now() } })); }, [{ id: F, role: 'fondatrice', prenom: 'Renée-Lise' }, jwt(F)]);
  const insertions = [];
  await c.route('**/rest/v1/academy_**', async r => {
    const u = new URL(r.request().url()); const table = u.pathname.split('/').pop();
    if (!tablesPresentes) return r.fulfill({ status: 404, contentType: 'application/json', body: '{"code":"42P01","message":"relation \\"public.' + table + '\\" does not exist"}' });
    if (r.request().method() === 'POST') { insertions.push({ table, corps: r.request().postDataJSON() }); return r.fulfill({ status: 201, body: '' }); }
    if (table === 'academy_lecons') return r.fulfill({ json: [{ id: 'l1', programme_id: 'academy-mini-dsa-bv', code: 'BV-L01', titre: 'Leçon fictive 1', ordre: 1, duree_min: 20 }, { id: 'l2', programme_id: 'academy-mini-dsa-bv', code: 'BV-L02', titre: 'Leçon fictive 2', ordre: 2, duree_min: 20 }] });
    if (table === 'academy_evaluations') return r.fulfill({ json: [{ lecon_id: 'l1', nature: 'quiz', score: 3, sur: 3, statut: 'validee' }] });
    return r.fulfill({ json: [] });
  });
  const p = await c.newPage(); const err = []; p.on('pageerror', e => err.push(String(e)));
  const T = s => p.locator(`[data-test="${s}"]`);
  await p.goto(BASE + '/'); await p.waitForSelector('[data-test="academy"]', { timeout: 90000 }).catch(() => {});
  t(`${tablesPresentes ? 'B' : 'A'} écran Academy ouvert`, await T('academy').count() === 1);
  t(`${tablesPresentes ? 'B' : 'A'} quatre programmes de référence (statuts déclarés)`, await p.locator('[data-test^="academy-programme-"]').count() === 4);
  t(`${tablesPresentes ? 'B' : 'A'} seuils signalés « à valider »`, /à valider/.test(await T('academy-seuils').innerText()));
  if (!tablesPresentes) {
    await p.waitForSelector('[data-test="academy-absente"]', { timeout: 15000 }).catch(() => {});
    t('A tables absentes : « migration 0179 n\'est pas appliquée », aucun progrès inventé', await T('academy-absente').count() === 1 && await T('academy-progression').count() === 0);
  } else {
    await p.waitForSelector('[data-test="academy-progression"]', { timeout: 15000 }).catch(() => {});
    t('B progression : 1 acquise sur 2 (50 %), validation fondatrice rappelée', /1 leçon\(s\) acquise\(s\) sur 2 \(50 %\)/.test(await T('academy-progression').innerText()));
    t('B planning : seule la leçon non acquise est planifiée', /Leçon fictive 2/.test(await T('academy-planning').innerText()) && !/Leçon fictive 1/.test(await T('academy-planning').innerText()));
    t('B planning : samedi (sabbat) annoncé libre, aucune séance proposée un samedi', /samedi \(sabbat\) libre/.test(await T('academy-planning-resume').innerText()) && !/\(samedi\)/.test(await T('academy-planning').innerText()));
    t('B aucun ajout automatique au planning à l\'ouverture', !insertions.some(i => i.table === 'academy_planning'));
    await T('academy-reglages-ouvrir').click();
    t('B réglages : le samedi est coché et verrouillé (sabbat)', await T('academy-pref-jour-6').isChecked() && await T('academy-pref-jour-6').isDisabled());
    await T('academy-obl-jour').selectOption('3'); await T('academy-obl-libelle').fill('Obligation familiale fictive'); await T('academy-obl-minutes').selectOption('1440'); await T('academy-obl-ajouter').click();
    await T('academy-pref-jour-0').check();
    const prefs = await p.evaluate(() => JSON.parse(localStorage.getItem('bellaia_academy_planning_prefs') || 'null'));
    t('B obligation et dimanche libre enregistrés sur l\'appareil (samedi conservé)', prefs && prefs.obligations.length === 1 && prefs.joursLibres.includes(0) && prefs.joursLibres.includes(6));
    const txt = await T('academy-planning').innerText();
    t('B planning recalculé : ni mercredi, ni dimanche, ni samedi', !/\((mercredi|dimanche|samedi)\)/.test(txt) && /1 obligation/.test(await T('academy-planning-resume').innerText()));
    t('B toujours aucun ajout au planning sans accord', !insertions.some(i => i.table === 'academy_planning'));
    await T('academy-seance-ajouter').first().click(); await p.waitForSelector('[data-test="academy-seance-ajoutee"]', { timeout: 10000 }).catch(() => {});
    t('B accord explicite : une seule séance ajoutée, après pression', insertions.filter(i => i.table === 'academy_planning').length === 1 && await T('academy-seance-ajoutee').count() === 1);
    await T('academy-action-BV-L01').click(); await p.waitForSelector('[data-test="academy-message"]', { timeout: 10000 }).catch(() => {});
    t('B action professionnelle proposée (statut « proposée »)', insertions.some(i => i.table === 'academy_actions' && i.corps[0].statut === 'proposee' && /Leçon fictive 1/.test(i.corps[0].titre)));
  }
  t(`${tablesPresentes ? 'B' : 'A'} aucun débordement horizontal`, await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
  t(`${tablesPresentes ? 'B' : 'A'} aucune erreur JavaScript`, err.length === 0 || (console.log(err), false));
  await c.close();
}
(async () => { const b = await chromium.launch(); await scenario(b, false); await scenario(b, true); await b.close(); console.log(`\nt_academy (simulateur) : ${ok}/${n}`); process.exit(ok === n ? 0 : 1); })();
