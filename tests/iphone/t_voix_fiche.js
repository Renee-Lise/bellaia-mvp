// Commande vocale → fiche cliente (message / rendez-vous préparés), SIMULATEUR Chromium iPhone 13 (pas un iPhone réel). Données fictives.
// La cible vocale est déposée comme le fait l'assistant (sessionStorage), puis le CRM central s'ouvre.
const { chromium, devices } = require('playwright'); const path = require('path');
const BASE = process.env.BASE || 'http://localhost:3160'; const MOCK = 'http://localhost:54337';
const CAP = path.join(__dirname, '../../docs/crm/captures'); require('fs').mkdirSync(CAP, { recursive: true });
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; console.log(v ? '✅' : '❌', nom); };
const F = '00000000-0000-0000-0000-0000000000f0';
const jwt = sub => { const b = o => Buffer.from(JSON.stringify(o)).toString('base64url'); return `${b({ alg: 'HS256' })}.${b({ role: 'authenticated', sub, iss: MOCK + '/auth/v1', exp: Math.floor(Date.now() / 1000) + 7200 })}.x`; };
const C1 = { id: 'c0000000-0000-0000-0000-000000000001', reference: 'CLI-T-1', nom: 'Fictive', prenom: 'Camille', telephone: '0694 00 00 01', email: 'camille@exemple.test', tags: [], statut: 'actif', business_units: ['FOOD'], preferences: {}, rgpd_ok: true };
const C2 = { ...C1, id: 'c0000000-0000-0000-0000-000000000002', reference: 'CLI-T-2', nom: 'Autre', telephone: '0694 00 00 02', email: 'autre@exemple.test' };
const demain = new Date(Date.now() - 3 * 36e5 + 864e5).toISOString().slice(0, 10);
async function scenario(b, cible, fiches) {
  const c = await b.newContext({ ...devices['iPhone 13'] });
  await c.addInitScript(([u, tk, cib]) => { localStorage.setItem('bellaia_user', JSON.stringify(u)); localStorage.setItem('bellaia_token', tk); localStorage.setItem('bellaia_brief_vu', new Date().toISOString().slice(0, 10)); localStorage.setItem('bellaia_expiry', String(Math.floor(Date.now() / 1000) + 7000));
    localStorage.setItem('bellaia-nav', JSON.stringify({ 'f:fondatrice': { v: 'crm_central', t: Date.now() } })); if (!sessionStorage.getItem('_init')) { sessionStorage.setItem('_init', '1'); sessionStorage.setItem('bellaia_cible_fiche', JSON.stringify(cib)); } }, [{ id: F, role: 'fondatrice', prenom: 'Fondatrice' }, jwt(F), cible]);
  const json = (r, x) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(x) });
  const posts = [], req = [];
  await c.route('**/rest/v1/bellaia_clients**', r => { const u = decodeURIComponent(r.request().url()); const m = u.match(/id=eq\.([\w-]+)/); json(r, m ? fiches.filter(f => f.id === m[1]) : fiches); });
  await c.route(/rest\/v1\/bellaia_(adresses|contacts|client_historique|commandes)/, r => json(r, []));
  await c.route('**/rest/v1/reservations**', r => json(r, []));
  await c.route('**/rest/v1/bellaia_pieces**', r => json(r, [{ id: 'p2', type: 'facture', numero: 'FAC-2026-0102', statut: 'valide', total_ttc: 30, date_document: '2026-12-10', destinataire: { nom: 'Camille Fictive', client_crm: C1.id } }]));
  await c.route('**/rest/v1/calendar_events**', r => { if (r.request().method() === 'POST') { const x = JSON.parse(r.request().postData() || '{}'); posts.push(x); return json(r, [{ id: 'e1', ...x }]); } return json(r, []); });
  const p = await c.newPage(); const err = []; p.on('pageerror', e => err.push(String(e))); p.on('request', q => req.push(q.method() + ' ' + q.url()));
  await p.goto(BASE + '/');
  return { c, p, err, posts, req };
}
(async () => {
  const b = await chromium.launch();
  // 1. Message de relance : fiche unique → 360°, message prérempli, rien envoyé
  let s = await scenario(b, { action: 'message', nom: 'Camille Fictive', modele: 'relance_paiement', texte: 'prépare un message de relance pour Camille Fictive' }, [C1, C2]);
  await s.p.waitForSelector('[data-test="voix-prepare"]', { timeout: 60000 });
  t('fiche unique ouverte directement sur l\'onglet 360°', await s.p.locator('[data-test="crm360"]').isVisible());
  const txt = await s.p.locator('[data-test="message-texte"]').inputValue();
  t('message de relance prérempli (montant réel 30,00 €, prénom)', /30,00/.test(txt) && /Camille/.test(txt));
  t('bandeau « préparé à la voix, rien envoyé »', /Rien n'a été envoyé ni enregistré/.test(await s.p.locator('[data-test="voix-prepare"]').innerText()));
  t('aucune écriture ni envoi déclenchés', !s.req.some(x => /^(POST|PATCH|DELETE) /.test(x) && !/auth\/v1|\/api\/admin\/clients|\/api\/diagnostic/.test(x) /* diagnostic interne existant, sans donnée de la fiche */) && !s.req.some(x => /wa\.me|mailto/.test(x)));
  await s.p.screenshot({ path: path.join(CAP, 'voix_fiche_01_message.png') });
  t('aucune erreur JavaScript (message)', s.err.length === 0); if (s.err.length) console.log(s.err.slice(0, 2)); await s.c.close();
  // 2. Rendez-vous : prérempli, enregistré seulement après le geste
  s = await scenario(b, { action: 'rdv', nom: 'Camille Fictive', rdv: { date: demain, heure: '10:30', duree_min: 60, objet: 'Essayage', lieu: 'Atelier', pole: '' }, manquants: [], texte: '' }, [C1, C2]);
  await s.p.waitForSelector('[data-test="rdv-date"]', { timeout: 60000 });
  t('rendez-vous prérempli (date, heure, objet, lieu)', (await s.p.inputValue('[data-test="rdv-date"]')) === demain && (await s.p.inputValue('[data-test="rdv-heure"]')) === '10:30' && (await s.p.inputValue('[data-test="rdv-objet"]')) === 'Essayage');
  t('rien enregistré avant le geste', s.posts.length === 0);
  const dlg = []; s.p.on('dialog', d => { dlg.push(d.message()); d.accept(); });
  await s.p.tap('[data-test="rdv-enregistrer"]'); await s.p.waitForFunction(() => /enregistré dans le calendrier/.test(document.querySelector('[data-test="actions-message"]')?.textContent || ''), null, { timeout: 8000 });
  t('confirmation explicite avant la création', dlg.length === 1 && /Aucun message ne sera envoyé/.test(dlg[0]));
  t('enregistré après le geste : repère CRM, heure de Cayenne', s.posts.length === 1 && s.posts[0].description.includes('[crm:' + C1.id + ']') && s.posts[0].date_debut === new Date(`${demain}T10:30:00-03:00`).toISOString());
  await s.p.screenshot({ path: path.join(CAP, 'voix_fiche_02_rdv.png') });
  t('aucune erreur JavaScript (rendez-vous)', s.err.length === 0); await s.c.close();
  // 3. Homonymes : choix demandé, aucune ouverture automatique
  s = await scenario(b, { action: 'message', nom: 'Camille', modele: 'remerciement', texte: '' }, [C1, C2]);
  await s.p.waitForSelector('[data-test="crm-avis-voix"]', { timeout: 60000 });
  t('homonymes : « 2 fiches correspondent », choix demandé', /2 fiches correspondent à « Camille »/.test(await s.p.locator('[data-test="crm-avis-voix"]').innerText()) && !(await s.p.locator('[data-test="crm360"]').count()));
  await s.p.getByText('Autre', { exact: false }).first().tap(); await s.p.waitForSelector('[data-test="voix-prepare"]', { timeout: 20000 });
  t('après choix : la préparation suit la fiche choisie', /Camille Autre/.test(await s.p.locator('[data-test="voix-prepare"]').innerText()) && /Merci|merci/.test(await s.p.locator('[data-test="message-texte"]').inputValue()));
  await s.c.close();
  // 4. Nom inconnu : rien créé
  s = await scenario(b, { action: 'fiche', nom: 'Zoé Inconnue', texte: '' }, [C1, C2]);
  await s.p.waitForSelector('[data-test="crm-avis-voix"]', { timeout: 60000 });
  t('nom inconnu : signalé, rien créé', /Aucune fiche « Zoé Inconnue »/.test(await s.p.locator('[data-test="crm-avis-voix"]').innerText()) && !s.req.some(x => /^POST .*bellaia_clients/.test(x)));
  const sw = await s.p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1); t('aucun débordement horizontal', sw);
  await s.p.screenshot({ path: path.join(CAP, 'voix_fiche_03_inconnu.png') });
  await s.c.close();
  console.log(`${ok}/${n}`); await b.close(); process.exit(ok === n ? 0 : 1);
})();
