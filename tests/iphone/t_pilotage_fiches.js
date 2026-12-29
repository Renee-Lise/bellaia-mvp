// Food › Pilotage des fiches — iPhone 13 SIMULÉ (Chromium), PAS un iPhone réel. Données synthétiques.
// Vérifie : synthèse par état, filtres, recherche, détail (manques, validations, rentabilité), étiquetage groupé
// (seule la colonne tags est écrite, sans perte des tags existants), export CSV, panne réseau ≠ 0.
// Prérequis : mockapp.js (:54337) + next start -p 3160. Usage : node tests/iphone/t_pilotage_fiches.js <sorties>
const { chromium, devices } = require('playwright');
const F = '00000000-0000-0000-0000-0000000000f0';
const jwt = sub => { const b = o => Buffer.from(JSON.stringify(o)).toString('base64url'); return `${b({ alg: 'HS256' })}.${b({ role: 'authenticated', sub, exp: Math.floor(Date.now() / 1000) + 7200 })}.x`; };
const rec = (id, nom, o = {}) => ({ id, nom, statut: 'actif', categorie: 'gateau', sous_cat: null, tags: ['existant'], ingredients: [{ nom: 'farine', quantite: 250 }, { nom: 'oeufs', quantite: 3 }, { nom: 'beurre', quantite: 100 }], etapes: ['Mélanger', 'Cuire'], rendement: '12 pièces', nb_parts: 12, temps_prepa: 20, temps_cuisson: 15, temperature: 180, conservation: '3 jours au frais', allergenes: [], prix_revient: null, cout_matiere: null, prix_conseille: null, validee_le: null, ...o });
const RECETTES = [
  rec('r1', 'Madeleine test', {}),
  rec('r2', 'Rochers coco test', { allergenes: ['oeufs'], cout_matiere: 6, nb_parts: 12, prix_conseille: 1.5, tags: ['testee'] }),
  rec('r3', 'Bavarois test', { ingredients: [{ nom: 'feuille de gélatine', quantite: 4 }, { nom: 'lait', quantite: 500 }] }),
  rec('r4', 'Crêpe jambon test', { ingredients: [{ nom: 'jambon', quantite: 1 }] }),
  rec('r5', 'Sauce chien test', { statut: 'brouillon', ingredients: [{ nom: 'oignon', quantite: null }], etapes: [], rendement: null, nb_parts: null }),
];
const CATALOGUE = [{ recette_id: 'r1', visible_client: true, prix: 1.2, metadata: null }, { recette_id: 'r4', visible_client: false, prix: 3, metadata: { masquage: { motif: 'porc (jambon)' } } }];
(async () => {
  const out = process.argv[2] || '.'; const R = []; let n = 0; const ok = (m, v) => { n++; R.push(`${String(n).padStart(2, '0')} ${m} : ${v ? 'OK' : 'ÉCHEC'}`); };
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['iPhone 13'], acceptDownloads: true });
  await ctx.addInitScript(([u, t]) => { localStorage.setItem('bellaia_user', JSON.stringify(u)); localStorage.setItem('bellaia_token', t); localStorage.setItem('bellaia_brief_vu', new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10)); localStorage.setItem('bellaia_expiry', String(Math.floor(Date.now() / 1000) + 7000)); localStorage.removeItem('bellaia-nav'); }, [{ id: F, role: 'fondatrice', prenom: 'Fondatrice' }, jwt(F)]);
  const p = await ctx.newPage(); const err = []; p.on('pageerror', e => err.push(e.message)); p.on('dialog', d => d.accept());
  const ecritures = []; let panne = false;
  await p.route(/\/rest\/v1\/food_recettes(\?|$)/, async r => { const m = r.request().method();
    if (m === 'GET') { if (panne) return r.fulfill({ status: 503, body: '' }); return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(RECETTES) }); }
    const c = JSON.parse(r.request().postData() || 'null'); ecritures.push({ m, url: r.request().url(), corps: c });
    const id = (r.request().url().match(/id=eq\.([^&]+)/) || [])[1]; const x = RECETTES.find(y => y.id === id); if (x && c.tags) x.tags = c.tags;
    return r.fulfill({ status: 204, body: '' }); });
  await p.route(/\/rest\/v1\/catalogue_produits(\?|$)/, async r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(CATALOGUE) }));
  await p.goto('http://localhost:3160/', { waitUntil: 'networkidle', timeout: 180000 }); await p.addStyleTag({ content: 'nextjs-portal{display:none!important}' });
  await p.waitForSelector('text=Centre de direction', { timeout: 90000 });
  await p.locator('button', { hasText: "Bella'Food" }).first().tap(); await p.waitForTimeout(2500);
  await p.getByRole('button', { name: /Pilotage des fiches/ }).first().tap(); await p.waitForSelector('[data-testid=pilotage-ligne]', { timeout: 60000 });
  const txt = async s => p.getByTestId(s).innerText();
  ok('5 recettes affichées', (await p.getByTestId('pilotage-ligne').count()) === 5);
  ok('synthèse : 1 non éligible (porc), 1 en attente alimentaire (gélatine), 1 incomplète', /^1/.test(await txt('pilotage-etat-archivee_non_eligible')) && /^1/.test(await txt('pilotage-etat-attente_validation_alimentaire')) && /^1/.test(await txt('pilotage-etat-incomplete')));
  ok('aucune fiche « prête » inventée', /^0/.test(await txt('pilotage-etat-prete')));
  await p.getByTestId('pilotage-recherche').fill('rochers'); await p.waitForTimeout(200);
  ok('recherche', (await p.getByTestId('pilotage-ligne').count()) === 1);
  await p.getByTestId('pilotage-ligne').first().locator('button').first().tap(); await p.waitForTimeout(200);
  const det = await txt('pilotage-detail');
  ok('rentabilité calculée sur les données saisies (0,50 €/portion, marge 66,7 %)', /0,50/.test(det) && /66,7 %/.test(det));
  ok('validations nécessaires listées', /Validation finale/.test(det));
  ok('allergènes suspectés marqués « à confirmer »', /à confirmer/.test(det) && /Lait|Céréales/.test(det));
  await p.getByTestId('pilotage-recherche').fill(''); await p.getByTestId('pilotage-univers').selectOption('vildor'); await p.waitForTimeout(200);
  const nVildor = await p.getByTestId('pilotage-ligne').count();
  ok('filtre univers Vil\'Dor réduit la liste', nVildor > 0 && nVildor < 5);
  await p.getByTestId('pilotage-univers').selectOption(''); await p.getByTestId('pilotage-etat-attente_validation_alimentaire').tap(); await p.waitForTimeout(200);
  ok('filtre par état (tuile)', (await p.getByTestId('pilotage-ligne').count()) === 1 && /Bavarois/.test(await p.getByTestId('pilotage-ligne').first().innerText()));
  await p.getByTestId('pilotage-ligne').first().locator('button').first().tap(); await p.waitForTimeout(200);
  ok('gélatine : validation alimentaire demandée', /gélatine/i.test(await txt('pilotage-detail')));
  ok('gélatine : alternatives proposées sans remplacement', /Agar-agar/.test(await txt('pilotage-gelatine')) && /aucun remplacement automatique/.test(await txt('pilotage-gelatine')));
  await p.getByTestId('pilotage-etat-attente_validation_alimentaire').tap(); await p.waitForTimeout(200);
  await p.getByTestId('pilotage-recherche').fill('crêpe'); await p.waitForTimeout(200);
  ok('produit masqué signalé (réversible)', /masquée/.test(await p.getByTestId('pilotage-ligne').first().innerText()));
  await p.getByTestId('pilotage-recherche').fill('test'); await p.waitForTimeout(200);
  await p.screenshot({ path: `${out}/pilotage_fiches.png` });
  // Étiquetage groupé
  await p.getByRole('button', { name: /Tout sélectionner/ }).tap(); await p.getByTestId('pilotage-action').selectOption('pilotage:a_tester');
  await p.getByTestId('pilotage-ajouter').tap(); await p.waitForSelector('[data-testid=pilotage-message]', { timeout: 15000 });
  ok('5 écritures, uniquement la colonne tags (+ horodatage)', ecritures.length === 5 && ecritures.every(e => e.m === 'PATCH' && Object.keys(e.corps).sort().join(',') === 'tags,updated_at'));
  ok('tags existants conservés', ecritures.every(e => e.corps.tags.includes('pilotage:a_tester')) && ecritures.filter(e => e.corps.tags.includes('existant')).length >= 4 && ecritures.find(e => /r2/.test(e.url)).corps.tags.includes('testee'));
  await p.waitForTimeout(800);
  await p.getByRole('button', { name: /Tout sélectionner/ }).tap(); await p.getByTestId('pilotage-action').selectOption('pilotage:a_tester');
  await p.getByTestId('pilotage-retirer').tap(); await p.waitForTimeout(1500);
  ok('retrait réversible : tags d\'origine rétablis', RECETTES.every(x => !x.tags.includes('pilotage:a_tester')) && RECETTES.find(x => x.id === 'r2').tags.join() === 'testee' && RECETTES.filter(x => x.id !== 'r2').every(x => x.tags.join() === 'existant'));
  // Export CSV
  const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 10000 }), p.getByTestId('pilotage-export').tap()]);
  const chemin = await dl.path(); const csv = require('fs').readFileSync(chemin, 'utf8');
  ok('export CSV (en-tête + 5 lignes)', /Recette;Univers/.test(csv) && csv.trim().split('\n').length === 6);
  // Panne : jamais « 0 »
  panne = true; await p.getByRole('button', { name: 'Actualiser' }).tap(); await p.waitForSelector('[data-testid=pilotage-erreur]', { timeout: 15000 });
  ok('panne réseau : message + dernières données conservées (5 lignes, pas 0)', (await p.getByTestId('pilotage-ligne').count()) === 5);
  const larg = await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
  ok('aucun débordement horizontal sur iPhone 13', larg);
  ok('aucune erreur JavaScript', err.length === 0);
  await b.close(); console.log(R.join('\n')); const echecs = R.filter(x => /ÉCHEC/.test(x)).length; console.log(`${n - echecs}/${n}`); if (echecs) { console.log(err.join('\n')); process.exit(1); }
})().catch(e => { console.error(e); process.exit(1); });
