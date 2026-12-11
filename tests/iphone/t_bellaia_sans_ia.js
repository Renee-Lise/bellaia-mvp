// Bellaïa sans crédits IA (niveau 1) — SIMULATEUR Chromium iPhone 13, base simulée (mockapp).
// La route /api/chat est remplacée par une réponse « crédit épuisé » (comme le fournisseur réel) ;
// le test vérifie qu'aucun appel IA n'est fait pour une consultation interne et que l'indisponibilité est expliquée.
const { chromium, devices } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:3160'; const MOCK = 'http://localhost:54337'; const D = process.argv[2] || null;
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; console.log(v ? '✅' : '❌', nom); };
const F = '00000000-0000-0000-0000-0000000000f0';
const jwt = sub => { const b = o => Buffer.from(JSON.stringify(o)).toString('base64url'); return `${b({ alg: 'HS256' })}.${b({ role: 'authenticated', sub, iss: MOCK + '/auth/v1', exp: Math.floor(Date.now() / 1000) + 7200 })}.x`; };
(async () => {
  const b = await chromium.launch(); const c = await b.newContext({ ...devices['iPhone 13'] });
  await c.addInitScript(([u, tk]) => { localStorage.setItem('bellaia_user', JSON.stringify(u)); localStorage.setItem('bellaia_token', tk); localStorage.setItem('bellaia_brief_vu', new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10)); localStorage.setItem('bellaia_expiry', String(Math.floor(Date.now() / 1000) + 7000)); localStorage.setItem('bellaia-nav', JSON.stringify({ 'f:fondatrice': { v: 'ia', t: Date.now() } })); }, [{ id: F, role: 'fondatrice', prenom: 'Fondatrice' }, jwt(F)]);
  const p = await c.newPage(); let appelsIA = 0;
  await p.route('**/api/chat', r => { appelsIA++; r.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ content: [{ type: 'text', text: '⚠️ Your credit balance is too low to access the Anthropic API.' }] }) }); });
  await p.goto(BASE + '/');
  const champ = p.getByPlaceholder('Message à Bellaïa…');
  // Branche : écran mémorisé « ia » ; production : barre du bas Studio → IA
  if (!(await champ.waitFor({ timeout: 25000 }).then(() => true).catch(() => false))) { await p.getByText('Studio', { exact: true }).last().tap(); await p.getByText('IA', { exact: true }).first().tap(); await champ.waitFor({ timeout: 60000 }); }
  await champ.fill('Quels sont mes prochains événements ?'); await champ.press('Enter'); await p.waitForTimeout(3000);
  let texte = await p.locator('body').innerText();
  t('agenda interne consulté : événement réel de la base affiché', /Rendez-vous de démonstration/.test(texte) && /Prochains événements/.test(texte));
  t('mention « sans IA payante »', /sans IA payante/.test(texte));
  t('aucun appel à l’IA pour cette consultation', appelsIA === 0);
  if (D) await p.screenshot({ path: D + '/01_evenements_sans_ia.png' });
  await champ.fill('Stocks en rupture'); await champ.press('Enter'); await p.waitForTimeout(2500);
  t('consultation des stocks sans IA', appelsIA === 0 && /Ruptures|rupture|Données indisponibles/.test(await p.locator('body').innerText()));
  await champ.fill('Écris un poème pour Noël'); await champ.press('Enter'); await p.waitForTimeout(3000);
  texte = await p.locator('body').innerText();
  t('question créative : IA tentée une fois', appelsIA === 1);
  t('crédit épuisé : explication claire en français', /assistant génératif \(fournisseur d'IA externe\) est indisponible/.test(texte) && /crédit du fournisseur épuisé/.test(texte) && /Aucune dépense/.test(texte));
  t('alternatives internes proposées', /Quelles tâches sont en retard/.test(texte));
  t('plus de message technique « Vérifiez ANTHROPIC_API_KEY »', !/ANTHROPIC_API_KEY/.test(texte));
  if (D) await p.screenshot({ path: D + '/02_ia_indisponible.png' });
  await b.close(); console.log(`RÉSULTAT : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
