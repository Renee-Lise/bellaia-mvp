// Bellaïa Life — écran (simulateur iPhone 13, PAS un iPhone réel). Trois états : table 0182 absente (appareil seulement),
// table présente (compte, données fictives), réseau en panne (dernières données datées).
const { chromium, devices } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:3160'; const MOCK = 'http://localhost:54337';
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; console.log(v ? '✅' : '❌', nom); };
const F = '00000000-0000-0000-0000-0000000000f0';
const jwt = sub => { const b = o => Buffer.from(JSON.stringify(o)).toString('base64url'); return `${b({ alg: 'HS256' })}.${b({ role: 'authenticated', sub, iss: MOCK + '/auth/v1', exp: Math.floor(Date.now() / 1000) + 7200 })}.x`; };
async function contexte(b, etat, page = 'life') {
  const c = await b.newContext({ ...devices['iPhone 13'] });
  await c.addInitScript(([u, tk, pg]) => { if (window.top !== window) return; localStorage.setItem('bellaia_user', JSON.stringify(u)); localStorage.setItem('bellaia_token', tk); localStorage.setItem('bellaia_brief_vu', new Date().toISOString().slice(0, 10)); localStorage.setItem('bellaia_expiry', String(Math.floor(Date.now() / 1000) + 7000)); localStorage.setItem('bellaia-nav', JSON.stringify({ 'f:fondatrice': { v: pg, t: Date.now() } })); }, [{ id: F, role: 'fondatrice', prenom: 'Renée-Lise' }, jwt(F), page]);
  await c.addInitScript(() => { window.__dits = []; window.SpeechSynthesisUtterance = function (t) { this.text = t; }; Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: { getVoices: () => [{ name: 'Amélie', lang: 'fr-FR', voiceURI: 'Amélie' }], speak(u) { if (u.text.trim()) window.__dits.push(u.text); setTimeout(() => u.onend && u.onend(), 5); }, cancel() {}, addEventListener() {}, removeEventListener() {} } }); });
  const ecritures = []; let lignes = [{ id: 'd1', espace: 'demarches', titre: 'Démarche fictive', donnees: {}, echeance: '2020-01-01', statut: 'actif', cree_le: '2026-12-01T10:00:00Z' }];
  await c.route('**/rest/v1/life_elements*', async r => {
    const m = r.request().method();
    if (etat.mode === 'absente') return r.fulfill({ status: 404, contentType: 'application/json', body: '{"code":"42P01","message":"relation \\"public.life_elements\\" does not exist"}' });
    if (etat.mode === 'panne') return r.abort('failed');
    if (m === 'GET') return r.fulfill({ json: lignes });
    const corps = r.request().postDataJSON(); ecritures.push({ m, corps, auth: r.request().headers()['authorization'] || '' });
    if (m === 'POST') { const rows = (Array.isArray(corps) ? corps : [corps]).map((x, i) => ({ id: 'n' + ecritures.length + i, cree_le: new Date().toISOString(), ...x })); lignes = [...lignes, ...rows]; return r.fulfill({ status: 201, json: rows }); }
    return r.fulfill({ status: 200, json: [] });
  });
  const p = await c.newPage(); const err = []; p.on('pageerror', e => err.push(String(e)));
  return { c, p, err, ecritures, T: s => p.locator(`[data-test="${s}"]`) };
}
(async () => {
  const b = await chromium.launch();
  // A — table absente : appareil seulement
  { const { c, p, err, T } = await contexte(b, { mode: 'absente' });
    await p.goto(BASE + '/'); await p.waitForSelector('[data-test="life"]', { timeout: 90000 }).catch(() => {});
    t('A écran Life ouvert', await T('life').count() === 1);
    await p.waitForSelector('[data-test="life-appareil"]', { timeout: 15000 }).catch(() => {});
    t('A « sur cet appareil seulement » + migration 0182 annoncée', /appareil seulement/.test(await T('life-appareil').innerText()) && /0182/.test(await T('life-appareil').innerText()));
    await T('life-onglet-courses').click();
    await T('life-courses-article').fill('Riz'); await T('life-courses-rayon').selectOption('Épicerie'); await T('life-courses-ajouter').click();
    await T('life-courses-article').fill('riz'); await T('life-courses-ajouter').click();
    t('A courses : ajout puis doublon refusé', /déjà sur la liste/.test(await T('life-msg').innerText()));
    await T('life-onglet-budget').click();
    await T('life-budget-sens').selectOption('revenu'); await T('life-budget-libelle').fill('Revenu fictif'); await T('life-budget-montant').fill('1000'); await T('life-budget-ajouter').click();
    await T('life-budget-sens').selectOption('depense'); await T('life-budget-libelle').fill('Dépense fictive'); await T('life-budget-montant').fill('1200,50'); await T('life-budget-categorie').fill('Maison'); await T('life-budget-ajouter').click();
    const bil = (await T('life-budget-bilan').innerText()).replace(/\u202f|\u00a0/g, ' ');
    t('A budget perso : reste négatif calculé + alerte', /Reste -200,50 €/.test(bil) && await T('life-budget-alerte').count() === 1);
    t('A budget séparé des comptes pro (mention)', /Séparé des comptes professionnels/.test(await T('life-budget').innerText()));
    await T('life-onglet-routines').click();
    t('A routine : samedi non coché par défaut', !(await T('life-routine-samedi').isChecked()));
    await T('life-routine-titre').fill('Routine fictive'); await T('life-routine-ajouter').click();
    const rt = await T('life-routines').innerText(); t('A routine enregistrée lun→ven sans samedi', /Routine fictive · matin · lun mar mer jeu ven(?! sam)/.test(rt));
    await p.reload(); await p.waitForSelector('[data-test="life-appareil"]', { timeout: 60000 }).catch(() => {});
    const stock = await p.evaluate(() => JSON.parse(localStorage.getItem('bellaia_life_v1') || '[]').length);
    t('A données conservées après rechargement (appareil)', stock === 4);
    await T('life-onglet-jour').click(); await T('life-ecouter').click(); await p.waitForTimeout(400);
    const dits = await p.evaluate(() => window.__dits.join(' '));
    t('A « Ma journée » lue par la voix officielle', /article sur la liste de courses/.test(dits) && /Budget personnel du mois/.test(dits));
    const larg = await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
    t('A aucun débordement horizontal (iPhone 13)', larg);
    await p.screenshot({ path: process.env.CAPTURE || '/tmp/life_iphone13.png' });
    t('A aucune erreur JavaScript', err.length === 0); if (err.length) console.log(err);
    await c.close(); }
  // B — table présente (compte)
  { const { c, p, err, ecritures, T } = await contexte(b, { mode: 'compte' });
    await p.goto(BASE + '/'); await p.waitForSelector('[data-test="life-jour"]', { timeout: 90000 }).catch(() => {});
    t('B compte : aucune mention « appareil seulement »', await T('life-appareil').count() === 0 && await T('life-hors-ligne').count() === 0);
    t('B démarche en retard annoncée', /1 démarche en retard/.test(await T('life-phrase').innerText()));
    await T('life-onglet-famille').click();
    await T('life-famille-nom').fill('Prénom fictif'); await T('life-famille-ajouter').click(); await p.waitForTimeout(300);
    const post = ecritures.find(e => e.m === 'POST');
    t('B famille : écriture sur le compte, authentifiée, sans propriétaire imposé par le client', post && /^Bearer /.test(post.auth) && post.corps.espace === 'famille' && !('proprietaire' in post.corps));
    await T('life-onglet-demarches').click(); await T('life-demarche-faite-d1').click(); await p.waitForTimeout(300);
    const pat = ecritures.find(e => e.m === 'PATCH');
    t('B démarche marquée faite (PATCH statut)', pat && pat.corps.statut === 'fait');
    t('B aucune erreur JavaScript', err.length === 0); if (err.length) console.log(err);
    await c.close(); }
  // C — réseau en panne avec cache
  { const { c, p, T } = await contexte(b, { mode: 'compte' });
    await p.goto(BASE + '/'); await p.waitForSelector('[data-test="life-jour"]', { timeout: 90000 }).catch(() => {});
    await c.unroute('**/rest/v1/life_elements*'); await c.route('**/rest/v1/life_elements*', r => r.abort('failed'));
    await p.reload(); await p.waitForSelector('[data-test="life-hors-ligne"]', { timeout: 60000 }).catch(() => {});
    t('C panne : dernières données connues, datées (jamais vide)', /dernières données connues du /.test(await T('life-hors-ligne').innerText()) && /démarche en retard/.test(await T('life-phrase').innerText()));
    await T('life-onglet-courses').click();
    t('C panne : écriture désactivée (aucune perte silencieuse)', await T('life-courses-ajouter').isDisabled());
    await c.close(); }
  // D — accès depuis One (espace Ma vie)
  { const { c, p, T } = await contexte(b, { mode: 'absente' }, 'one');
    await p.goto(BASE + '/'); await p.waitForTimeout(8000);
    const html = await p.content();
    t('D espace Life de One : famille, budget perso, courses, routines, démarches', /Famille, budget perso, courses, routines, démarches/.test(html));
    await c.close(); }
  await b.close(); console.log(`t_life (simulateur iPhone 13) : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
})();
