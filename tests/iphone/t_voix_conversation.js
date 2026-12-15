// Bellaïa Voice : conversation continue (détaille, continue, répète, commence par…) et « non compris » ≠ erreur technique.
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
  let panne = false;
  await c.route('**/rest/v1/bellaia_memoire**', r => r.fulfill({ status: 404, contentType: 'application/json', body: '{}' }));
  await c.route('**/rest/v1/bellaia_commandes**', r => panne ? r.abort('failed') : r.fulfill({ status: 200, contentType: 'application/json',
    body: JSON.stringify([1, 2, 3, 4, 5].map(i => ({ reference: `CMD-00${i}`, bu: 'FOOD', client_nom: `Cliente ${i}`, statut: 'EN_PREPARATION', total: 10 * i, date_livraison: null }))) }));
  const p = await c.newPage(); const err = []; p.on('pageerror', e => err.push(String(e)));
  const T = s => p.locator(`[data-test="${s}"]`);
  const ecrire = async (phrase) => { const avant = await T('voix-reponse').count(); await T('voix-saisie').fill(phrase); await T('voix-envoyer').click();
    await p.waitForFunction(a => document.querySelectorAll('[data-test="voix-reponse"]').length > a, avant, { timeout: 15000 }); await p.waitForTimeout(300); return T('voix-reponse').last().innerText(); };
  await p.goto(BASE + '/'); await p.waitForSelector('[data-test="coque-signature"]', { timeout: 90000 });
  await T('sig-bellaia-flottant').click(); await p.waitForSelector('[data-test="voix"]');
  let r = await ecrire('Fais-moi le point');
  t('brief : 3 commandes lues sur 5, la suite annoncée', /CMD-001/.test(r) && !/CMD-004/.test(r) && /2 autre/.test(r));
  r = await ecrire('Continue');
  t('« continue » : lit les commandes 4 et 5 seulement', /CMD-004/.test(r) && /CMD-005/.test(r) && !/CMD-001/.test(r));
  r = await ecrire('Continue Bellaïa');
  t('« continue » encore : « c\'est tout », rien d\'inventé', /C'est tout/.test(r));
  r = await ecrire('Commence par les commandes');
  t('« commence par les commandes » : les 5 commandes d\'abord', /^Commandes en cours/.test(r) && /CMD-001/.test(r) && /CMD-005/.test(r));
  const avantRep = r; r = await ecrire('Répète');
  t('« répète » : réponse identique', r === avantRep);
  r = await ecrire('Et les stocks ?');
  t('« et les stocks ? » : rubrique lue (vide ou illisible, jamais inventée)', /Stocks à surveiller/.test(r));
  await p.screenshot({ path: path.join(CAP, 'conversation_01_relances.png') });
  r = await ecrire('zorglub blablabla');
  const etat1 = (await T('voix-etat').innerText()).toLowerCase();
  t('non compris : message clair, sans budget, état « réponse » (pas « erreur »)', /pas compris/.test(r) && /pas une panne/.test(r) && !/budg/i.test(r) && !/erreur/.test(etat1));
  r = await ecrire('Merci Bellaïa');
  t('« merci Bellaïa » : remerciement reconnu', /Avec plaisir/.test(r));
  r = await ecrire('Et les commandes ?');
  t('« et les commandes ? » dans le fil : données datées (« lues à … »)', /CMD-001/.test(r) && /Données lues à \d\d h \d\d/.test(r));
  // Écran refermé puis rouvert : plus de fil ; panne réseau sur les commandes
  await T('voix-fermer').click(); await p.waitForTimeout(400); await T('sig-bellaia-flottant').click(); await p.waitForSelector('[data-test="voix"]');
  panne = true; r = await ecrire('Commence par les commandes');
  t('panne réseau sur les commandes : « indisponibles », jamais « 0 »', /indisponibles/.test(r) && !/0 commande/.test(r));
  await p.screenshot({ path: path.join(CAP, 'conversation_02_non_compris_et_panne.png') });
  t('aucune erreur JavaScript', err.length === 0); if (err.length) console.log(err.slice(0, 3));
  console.log(`${ok}/${n}`); await b.close(); process.exit(ok === n ? 0 : 1);
})();
