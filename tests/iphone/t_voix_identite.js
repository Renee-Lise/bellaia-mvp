// Voix unique de Bellaïa — SIMULATEUR Chromium (iPhone 13), synthèse vocale de l'appareil SIMULÉE (liste de voix iOS
// chargée après coup, comme sur un iPhone). Vérifie le parcours, pas le timbre réel (impossible hors appareil).
// Usage : node tests/iphone/t_voix_identite.js [dossier_captures]   (app :3160, mockapp :54337)
const { chromium, devices } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:3160'; const MOCK = 'http://localhost:54337'; const OUT = process.argv[2];
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; else console.log('ÉCHEC', nom); };
const F = '00000000-0000-0000-0000-0000000000f0';
const jwt = sub => { const b = o => Buffer.from(JSON.stringify(o)).toString('base64url'); return `${b({ alg: 'HS256' })}.${b({ role: 'authenticated', sub, iss: MOCK + '/auth/v1', exp: Math.floor(Date.now() / 1000) + 7200 })}.x`; };
const SYNTHESE = () => {
  const VOIX = ['Thomas', 'Audrey', 'Amélie (Améliorée)', 'Marie', 'Nicolas'].map(name => ({ name, lang: 'fr-FR', voiceURI: 'com.apple.' + name, localService: true, default: name === 'Thomas' }));
  let liste = []; const ec = []; window.__dits = [];
  window.SpeechSynthesisUtterance = function (texte) { this.text = texte; this.voice = null; this.rate = 1; this.pitch = 1; this.volume = 1; this.lang = ''; };
  const s = { getVoices: () => liste, cancel() {}, speaking: false,
    speak(u) { window.__dits.push({ texte: u.text, voix: u.voice ? u.voice.name : '(défaut de l\'appareil)', rate: u.rate, pitch: u.pitch, lang: u.lang }); setTimeout(() => { u.onstart && u.onstart(); setTimeout(() => u.onend && u.onend(), 60); }, 10); },
    addEventListener: (e, f) => ec.push(f), removeEventListener() {} };
  Object.defineProperty(window, 'speechSynthesis', { value: s, configurable: true });
  setTimeout(() => { liste = VOIX; ec.forEach(f => { try { f(); } catch (e) {} }); }, 400);
};
(async () => {
  const b = await chromium.launch(); const c = await b.newContext({ ...devices['iPhone 13'] });
  await c.addInitScript(SYNTHESE);
  await c.addInitScript(([u, tk]) => { if (!localStorage.getItem('bellaia_token')) { localStorage.setItem('bellaia_user', JSON.stringify(u)); localStorage.setItem('bellaia_token', tk); localStorage.setItem('bellaia_expiry', String(Math.floor(Date.now() / 1000) + 7000)); } }, [{ id: F, email: 'fondatrice@bellaia.test', role: 'fondatrice', prenom: 'Renée' }, jwt(F)]);
  const p = await c.newPage(); const err = []; p.on('pageerror', e => err.push(String(e))); const T = s => p.locator(`[data-test="${s}"]`);
  await p.route('**/api/assistant/appareils**', r => r.fulfill({ status: 200, contentType: 'application/json', body: '{"appareils":[]}' }));
  const ouvrirReglages = async () => { await p.goto(BASE + '/'); await p.waitForSelector('[data-test="coque-signature"]', { timeout: 90000 }); await p.waitForTimeout(800); await T('sig-nav-compte').click(); await T('sig-lien-reglages_voix').first().click(); await p.waitForSelector('[data-test="rv-voix"]', { timeout: 30000 }); await p.waitForFunction(() => /Voix (officielle|choisie)|disponible/.test(document.querySelector('[data-test="rv-statut-voix"]')?.textContent || ''), null, { timeout: 10000 }).catch(() => {}); await p.waitForTimeout(300); };
  const dits = () => p.evaluate(() => window.__dits);
  await ouvrirReglages();
  t('01 sans choix : voix officielle Amélie (améliorée), pas Thomas (voix par défaut et première de la liste)', /Voix officielle : Amélie \(Améliorée\)/.test(await T('rv-statut-voix').innerText()));
  t('02 trois échantillons féminins proposés', await p.locator('[data-test^="rv-echantillon-"]').count() === 3 && !/Thomas|Nicolas/.test(await T('rv-voix').innerText()));
  await T('rv-comparer').click(); await p.waitForFunction(() => window.__dits.length >= 3, null, { timeout: 10000 }).catch(() => {});
  let d = await dits();
  t('03 comparaison : trois lectures, même texte, trois voix différentes', d.length === 3 && new Set(d.map(x => x.texte)).size === 1 && new Set(d.map(x => x.voix)).size === 3 && d.every(x => x.lang === 'fr-FR'));
  await T('rv-choisir-2').click(); await T('rv-verrou').check(); await p.waitForTimeout(300);
  const choisie = (await T('rv-echantillon-2').locator('span').first().innerText()).replace(/^2\.\s*/, '').replace(/\s*✓[\s\S]*$/, '').trim();
  t('04 voix choisie puis verrouillée : sélecteur désactivé', new RegExp('Voix choisie : ' + choisie.replace(/[()]/g, '.')).test(await T('rv-statut-voix').innerText()) && await T('rv-choix-voix').isDisabled() && await T('rv-choisir-1').isDisabled());
  await p.reload(); await p.waitForTimeout(300); await ouvrirReglages();
  t('05 après fermeture et réouverture : voix et verrou conservés', (await T('rv-statut-voix').innerText()).includes(choisie) && await T('rv-verrou').isChecked());
  await p.evaluate(() => { window.__dits = []; });
  await T('rv-ton').selectOption('alerte'); await T('rv-ecouter').click(); await p.waitForFunction(() => window.__dits.length >= 1, null, { timeout: 8000 }).catch(() => {});
  d = await dits();
  t('06 ton « sérieux » : même voix, hauteur plus grave', d.length === 1 && d[0].voix === choisie && d[0].pitch < 1);
  // Brief du jour : même voix
  await p.goto(BASE + '/?ouvrir=brief'); await p.waitForSelector('[data-test="brief-ecouter"]', { timeout: 60000 }); await p.waitForTimeout(1500);
  await p.evaluate(() => { window.__dits = []; }); await T('brief-ecouter').click(); await p.waitForFunction(() => window.__dits.length >= 1, null, { timeout: 8000 }).catch(() => {});
  d = await dits();
  t('07 brief du jour lu avec la voix choisie (avant : voix par défaut de l\'appareil)', d.length === 1 && d[0].voix === choisie);
  if (OUT) await p.screenshot({ path: OUT + '/voix_brief.png' });
  // Voix officielle absente de l'appareil : aucune substitution silencieuse
  await p.evaluate(() => { const r = JSON.parse(localStorage.getItem('bellaia_voix_reglages_v1') || '{}'); r.voix = 'Denise'; r.secoursAutorise = false; localStorage.setItem('bellaia_voix_reglages_v1', JSON.stringify(r)); window.__dits = []; });
  await p.reload(); await p.waitForSelector('[data-test="brief-ecouter"]', { timeout: 60000 }); await p.waitForTimeout(1500);
  await p.evaluate(() => { window.__dits = []; }); await T('brief-ecouter').click(); await p.waitForTimeout(2200);
  d = await dits(); const corps = await p.textContent('body');
  t('08 voix absente : rien n\'est lu avec une autre voix, indisponibilité signalée', d.length === 0 && /n'est pas disponible sur cet appareil/.test(corps));
  await ouvrirReglages();
  t('09 réglages : indisponibilité affichée en clair', /n'est pas disponible sur cet appareil/.test(await T('rv-statut-voix').innerText()));
  await T('rv-secours').check(); await p.waitForTimeout(200);
  t('10 voix de secours seulement après autorisation explicite', /voix de secours autorisée/.test(await T('rv-statut-voix').innerText()));
  p.once('dialog', dl => dl.accept()); await T('rv-verrou').uncheck(); await T('rv-restaurer').click(); await p.waitForTimeout(300);
  t('11 restauration des paramètres officiels', /Voix officielle : Amélie/.test(await T('rv-statut-voix').innerText()) && !(await T('rv-verrou').isChecked()) && !(await T('rv-secours').isChecked()));
  if (OUT) await p.screenshot({ path: OUT + '/voix_reglages.png', fullPage: true });
  t('12 aucun débordement horizontal', await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
  t('13 aucune erreur JavaScript', err.length === 0); if (err.length) console.log(err.slice(0, 3));
  await b.close(); console.log(`RÉSULTAT : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
