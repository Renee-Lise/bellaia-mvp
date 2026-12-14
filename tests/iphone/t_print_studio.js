// Bellaïa Print Studio — écran Accueil → Création → Print Studio. SIMULATEUR Chromium iPhone 13 (pas un iPhone réel).
// Aucune donnée réseau : les collections sont des modèles intégrés ; les créations restent sur l'appareil.
const { chromium, devices } = require('playwright'); const path = require('path');
const BASE = process.env.BASE || 'http://localhost:3160'; const MOCK = 'http://localhost:54337';
const CAP = path.join(__dirname, '../../docs/print-studio/captures'); require('fs').mkdirSync(CAP, { recursive: true });
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; console.log(v ? '✅' : '❌', nom); };
const F = '00000000-0000-0000-0000-0000000000f0';
const jwt = sub => { const b = o => Buffer.from(JSON.stringify(o)).toString('base64url'); return `${b({ alg: 'HS256' })}.${b({ role: 'authenticated', sub, iss: MOCK + '/auth/v1', exp: Math.floor(Date.now() / 1000) + 7200 })}.x`; };
(async () => {
  const b = await chromium.launch(); const c = await b.newContext({ ...devices['iPhone 13'] });
  await c.addInitScript(([u, tk]) => { localStorage.setItem('bellaia_user', JSON.stringify(u)); localStorage.setItem('bellaia_token', tk); localStorage.setItem('bellaia_expiry', String(Math.floor(Date.now() / 1000) + 7000)); localStorage.setItem('bellaia_brief_vu', new Date().toISOString().slice(0, 10)); }, [{ id: F, role: 'fondatrice', prenom: 'Renée-Lise' }, jwt(F)]);
  const p = await c.newPage(); const err = []; p.on('pageerror', e => err.push(String(e))); const T = s => p.locator(`[data-test="${s}"]`);
  await p.goto(BASE + '/'); await p.waitForSelector('[data-test="coque-signature"]', { timeout: 90000 }); await p.waitForTimeout(1200);
  if (await T('brief').count()) { const f = p.locator('[data-test="brief-fermer"]'); if (await f.count()) await f.first().click(); }
  await T('sig-espace-creation').click(); await T('sig-lien-print_studio').first().click();
  await p.waitForSelector('[data-test="print-studio"]', { timeout: 30000 }); await p.waitForTimeout(800);
  t('chemin Accueil → Création → Print Studio', await T('print-studio').count() === 1);
  t('BSH : galerie Signature de 22 supports', await p.locator('[data-test^="ps-support-"]').count() === 22);
  t('BSH signalé réservé aux adultes', await T('ps-adulte').count() === 1);
  const larg = await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
  t('aucun débordement horizontal sur iPhone', larg);
  await p.screenshot({ path: path.join(CAP, 'print_studio_galerie_bsh.png') });
  await T('ps-support-bshs_carte_informations').click(); await p.waitForSelector('[data-test="ps-fiche"]');
  t('fiche : informations manquantes listées', /Produit concerné/.test(await T('ps-manquants').innerText()));
  t('fiche : statut « À compléter » tant que le champ obligatoire est vide', await T('ps-fiche').locator('[data-test="ps-statut-a_completer"]').count() >= 1);
  await T('ps-champ-produit').fill('Bougie parfumée — fiche officielle');
  await p.waitForTimeout(300);
  t('personnalisation : le champ rempli disparaît des manques ; le statut reste « À compléter » tant que le texte < 5 pt n\'est pas agrandi (jamais « validé » automatiquement)', !/Produit concerné/.test(await T('ps-manquants').innerText().catch(() => '')) && /pt/.test(await T('ps-manquants').innerText().catch(() => '')) && await T('ps-fiche').locator('[data-test="ps-statut-valide"]').count() === 0);
  await p.screenshot({ path: path.join(CAP, 'print_studio_fiche.png'), fullPage: true });
  const [dl] = await Promise.all([p.waitForEvent('download'), T('ps-svg').click()]);
  t('téléchargement du SVG modifiable', /bshs_carte_informations_v2\.svg$/.test(dl.suggestedFilename()));
  await T('ps-planche').click(); await T('ps-variante').click();
  t('variante enregistrée sur l\'appareil', /Variante enregistrée/.test(await T('ps-message').innerText()));
  await T('ps-vue-planche').click(); await p.waitForTimeout(400);
  t('planche A4 composée (traits de coupe, mire)', /page\(s\)/.test(await T('ps-vue-planche-contenu').innerText()) && await T('ps-vue-planche-contenu').locator('svg').count() >= 1);
  await p.screenshot({ path: path.join(CAP, 'print_studio_planche.png'), fullPage: true });
  await T('ps-vue-galerie').click(); await T('ps-ent-FOOD').click(); await p.waitForTimeout(500);
  t('Bella\'Food : 15 supports, étiquettes alimentaires « À compléter »', await p.locator('[data-test^="ps-support-"]').count() === 15 && await T('ps-support-food_jus_pitaya_33cl').locator('[data-test="ps-statut-a_completer"]').count() === 1);
  await p.screenshot({ path: path.join(CAP, 'print_studio_galerie_food.png') });
  await T('ps-ent-MOTIPY').click(); await p.waitForTimeout(300);
  t('Mo Ti-Péyi : pas d\'avertissement adulte, 8 supports', await T('ps-adulte').count() === 0 && await p.locator('[data-test^="ps-support-"]').count() === 8);
  // Demande vocale transmise (même mécanisme que Bellaïa Voice) : Print Studio s'ouvre sur Bella'Food
  await p.evaluate(() => sessionStorage.setItem('bellaia_print_studio_cible', JSON.stringify({ entreprise: 'FOOD', vue: 'planche', demande: 'cree une planche a4 de mes etiquettes de jus de pitaya', commandes: false })));
  await p.reload(); await p.waitForSelector('[data-test="coque-signature"]', { timeout: 90000 }); await p.waitForTimeout(1000);
  if (await T('brief').count()) { const f = p.locator('[data-test="brief-fermer"]'); if (await f.count()) await f.first().click(); }
  if (!(await T('print-studio').count())) { await T('sig-espace-creation').click(); await T('sig-lien-print_studio').first().click(); }
  await p.waitForSelector('[data-test="print-studio"]', { timeout: 30000 }); await p.waitForTimeout(600);
  t('voix : Print Studio ouvert sur Bella\'Food avec la demande affichée', await T('ps-demande-vocale').count() === 1 && await p.locator('[data-test^="ps-support-food_"]').count() >= 1);
  t('voix : la cible est consommée une seule fois', await p.evaluate(() => sessionStorage.getItem('bellaia_print_studio_cible')) === null);
  await p.screenshot({ path: path.join(CAP, 'print_studio_voix_food.png') });
  t('aucune erreur JavaScript', err.length === 0); if (err.length) console.log(err.slice(0, 3));
  console.log(`print studio (simulateur iPhone 13) : ${ok}/${n}`); await b.close(); process.exit(ok === n ? 0 : 1);
})();
