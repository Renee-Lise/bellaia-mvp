// Bellaïa Voice ↔ Bellaïa Life : ajout dicté proposé, écrit seulement après « oui », refus si « non », journée perso, hors ligne.
// SIMULATEUR Chromium iPhone 13 (pas un iPhone réel). Saisie écrite dans le plein écran vocal ; synthèse remplacée par une doublure.
const { chromium, devices } = require('playwright'); const path = require('path');
const BASE = process.env.BASE || 'http://localhost:3160'; const MOCK = 'http://localhost:54337';
const CAP = path.join(__dirname, '../../docs/assistant/captures');
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; console.log(v ? '✅' : '❌', nom); };
const F = '00000000-0000-0000-0000-0000000000f0';
const jwt = sub => { const b = o => Buffer.from(JSON.stringify(o)).toString('base64url'); return `${b({ alg: 'HS256' })}.${b({ role: 'authenticated', sub, iss: MOCK + '/auth/v1', exp: Math.floor(Date.now() / 1000) + 7200 })}.x`; };
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ ...devices['iPhone 13'] });
  await c.addInitScript(([u, tk]) => { if (window.top !== window) return; localStorage.setItem('bellaia_user', JSON.stringify(u)); localStorage.setItem('bellaia_token', tk); localStorage.setItem('bellaia_brief_vu', new Date().toISOString().slice(0, 10)); localStorage.setItem('bellaia_expiry', String(Math.floor(Date.now() / 1000) + 7000));
    const s = { speaking: false, cancel() {}, getVoices: () => [], speak(u) { setTimeout(() => u.onend && u.onend(), 30); }, addEventListener() {}, removeEventListener() {} };
    Object.defineProperty(window, 'speechSynthesis', { value: s, configurable: true }); window.SpeechSynthesisUtterance = function (x) { this.text = x; }; }, [{ id: F, role: 'fondatrice', prenom: 'Renée-Lise' }, jwt(F)]);
  let lignes = [], posts = [], hors = false;
  await c.route('**/rest/v1/bellaia_memoire**', r => r.fulfill({ status: 404, contentType: 'application/json', body: '{}' }));
  await c.route('**/rest/v1/life_elements*', async r => {
    if (hors) return r.abort('failed');
    if (r.request().method() === 'POST') { const row = JSON.parse(r.request().postData() || '{}'); const el = { id: 'l' + (lignes.length + 1), cree_le: new Date().toISOString(), ...(Array.isArray(row) ? row[0] : row) }; posts.push(el); lignes.push(el); return r.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify([el]) }); }
    return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(lignes) });
  });
  const p = await c.newPage(); const err = []; p.on('pageerror', e => err.push(String(e)));
  const T = s => p.locator(`[data-test="${s}"]`);
  const ecrire = async (phrase) => { const avant = await T('voix-reponse').count(); await T('voix-saisie').fill(phrase); await T('voix-envoyer').click();
    await p.waitForFunction(a => document.querySelectorAll('[data-test="voix-reponse"]').length > a, avant, { timeout: 15000 }); await p.waitForTimeout(300); return T('voix-reponse').last().innerText(); };
  await p.goto(BASE + '/'); await p.waitForSelector('[data-test="coque-signature"]', { timeout: 90000 });
  await T('sig-bellaia-flottant').click(); await p.waitForSelector('[data-test="voix"]');
  let r = await ecrire('Ajoute du riz à la liste de courses');
  t('ajout proposé, rien écrit avant confirmation', /riz/i.test(r) && posts.length === 0 && await T('voix-confirmation').isVisible());
  t('bouton « Oui, enregistrer »', /enregistrer/i.test(await T('voix-oui').innerText()));
  r = await ecrire('non');
  t('« non » : rien fait, rien écrit', /rien fait/.test(r) && posts.length === 0);
  r = await ecrire('Ajoute du riz à la liste de courses');
  await T('voix-oui').click(); await p.waitForFunction(() => /enregistré/.test([...document.querySelectorAll('[data-test="voix-reponse"]')].pop()?.innerText || ''), null, { timeout: 15000 });
  r = await T('voix-reponse').last().innerText();
  t('« oui » : une seule écriture life_elements, espace courses', posts.length === 1 && posts[0].espace === 'courses' && posts[0].titre === 'Riz' && /compte/.test(r));
  t('aucun propriétaire envoyé par le client', !('proprietaire' in posts[0]));
  r = await ecrire('Ajoute du riz à la liste de courses');
  t('doublon : rien proposé', /déjà/.test(r) && posts.length === 1);
  r = await ecrire('Note une démarche renouveler le passeport avant le 10 mars');
  t('démarche proposée avec date', /passeport/.test(r) && /10\/03\/20\d\d/.test(r) && posts.length === 1);
  r = await ecrire('oui');
  t('démarche enregistrée après « oui »', posts.length === 2 && posts[1].espace === 'demarches' && /^20\d\d-03-10$/.test(posts[1].echeance));
  r = await ecrire('Ma journée perso');
  t('journée perso : liste de courses citée, démarche de mars non signalée comme urgente', /1 article sur la liste de courses/.test(r) && !/démarche.*(retard|cette semaine)/.test(r));
  await p.screenshot({ path: path.join(CAP, 'voix_life_01.png') });
  hors = true; r = await ecrire('Ajoute des pâtes à la liste de courses'); r = await ecrire('oui');
  t('hors ligne : rien écrit, dit clairement', posts.length === 2 && /rien enregistré/.test(r));
  r = await ecrire('Fais-moi le point');
  t('le brief professionnel n\'est pas capté par Life', !/Bellaïa Life/.test(r) || /commande|agenda|action/i.test(r));
  t('aucune erreur JavaScript', err.length === 0); if (err.length) console.log(err.slice(0, 3));
  console.log(`${ok}/${n}`); await b.close(); process.exit(ok === n ? 0 : 1);
})();
