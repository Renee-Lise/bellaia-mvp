// Bella'Food › Import › Idées et veille commerciale — iPhone 13 / Pixel 7 SIMULÉS, réseau simulé (page.route), données inventées.
// Vérifie : espace distinct, chargement idempotent, filtres univers/famille, veille séparée (devise non convertie, non éligibles),
// fiche technique depuis une idée (calculs, manques bloquants, création brouillon avec prix « proposition »), aucun doublon,
// blocage si les recettes ne peuvent pas être lues, aucune autre écriture.
// Usage : node tests/iphone/t_idees_veille.js <dossier> [iphone|pixel]   (mockapp.js + next start -p 3160 lancés)
const { chromium, devices } = require('playwright');
const UID = '00000000-0000-0000-0000-0000000000f0';
const jwt = sub => { const b = o => Buffer.from(JSON.stringify(o)).toString('base64url'); return `${b({ alg: 'HS256' })}.${b({ role: 'authenticated', sub, exp: Math.floor(Date.now() / 1000) + 7200 })}.x`; };
const IDEES = { lot: 'TI', idees: [
  { ref_idee: 'TI-001', titre: 'Briochette — Test vanille', pole_suggere: 'Vil’Dor Pâtisse', categorie: 'Boulangerie > Briochettes', composants_cites_dans_intitule: ['Farine'], sources: [{ source: 'S1', numero_source: 1 }] },
  { ref_idee: 'TI-002', titre: 'Salade de fruits — Test mangue', pole_suggere: 'Bella’Food', categorie: 'Desserts > Salades de fruits' },
  { ref_idee: 'TI-003', titre: 'Génoise roulable — Test', pole_suggere: 'Vil’Dor Pâtisse', categorie: 'Pâtisserie > Bases de biscuits roulés' },
] };
const VEILLE = { lot: 'TW', type: 'veille_menu_historique_privee', date_menu: '2021-12-25', source: { titre: 'Brunch test' },
  observations: [{ ref_veille: 'TW-001', categorie: 'Entrées froides', titre: 'Foie gras test', prix_observe_eur: null }, { ref_veille: 'TW-002', categorie: 'Garnitures', titre: 'Taboulé test', prix_observe_eur: null }],
  observation_prix: [{ ref_veille: 'TW-T1', titre: 'Forfait test', prix_source: 6590, unite_monetaire_source: 'frs', devise_iso: null, prix_observe_eur: null }] };
