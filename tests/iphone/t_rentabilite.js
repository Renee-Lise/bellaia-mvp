// Food › Rentabilité — iPhone 13 SIMULÉ (Chromium), PAS un iPhone réel. Données et prix synthétiques.
// Vérifie : fiches de coût (manques, calcul complet, conversion, enregistrement en brouillon), lien global réutilisé,
// lot et simulateur de promotion (jamais appliqués), liste consolidée, référentiel des matières (prix au kilo),
// import d'un ticket collé (lecture gratuite + validation manuelle), paramètres, panne réseau ≠ 0.
// Prérequis : mockapp.js (:54337) + next start -p 3160. Usage : node tests/iphone/t_rentabilite.js <sorties>
const { chromium, devices } = require('playwright');
const F = '00000000-0000-0000-0000-0000000000f0';
const jwt = sub => { const b = o => Buffer.from(JSON.stringify(o)).toString('base64url'); return `${b({ alg: 'HS256' })}.${b({ role: 'authenticated', sub, exp: Math.floor(Date.now() / 1000) + 7200 })}.x`; };
const MARQ = '⟦données⟧';
const ING = [{ nom: 'farine', quantite: 250, unite: 'g' }, { nom: 'lait', quantite: 50, unite: 'cl' }, { nom: 'œufs', quantite: 3, unite: '' }];
const RECETTES = [
  { id: 'rc1', nom: 'Crêpe test', nb_parts: 1, ingredients: ING, allergenes: [], conservation: null, tags: ['pilotage:priorite'] },
  { id: 'rc2', nom: 'Lot de 4 crêpes test', nb_parts: 1, ingredients: [{ nom: 'Crêpe test', quantite: 4, unite: 'pièce' }], allergenes: [], conservation: null, tags: ['pilotage:priorite'] },
];
const STOCKS = [
  { id: 'm1', business_unit: 'FOOD', nom: 'Farine', unite: 'kg', prix_achat: 1, sous_categorie: 'ingredient', actif: true },
  { id: 'm2', business_unit: 'FOOD', nom: 'Lait', unite: 'L', prix_achat: 1, sous_categorie: 'ingredient', actif: true },
  { id: 'm3', business_unit: 'FOOD', nom: 'Oeufs', unite: 'unité', prix_achat: 0.25, sous_categorie: 'ingredient', actif: true },
];
const PARAM = { id: 'pp', reference: 'PARAM-RENTA', actif: false, notes: 'Paramètres\n' + MARQ + JSON.stringify({ repartition: { cle: 'auto', partPrestationsPct: null, prestationsMensuelles: null, heuresProductionMensuelles: null }, margesCibles: { univers: {}, categorie: {}, produit: {}, famille: { boissons_maison: 65 } }, coutHoraire: 12, chargesFixesMensuelles: 300, volumeMensuelPortions: 600, margeCiblePct: 60, tvaVentePct: null, prixAchat: null, alias: { farine: { stockItemId: 'm1' }, lait: { stockItemId: 'm2' }, oeuf: { stockItemId: 'm3' } } }) };
const CATALOGUE = [{ id: 'p1', recette_id: 'rc1', nom: 'Crêpe test', prix: 2, visible_client: true, categorie_slug: 'crepe' }, { id: 'p2', recette_id: 'rc2', nom: 'Lot', prix: 7, visible_client: true, categorie_slug: 'crepe' }, { id: 'p3', recette_id: null, nom: 'Jus test', prix: 3, visible_client: true, categorie_slug: 'jus' }];
const FICHES = []; const ACHATS = [];
(async () => {
  const out = process.argv[2] || '.'; const R = []; let n = 0; const ok = (m, v) => { n++; R.push(`${String(n).padStart(2, '0')} ${m} : ${v ? 'OK' : 'ÉCHEC'}`); };
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['iPhone 13'] });
  await ctx.addInitScript(([u, t]) => { localStorage.setItem('bellaia_user', JSON.stringify(u)); localStorage.setItem('bellaia_token', t); localStorage.setItem('bellaia_brief_vu', new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10)); localStorage.setItem('bellaia_expiry', String(Math.floor(Date.now() / 1000) + 7000)); localStorage.removeItem('bellaia-nav'); }, [{ id: F, role: 'fondatrice', prenom: 'Fondatrice' }, jwt(F)]);
  const p = await ctx.newPage(); const err = []; p.on('pageerror', e => err.push(e.message)); p.on('dialog', d => d.accept());
  const E = []; let panne = false;
  const json = (r, x, s = 200) => r.fulfill({ status: s, contentType: 'application/json', body: JSON.stringify(x) });
  const ecrit = r => { const c = JSON.parse(r.request().postData() || 'null'); const e = { t: r.request().url().match(/v1\/([a-z_]+)/)[1], m: r.request().method(), url: r.request().url(), corps: c }; E.push(e); return e; };
  await p.route(/\/rest\/v1\/stock_global(\?|$)/, async r => { const m = r.request().method(); const u = r.request().url();
    if (m === 'GET') { if (panne) return r.fulfill({ status: 503, body: '' }); return json(r, /PARAM-RENTA/.test(u) ? [PARAM] : STOCKS); }
    const e = ecrit(r); if (m === 'PATCH') { const id = u.match(/id=eq\.([^&]+)/)[1]; if (id === 'pp') PARAM.notes = e.corps.notes; else Object.assign(STOCKS.find(s => s.id === id) || {}, e.corps); return r.fulfill({ status: 204, body: '' }); }
    const x = { id: 'n' + STOCKS.length, ...e.corps }; STOCKS.push(x); return json(r, [x], 201); });
  await p.route(/\/rest\/v1\/food_recettes(\?|$)/, async r => { if (panne) return r.fulfill({ status: 503, body: '' }); const u = decodeURIComponent(r.request().url()); return json(r, /ilike/.test(u) ? [] : RECETTES); });
  await p.route(/\/rest\/v1\/food_versions_recettes(\?|$)/, async r => { if (r.request().method() === 'GET') return json(r, FICHES); const e = ecrit(r); if (r.request().method() === 'POST') FICHES.push({ id: 'f' + FICHES.length, ...e.corps }); return r.request().method() === 'POST' ? json(r, [e.corps], 201) : r.fulfill({ status: 204, body: '' }); });
  await p.route(/\/rest\/v1\/food_achats(\?|$)/, async r => { if (r.request().method() === 'GET') return json(r, ACHATS); const e = ecrit(r); ACHATS.push({ id: 'a1', ...e.corps }); return json(r, [e.corps], 201); });
  await p.route(/\/rest\/v1\/catalogue_produits(\?|$)/, async r => json(r, CATALOGUE));
  await p.goto('http://localhost:3160/', { waitUntil: 'networkidle', timeout: 180000 }); await p.addStyleTag({ content: 'nextjs-portal{display:none!important}' });
  await p.waitForSelector('text=Centre de direction', { timeout: 90000 });
  await p.locator('button', { hasText: "Bella'Food" }).first().tap(); await p.waitForTimeout(2500);
  await p.getByRole('button', { name: /Rentabilité/ }).first().tap(); await p.waitForSelector('[data-testid=renta-recette]', { timeout: 60000 });
  const txt = async s => p.getByTestId(s).first().innerText();
  ok('2 recettes prioritaires affichées', (await p.getByTestId('renta-recette').count()) === 2);
  ok('sans fiche : « à compléter », aucun coût inventé', /à compléter/.test(await p.getByTestId('renta-resume').first().innerText()));
  await p.getByTestId('renta-recette').first().locator('button').first().tap(); await p.waitForSelector('[data-testid=renta-editeur]');
  ok('œufs sans unité : conversion demandée (pas de supposition)', /conversion/.test(await txt('renta-editeur')) && (await p.getByTestId('renta-conversion').count()) === 1);
  ok('revient non calculé tant que des données manquent : « À calculer », jamais 0 €', (await txt('renta-revient')) === 'À calculer');
  await p.getByTestId('renta-portions').fill('10'); await p.getByTestId('renta-poids').fill('1000'); await p.getByTestId('renta-temps').fill('30');
  await p.getByTestId('renta-conversion').fill('1'); await p.waitForTimeout(100);
  ok('emballage non déclaré : revient « À calculer »', (await txt('renta-revient')) === 'À calculer');
  await p.getByTestId('renta-sans-emballage').check(); await p.waitForTimeout(200);
  ok('coût de revient calculé : 1,25 €', /1,25/.test(await txt('renta-revient')));
  ok('prix conseillé proposé : 3,13 €', /3,13/.test(await txt('renta-conseille')));
  ok('TVA non confirmée signalée', /TVA à confirmer/.test(await txt('renta-resultats')));
  ok('marge sur prix (37,5 %) distincte de la majoration du coût (60 %), coefficient × 1,6', /37,5 % du prix/.test(await txt('renta-resultats')) && /majoration du coût : 60 %/.test(await txt('renta-majoration')) && /× 1,6/.test(await txt('renta-majoration')));
  ok('marge cible 60 % = majoration 150 % = × 2,5 (cible générale)', /60 % du prix/.test(await txt('renta-cible')) && /150 %/.test(await txt('renta-cible')) && /2,5/.test(await txt('renta-cible')) && /générale/.test(await txt('renta-cible')));
  ok('alerte « Marge insuffisante » (distincte de vente à perte), tarif actuel sous la cible, tarif pour la cible 3,13 € (proposition)', /Marge insuffisante/.test(await txt('renta-alerte-tarif')) && /3,13/.test(await txt('renta-alerte-tarif')));
  const simT = (await txt('renta-simulations')).replace(/\u202f|\u00a0/g, ' ');
  ok('simulations 100/250/500/1000 portions (charges 3,00 / 1,20 / 0,60 / 0,30)', (await p.getByTestId('renta-sim-volume').count()) === 4 && /3,00 €/.test(simT) && /1,20 €/.test(simT) && /0,60 €/.test(simT) && /0,30 €/.test(simT));
  await p.getByTestId('renta-promo-n').fill('4'); await p.getByTestId('renta-promo-prix').fill('6'); await p.waitForTimeout(150);
  ok('simulateur : remise 2,00 € (25 %) et marge recalculée, rien appliqué', /2,00/.test(await txt('renta-promo')) && /25 %/.test(await txt('renta-promo')) && /Marge/.test(await txt('renta-promo')));
  await p.screenshot({ path: `${out}/rentabilite_fiche.png` });
  await p.getByTestId('renta-enregistrer').tap(); await p.waitForSelector('[data-testid=renta-message]', { timeout: 15000 });
  const fv = E.find(e => e.t === 'food_versions_recettes'); const pa = E.find(e => e.t === 'stock_global' && /id=eq\.pp/.test(e.url));
  ok('fiche enregistrée en brouillon « fiche_cout », recette non modifiée', fv && fv.m === 'POST' && fv.corps.type_version === 'fiche_cout' && fv.corps.statut === 'brouillon' && !E.some(e => e.t === 'food_recettes'));
  ok('coûts complets écrits avec la fiche', fv && Math.abs(fv.corps.cout_matiere - 0.15) < 1e-6 && fv.corps.prix_conseille === 3.13);
  ok('conversion enregistrée comme lien global (réutilisée partout)', pa && /"conversions"/.test(pa.corps.notes));
  await p.waitForTimeout(800);
  ok('après rechargement : résumé complet', /Coût de revient \d/.test(await p.getByTestId('renta-resume').first().innerText()));
  await p.getByTestId('renta-recette').nth(1).locator('button').first().tap(); await p.waitForSelector('[data-testid=renta-lot]');
  ok('lot détecté : remise réelle 1,00 € (12,5 %) et alerte, à valider', /1,00/.test(await txt('renta-lot')) && /12,5 %/.test(await txt('renta-lot')) && /à valider|perte|marge/i.test(await txt('renta-lot')));
  await p.getByTestId('renta-vue-consolide').tap();
  ok('liste consolidée : farine reliée avec son prix', /farine/i.test(await txt('renta-consolide')) && /1,00\s€\s\/\skg/.test(await txt('renta-consolide')));
  // Référentiel
  await p.getByTestId('renta-onglet-matieres').tap(); await p.getByTestId('renta-m-nom').fill('Sucre test'); await p.getByTestId('renta-m-prix').fill('3'); await p.getByTestId('renta-m-qte').fill('2');
  ok('prix au kilo calculé (3 € / 2 kg = 1,50 €)', /1,50/.test(await txt('renta-m-ref')));
  await p.getByTestId('renta-m-enregistrer').tap(); await p.waitForTimeout(800);
  const cr = E.find(e => e.t === 'stock_global' && e.m === 'POST');
  ok('matière créée : FOOD, active, prix 1,5 €/kg, stock non touché (0)', cr && cr.corps.business_unit === 'FOOD' && cr.corps.prix_achat === 1.5 && cr.corps.stock_actuel === 0 && cr.corps.actif === true);
  // Ticket
  await p.getByTestId('renta-onglet-ticket').tap();
  await p.getByTestId('renta-ticket-texte').fill('MAGASIN TEST\nFARINE T45 1KG 1,20\nLAIT 6X1L 6,60\nTOTAL 7,80\nCB 7,80');
  await p.getByTestId('renta-ticket-analyser').tap(); await p.waitForSelector('[data-testid=renta-ticket-ligne]');
  ok('2 lignes lues, total cohérent', (await p.getByTestId('renta-ticket-ligne').count()) === 2 && /cohérent/.test(await txt('renta-ticket-info')));
  ok('rapprochement proposé (Farine), à confirmer', (await p.getByTestId('renta-ticket-matiere').first().inputValue()) === 'm1');
  await p.getByTestId('renta-ticket-fournisseur').fill('Magasin test');
  await p.getByTestId('renta-ticket-valider').tap(); await p.waitForTimeout(1500);
  const ach = E.find(e => e.t === 'food_achats'); const pf = E.filter(e => e.t === 'stock_global' && /id=eq\.m1/.test(e.url)).pop();
  ok('achat enregistré (2 lignes, 7,80 €, reçu)', ach && ach.corps.lignes.length === 2 && ach.corps.total_ttc === 7.8 && ach.corps.statut === 'recu');
  ok('prix de la farine mis à jour à 1,20 €/kg, sans toucher au stock', pf && pf.corps.prix_achat === 1.2 && pf.corps.stock_actuel === undefined);
  ok('lait 6×1 L → 1,10 €/L', E.some(e => /id=eq\.m2/.test(e.url) && Math.abs(e.corps.prix_achat - 1.1) < 1e-9));
  // Paramètres
  await p.getByTestId('renta-onglet-parametres').tap();
  ok('paramètres relus (coût horaire 12)', (await p.getByTestId('renta-p-coutHoraire').inputValue()) === '12');
  ok('équivalence marge / majoration affichée', /majoration de 150 %/.test(await txt('renta-p-equivalence')));
  ok('charges par portion selon le volume (objectif 600)', /3,00/.test(await txt('renta-charges-volumes')) && /0,30/.test(await txt('renta-charges-volumes')));
  await p.getByTestId('renta-r-partPrestationsPct').fill('40'); await p.getByTestId('renta-r-prestationsMensuelles').fill('4'); await p.waitForTimeout(100);
  ok('part prestations 40 % : 180 € sur les portions, 30 € par prestation', /180,00/.test(await txt('renta-r-resume')) && /30,00/.test(await txt('renta-r-resume')));
  await p.getByTestId('renta-c-categorie-crepe').fill('50'); await p.getByTestId('renta-p-enregistrer').tap(); await p.waitForTimeout(1200);
  ok('paramètres enregistrés (prévisionnels, répartition, cible catégorie), aucun tarif écrit', /PRÉVISIONNELS/.test(PARAM.notes) && /"crepe":50/.test(PARAM.notes) && /"partPrestationsPct":40/.test(PARAM.notes) && !E.some(e => e.t === 'catalogue_produits'));
  // Tarifs & alertes
  await p.getByTestId('renta-onglet-tarifs').tap(); await p.waitForSelector('[data-testid=renta-tarifs]');
  await p.getByTestId('renta-tarifs-tous').tap();
  const tt = await txt('renta-tarifs');
  ok('tarifs : 3 produits, tarifs conservés', (await p.getByTestId('renta-tarif').count()) === 3 && /Tarif : 2,00/.test(tt.replace(/\u202f|\u00a0/g, ' ')));
  ok('produit sans fiche : « Données manquantes » (jamais 0 €)', (await p.getByTestId('renta-tarif-statut').allInnerTexts()).filter(x => x === 'Données manquantes').length === 2 && !/0,00 €/.test(tt.replace(/\u202f|\u00a0/g, ' ')));
  ok('cible de catégorie appliquée (50 %) : crêpe sous la marge cible', /Cible : 50 % \(cible de la catégorie\)/.test(tt));
  ok('jus : proposition de famille « Boissons maison » 65 %', /Cible : 65 % \(proposition « Boissons maison »\)/.test(tt));
  await p.getByTestId('renta-tarifs-ne_couvre_pas').tap();
  ok('filtre vente à perte : aucun produit (coûts non connus)', (await p.getByTestId('renta-tarif').count()) === 0);
  await p.getByTestId('renta-tarifs-a_calculer').tap();
  ok('filtre données manquantes : 2 produits', (await p.getByTestId('renta-tarif').count()) === 2);
  // Saisie pas à pas
  await p.getByTestId('renta-onglet-saisie').tap(); await p.waitForSelector('[data-testid=renta-saisie]');
  ok('parcours : 5 étapes dont heures (répartition auto)', (await p.locator('[data-testid^=renta-etape-]').count()) === 5 && (await p.getByTestId('renta-etape-heures').count()) === 1);
  ok('parcours : le lot reste à compléter (rendement)', /Lot de 4 crêpes test/.test(await txt('renta-etape-rendements')));
  await p.getByTestId('renta-etape-rendements').getByTestId('renta-saisie-recette').first().tap(); await p.waitForSelector('[data-testid=renta-editeur]', { timeout: 15000 });
  ok('parcours → fiche de la recette ouverte directement', (await p.getByTestId('renta-editeur').count()) === 1);
  // Panne
  await p.getByTestId('renta-onglet-recettes').tap(); panne = true; await p.getByRole('button', { name: 'Actualiser' }).tap(); await p.waitForSelector('[data-testid=renta-erreur]', { timeout: 15000 });
  ok('panne réseau : message + dernières données conservées (pas 0)', (await p.getByTestId('renta-recette').count()) === 2);
  ok('aucun débordement horizontal sur iPhone 13', await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
  ok('aucune erreur JavaScript', err.length === 0);
  await b.close(); console.log(R.join('\n')); const echecs = R.filter(x => /ÉCHEC/.test(x)).length; console.log(`${n - echecs}/${n}`); if (echecs) { console.log(err.join('\n')); process.exit(1); }
})().catch(e => { console.error(e); process.exit(1); });
