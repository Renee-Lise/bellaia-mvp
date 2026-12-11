// Orientation par le moteur interne (sans IA payante) — SIMULATEUR Chromium iPhone 13 (pas un iPhone réel), base simulée.
// « Où mettre mes fichiers et documents ? » doit orienter (dépôts, boutons) au lieu d'afficher les documents en brouillon.
const { chromium, devices } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:3160'; const MOCK = 'http://localhost:54337';
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; console.log(v ? '✅' : '❌', nom); };
const F = '00000000-0000-0000-0000-0000000000f0';
const jwt = sub => { const b = o => Buffer.from(JSON.stringify(o)).toString('base64url'); return `${b({ alg: 'HS256' })}.${b({ role: 'authenticated', sub, iss: MOCK + '/auth/v1', exp: Math.floor(Date.now() / 1000) + 7200 })}.x`; };
(async () => {
  const b = await chromium.launch(); const c = await b.newContext({ ...devices['iPhone 13'] });
  await c.addInitScript(([u, tk]) => { localStorage.setItem('bellaia_user', JSON.stringify(u)); localStorage.setItem('bellaia_token', tk); localStorage.setItem('bellaia_brief_vu', new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10)); localStorage.setItem('bellaia_expiry', String(Math.floor(Date.now() / 1000) + 7000)); localStorage.setItem('bellaia-nav', JSON.stringify({ 'f:fondatrice': { v: 'ia', t: Date.now() } })); }, [{ id: F, role: 'fondatrice', prenom: 'Fondatrice' }, jwt(F)]);
  const p = await c.newPage(); let appelsIA = 0; const err = []; p.on('pageerror', e => err.push(e.message));
  await p.route('**/api/chat', r => { appelsIA++; r.fulfill({ status: 400, contentType: 'application/json', body: '{}' }); });
  await p.goto(BASE + '/');
  const champ = p.getByPlaceholder('Message à Bellaïa…');
  if (!(await champ.waitFor({ timeout: 25000 }).then(() => true).catch(() => false))) { await p.getByText('Studio', { exact: true }).last().tap(); await p.getByText('IA', { exact: true }).first().tap(); await champ.waitFor({ timeout: 60000 }); }
  await champ.fill('Où mettre mes fichiers et documents ?'); await champ.press('Enter'); await p.waitForTimeout(2500);
  let txt = await p.locator('body').innerText();
  t('orientation affichée (« Voici où aller »)', /Voici où aller/.test(txt));
  t('plus de liste « Documents en brouillon » pour cette question', !/Documents en brouillon/.test(txt));
  t('Import Studio annoncé honnêtement « en préparation »', /Import Studio\) \(en préparation\)/.test(txt));
  t('bouton vers l\'import Bella\'Food', await p.locator('[data-testid="ouvrir-food"]').count() === 1);
  t('bouton vers Gestion › Fichiers', await p.locator('[data-testid="ouvrir-documents"]').count() === 1);
  t('aucun appel à l\'IA', appelsIA === 0);
  await champ.fill('Quels documents sont en brouillon ?'); await champ.press('Enter'); await p.waitForTimeout(2500);
  txt = await p.locator('body').innerText();
  t('« Quels documents sont en brouillon ? » reste une consultation', /Documents en brouillon|Aucun document en brouillon|Données indisponibles/.test(txt));
  await champ.fill('Créer une mission pour mon assistante'); await champ.press('Enter'); await p.waitForTimeout(2500);
  await p.locator('[data-testid="ouvrir-equipe"]').last().click(); await p.waitForTimeout(3000);
  t('le bouton « Créer une mission » ouvre l\'écran Missions', /Missions de l'équipe/.test(await p.locator('body').innerText()));
  t('aucune erreur JavaScript', err.length === 0); if (err.length) console.log(err.slice(0, 2));
  await b.close(); console.log(`\nRÉSULTAT : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
