// Centre universel des notifications, SIMULATEUR Chromium iPhone 13 (pas un iPhone réel). Données fictives.
const { chromium, devices } = require('playwright'); const path = require('path');
const BASE = process.env.BASE || 'http://localhost:3160'; const MOCK = 'http://localhost:54337';
const CAP = path.join(__dirname, '../../docs/notifications/captures'); require('fs').mkdirSync(CAP, { recursive: true });
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; console.log(v ? '✅' : '❌', nom); };
const F = '00000000-0000-0000-0000-0000000000f0';
const jwt = sub => { const b = o => Buffer.from(JSON.stringify(o)).toString('base64url'); return `${b({ alg: 'HS256' })}.${b({ role: 'authenticated', sub, iss: MOCK + '/auth/v1', exp: Math.floor(Date.now() / 1000) + 7200 })}.x`; };
const il = j => new Date(Date.now() - j * 864e5).toISOString(); const dans = j => new Date(Date.now() + j * 864e5).toISOString().slice(0, 10);
(async () => {
  const b = await chromium.launch(); const c = await b.newContext({ ...devices['iPhone 13'] });
  await c.addInitScript(([u, tk]) => { localStorage.setItem('bellaia_user', JSON.stringify(u)); localStorage.setItem('bellaia_token', tk); localStorage.setItem('bellaia_brief_vu', new Date().toISOString().slice(0, 10)); localStorage.setItem('bellaia_expiry', String(Math.floor(Date.now() / 1000) + 7000));
    localStorage.setItem('bellaia-nav', JSON.stringify({ 'f:fondatrice': { v: 'notifications', t: Date.now() } })); }, [{ id: F, role: 'fondatrice', prenom: 'Fondatrice' }, jwt(F)]);
  const json = (r, x) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(x) });
  const patches = []; let refusLu = false;
  await c.route('**/rest/v1/bellaia_notifications**', r => {
    if (r.request().method() === 'PATCH') { patches.push(r.request().url()); return refusLu ? r.fulfill({ status: 403, body: '' }) : r.fulfill({ status: 204, body: '' }); }
    json(r, [{ id: 'a1', type: 'paiement_echoue', titre: 'Paiement refusé (test)', contenu: 'Commande CMD-1', lu: false, created_at: il(0.05) },
      { id: 'a2', type: 'commande', titre: 'Nouvelle commande Food (test)', contenu: '2 plats', lu: false, created_at: il(0.2), meta: { pole: 'FOOD' } },
      { id: 'a3', type: 'info', titre: 'Ancienne info (test)', lu: true, created_at: il(2) }]); });
  await c.route('**/rest/v1/events_demandes**', r => json(r, [{ id: 'd1', reference: 'EV-TEST', type_evenement: 'Mariage', date_souhaitee: dans(4), created_at: il(0.1) }]));
  await c.route('**/rest/v1/bsh_hotes_candidatures**', r => json(r, [{ id: 'h1', statut: 'en_attente', created_at: il(9) }]));
  await c.route('**/rest/v1/bellaia_candidatures**', r => r.fulfill({ status: 503, body: '' }));
  await c.route('**/rest/v1/bellaia_paiements_v2**', r => json(r, [{ id: 'p1', reference: 'PAY-TEST', module: 'BSH', motif: 'Coffret', montant_total: 50, montant_paye: 0, date_echeance: dans(20), statut: 'en_attente' }]));
  await c.route(/rest\/v1\/profiles\?.*created_at=gte/, r => json(r, [{ id: 'u9', prenom: '', nom: '', role: 'client', created_at: il(1) }]));
  const p = await c.newPage(); const err = []; p.on('pageerror', e => err.push(String(e)));
  await p.goto(BASE + '/'); await p.waitForSelector('[data-test="centre-notifications"]', { timeout: 90000 });
  const compteur = await p.locator('[data-test="cn-compteur"]').innerText();
  t('compteur : 5 à traiter (2 alertes non lues, demande, candidature, compte)', /^5 à traiter/.test(compteur));
  t('source illisible annoncée (candidatures), pas « aucune »', /candidature/.test(await p.locator('[data-test="cn-illisibles"]').innerText()));
  const prios = await p.locator('[data-test="cn-item"]').evaluateAll(els => els.map(e => e.getAttribute('data-priorite')));
  t('tri : urgences d\'abord', prios[0] === 'urgente' && prios[1] === 'urgente' && prios.indexOf('normale') > prios.lastIndexOf('urgente'));
  t('alerte lue masquée par défaut', !(await p.locator('[data-test="centre-notifications"]').innerText()).includes('Ancienne info'));
  t('chaque élément explique sa priorité', (await p.locator('[data-test="cn-item"]').count()) === (await p.getByText(/^Pourquoi :/).count()));
  t('paiement : « non encaissé », jamais présumé payé', /non encaissé/.test(await p.locator('[data-source="paiement"]').innerText()));
  await p.screenshot({ path: path.join(CAP, 'cn_01_centre.png'), fullPage: true });
  await p.tap('[data-test="cn-pole-BSH"]'); const bsh = await p.locator('[data-test="cn-item"]').count();
  t('filtre pôle BSH : candidature hôte + paiement', bsh === 2);
  await p.tap('[data-test="cn-pole-tous"]'); await p.tap('[data-test="cn-prio-urgente"]');
  t('filtre urgentes : 2 (paiement refusé, mariage dans 4 jours)', (await p.locator('[data-test="cn-item"]').count()) === 2);
  await p.tap('[data-test="cn-prio-toutes"]');
  await p.locator('[data-source="alerte"] [data-test="cn-lu"]').first().tap(); await p.waitForTimeout(400);
  t('« Marquer lue » : PATCH sur la seule alerte visée, compteur 4', patches.length === 1 && /id=eq\.a1/.test(patches[0]) && /^4 à traiter/.test(await p.locator('[data-test="cn-compteur"]').innerText()));
  t('… les autres sources restent affichées', (await p.locator('[data-source="demande"]').count()) === 1 && (await p.locator('[data-source="paiement"]').count()) === 1);
  refusLu = true; await p.locator('[data-source="alerte"] [data-test="cn-lu"]').first().tap(); await p.waitForTimeout(400);
  t('refus serveur : message, l\'alerte reste non lue (pas de faux « lu »)', /reste non lue/.test(await p.locator('[data-test="cn-message"]').innerText()) && /^4 à traiter/.test(await p.locator('[data-test="cn-compteur"]').innerText()));
  const boutons = await p.locator('[data-test="cn-ouvrir"], [data-test="cn-lu"]').evaluateAll(els => els.every(e => e.getBoundingClientRect().height >= 44));
  t('boutons d\'action : zone tactile ≥ 44 px', boutons);
  t('aucun débordement horizontal', await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
  await p.locator('[data-source="demande"] [data-test="cn-ouvrir"]').tap(); await p.waitForTimeout(1200);
  t('« Ouvrir » la demande : l\'écran du centre est quitté (navigation interne)', (await p.locator('[data-test="centre-notifications"]').count()) === 0);
  t('aucune erreur JavaScript', err.length === 0); if (err.length) console.log(err.slice(0, 3));
  console.log(`${ok}/${n}`); await b.close(); process.exit(ok === n ? 0 : 1);
})();
