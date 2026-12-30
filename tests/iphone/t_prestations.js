// Bella'Food › Prestations — iPhone 13 / Pixel 7 SIMULÉS, réseau simulé (page.route), données inventées.
// Vérifie : création d'un buffet multi-univers référençant des fiches (sans copie), quantités, rentabilité partielle puis complète,
// courses consolidées, planning, carte BROUILLON, devis brouillon lié (aucun envoi), relecture, panne serveur sans « 0 », aucune
// écriture hors food_menus / food_devis.
// Usage : node tests/iphone/t_prestations.js <dossier> [iphone|pixel]   (mockapp.js + next start -p 3160 lancés)
const { chromium, devices } = require('playwright');
const UID = '00000000-0000-0000-0000-0000000000f0';
const jwt = sub => { const b = o => Buffer.from(JSON.stringify(o)).toString('base64url'); return `${b({ alg: 'HS256' })}.${b({ role: 'authenticated', sub, exp: Math.floor(Date.now() / 1000) + 7200 })}.x`; };
const RECETTES = [
  { id: 'r1', nom: 'Colombo test', categorie: 'poulet', nb_parts: 10, temps_prepa: 30, temps_cuisson: 60, difficulte: 2, statut: 'brouillon', cout_matiere: 20, conservation: '48 h au froid', allergenes: ['celeri'],
    ingredients: [{ id: 'a', nom: 'Poulet', quantite: 2, unite: 'kg' }, { id: 'b', nom: 'Oignon', quantite: 3, unite: 'piece' }], etapes: [] },
  { id: 'r2', nom: 'Riz test', categorie: 'riz', nb_parts: 8, temps_prepa: 5, temps_cuisson: 20, difficulte: 1, statut: 'brouillon', cout_matiere: 4,
    ingredients: [{ id: 'd', nom: 'Riz', quantite: 800, unite: 'g' }, { id: 'e', nom: 'oignon', quantite: 1, unite: 'unite' }], etapes: [] },
];
(async () => {
  const out = process.argv[2] || '.'; const appareil = process.argv[3] === 'pixel' ? devices['Pixel 7'] : devices['iPhone 13'];
  const R = []; const ok = (n, v) => R.push(`${n} : ${v ? 'OK' : 'ÉCHEC'}`);
  const b = await chromium.launch(); const ctx = await b.newContext({ ...appareil });
  await ctx.addInitScript(([u, t]) => { localStorage.setItem('bellaia_user', JSON.stringify(u)); localStorage.setItem('bellaia_token', t); localStorage.setItem('bellaia_brief_vu', new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10)); localStorage.setItem('bellaia_expiry', String(Math.floor(Date.now() / 1000) + 7200)); }, [{ id: UID, role: 'fondatrice' }, jwt(UID)]);
  const menus = []; const devis = []; const ecritures = []; let panne = false;
  await ctx.route(/\/rest\/v1\/food_recettes/, r => { if (r.request().method() !== 'GET') { ecritures.push('recettes ' + r.request().method()); return r.fulfill({ status: 405, body: '' }); } return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(RECETTES) }); });
  await ctx.route(/\/rest\/v1\/food_menus/, async r => {
    const m = r.request().method(); const url = r.request().url();
    if (m === 'GET') return panne ? r.fulfill({ status: 503, body: 'indisponible' }) : r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(menus) });
    const d = JSON.parse(r.request().postData() || '{}');
    if (m === 'POST') { const row = { id: `m-${menus.length + 1}`, created_at: new Date().toISOString(), ...d }; menus.push(row); ecritures.push('menus POST'); return r.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify([row]) }); }
    if (m === 'PATCH') { const id = (url.match(/id=eq\.([^&]+)/) || [])[1]; const row = menus.find(x => x.id === id); if (row) Object.assign(row, d); ecritures.push('menus PATCH'); return r.fulfill({ status: 204, body: '' }); }
    ecritures.push('menus ' + m); return r.fulfill({ status: 405, body: '' });
  });
  await ctx.route(/\/rest\/v1\/stock_global/, r => { if (r.request().method() !== 'GET') { ecritures.push('interdit stock ' + r.request().method()); return r.fulfill({ status: 405, body: '' }); } return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([{ id: 'pp', reference: 'PARAM-RENTA', notes: 'P\n⟦données⟧' + JSON.stringify({ margeCiblePct: 60, margesCibles: { univers: {}, categorie: {}, produit: {}, famille: { buffets: 60, menus: 55, coffrets: 60 } } }) }]) }); });
  await ctx.route(/\/rest\/v1\/food_devis/, async r => {
    const m = r.request().method();
    if (m === 'GET') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(devis) });
    if (m === 'POST') { const d = JSON.parse(r.request().postData()); const row = { id: `d-${devis.length + 1}`, ...d }; devis.push(row); ecritures.push('devis POST'); return r.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify([row]) }); }
    ecritures.push('devis ' + m); return r.fulfill({ status: 405, body: '' });
  });
  await ctx.route(/\/rest\/v1\/(catalogue_produits|produits|food_tarifs|food_offre|factures|commandes|food_commandes|paiements)/, r => { if (r.request().method() !== 'GET') ecritures.push('interdit ' + r.request().url()); return r.fallback(); });
  const p = await ctx.newPage(); const err = []; p.on('pageerror', e => err.push(e.message)); p.on('dialog', d => d.accept());
  const pops = []; ctx.on('page', np => pops.push(np));
  const texte = () => p.evaluate(() => document.body.innerText);
  const cliquer = re => p.evaluate(src => { const r = new RegExp(src); const e = [...document.querySelectorAll('button')].find(x => r.test((x.textContent || '').trim())); if (e) { e.scrollIntoView(); e.click(); return true; } return false; }, re.source);
  await p.goto('http://localhost:3160/', { waitUntil: 'networkidle', timeout: 180000 }); await p.addStyleTag({ content: 'nextjs-portal{display:none!important}' }); await p.waitForSelector('text=Centre de direction', { timeout: 90000 });
  await cliquer(/^🍲?\s*Food$/) || await cliquer(/Food/); await p.waitForTimeout(1500); await cliquer(/^🎁\s*Prestations$/); await p.waitForTimeout(1500);
  ok('01 Food › Prestations : écran ouvert, aucune prestation', await p.locator('[data-testid=prestations]').count() === 1 && /Aucune prestation/.test(await texte()));
  await p.click('[data-testid=nouveau-buffet]'); await p.waitForTimeout(300);
  await p.click('[data-testid=presta-enregistrer]'); await p.waitForTimeout(300);
  ok('02 enregistrement refusé tant que nom/univers/convives/fiches manquent', /À compléter avant d'enregistrer/.test(await p.locator('[data-testid=presta-message]').innerText()) && menus.length === 0);
  await p.fill('[data-testid=presta-nom]', 'Buffet test'); await p.check('[data-testid=univers-bellaevents]'); await p.check('[data-testid=univers-vildor]');
  await p.fill('[data-testid=presta-convives]', '40'); await p.fill('input[type=date]', '2027-01-16');
  for (const n of ['Colom', 'Riz t']) { await p.fill('[data-testid=presta-recherche]', n); await p.waitForTimeout(200); await p.locator('[data-testid=presta-ajout]').first().click(); }
  const q = p.locator('[data-testid=presta-qte]'); await q.nth(0).fill('1'); await q.nth(1).fill('1');
  await p.locator('select[aria-label=Rubrique]').nth(1).selectOption('accompagnement');
  await p.screenshot({ path: `${out}/presta_1_composition.png` });
  await p.click('[data-testid=onglet-quantites]'); const qt = await p.locator('[data-testid=presta-quantites]').innerText();
  ok('03 quantités : 40 portions, 4 et 5 fournées', /Colombo test : 40 portion/.test(qt) && /4 fournée/.test(qt) && /5 fournée/.test(qt));
  await p.click('[data-testid=onglet-rentabilite]');
  ok('04 rentabilité partielle signalée (emballage, personnel)', /partiel/.test(await p.locator('[data-testid=presta-cout]').innerText()) && /Manque/.test(await p.locator('[data-testid=presta-rentabilite]').innerText()));
  const champ = l => p.locator(`label:has-text("${l}") input`);
  await champ('Emballage').fill('0,50'); await champ('Temps de travail').fill('240'); await champ('Taux horaire').fill('15'); await champ('Transport').fill('20'); await p.fill('[data-testid=presta-prix]', '500');
  await p.waitForTimeout(200); const rt = await p.locator('[data-testid=presta-rentabilite]').innerText();
  ok('05 coût complet 200 € (matière 100 + emballage 20 + personnel 60 + transport 20) et marge 300 €', /Coût total : 200,00/.test(rt.replace(/\u202f|\u00a0/g, ' ')) && /marge 300,00/.test(rt.replace(/\u202f|\u00a0/g, ' ')) && !/partiel/.test(await p.locator('[data-testid=presta-cout]').innerText()));
  { const tc = await p.locator('[data-testid=presta-cible]').innerText(); const ta = await p.locator('[data-testid=presta-alerte]').innerText();
    ok('05b cible de la famille lue (lecture seule) et alerte distincte affichée', /% du prix \(proposition « (Buffets et réceptions|Menus complets|Coffrets gourmands) »\)/.test(tc) && /^(Marge cible atteinte|Marge insuffisante|Vente à perte|Données manquantes) :/.test(ta)); }
  await p.screenshot({ path: `${out}/presta_2_rentabilite.png` });
  await p.click('[data-testid=onglet-courses]'); const co = await p.locator('[data-testid=liste-courses]').innerText();
  ok('06 courses : poulet 8 kg, riz 4 kg, oignons regroupés (17)', /Poulet[\s\S]*8 kg/.test(co) && /Riz[\s\S]*4 kg/.test(co) && /17 pièce/.test(co));
  await p.click('[data-testid=onglet-planning]'); const pl = await p.locator('[data-testid=presta-planning]').innerText();
  ok('07 planning daté : colombo J-1 (2027-01-15), riz jour J à valider', /J-1 \(2027-01-15\) · Produire Colombo/.test(pl) && /conservation non renseignée/.test(pl));
  await p.click('[data-testid=presta-enregistrer]'); await p.waitForTimeout(500);
  const m0 = menus[0] || {};
  ok('08 enregistré dans food_menus : références seulement, brouillon, univers conservés', menus.length === 1 && m0.statut === 'brouillon' && m0.lignes.every(l => !l.ingredients && l.recetteId) && /bellaevents/.test(m0.notes) && /vildor/.test(m0.notes));
  await p.click('[data-testid=onglet-supports]'); await p.click('[data-testid=carte-bellaevents]'); await p.waitForTimeout(1200);
  const pop = pops[pops.length - 1]; const htmlCarte = pop ? await pop.content() : '';
  ok('09 carte imprimable marquée BROUILLON, allergènes repris', /BROUILLON/.test(htmlCarte) && /céleri/.test(htmlCarte) && /Bella'Events|Bella&#39;Events/.test(htmlCarte));
  if (pop) await pop.close();
  await p.click('[data-testid=onglet-devis]'); await p.click('[data-testid=presta-creer-devis]'); await p.waitForTimeout(800);
  const d0 = devis[0] || {};
  ok('10 devis créé en brouillon, client vide, prix proposé 12,50 €/convive, lié', devis.length === 1 && d0.statut === 'brouillon' && d0.client === '' && d0.lignes[0].prix_unitaire === undefined && d0.lignes[0].prixUnitaire === 12.5 && /Rien n'a été envoyé/.test(await p.locator('[data-testid=presta-message]').innerText()) && /d-1/.test(menus[0].notes));
  await p.screenshot({ path: `${out}/presta_3_devis.png` });
  await p.click('text=← Retour'); await p.waitForTimeout(800);
  ok('11 liste : la prestation est relue avec ses univers', await p.locator('[data-testid=prestation-ligne]').count() === 1 && /Vil'Dor Pâtisse/.test(await texte()));
  await p.click('button:has-text("Vil\'Dor Pâtisse")'); await p.waitForTimeout(200);
  ok('12 filtre univers Vil\'Dor : visible', await p.locator('[data-testid=prestation-ligne]').count() === 1);
  await p.locator('[data-testid=prestation-ligne] input[type=checkbox]').check(); await p.click('[data-testid=courses-multi]');
  ok('13 liste de courses consolidée depuis la liste', await p.locator('[data-testid=liste-courses]').count() === 1);
  panne = true; await cliquer(/^🍽\s*Menus$/); await p.waitForTimeout(500); await cliquer(/^🎁\s*Prestations$/); await p.waitForTimeout(1200);
  ok('14 panne serveur : message explicite, jamais « 0 prestation »', await p.locator('[data-testid=prestations-erreur]').count() === 1 && !/Aucune prestation enregistrée/.test(await texte()));
  ok('15 aucune écriture hors food_menus / food_devis (ni recette, ni tarif, ni facture, ni paiement)', ecritures.every(e => /^(menus (POST|PATCH)|devis POST)$/.test(e)));
  ok('16 aucune erreur JavaScript', err.length === 0);
  if (err.length) console.log(err.slice(0, 3)); console.log(ecritures);
  console.log(R.join('\n')); console.log(`${R.filter(x => x.endsWith('OK')).length}/${R.length}`);
  await b.close(); process.exit(R.some(x => x.endsWith('ÉCHEC')) ? 1 : 0);
})();
