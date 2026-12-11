// Configuration RÉELLEMENT déployée (compilation VERCEL_ENV=production, sans NEXT_PUBLIC_CAISSE_VISIBLE ni
// NEXT_PUBLIC_BSH_CARTE_EN_LIGNE). SIMULATEUR Chromium iPhone 13 (pas un iPhone réel). Données FICTIVES.
// Vérifie : caisse absente (A2-7 sans GO), courrier fiscal joignable Pilotage › Finances, carte BSH fermée.
const { chromium, devices } = require('playwright'); const path = require('path');
const BASE = process.env.BASE || 'http://localhost:3160'; const MOCK = 'http://localhost:54337';
const CAP = path.join(__dirname, '../../docs/caisse/captures'); require('fs').mkdirSync(CAP, { recursive: true });
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; console.log(v ? '✅' : '❌', nom); };
const F = '00000000-0000-0000-0000-0000000000f0', CLIENTE = '00000000-0000-0000-0000-0000000000a0';
const jwt = sub => { const b = o => Buffer.from(JSON.stringify(o)).toString('base64url'); return `${b({ alg: 'HS256' })}.${b({ role: 'authenticated', sub, iss: MOCK + '/auth/v1', exp: Math.floor(Date.now() / 1000) + 7200 })}.x`; };
(async () => {
  const b = await chromium.launch();
  // 1. Fondatrice
  const c = await b.newContext({ ...devices['iPhone 13'] });
  await c.addInitScript(([u, tk]) => { localStorage.setItem('bellaia_user', JSON.stringify(u)); localStorage.setItem('bellaia_token', tk); localStorage.setItem('bellaia_brief_vu', new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10)); localStorage.setItem('bellaia_expiry', String(Math.floor(Date.now() / 1000) + 7000)); }, [{ id: F, role: 'fondatrice', prenom: 'Renée-Lise' }, jwt(F)]);
  const p = await c.newPage(); const err = []; p.on('pageerror', e => err.push(String(e)));
  await p.goto(BASE + '/'); await p.waitForSelector('[data-test="coque-signature"]', { timeout: 90000 });
  await p.locator('[data-test="sig-espace-pilotage"]').click(); await p.waitForTimeout(800);
  t('production : aucun lien Caisse dans Pilotage', await p.locator('[data-test="sig-lien-caisse"]').count() === 0);
  t('production : lien « Courrier fiscal » présent (Pilotage › Finances)', await p.locator('[data-test="sig-lien-courrier_fiscal"]').count() >= 1);
  await p.locator('[data-test="sig-lien-courrier_fiscal"]').first().click();
  await p.waitForSelector('[data-test="courrier-fiscal"]', { timeout: 30000 });
  const txt = await p.locator('[data-test="courrier-texte"]').innerText();
  t('courrier fiscal ouvert, prérempli, SIRET non inventé (entre crochets)', /\[/.test(txt) && await p.locator('[data-test="courrier-manquants"]').count() === 1);
  await p.screenshot({ path: path.join(CAP, 'production_courrier_fiscal.png') });
  t('aucune erreur JavaScript (fondatrice)', err.length === 0); if (err.length) console.log(err);
  await c.close();
  // 2. Cliente BSH : carte en ligne fermée tant que la compatibilité SumUp n'est pas confirmée
  const c2 = await b.newContext({ ...devices['iPhone 13'] });
  await c2.addInitScript(([tk]) => { localStorage.setItem('bellaia_token', tk); localStorage.setItem('bellaia_expiry', String(Math.floor(Date.now() / 1000) + 7000)); localStorage.setItem('bsh_age_verified', '1'); }, [jwt(CLIENTE)]);
  const q = await c2.newPage();
  await q.goto(BASE + '/bsh/espace/panier'); await q.waitForSelector('[data-test="bsh-panier-ligne"]', { timeout: 60000 });
  t('panier BSH : carte en ligne non proposée, virement et retrait proposés', await q.locator('[data-test="bsh-mode-carte_en_ligne"]').count() === 0 && await q.locator('[data-test="bsh-mode-virement"]').count() === 1 && await q.locator('[data-test="bsh-mode-au_retrait"]').count() === 1);
  const r = await q.evaluate(async ([j]) => { const x = await fetch('/api/bsh/commandes/create', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + j }, body: JSON.stringify({ idempotency_key: '33333333-0000-4000-8000-000000000001', mode_reglement: 'carte_en_ligne', lignes: [{ stock_id: '11111111-0000-4000-8000-000000000001', qte: 1, taille: 'M' }] }) }); return { s: x.status, d: await x.json() }; }, [jwt(CLIENTE)]);
  t('serveur : commande « carte en ligne » refusée (409), aucune commande créée', r.s === 409 && r.d.refus === 'MODE_INDISPONIBLE' && (await (await fetch(MOCK + '/rest/v1/etat_test_panier')).json()).commandes.length === 0);
  const r2 = await q.evaluate(async ([j]) => { const x = await fetch('/api/payments/sumup/create-checkout', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + j }, body: JSON.stringify({ source: 'panier', univers: 'BSH', items: [{ id: '11111111-0000-4000-8000-000000000001', qte: 1 }] }) }); return { s: x.status, d: await x.json() }; }, [jwt(CLIENTE)]);
  t('serveur : lien de paiement carte BSH refusé', r2.s === 409 && r2.d.code === 'CARTE_BSH_NON_OUVERTE' || r2.s === 503);
  console.log('   create-checkout :', r2.s, r2.d.code);
  await b.close(); console.log(`RÉSULTAT : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
