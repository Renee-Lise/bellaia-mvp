// Bibliothèque culinaire — import global (un fichier, un aperçu, une confirmation), rattachement sans écrasement,
// variante → idée, adaptations, univers et boissons, assistant de fiche technique, filtres de la bibliothèque.
// iPhone 13 / Pixel 7 SIMULÉS, réseau simulé (page.route), données INVENTÉES.
// Usage : node tests/iphone/t_import_global.js <dossier> [iphone|pixel]   (mockapp.js + next start -p 3160 lancés)
const { chromium, devices } = require('playwright');
const UID = '00000000-0000-0000-0000-0000000000f0';
const jwt = sub => { const b = o => Buffer.from(JSON.stringify(o)).toString('base64url'); return `${b({ alg: 'HS256' })}.${b({ role: 'authenticated', sub, exp: Math.floor(Date.now() / 1000) + 7200 })}.x`; };
const mk = (ref, titre, ings, x = {}) => ({ ref_import: ref, titre, rendement: 4, composants: [{ nom: 'Base', ingredients: ings.map(n => typeof n === 'string' ? { nom: n, quantite: 1, unite: 'g' } : n) }], ...x });
const PAQUET = { format: 'bellaia_import_global', version: 1, lots: [{ lot: 'TG', recettes: [
  mk('G-1', 'Sauce test maison', [{ nom: "Jaune d'œuf", quantite: 1, unite: 'pièce' }, { nom: 'Huile', quantite: 20, unite: 'cL' }]),
  mk('G-2', 'Caramel test classique', ['Sucre', 'Crème', 'Beurre salé']), mk('G-3', 'Caramel test vanille', ['Crème', 'Sucre', 'Beurre salé']),
  mk('G-4', 'Mocktail test fraise', ['Fraise', 'Citron'], { categorie: 'Boissons > Cocktails sans alcool', pole_suggere: 'Bella’Food' }),
  mk('G-5', 'Smoothie test mangue', ['Mangue'], { categorie: 'Boissons > Smoothies et milkshakes' }),
  mk('G-6', 'Riz au chorizo test', ['Riz', 'Chorizo']), mk('G-7', 'Salade test aux crevettes', ['Crevettes', 'Avocat'], { categorie: 'Cuisine > Salades' }) ] }],
  inspirations: [{ lot: 'TI', idees: [{ ref_idee: 'I-1', titre: 'Briochette test chocolat', categorie: 'Viennoiserie' }] },
    { lot: 'TV', type: 'veille_tarifaire', observations: [{ ref_veille: 'V-1', titre: 'Briochette tierce', prix_observe_eur: 1.5 }, { ref_veille: 'V-2', titre: 'Briochette tierce 2', prix_observe_eur: 2.5 }] }] };