(async () => {
  const out = process.argv[2] || '.'; const appareil = process.argv[3] === 'pixel' ? devices['Pixel 7'] : devices['iPhone 13'];
  const R = []; const ok = (n, v) => R.push(`${n} : ${v ? 'OK' : 'ÉCHEC'}`);
  const b = await chromium.launch(); const ctx = await b.newContext({ ...appareil });
  await ctx.addInitScript(([u, t]) => { localStorage.setItem('bellaia_user', JSON.stringify(u)); localStorage.setItem('bellaia_token', t); localStorage.setItem('bellaia_brief_vu', new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10)); localStorage.setItem('bellaia_expiry', String(Math.floor(Date.now() / 1000) + 7200)); }, [{ id: UID, role: 'fondatrice' }, jwt(UID)]);
  const base = []; const posts = []; let panne = false; const autres = [];
  await ctx.route(/\/rest\/v1\/food_recettes/, async r => {
    const m = r.request().method();
    if (m === 'GET') return panne ? r.fulfill({ status: 503, body: 'indisponible' }) : r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(base) });
    if (m === 'POST') { const d = JSON.parse(r.request().postData()); posts.push(d); base.push({ id: `n-${posts.length}`, ...d }); return r.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify([{ id: `n-${posts.length}`, ...d }]) }); }
    autres.push(m); return r.fulfill({ status: 405, body: '' });
  });
  await ctx.route(/\/rest\/v1\/(catalogue_produits|produits|food_tarifs|food_offre)/, r => { if (r.request().method() !== 'GET') autres.push('tarifs/catalogue ' + r.request().method()); return r.fallback(); });
  await ctx.route(/\/rest\/v1\/food_(idees|veille)/, r => r.fulfill({ status: 404, contentType: 'application/json', body: '{"code":"PGRST205"}' })); // espace serveur simulé absent
  const p = await ctx.newPage(); const err = []; p.on('pageerror', e => err.push(e.message)); p.on('dialog', d => d.accept());
  const texte = () => p.evaluate(() => document.body.innerText);
  const cliquer = re => p.evaluate(src => { const r = new RegExp(src); const e = [...document.querySelectorAll('button')].find(x => r.test((x.textContent || '').trim())); if (e) { e.scrollIntoView(); e.click(); return true; } return false; }, re.source);
  await p.goto('http://localhost:3160/', { waitUntil: 'networkidle', timeout: 180000 }); await p.addStyleTag({ content: 'nextjs-portal{display:none!important}' }); await p.waitForSelector('text=Centre de direction', { timeout: 90000 });
  await cliquer(/^🍲?\s*Food$/) || await cliquer(/Food/); await p.waitForTimeout(1500); await cliquer(/^📥?\s*Import$/); await p.waitForTimeout(1500);
  ok('01 Food › Import : espace « Idées et veille » distinct des lots', await p.locator('[data-testid=idees-ouvrir]').count() === 1 && await p.locator('[data-testid=lots-ouvrir]').count() === 1);
  await p.click('[data-testid=idees-ouvrir]');
  const fichiers = [{ name: 'idees_ti.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(IDEES)) }, { name: 'veille_tw.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(VEILLE)) }];
  await p.setInputFiles('[data-testid=idees-input]', fichiers); await p.waitForTimeout(800);
  ok('02 chargement : 3 idées, 3 observations', /Idées \(3\)/.test(await texte()) && /Veille \(3\)/.test(await texte()));
  ok('02b espace serveur indisponible (simulé) : copie de l\'appareil gardée et signalée, jamais « 0 »', /Copie de cet appareil seulement/.test(await p.locator('[data-testid=idees-synchro]').innerText()) && /Idées \(3\)/.test(await texte()));
  await p.setInputFiles('[data-testid=idees-input]', fichiers); await p.waitForTimeout(800);
  ok('03 second chargement sans doublon', /0 idée\(s\) ajoutée\(s\), 3 déjà présente/.test(await p.locator('[data-testid=idees-message]').innerText()) && /Idées \(3\)/.test(await texte()));
  await p.selectOption('[data-testid=filtre-pole]', 'vildor'); await p.waitForTimeout(200);
  ok('04 filtre Vil\'Dor Pâtisse : briochette + génoise', await p.locator('[data-testid^=idee-]').count() === 2);
  await p.selectOption('[data-testid=filtre-pole]', 'tous'); await p.selectOption('[data-testid=filtre-famille]', 'salade_fruits'); await p.waitForTimeout(200);
  ok('05 filtre famille Salades de fruits', await p.locator('[data-testid^=idee-]').count() === 1);
  await p.selectOption('[data-testid=filtre-famille]', 'toutes');
  await p.screenshot({ path: `${out}/idees_1_liste.png` });
  await p.click('[data-testid=onglet-veille]'); await p.waitForTimeout(200);
  const v = await p.locator('[data-testid=liste-veille]').innerText();
  ok('06 veille séparée : mention « jamais un tarif Bella\'Studio »', /jamais un tarif Bella'Studio/.test(v));
  ok('07 forfait en « frs » non converti, non comparable', /6590 frs \(devise non vérifiée, non comparable\)/.test(v) && /aucune conversion/.test(v));
  ok('08 foie gras non éligible', /non éligible/.test(await p.locator('[data-testid="veille-TW-001"]').innerText()));
  await p.screenshot({ path: `${out}/idees_2_veille.png` });
  await p.click('[data-testid=onglet-idees]'); await p.click('[data-testid="developper-TI-001"]'); await p.waitForTimeout(300);
  ok('09 fiche technique : création bloquée tant que la fiche est incomplète', await p.locator('[data-testid=fiche-creer]').isDisabled() && /Rendement/.test(await p.locator('[data-testid=fiche-manques]').innerText()));
  await p.fill('[data-testid=fiche-nom]', 'Briochette vanille test'); await p.fill('[data-testid=fiche-rendement]', '10');
  const l0 = p.locator('[data-testid=fiche-ligne-0]');
  await l0.locator('input[aria-label=Quantité]').fill('500'); await l0.locator('input[aria-label="Prix d\'achat en euros"]').fill('1,20');
  await p.click('[data-testid=fiche-ajouter-ligne]'); const l1 = p.locator('[data-testid=fiche-ligne-1]');
  await l1.locator('input[aria-label=Ingrédient]').fill('Œufs'); await l1.locator('input[aria-label=Quantité]').fill('4'); await l1.locator('select[aria-label=Unité]').selectOption('piece');
  await l1.locator('input[aria-label="Prix d\'achat en euros"]').fill('0,30'); await l1.locator('select[aria-label="Unité du prix"]').selectOption('piece');
  await p.fill('[data-testid=fiche-etapes]', 'Pétrir\nCuire'); await p.check('[data-testid=allergene-gluten]'); await p.check('[data-testid=allergene-oeufs]');
  await p.fill('[data-testid=fiche-prix]', '2,50'); await p.waitForTimeout(200);
  const calc = await p.locator('[data-testid=fiche-calcul]').innerText();
  ok('10 coût total 1,80 €, coût par portion 0,18 €, marge 2,32 € (92,8 %)', /1,80 €/.test(calc) && /0,18 €/.test(calc) && /2,32 €/.test(calc) && /92,8 %/.test(calc));
  ok('11 allergènes non cochés « vérifiés » : création toujours bloquée', await p.locator('[data-testid=fiche-creer]').isDisabled());
  await p.check('[data-testid=fiche-allergenes-verifies]'); await p.waitForTimeout(200);
  ok('12 fiche complète : création possible', !(await p.locator('[data-testid=fiche-creer]').isDisabled()));
  await p.screenshot({ path: `${out}/idees_3_fiche.png`, fullPage: true });
  panne = true; await p.click('[data-testid=fiche-creer]'); await p.waitForTimeout(800);
  ok('13 recettes illisibles : création bloquée, aucun POST', posts.length === 0 && /création bloquée/.test(await p.locator('[data-testid=fiche-message]').innerText()));
  panne = false; await p.click('[data-testid=fiche-creer]'); await p.waitForTimeout(1200);
  const d = posts[0] || {};
  ok('14 1 POST food_recettes : brouillon, tags idée + à valider + prix proposé', posts.length === 1 && d.statut === 'brouillon' && ['idee:TI-001', 'fiche_technique', 'a_valider', 'prix_propose_non_valide', 'pole:vildor'].every(t => (d.tags || []).includes(t)));
  ok('15 grammages, rendement, coûts et allergènes transmis', d.nb_parts === 10 && d.prix_conseille === 2.5 && d.prix_revient === 0.18 && (d.ingredients || []).length === 2 && (d.allergenes || []).length === 2);
  ok('16 retour à la liste : idée marquée « fiche créée »', /fiche créée/.test(await p.locator('[data-testid="idee-TI-001"]').innerText()) && /Aucun tarif ni catalogue modifié/.test(await texte()));
  ok('17 aucune autre écriture (tarifs, catalogue, PATCH, DELETE)', autres.length === 0);
  ok('18 aucun débordement horizontal', await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
  ok('19 aucune erreur JavaScript', err.length === 0);
  console.log(R.join('\n')); console.log(`${R.filter(x => x.endsWith('OK')).length}/${R.length}`); await b.close();
  process.exit(R.some(x => x.endsWith('ÉCHEC')) ? 1 : 0);
})();
