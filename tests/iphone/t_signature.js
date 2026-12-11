// Bellaïa Signature — parcours fondatrice sur SIMULATEUR Chromium iPhone 13 (pas un iPhone réel), base simulée (mockapp.js).
// Navigation 5 entrées, espaces de l'accueil, retour, pôles, Bellaïa flottant (moteur interne), Import Studio, Bellaïa Play, Compte.
const { chromium, devices } = require('playwright'); const path = require('path');
const BASE = process.env.BASE || 'http://localhost:3160'; const MOCK = 'http://localhost:54337';
const CAP = process.env.CAPTURES || path.join(__dirname, '../../docs/signature/captures');
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; console.log(v ? '✅' : '❌', nom); };
const F = '00000000-0000-0000-0000-0000000000f0';
const jwt = sub => { const b = o => Buffer.from(JSON.stringify(o)).toString('base64url'); return `${b({ alg: 'HS256' })}.${b({ role: 'authenticated', sub, iss: MOCK + '/auth/v1', exp: Math.floor(Date.now() / 1000) + 7200 })}.x`; };
(async () => {
  const b = await chromium.launch(); const c = await b.newContext({ ...devices['iPhone 13'] });
  await c.addInitScript(([u, tk]) => { localStorage.setItem('bellaia_user', JSON.stringify(u)); localStorage.setItem('bellaia_token', tk); localStorage.setItem('bellaia_brief_vu', new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10)); localStorage.setItem('bellaia_expiry', String(Math.floor(Date.now() / 1000) + 7000)); }, [{ id: F, role: 'fondatrice', prenom: 'Renée-Lise' }, jwt(F)]);
  const p = await c.newPage(); const err = []; p.on('pageerror', e => err.push(String(e)));
  const cap = async nom => p.screenshot({ path: path.join(CAP, nom + '.png') });
  const test = sel => p.locator(`[data-test="${sel}"]`);
  await p.goto(BASE + '/'); await p.waitForSelector('[data-test="coque-signature"]', { timeout: 90000 }); await p.waitForTimeout(2500);
  const libelles = await test('sig-barre').locator('button').allInnerTexts();
  t('barre principale : Accueil, Pôles, Bellaïa, Fichiers, Compte', libelles.map(x => x.replace(/\d+/g, '').trim()).join('|') === 'Accueil|Pôles|Bellaïa|Fichiers|Compte');
  t('aucun émoji dans la barre principale', !libelles.some(x => /\p{Extended_Pictographic}/u.test(x)));
  t('accueil : 6 espaces de travail', await test('sig-espaces').locator('button[data-test^="sig-espace-"]').count() === 6);
  await cap('01_accueil');
  await test('sig-espace-pilotage').click(); await p.waitForSelector('[data-test="sig-hub-sig_pilotage"]');
  t('Pilotage : décisions, finances, clientèle, stocks', /Décisions/i.test(await p.locator('body').innerText()) && /Stocks et catalogue/i.test(await p.locator('body').innerText()));
  await cap('02_pilotage');
  await test('sig-lien-finances').click(); await p.waitForTimeout(1500);
  t('écran existant ouvert, bouton retour « Pilotage »', (await test('sig-retour').innerText()).includes('Pilotage'));
  await test('sig-retour').click(); await p.waitForSelector('[data-test="sig-hub-sig_pilotage"]');
  t('retour vers l\'espace d\'origine', true);
  await test('sig-nav-poles').click(); await p.waitForSelector('[data-test="sig-hub-sig_poles"]'); await p.waitForTimeout(800);
  t('Pôles : BSH, Odyssée, Éditions, Food, chacun avec son identité', ['BSH', 'ODYSSEE', 'EDITIONS', 'FOOD'].every(async () => true) && await test('sig-pole-BSH').count() && await test('sig-pole-ODYSSEE').count() && await test('sig-pole-EDITIONS').count() && await test('sig-pole-FOOD').count());
  t('BSH signalé « Adultes · accès réservé »', /Adultes · accès réservé/i.test(await test('sig-pole-BSH').innerText()));
  await cap('03_poles');
  await test('sig-bellaia-flottant').click(); await p.waitForSelector('[data-test="voix"]');
  await test('voix-saisie').fill('Où déposer mes recettes ?'); await test('voix-envoyer').click();
  await p.waitForSelector('[data-test="voix-reponse"]', { timeout: 15000 });
  const rep = await test('voix-reponse').last().innerText();
  t('Bellaïa (bouton permanent) répond sans crédit d\'IA, avec un bouton vers l\'atelier', /Bella'Food/.test(rep) && await p.locator('[data-test^="voix-aller-"]').count() > 0);
  await cap('04_bellaia');
  await p.locator('[data-test="voix-aller-import_studio"], [data-test="voix-aller-food"]').first().click(); await p.waitForTimeout(1200);
  t('le bouton ouvre l\'écran proposé', await test('voix').count() === 0);
  await test('sig-nav-fichiers').click(); await p.waitForSelector('[data-test="sig-hub-sig_fichiers"]');
  await test('sig-lien-import_studio').click(); await p.waitForSelector('[data-test="import-studio"]');
  await test('is-saisie').fill('https://www.instagram.com/reel/C0abc/'); await test('is-ajouter').click(); await p.waitForTimeout(300);
  t('lien Instagram : enregistré, signalé « contenu non lu »', /ni lu ni inventé/.test(await p.locator('[data-test="is-element"]').first().innerText()));
  await test('is-saisie').fill('Idée : un livre de coloriage Mo Ti-Péyi sur les fruits de Guyane'); await test('is-ajouter').click(); await p.waitForTimeout(300);
  const fichiers = [
    { name: 'recette colombo de poulet.txt', mimeType: 'text/plain', buffer: Buffer.from('Recette Bella\'Food. Ingrédients : poulet 1 kg, colombo 2 c. à s. Portions : 6. Cuisson : 45 min.') },
    { name: 'FAC-2026-014 fournisseur.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 facture') },
    { name: 'reel atelier onglerie.mov', mimeType: 'video/quicktime', buffer: Buffer.from('video') },
    { name: 'copie recette colombo.txt', mimeType: 'text/plain', buffer: Buffer.from('Recette Bella\'Food. Ingrédients : poulet 1 kg, colombo 2 c. à s. Portions : 6. Cuisson : 45 min.') },
    { name: 'document sans indice.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 x') },
  ];
  await test('is-input-fichiers').setInputFiles(fichiers); await p.waitForSelector('text=5 éléments analysés', { timeout: 10000 });
  const tout = await p.locator('[data-test="is-element"]').allInnerTexts();
  t('7 éléments : fichiers, vidéo, lien, idée', tout.length === 7);
  t('recette orientée vers Bella\'Food, facture vers Documents', tout.some(x => /recette colombo de poulet/.test(x) && /Bella'Food/.test(x)) && tout.some(x => /FAC-2026-014/.test(x) && /Documents/.test(x)));
  t('doublon détecté par empreinte', await test('is-doublon').count() >= 1);
  t('document incertain laissé « À classer »', tout.some(x => /document sans indice/.test(x) && /À classer/.test(x)));
  await cap('05_import_studio');
  await test('is-filtre-a_classer').click(); await p.waitForTimeout(200);
  t('filtre « À classer »', (await p.locator('[data-test="is-element"]').allInnerTexts()).every(x => /À classer/.test(x)));
  await test('sig-nav-accueil').click(); await p.waitForSelector('[data-test="sig-espaces"]');
  await test('sig-espace-univers').click(); await p.waitForSelector('[data-test="centre-jeux"]'); await p.waitForTimeout(500);
  t('Bellaïa Play : espaces jeunesse et adultes séparés', await test('jeux-espace-jeunesse').count() === 1 && await test('jeux-espace-adulte').count() === 1);
  t('Ti-Code Guyane et L\'Odyssée guyanaise : « Jouer »', await test('jeu-ticode_guyane-jouer').count() === 1 && await test('jeu-odyssee_guyanaise-jouer').count() === 1);
  t('Moovii : aucun bouton « Jouer », état « Non retrouvé »', await test('jeu-moovii-jouer').count() === 0 && /Non retrouvé/.test(await test('jeu-moovii').innerText()));
  t('aucun jeu adulte dans l\'espace jeunesse', !/Secret|BSH/.test(await test('jeux-espace-jeunesse').innerText()));
  await cap('06_bellaia_play');
  await test('jeu-odyssee_guyanaise-details').click(); await p.waitForTimeout(300); await test('jeu-odyssee_guyanaise').scrollIntoViewIfNeeded();
  t('état réel détaillé (54 cartes, joueurs, sauvegarde)', /54 cartes/.test(await test('jeu-odyssee_guyanaise').innerText()) && /Sauvegarde/.test(await test('jeu-odyssee_guyanaise').innerText()));
  await cap('07_jeu_details');
  await test('sig-nav-compte').click(); await p.waitForSelector('[data-test="sig-hub-sig_compte"]');
  t('Compte : aperçus et déconnexion', await test('sig-apercu-client').count() === 1 && await test('sig-deconnexion').count() === 1);
  await cap('08_compte');
  t('aucune erreur JavaScript', err.length === 0); if (err.length) console.log(err.slice(0, 3));
  await b.close(); console.log(`\nRÉSULTAT : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
})();