(async () => {
  const out = process.argv[2] || '.'; const appareil = process.argv[3] === 'pixel' ? devices['Pixel 7'] : devices['iPhone 13'];
  const R = []; const ok = (n, v) => R.push(`${n} : ${v ? 'OK' : 'ÉCHEC'}`);
  const b = await chromium.launch(); const ctx = await b.newContext({ ...appareil });
  await ctx.addInitScript(([u, t]) => { localStorage.setItem('bellaia_user', JSON.stringify(u)); localStorage.setItem('bellaia_token', t); localStorage.setItem('bellaia_brief_vu', new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10)); localStorage.setItem('bellaia_expiry', String(Math.floor(Date.now() / 1000) + 7200)); }, [{ id: UID, role: 'fondatrice' }, jwt(UID)]);
  const base = [{ id: 'r-1', nom: 'Sauce test maison', categorie: 'sauce', statut: 'brouillon', tags: ['pole:bellafood'], notes: 'Note fondatrice.', nb_parts: 4, difficulte: 2, ingredients: [{ nom: "Jaune d'œuf" }] },
    { id: 'r-2', nom: 'Brioche test validée', categorie: 'viennoiserie', statut: 'validee', tags: ['pole:vildor'], nb_parts: 8, difficulte: 3, prix_conseille: 3, prix_revient: 0.8, ingredients: [] }];
  const posts = [], patchs = [], autres = [];
  await ctx.route(/\/rest\/v1\/food_recettes/, async r => {
    const m = r.request().method();
    if (m === 'GET') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(base) });
    if (m === 'POST') { const d = JSON.parse(r.request().postData()); posts.push(d); const row = { id: `n-${posts.length}`, ...d }; base.push(row); return r.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify([row]) }); }
    if (m === 'PATCH') { const d = JSON.parse(r.request().postData()); const id = (r.request().url().match(/id=eq\.([^&]+)/) || [])[1]; patchs.push({ id, d }); const x = base.find(y => y.id === id); if (x) Object.assign(x, d); return r.fulfill({ status: 204, body: '' }); }
    autres.push(m); return r.fulfill({ status: 405, body: '' });
  });
  await ctx.route(/\/rest\/v1\/(catalogue_produits|produits)/, r => { if (r.request().method() !== 'GET') autres.push('catalogue ' + r.request().method()); return r.fallback(); });
  const p = await ctx.newPage(); const err = []; p.on('pageerror', e => err.push(e.message)); p.on('dialog', d => d.accept());
  const cliquer = re => p.evaluate(src => { const r = new RegExp(src); const e = [...document.querySelectorAll('button')].find(x => r.test((x.textContent || '').trim())); if (e) { e.scrollIntoView(); e.click(); return true; } return false; }, re.source);
  await p.goto('http://localhost:3160/', { waitUntil: 'networkidle', timeout: 180000 }); await p.addStyleTag({ content: 'nextjs-portal{display:none!important}' }); await p.waitForSelector('text=Centre de direction', { timeout: 90000 });
  await cliquer(/^🍲?\s*Food$/) || await cliquer(/Food/); await p.waitForTimeout(1500); await cliquer(/^📥?\s*Import$/); await p.waitForTimeout(1500);
  ok('01 Food › Import : « Import global » en tête', await p.locator('[data-testid=global-ouvrir]').count() === 1);
  await p.click('[data-testid=global-ouvrir]');
  await p.setInputFiles('[data-testid=global-input]', { name: 'Bellaia_Import_Global.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(PAQUET)) }); await p.waitForTimeout(1500);
  const res = await p.locator('[data-testid=global-resume]').innerText();
  ok('02 un seul fichier : 7 sources, 4 à créer, 1 rattachée, 1 variante, 1 refusée', /7 fiche\(s\) source/.test(res) && /À créer \(brouillon privé\) : 4/.test(res) && /Rattachées sans écrasement : 1/.test(res) && /Idées de variante : 1/.test(res) && /Refusées \(non éligibles\) : 1/.test(res));
  ok('03 adaptation proposée (1), idées 3 nouvelles, veille 2', /Adaptations originales proposées \(fiches refusées, sources intactes\) : 1/.test(res) && /Idées : 3 nouvelle/.test(res) && /Veille : 2 nouvelle/.test(res));
  ok('04 univers explicites, jamais dupliqués', /4 fiche\(s\) distincte\(s\)/.test(await p.locator('[data-testid=global-univers]').innerText()) && /jamais dupliquée/.test(await p.locator('[data-testid=global-univers]').innerText()));
  ok('05 boissons : 2 (1 cocktail sans alcool, 1 smoothie)', /Boissons à créer : 2 \(1 cocktails sans alcool, 1 smoothie/.test(await p.locator('[data-testid=global-boissons]').innerText()));
  await p.locator('[data-testid=global-resume] >> text=Rattachées sans écrasement').first().click(); await p.waitForTimeout(300);
  ok('06 comparaison affichée (la source ajoute l\'huile)', /la source ajoute Huile/.test(await p.locator('[data-testid=global-liste]').innerText()));
  await p.locator('[data-testid=global-resume] >> text=/^Refusées/').first().click(); await p.waitForTimeout(300);
  ok('07 refusée : adaptation « Riz au bœuf épicé test »', /Adaptation proposée : Riz au bœuf épicé test/.test(await p.locator('[data-testid=global-liste]').innerText()));
  await p.screenshot({ path: `${out}/global_1_apercu.png` });
  await p.click('[data-testid=global-importer]'); await p.waitForTimeout(2500);
  ok('08 une confirmation : 4 POST en brouillon privé, tags import', posts.length === 4 && posts.every(d => d.statut === 'brouillon' && (d.tags || []).some(t => /^import:G-/.test(t))));
  ok('09 crustacés : brouillon « en attente de validation fondatrice »', posts.some(d => d.nom === 'Salade test aux crevettes' && d.tags.includes('attente_validation_fondatrice')));
  ok('10 rattachement : 1 PATCH (tags + notes), note d\'origine conservée', patchs.length === 1 && patchs[0].id === 'r-1' && Object.keys(patchs[0].d).filter(k => k !== 'updated_at').sort().join() === 'notes,tags' && patchs[0].d.notes.startsWith('Note fondatrice.'));
  ok('11 aucune autre écriture (catalogue, DELETE), aucun prix', autres.length === 0 && posts.every(d => d.prix_conseille == null && d.prix_revient == null));
  const mem = await p.evaluate(() => JSON.parse(localStorage.getItem('bellaia.food.inspiration.v1') || '{}'));
  ok('12 idées (fichier + variante + adaptation) et veille en copie privée', mem.idees?.length === 3 && mem.veille?.length === 2 && mem.idees.some(i => i.ref === 'VAR-G-3') && mem.idees.some(i => i.ref === 'ADA-G-6'));
  const res2 = await p.locator('[data-testid=global-resume]').innerText();
  ok('13 second passage : 0 à créer, 5 déjà importées, 0 idée nouvelle', !/À créer/.test(res2) && /Déjà importées : 5/.test(res2) && /Idées : 0 nouvelle/.test(res2) && await p.locator('[data-testid=global-importer]').isDisabled());
  await p.screenshot({ path: `${out}/global_2_apres.png` });
  // Idées : origine, filtre, fiche technique assistée
  await p.click('[data-testid=idees-ouvrir]'); await p.waitForTimeout(500);
  await p.selectOption('[data-testid=filtre-origine]', 'adaptation'); await p.waitForTimeout(200);
  ok('14 filtre « adaptations » : 1 idée, origine affichée', await p.locator('[data-testid^="idee-"]').count() === 1 && /Adaptation de G-6/.test(await p.locator('[data-testid="origine-ADA-G-6"]').innerText()));
  await p.selectOption('[data-testid=filtre-origine]', 'toutes'); await p.click('[data-testid="developper-I-1"]'); await p.waitForTimeout(300);
  await p.fill('[data-testid=fiche-rendement]', '10');
  const l0 = p.locator('[data-testid=fiche-ligne-0]');
  await l0.locator('[aria-label="Ingrédient"]').fill('Farine de blé'); await l0.locator('[aria-label="Quantité"]').fill('500'); await l0.locator('[aria-label="Prix d\'achat en euros"]').fill('1,20');
  await p.click('[data-testid=fiche-ajouter-ligne]'); const l1 = p.locator('[data-testid=fiche-ligne-1]');
  await l1.locator('[aria-label="Ingrédient"]').fill('Œufs'); await l1.locator('[aria-label="Quantité"]').fill('2'); await l1.locator('[aria-label="Unité"]').selectOption('piece');
  await l1.locator('[aria-label="Prix d\'achat en euros"]').fill('0,30'); await l1.locator('[aria-label="Unité du prix"]').selectOption('piece');
  await p.fill('[data-testid=fiche-etapes]', 'Pétrir\nCuire'); await p.waitForTimeout(200);
  ok('15 assistant : œufs et gluten évoqués (à vérifier)', /Œufs|Oeufs/i.test(await p.locator('[data-testid=aide-allergenes]').innerText()) && /Gluten|Céréales/i.test(await p.locator('[data-testid=aide-allergenes]').innerText()));
  await p.fill('[data-testid=fiche-emballage]', '0,15'); await p.fill('[data-testid=fiche-minutes]', '60'); await p.fill('[data-testid=fiche-taux]', '15'); await p.waitForTimeout(200);
  const calc = await p.locator('[data-testid=fiche-calcul]').innerText();
  ok('16 coût de revient : matières 0,12 + emballage 0,15 + production 1,50 = 1,77 €', /matières 0,12 €/.test(calc) && /emballage 0,15 €/.test(calc) && /production 1,50 €/.test(calc) && /portion : 1,77 €/.test(calc));
  ok('17 propositions de prix par coefficient + positionnement tiers (lecture seule)', /×3 = 5,30 €/.test(await p.locator('[data-testid=aide-prix]').innerText()) && /de 1,50 € à 2,50 €/.test(await p.locator('[data-testid=aide-positionnement]').innerText()));
  await p.locator('[data-testid=aide-prix] button', { hasText: '×3 =' }).click(); await p.fill('[data-testid=fiche-portions]', '20'); await p.waitForTimeout(200);
  ok('18 prix appliqué (proposition) et liste de courses pour 20 portions', await p.inputValue('[data-testid=fiche-prix]') === '5,30' && /Farine de blé : 1000 g/.test(await p.locator('[data-testid=aide-courses]').innerText()) && /Œufs : 4 pièce/.test(await p.locator('[data-testid=aide-courses]').innerText()));
  await p.click('[data-testid=allergene-gluten]'); await p.click('[data-testid=allergene-oeufs]'); await p.click('[data-testid=fiche-allergenes-verifies]'); await p.waitForTimeout(200);
  await p.screenshot({ path: `${out}/global_3_fiche.png`, fullPage: true });
  const avant = posts.length; await p.click('[data-testid=fiche-creer]'); await p.waitForTimeout(1500);
  const fiche = posts[avant];
  ok('19 fiche créée en brouillon : emballage, production, prix proposé non validé', posts.length === avant + 1 && fiche.statut === 'brouillon' && fiche.cout_consommables === 0.15 && fiche.temps_production === 60 && fiche.prix_revient === 1.77 && fiche.tags.includes('prix_propose_non_valide'));
  // Bibliothèque : filtres
  await cliquer(/^📖?\s*Recettes$/); await p.waitForTimeout(1500);
  await p.click('[data-testid=filtres-ouvrir]'); await p.waitForTimeout(200);
  await p.selectOption('[data-testid=filtre-validation]', 'attente_fondatrice'); await p.waitForTimeout(300);
  ok('20 filtre validation « en attente fondatrice » : 1 recette (crevettes)', /1 recette\(s\) sur/.test(await p.locator('[data-testid=filtres-compte]').innerText()) && /Salade test aux crevettes/.test(await p.evaluate(() => document.body.innerText)));
  await p.click('[data-testid=filtres-effacer]'); await p.selectOption('[data-testid=filtre-univers]', 'bellaevents'); await p.waitForTimeout(300);
  const ev = await p.evaluate(() => document.body.innerText);
  ok('21 filtre univers Bella\'Events : mocktail présent, brioche absente', /Mocktail test fraise/.test(ev) && !/Brioche test validée/.test(ev));
  await p.click('[data-testid=filtres-effacer]'); await p.selectOption('[data-testid=filtre-rentabilite]', 'forte'); await p.waitForTimeout(300);
  ok('22 filtre rentabilité forte : brioche (marge 73 %)', /Brioche test validée/.test(await p.evaluate(() => document.body.innerText)) && /1 recette\(s\)/.test(await p.locator('[data-testid=filtres-compte]').innerText()));
  await p.screenshot({ path: `${out}/global_4_filtres.png` });
  ok('23 aucun débordement horizontal', await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
  ok('24 aucune erreur JavaScript', err.length === 0);
  console.log(R.join('\n')); console.log(`${R.filter(x => x.endsWith('OK')).length}/${R.length}`); await b.close();
  process.exit(R.some(x => x.endsWith('ÉCHEC')) ? 1 : 0);
})();
