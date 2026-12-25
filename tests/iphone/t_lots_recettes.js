// Bella'Food › Import › Lots de recettes structurés — iPhone 13 / Pixel 7 SIMULÉS, réseau simulé (page.route), données inventées.
// Vérifie : aperçu, refus des produits exclus, « à vérifier », doublon à arbitrer, import en brouillon privé (POST food_recettes
// avec statut brouillon + tag import), second passage sans doublon, blocage si lecture impossible, texte dicté, CSV, échelle.
// Usage : node tests/iphone/t_lots_recettes.js <dossier> [iphone|pixel]   (mockapp.js + next start -p 3160 lancés)
const { chromium, devices } = require('playwright');
const UID = '00000000-0000-0000-0000-0000000000f0';
const jwt = sub => { const b = o => Buffer.from(JSON.stringify(o)).toString('base64url'); return `${b({ alg: 'HS256' })}.${b({ role: 'authenticated', sub, exp: Math.floor(Date.now() / 1000) + 7200 })}.x`; };
const LOT = { lot: 'T9', recettes: [
  { ref_import: 'T9-001', titre: 'Flan coco test', rendement: 6, composants: [{ nom: 'Appareil', ingredients: [{ nom: 'Lait de coco', quantite: 40, unite: 'cL' }, { nom: 'Œufs', quantite: 4, unite: 'pièce' }, { nom: 'Extrait de vanille', quantite: 1, unite: 'c. à café' }] }] },
  { ref_import: 'T9-002', titre: 'Cake au rhum test', rendement: 8, composants: [{ nom: 'Pâte', ingredients: [{ nom: 'Rhum ambré', quantite: 3, unite: 'cL' }] }] },
  { ref_import: 'T9-003', titre: 'Tarte existante', rendement: 8, composants: [{ nom: 'Pâte', ingredients: [{ nom: 'Farine', quantite: 250, unite: 'g' }] }] },
  { ref_import: 'T9-004', titre: 'Sauce test', rendement: null, composants: [{ nom: 'Sauce', ingredients: [{ nom: 'Huile', quantite: null, unite: null }] }] },
] };
(async () => {
  const out = process.argv[2] || '.'; const appareil = process.argv[3] === 'pixel' ? devices['Pixel 7'] : devices['iPhone 13'];
  const R = []; const ok = (n, v) => R.push(`${n} : ${v ? 'OK' : 'ÉCHEC'}`);
  const b = await chromium.launch(); const ctx = await b.newContext({ ...appareil });
  await ctx.addInitScript(([u, t]) => { localStorage.setItem('bellaia_user', JSON.stringify(u)); localStorage.setItem('bellaia_token', t); localStorage.setItem('bellaia_brief_vu', new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10)); localStorage.setItem('bellaia_expiry', String(Math.floor(Date.now() / 1000) + 7200)); }, [{ id: UID, role: 'fondatrice' }, jwt(UID)]);
  const base = [{ id: 'r-1', nom: 'Tarte existante', statut: 'validee', tags: [], notes: 'Note fondatrice.', ingredients: [{ nom: 'Farine', quantite: 250, unite: 'g' }] }];
  const posts = []; const patchs = []; let panne = false; const autres = [];
  await ctx.route(/\/rest\/v1\/food_recettes/, async r => {
    const m = r.request().method();
    if (m === 'GET') return panne ? r.fulfill({ status: 503, body: 'indisponible' }) : r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(base) });
    if (m === 'POST') { const d = JSON.parse(r.request().postData()); posts.push(d); base.push({ id: `n-${posts.length}`, ...d }); return r.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify([{ id: `n-${posts.length}`, ...d }]) }); }
    if (m === 'PATCH') { const d = JSON.parse(r.request().postData()); const id = (r.request().url().match(/id=eq\.([^&]+)/) || [])[1]; patchs.push({ id, d }); const x = base.find(y => y.id === id); if (x) Object.assign(x, d); return r.fulfill({ status: 204, body: '' }); }
    autres.push(m); return r.fulfill({ status: 405, body: '' });
  });
  await ctx.route(/\/rest\/v1\/(catalogue_produits|produits)/, r => { if (r.request().method() !== 'GET') autres.push('catalogue ' + r.request().method()); return r.fallback(); });
  const p = await ctx.newPage(); const err = []; p.on('pageerror', e => err.push(e.message)); p.on('dialog', d => d.accept());
  const texte = () => p.evaluate(() => document.body.innerText);
  const cliquer = re => p.evaluate(src => { const r = new RegExp(src); const e = [...document.querySelectorAll('button')].find(x => r.test((x.textContent || '').trim())); if (e) { e.scrollIntoView(); e.click(); return true; } return false; }, re.source);
  await p.goto('http://localhost:3160/', { waitUntil: 'networkidle', timeout: 180000 }); await p.addStyleTag({ content: 'nextjs-portal{display:none!important}' }); await p.waitForSelector('text=Centre de direction', { timeout: 90000 });
  await cliquer(/^🍲?\s*Food$/) || await cliquer(/Food/); await p.waitForTimeout(1500); await cliquer(/^📥?\s*Import$/); await p.waitForTimeout(1500);
  ok('01 Food › Import : bouton « Lots de recettes structurés »', await p.locator('[data-testid=lots-ouvrir]').count() === 1);
  await p.click('[data-testid=lots-ouvrir]');
  await p.setInputFiles('[data-testid=lots-json-input]', { name: 'lot_t9.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(LOT)) }); await p.waitForTimeout(1200);
  const res = await p.locator('[data-testid=lots-resume]').innerText();
  ok('02 aperçu : 2 à créer, 1 refusée, 1 rattachée sans écrasement', /À créer \(brouillon\) : 2/.test(res) && /Refusée \(non éligible\) : 1/.test(res) && /Rattachée sans écrasement : 1/.test(res));
  ok('03 rhum refusé (produit exclu)', /Produit exclu : Rhum/i.test(await p.locator('[data-testid="lot-T9-002"]').innerText()));
  ok('04 vanille signalée « à vérifier »', /Vanille : choisir une version sans alcool/.test(await p.locator('[data-testid="lot-T9-001"]').innerText()));
  ok('05 fiche validée existante : rattachement sans écrasement proposé', /Même fiche que « Tarte existante » : rattachement sans écrasement/.test(await p.locator('[data-testid="lot-T9-003"]').innerText()));
  await p.screenshot({ path: `${out}/lots_1_apercu.png` });
  await p.locator('[data-testid="lot-T9-001"] >> text=Flan coco test').click(); await p.fill('[data-testid=lot-portions]', '12'); await p.waitForTimeout(300);
  ok('06 mise à l\'échelle 6 → 12 portions (40 cl → 80 cl)', /80 cl — Lait de coco/.test(await p.locator('[data-testid=lot-detail]').innerText()));
  await p.locator('[data-testid="lot-T9-004"] >> text=Sauce test').click(); await p.locator('[data-testid=lot-portions]').last().fill('4'); await p.waitForTimeout(300);
  ok('07 rendement inconnu : échelle refusée, quantité « ? (inconnue) »', /Rendement inconnu/.test(await texte()) && /\? \(inconnue\)/.test(await texte()));
  await p.click('[data-testid=lots-importer]'); await p.waitForTimeout(1500);
  ok('08 import : 2 POST food_recettes, statut brouillon, tag import', posts.length === 2 && posts.every(d => d.statut === 'brouillon' && (d.tags || []).some(t => /^import:T9-00[14]$/.test(t))));
  ok('09 aucun prix, aucune conservation transmis', posts.every(d => d.prix_conseille == null && d.prix_revient == null && d.conservation == null));
  ok('10 rattachement : 1 PATCH avec seulement tags et notes, note d\'origine conservée ; aucune autre écriture', autres.length === 0 && patchs.length === 1 && patchs[0].id === 'r-1' && Object.keys(patchs[0].d).filter(k => k !== 'updated_at').sort().join() === 'notes,tags' && patchs[0].d.notes.startsWith('Note fondatrice.') && patchs[0].d.tags.includes('import:T9-003'));
  ok('11 second passage automatique : 0 à créer, 3 déjà importées', /À créer \(brouillon\) : 0/.test(await p.locator('[data-testid=lots-resume]').innerText()) && /Déjà importée : 3/.test(await p.locator('[data-testid=lots-resume]').innerText()));
  await p.screenshot({ path: `${out}/lots_2_apres_import.png` });
  await p.fill('[data-testid=lots-dicte]', 'Galettes dictées\nPour 4 parts\n200 g de farine\n2 œufs\nÉtapes\nMélanger'); await p.click('[data-testid=lots-dicte-analyser]'); await p.waitForTimeout(1200);
  ok('12 texte dicté analysé : nouvelle fiche à créer', /À créer \(brouillon\) : 1/.test(await p.locator('[data-testid=lots-resume]').innerText()) && /Galettes dictées/.test(await texte()));
  await p.setInputFiles('[data-testid=lots-csv-input]', { name: 'tableau.csv', mimeType: 'text/csv', buffer: Buffer.from('titre;composant;ingredient;quantite;unite\nPain test;Pâte;Farine;500;g\n') }); await p.waitForTimeout(1200);
  ok('13 tableau CSV analysé', /Pain test/.test(await texte()));
  panne = true; await p.setInputFiles('[data-testid=lots-json-input]', { name: 'lot_t9.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(LOT)) }); await p.waitForTimeout(1200);
  ok('14 lecture impossible : import bloqué, jamais « 0 recette »', /import bloqué/.test(await texte()) && await p.locator('[data-testid=lots-importer]').isDisabled());
  await p.setInputFiles('[data-testid=lots-json-input]', { name: 'faux.json', mimeType: 'application/json', buffer: Buffer.from('{"x":1}') }); await p.waitForTimeout(600);
  ok('15 fichier non reconnu refusé', /Fichier refusé/.test(await texte()));
  const largeur = await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
  ok('16 aucun débordement horizontal', largeur);
  ok('17 aucune erreur JavaScript', err.length === 0);
  await p.screenshot({ path: `${out}/lots_3_controles.png` });
  console.log(R.join('\n')); console.log(`${R.filter(x => x.endsWith('OK')).length}/${R.length}`); await b.close();
  process.exit(R.some(x => x.endsWith('ÉCHEC')) ? 1 : 0);
})();
