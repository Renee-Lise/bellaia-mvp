// Intelligence centrale : Academy, Finance, Business, Projets, Fichiers, Automatisations — lecture seule, jamais « 0 » sur erreur.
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
  let panne = false; const ecritures = [];
  const D = { academy_planning: [{ titre: 'Module 3 — Communication', prevu_le: '2099-01-05', fait: false }], academy_actions: [{ titre: 'Rendre le livrable 2', statut: 'a_faire' }],
    bellaia_pieces: [], bellaia_clients: [{ id: 'c1', created_at: new Date().toISOString() }], bellaia_commandes: [{ reference: 'C1', bu: 'food', statut: 'COMMANDE' }],
    bellaia_missions: [{ titre: 'Relire tome 2', statut: 'a_faire', echeance: '2000-01-01' }], projets_editoriaux: [{ titre: 'Mo Ti-Péyi', avancement: 60 }] };
  await c.route('**/rest/v1/bellaia_memoire**', r => r.fulfill({ status: 404, contentType: 'application/json', body: '{}' }));
  for (const tb of Object.keys(D)) await c.route(`**/rest/v1/${tb}?**`, r => { if (r.request().method() !== 'GET') { ecritures.push(tb); return r.fulfill({ status: 403, body: '{}' }); } if (panne) return r.abort('failed'); return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(D[tb]) }); });
  const p = await c.newPage(); const err = []; p.on('pageerror', e => err.push(String(e)));
  const T = s => p.locator(`[data-test="${s}"]`);
  const ecrire = async (phrase) => { const avant = await T('voix-reponse').count(); await T('voix-saisie').fill(phrase); await T('voix-envoyer').click();
    await p.waitForFunction(a => document.querySelectorAll('[data-test="voix-reponse"]').length > a, avant, { timeout: 15000 }); await p.waitForTimeout(300); return T('voix-reponse').last().innerText(); };
  await p.goto(BASE + '/'); await p.waitForSelector('[data-test="coque-signature"]', { timeout: 90000 });
  await T('sig-bellaia-flottant').click(); await p.waitForSelector('[data-test="voix"]');
  let r = await ecrire("Où j'en suis dans ma formation ?"); t('Academy : séance et action lues, samedi libre', /Module 3/.test(r) && /livrable 2/.test(r) && /samedi/.test(r));
  r = await ecrire('Ouvre la trésorerie'); t('Finance : lecture des factures, budget perso renvoyé vers Life', /Finances professionnelles/.test(r) && /Life/.test(r));
  r = await ecrire('Point commercial'); t('Business : nouveaux clients et commandes', /1 nouveau client/.test(r) && /food 1/.test(r));
  r = await ecrire('Où en sont mes projets ?'); t('Projets : mission en retard et projet éditorial', /en retard \(Relire tome 2\)/.test(r) && /Mo Ti-Péyi \(60 %\)/.test(r));
  r = await ecrire('Mes fichiers récents'); t('Fichiers : Import Studio et brouillons', /Import Studio/.test(r));
  r = await ecrire("Qu'est-ce que tu surveilles ?"); t('Automatisations : sans IA payante, rien envoyé sans accord', /sans IA payante/.test(r) && /sans votre accord/.test(r));
  await p.screenshot({ path: path.join(CAP, '12_domaines.png') });
  panne = true; r = await ecrire('Où en sont mes projets ?'); t('panne réseau : « indisponible », jamais 0', /indisponible/.test(r) && !/\b0 mission/.test(r));
  t('« Factures impayées » reste au moteur facturation existant', !/Finances professionnelles/.test(await ecrire('Factures impayées')));
  t('aucune écriture (lecture seule)', ecritures.length === 0);
  t('aucune erreur JavaScript', err.length === 0);
  await b.close(); console.log(`RÉSULTAT : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
})();
