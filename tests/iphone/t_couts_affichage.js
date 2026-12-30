// Coûts non renseignés — iPhone 13 SIMULÉ (Chromium), PAS un iPhone réel. Données synthétiques.
// Vérifie : calculateur (« À calculer » tant que le coût matière manque, marge sur prix ≠ majoration,
// l'enregistrement n'écrit jamais le prix de vente), versions (0 en base → « Non renseigné », marge non calculée),
// prédictif (aucune marge ni classement calculés sur un coût non vérifié).
// Prérequis : mockapp.js (:54337) + next start -p 3160. Usage : node tests/iphone/t_couts_affichage.js <sorties>
const { chromium, devices } = require('playwright');
const F = '00000000-0000-0000-0000-0000000000f0';
const jwt = sub => { const b = o => Buffer.from(JSON.stringify(o)).toString('base64url'); return `${b({ alg: 'HS256' })}.${b({ role: 'authenticated', sub, exp: Math.floor(Date.now() / 1000) + 7200 })}.x`; };
const RECETTES = [{ id: 'r1', nom: 'Recette test', categorie: 'crepe', nb_parts: 1, ingredients: [], etapes: [], tags: [], statut: 'validee', prix_conseille: 2, cout_matiere: null }];
const VERSIONS = [{ id: 'v1', recette_id: 'r1', recette_nom: 'Recette test', type_version: 'originale', nom_version: 'Version de référence (à valider)', ingredients: [], cout_matiere: 0, cout_consommables: 0, temps_production: 0, prix_conseille: 2, statut: 'brouillon', date_creation: '2026-12-29' }];
(async () => {
  const out = process.argv[2] || '.'; const R = []; let n = 0; const ok = (m, v) => { n++; R.push(`${String(n).padStart(2, '0')} ${m} : ${v ? 'OK' : 'ÉCHEC'}`); };
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['iPhone 13'] });
  await ctx.addInitScript(([u, t]) => { localStorage.setItem('bellaia_user', JSON.stringify(u)); localStorage.setItem('bellaia_token', t); localStorage.setItem('bellaia_brief_vu', new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10)); localStorage.setItem('bellaia_expiry', String(Math.floor(Date.now() / 1000) + 7000)); localStorage.removeItem('bellaia-nav'); }, [{ id: F, role: 'fondatrice', prenom: 'Fondatrice' }, jwt(F)]);
  const p = await ctx.newPage(); const err = []; p.on('pageerror', e => err.push(e.message)); p.on('dialog', d => d.accept());
  const E = []; const json = (r, x, s = 200) => r.fulfill({ status: s, contentType: 'application/json', body: JSON.stringify(x) });
  await p.route(/\/rest\/v1\/food_recettes(\?|$)/, async r => { if (r.request().method() !== 'GET') { E.push({ t: 'food_recettes', m: r.request().method(), corps: JSON.parse(r.request().postData() || 'null') }); return r.fulfill({ status: 204, body: '' }); } return json(r, RECETTES); });
  await p.route(/\/rest\/v1\/food_versions_recettes(\?|$)/, async r => json(r, VERSIONS));
  await p.goto('http://localhost:3160/', { waitUntil: 'networkidle', timeout: 180000 }); await p.addStyleTag({ content: 'nextjs-portal{display:none!important}' });
  await p.waitForSelector('text=Centre de direction', { timeout: 90000 });
  await p.locator('button', { hasText: "Bella'Food" }).first().tap(); await p.waitForTimeout(2500);
  // Calculateur
  await p.getByRole('button', { name: /^💰\s*Calcul$|Calcul$/ }).first().tap(); await p.waitForSelector('[data-testid=calc-cout-total]', { timeout: 60000 });
  const txt = async s => (await p.getByTestId(s).first().innerText()).replace(/\u202f|\u00a0/g, ' ');
  const page = async () => (await p.locator('body').innerText()).replace(/\u202f|\u00a0/g, ' ');
  ok('coût matière vide : coût total « À calculer » (jamais 0,00 €)', (await txt('calc-cout-total')) === 'À calculer');
  ok('aucun résultat chiffré sans coût matière', /Prix conseillé \(proposition\)\s*À calculer/.test(await page()) && /Taux de majoration \(sur coût\)\s*À calculer/.test(await page()));
  await p.getByTestId('calc-coutMatiere').fill('1'); await p.waitForTimeout(150);
  const t2 = await page();
  ok('marge souhaitée 40 % du prix : prix conseillé 1,67 € (et non 1,40 €)', /Prix conseillé \(proposition\)\s*1,67/.test(t2));
  ok('taux de marge 40 % du prix ≠ majoration 66,7 % du coût, coefficient × 1,67', /Taux de marge \(sur prix de vente\)\s*40 %/.test(t2) && /Taux de majoration \(sur coût\)\s*66,7 %/.test(t2) && /× 1,67/.test(t2));
  await p.screenshot({ path: `${out}/calculateur_couts.png` });
  // Enregistrement depuis une recette : coûts seulement
  await p.getByRole('button', { name: /Depuis recette/ }).tap(); await p.locator('select').first().selectOption('r1'); await p.waitForTimeout(200);
  ok('recette sans coût : enregistrement bloqué « Coût matière à renseigner »', /Coût matière à renseigner/.test(await txt('calc-enregistrer')) && await p.getByTestId('calc-enregistrer').isDisabled());
  await p.getByTestId('calc-coutMatiere').fill('1'); await p.waitForTimeout(150);
  await p.getByTestId('calc-enregistrer').tap(); await p.waitForTimeout(1200);
  const w = E.find(e => e.t === 'food_recettes');
  ok('enregistrement : coûts écrits, prix de vente et marge jamais écrits', w && w.corps.cout_matiere === 1 && w.corps.prix_revient === 1 && !('prix_conseille' in w.corps) && !('marge_estimee' in w.corps));
  // Versions
  await p.getByRole('button', { name: /Versions/ }).first().tap(); await p.waitForTimeout(2000);
  await p.getByText('Version de référence (à valider)').first().tap(); await p.waitForTimeout(500);
  const tv = await page();
  ok('version à 0 en base : « Non renseigné », pas 0,00 €', /Coût matière\s*Non renseigné/.test(tv) && !/Coût matière\s*0,00/.test(tv));
  ok('marge non calculée sur un coût non renseigné', /Marge estimée\s*À calculer/.test(tv));
  // Prédictif : aucune marge calculée sur un coût saisi non vérifié (décision du 30/12)
  await p.getByRole('button', { name: /Prédictif/ }).first().tap(); await p.waitForTimeout(1500);
  await p.getByRole('button', { name: /Ma marge est-elle correcte/ }).first().tap(); await p.waitForTimeout(400);
  const tm = await page();
  ok('prédictif marge : « À calculer », aucun pourcentage de marge ni « correctes »', /Marges : À calculer/.test(tm) && !/Toutes les marges sont correctes/.test(tm) && !/Marge : \d+%/.test(tm));
  await p.getByRole('button', { name: /Recettes les plus rentables/ }).first().tap(); await p.waitForTimeout(400);
  ok('prédictif rentables : aucun classement par marge', /Recettes les plus rentables : À calculer/.test(await p.getByTestId('predictif-rentables').innerText()));
  ok('aucune erreur JavaScript', err.length === 0);
  await b.close(); console.log(R.join('\n')); const echecs = R.filter(x => /ÉCHEC/.test(x)).length; console.log(`${n - echecs}/${n}`); if (echecs) { console.log(err.join('\n')); process.exit(1); }
})().catch(e => { console.error(e); process.exit(1); });
