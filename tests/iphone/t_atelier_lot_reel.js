// Atelier pédagogique : import d'un LOT RÉEL (fichiers privés, jamais dans le dépôt) avec COUPURE simulée puis reprise.
// SIMULATEUR Chromium iPhone 13 (pas un iPhone réel), base simulée MOCK_ATELIER=1. Les fichiers ne quittent pas la machine de test.
// Usage : LOT=/chemin/vers/dossier_pdf node tests/iphone/t_atelier_lot_reel.js [captures]
const { chromium, devices } = require('playwright');
const fs = require('fs'); const path = require('path'); const crypto = require('crypto');
const BASE = process.env.BASE || 'http://localhost:3160'; const MOCK = 'http://localhost:54337'; const D = process.argv[2] || null;
const LOT = process.env.LOT; if (!LOT || !fs.existsSync(LOT)) { console.error('LOT introuvable'); process.exit(2); }
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; console.log(v ? '✅' : '❌', nom); };
const F = '00000000-0000-0000-0000-0000000000f0';
const jwt = sub => { const b = o => Buffer.from(JSON.stringify(o)).toString('base64url'); return `${b({ alg: 'HS256' })}.${b({ role: 'authenticated', sub, iss: MOCK + '/auth/v1', exp: Math.floor(Date.now() / 1000) + 7200 })}.x`; };
const etat = () => fetch(MOCK + '/rest/v1/__atelier').then(r => r.json());
const attendre = ms => new Promise(r => setTimeout(r, ms));
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
(async () => {
  const noms = fs.readdirSync(LOT).filter(x => x.endsWith('.pdf')).sort();
  const fichiers = noms.map(nom => ({ name: nom, mimeType: 'application/pdf', buffer: fs.readFileSync(path.join(LOT, nom)) }));
  const avant = Object.fromEntries(fichiers.map(f => [f.name, sha(f.buffer)]));
  const b = await chromium.launch(); const c = await b.newContext({ ...devices['iPhone 13'] });
  await c.addInitScript(([u, tk]) => { localStorage.setItem('bellaia_user', JSON.stringify(u)); localStorage.setItem('bellaia_token', tk); localStorage.setItem('bellaia_brief_vu', new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10)); localStorage.setItem('bellaia_expiry', String(Math.floor(Date.now() / 1000) + 7000)); localStorage.setItem('bellaia-nav', JSON.stringify({ 'f:fondatrice': { v: 'atelier_pedago', t: Date.now() } })); }, [{ id: F, role: 'fondatrice', prenom: 'Fondatrice' }, jwt(F)]);
  const p = await c.newPage(); const erreurs = []; p.on('pageerror', e => erreurs.push(String(e)));
  await p.goto(BASE + '/'); await p.waitForSelector('[data-testid="atelier-pedagogique"]', { timeout: 90000 });
  await p.locator('[data-testid="onglet-importer"]').click(); await p.fill('[data-testid="import-collection"]', 'mo-ti-peyi-lot01');
  // 1. Coupure réseau après 7 fichiers déposés (le stockage refuse ensuite toute connexion)
  let deposes = 0; await p.route('**/storage/v1/object/editions-pedago/**', async r => { if (r.request().method() !== 'POST') return r.continue(); const apercu = r.request().url().includes('-apercus/'); if (!apercu && ++deposes > 7) return r.abort('internetdisconnected'); if (apercu && deposes > 7) return r.abort('internetdisconnected'); return r.continue(); });
  await p.setInputFiles('[data-testid="import-fichiers"]', fichiers);
  await p.waitForSelector('[data-testid="plan-import"]', { timeout: 60000 });
  let corps = await p.locator('[data-testid="plan-import"]').innerText();
  t(`plan : ${noms.length} fiches à déposer, aucun refus`, new RegExp(`${noms.length} fichier\\(s\\) à déposer`).test(corps) && /0 refusé/.test(corps));
  await p.locator('[data-testid="lancer-import"]').click(); await p.waitForSelector('[data-testid="bilan-import"]', { timeout: 180000 });
  corps = await p.locator('[data-testid="bilan-import"]').innerText();
  t('coupure : 7 déposées, les autres en erreur (signalées)', /^7 fichier\(s\) déposé\(s\), 13 en erreur/.test(corps.trim()));
  if (D) await p.screenshot({ path: `${D}/lot_reel_1_coupure.png` });
  await p.unroute('**/storage/v1/object/editions-pedago/**');
  await p.reload(); await p.waitForSelector('[data-testid="atelier-pedagogique"]', { timeout: 90000 }); await p.locator('[data-testid="onglet-importer"]').click();
  t('reprise : bandeau « Import à reprendre » après rechargement', /7 sur 20 fichiers déposés/.test(await p.locator('[data-testid="reprise-import"]').innerText().catch(() => '')));
  if (D) await p.screenshot({ path: `${D}/lot_reel_2_reprise.png` });
  // 2. Reprise : mêmes fichiers resélectionnés
  await p.fill('[data-testid="import-collection"]', 'mo-ti-peyi-lot01'); await p.setInputFiles('[data-testid="import-fichiers"]', fichiers);
  await p.waitForSelector('[data-testid="plan-import"]'); corps = await p.locator('[data-testid="plan-import"]').innerText();
  t('reprise : 7 reconnues par empreinte, 13 restantes', /13 fichier\(s\) à déposer/.test(corps) && /7 déjà présent/.test(corps));
  await p.locator('[data-testid="lancer-import"]').click(); await p.waitForSelector('[data-testid="bilan-import"]', { timeout: 180000 });
  t('reprise : 13 déposées sans erreur', /^13 fichier\(s\) déposé\(s\)\./.test((await p.locator('[data-testid="bilan-import"]').innerText()).trim()));
  t('reprise : bandeau disparu', (await p.locator('[data-testid="reprise-import"]').count()) === 0);
  // 3. Contrôles sur la base simulée
  const e = await etat(); const lot = e.ress.filter(x => x.collection === 'mo-ti-peyi-lot01');
  t('20 ressources, une par fiche, sans doublon', lot.length === 20 && new Set(lot.map(x => x.identifiant)).size === 20);
  const R = await fetch(MOCK + '/rest/v1/editions_ressources?collection=eq.mo-ti-peyi-lot01&select=*', { headers: { Authorization: 'Bearer ' + jwt(F) } }).then(r => r.json());
  t('empreintes en base = empreintes des fichiers originaux', R.every(r => avant[r.nom_original] === r.sha256));
  t('niveau GS « certain » lu dans le code MTP-L01-GS-NN', R.every(r => r.niveau === 'GS' && r.classement?.confiance?.niveau === 'certain'));
  t('miniature pour chaque fiche', R.every(r => r.apercu_chemin));
  t('rien de publié (À étudier, brouillon)', R.every(r => r.statut_production === 'a_etudier' && r.publication === 'brouillon'));
  t('fichiers dans le dossier privé de la fondatrice', e.fichiers.filter(f => f.startsWith(F + '/mo-ti-peyi-lot01/')).length === 20);
  t('originaux sur le disque inchangés', fichiers.every(f => sha(fs.readFileSync(path.join(LOT, f.name))) === avant[f.name]));
  await p.locator('[data-testid="onglet-bibliotheque"]').click(); await p.selectOption('[data-testid="filtre-collection"]', 'mo-ti-peyi-lot01'); await attendre(500);
  t('bibliothèque : 20 fiches dans la collection', /^20 ressource/.test(await p.locator('[data-testid="nb-resultats"]').innerText()));
  await p.waitForFunction(() => [...document.querySelectorAll('[data-testid="carte-ressource"] img')].filter(i => i.complete && i.naturalWidth > 0).length >= 6, null, { timeout: 30000 }).catch(() => {});
  t('miniatures réelles affichées', await p.evaluate(() => [...document.querySelectorAll('[data-testid="carte-ressource"] img')].filter(i => i.complete && i.naturalWidth > 0).length >= 6));
  if (D) await p.screenshot({ path: `${D}/lot_reel_3_bibliotheque.png` });
  t('aucune erreur JavaScript', erreurs.length === 0); if (erreurs.length) console.log(erreurs.slice(0, 3));
  await b.close(); console.log(`\nRÉSULTAT : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
