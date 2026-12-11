// Aperçu « profil assistante » par la fondatrice — SIMULATEUR Chromium iPhone 13 (pas un iPhone réel), base simulée MOCK_ATELIER=1.
// Contrôle : l'aperçu montre le portail RÉEL de la personne choisie (son prénom, SES missions, SES outils), jamais l'identité ni
// les permissions de la fondatrice ; lecture seule ; une erreur réseau n'affiche jamais « 0 ».
// Navigation Bellaïa Signature (préversion) : les aperçus sont dans Compte › Aperçus rapides ; ancienne coque : en-tête.
async function ouvrirApercus(p) { await p.waitForSelector('[data-test="coque-signature"], button[title="Prévisualiser espace client"]', { timeout: 90000 }); if (await p.locator('[data-test="coque-signature"]').count()) await p.locator('[data-test="sig-nav-compte"]').click(); }
const { chromium, devices } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:3160'; const MOCK = 'http://localhost:54337'; const D = process.argv[2] || null;
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; console.log(v ? '✅' : '❌', nom); };
const F = '00000000-0000-0000-0000-0000000000f0';
const jwt = sub => { const b = o => Buffer.from(JSON.stringify(o)).toString('base64url'); return `${b({ alg: 'HS256' })}.${b({ role: 'authenticated', sub, iss: MOCK + '/auth/v1', exp: Math.floor(Date.now() / 1000) + 7200 })}.x`; };
const attendre = ms => new Promise(r => setTimeout(r, ms));
const ouvrir = async (b, coupure) => {
  const c = await b.newContext({ ...devices['iPhone 13'] });
  await c.addInitScript(([u, tk]) => { localStorage.setItem('bellaia_user', JSON.stringify(u)); localStorage.setItem('bellaia_token', tk); localStorage.setItem('bellaia_brief_vu', new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10)); localStorage.setItem('bellaia_expiry', String(Math.floor(Date.now() / 1000) + 7000)); }, [{ id: F, role: 'fondatrice', prenom: 'Fondatrice' }, jwt(F)]);
  const p = await c.newPage(); const err = []; p.on('pageerror', e => err.push(String(e)));
  if (coupure) await p.route('**/rest/v1/bellaia_missions?assigne_a=**', r => r.abort('internetdisconnected'));
  await p.goto(BASE + '/'); await ouvrirApercus(p); await p.waitForSelector('button[title="Prévisualiser le profil assistante"]', { timeout: 90000 });
  await p.locator('button[title="Prévisualiser le profil assistante"]').click();
  await p.waitForSelector('[data-testid="apercu-portail"]', { timeout: 30000 }); await attendre(1500);
  return { c, p, err };
};
(async () => {
  const b = await chromium.launch();
  let { c, p, err } = await ouvrir(b, false);
  const portail = await p.locator('[data-testid="apercu-portail"]').innerText();
  if (D) await p.screenshot({ path: `${D}/apercu_1_portail.png` });
  t('le portail de la personne choisie s\'affiche (son prénom)', /, Assistante\b/.test(portail));
  t('jamais le prénom de la fondatrice dans l\'aperçu', !/Fondatrice/.test(portail.split('Accès autorisés')[0]));
  t('ses missions sont chargées (mission assignée visible)', /Préparer les étiquettes de la commande du samedi/.test(portail));
  t('compteurs cohérents avec ses missions (2 à traiter, 1 à valider)', /À traiter\s*2/.test(portail) && /À valider\s*1/.test(portail));
  t('ses outils : Atelier pédagogique et Plats et recettes (permissions actives)', /Atelier pédagogique/.test(portail) && /Plats et recettes/.test(portail));
  t('aucun outil hérité de la fondatrice (lien de paiement, IA, attribution de missions)', !/Lien de paiement|Assistant Bellaïa \(IA\)|Attribuer des missions/.test(portail));
  t('permission expirée ignorée (missions.gerer)', !/Attribuer des missions/.test(portail));
  await p.locator('[data-testid="apercu-portail"]').getByText('Plats et recettes').click(); await attendre(300);
  t('lecture seule : un outil ne s\'ouvre pas depuis l\'aperçu', /Aperçu en lecture seule/.test(await p.locator('body').innerText()));
  const detail = await p.locator('body').innerText();
  t('détail des missions titré au nom de la personne choisie', /Mes missions — Assistante Test/.test(detail) && !/Mes missions — Fondatrice/.test(detail));
  await p.evaluate(() => window.scrollTo(0, 0)); await attendre(300);
  const retours = await p.locator('button', { hasText: /fondatrice/i }).evaluateAll(l => l.filter(b => getComputedStyle(b).display !== 'none').map(b => ({ t: b.textContent.trim(), h: b.getBoundingClientRect().height, bas: b.getBoundingClientRect().top > innerHeight / 2 })));
  t('un seul bouton de retour (aucun bouton flottant en bas)', retours.length === 1 && !retours[0].bas);
  t('bouton de retour de 44 pt minimum', retours[0] && retours[0].h >= 44);
  const haut = await p.evaluate(() => { const e = document.querySelector('[data-testid="apercu-portail"]'); return e ? e.getBoundingClientRect().top : 0; });
  t('le contenu commence sous le bandeau (aucun chevauchement)', haut > 50);
  t('aucune erreur JavaScript', err.length === 0); if (err.length) console.log(err.slice(0, 3));
  await c.close();
  ({ c, p, err } = await ouvrir(b, true));
  const p2 = await p.locator('[data-testid="apercu-portail"]').innerText();
  if (D) await p.screenshot({ path: `${D}/apercu_2_reseau.png` });
  t('coupure réseau : message explicite, compteurs « — » et non « 0 »', (await p.locator('[data-testid="missions-indisponibles"]').count()) === 1 && /À traiter\s*—/.test(p2) && !/À traiter\s*0/.test(p2));
  await c.close(); await b.close();
  console.log(`\nRÉSULTAT : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
