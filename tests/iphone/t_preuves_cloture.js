// Lot L1 — Centre des actions : trace de clôture affichée pour les actions terminées. SIMULATEUR Chromium iPhone 13.
// Données d'actions fournies par interception (fictives, jamais en production) : une action close AVEC preuve,
// une action close SANS preuve (doit être signalée), une action ouverte (pas de trace affichée).
const { chromium, devices } = require('playwright'); const path = require('path');
const BASE = process.env.BASE || 'http://localhost:3160'; const MOCK = 'http://localhost:54337';
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; console.log(v ? '✅' : '❌', nom); };
const F = '00000000-0000-0000-0000-0000000000f0';
const jwt = sub => { const b = o => Buffer.from(JSON.stringify(o)).toString('base64url'); return `${b({ alg: 'HS256' })}.${b({ role: 'authenticated', sub, iss: MOCK + '/auth/v1', exp: Math.floor(Date.now() / 1000) + 7200 })}.x`; };
const ACTIONS = [
  { id: 'x1', cle: 'a2_11_droits_dangereux', titre: 'A2-11 : retrait des droits dangereux', univers: 'CORE', priorite: 1, statut: 'fait', decision: 'GO', reponse: 'Sauvegarde 48907248105 COMPLET : 232/232 tables, 26/26 comptes, 44/44 fichiers', historique: [] },
  { id: 'x2', cle: 'sans_preuve', titre: 'Action close sans preuve', univers: 'FOOD', priorite: 3, statut: 'fait', decision: 'x', reponse: null, historique: [{ note: 'statut modifié' }] },
  { id: 'x3', cle: 'ouverte', titre: 'Action encore ouverte', univers: 'BSH', priorite: 2, statut: 'a_faire', decision: 'Valider', reponse: null, historique: [] },
];
(async () => {
  const b = await chromium.launch(); const c = await b.newContext({ ...devices['iPhone 13'] });
  await c.addInitScript(([u, tk]) => { localStorage.setItem('bellaia_user', JSON.stringify(u)); localStorage.setItem('bellaia_token', tk); localStorage.setItem('bellaia_expiry', String(Math.floor(Date.now() / 1000) + 7000)); localStorage.setItem('bellaia_brief_vu', new Date().toISOString().slice(0, 10)); }, [{ id: F, role: 'fondatrice', prenom: 'Renée-Lise', nom: 'Vilosa' }, jwt(F)]);
  const p = await c.newPage(); const err = []; p.on('pageerror', e => err.push(String(e))); const T = s => p.locator(`[data-test="${s}"]`);
  await p.route('**/rest/v1/bellaia_actions**', r => r.request().method() === 'GET' && !/cle=eq\.suivi/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(ACTIONS) }) : r.continue());
  await p.goto(BASE + '/'); await p.waitForSelector('[data-test="coque-signature"]', { timeout: 90000 }); await p.waitForTimeout(800);
  await T('sig-espace-pilotage').click(); await T('sig-lien-actions').first().click();
  await p.waitForSelector('[data-test="vue-terminees"]', { timeout: 30000 }); await p.waitForTimeout(500);
  await T('vue-terminees').click(); await p.waitForTimeout(500);
  const traces = await p.locator('[data-test="preuve-cloture"]').allInnerTexts();
  t('vue « Terminées et vérifiées » : une trace par action close (2)', traces.length === 2);
  t('preuve réelle affichée (A2-11, sauvegarde COMPLET)', traces.some(x => /Trace de clôture : Sauvegarde 48907248105 COMPLET/.test(x)));
  t('action close sans preuve : absence signalée, jamais masquée', traces.some(x => /Aucune trace de clôture/.test(x)));
  t('action ouverte absente de cette vue', !(await p.locator('body').innerText()).includes('Action encore ouverte'));
  t('aucun débordement horizontal', await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
  t('aucune erreur JavaScript', err.length === 0); if (err.length) console.log(err.slice(0, 3));
  console.log(`preuves de clôture (simulateur iPhone 13) : ${ok}/${n}`); await b.close(); process.exit(ok === n ? 0 : 1);
})();
