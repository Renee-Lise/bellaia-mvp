// Vil'Dor Pâtisse — Atelier du jour, Stocks, Ingrédients, Achats, Clients. SIMULATEURS iPhone 13 et Pixel 7.
// Base SIMULÉE (page.route) avec données fictives : sans 0151 (mode préparation), avec 0151, puis coupure réseau.
// Usage : BASE=http://localhost:3162 SB_URL=http://localhost:54339 node tests/iphone/t_vildor_atelier.js
const { chromium, devices } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:3160';
const SB = process.env.SB_URL || 'http://localhost:54337';
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; else console.log('ÉCHEC', nom); };
const jour = d => new Date(Date.now() + d * 86400000).toISOString().slice(0, 10);
const ORG = 'org-vd';
const DATA = {
  bellaia_organisations: [{ id: ORG, nom_commercial: "Vil'Dor Pâtisse (fictif)", statut_admin: 'en_creation', ventes_actives: false, siret: null, type: 'partenaire' }],
  bellaia_autorisations: [], bellaia_documents_partenaire: [],
};
const ATELIER = {
  atelier_fournisseurs: [{ id: 'f1', organisation_id: ORG, nom: 'Grossiste fictif', actif: true }],
  atelier_ingredients: [
    { id: 'farine', organisation_id: ORG, nom: 'Farine T55', unite: 'g', allergenes: ['gluten'], fournisseur_id: 'f1', prix_centimes: 150, prix_pour_quantite: 1000, prix_source: 'facture', seuil_alerte: 800 },
    { id: 'beurre', organisation_id: ORG, nom: 'Beurre doux', unite: 'g', allergenes: ['lait'], fournisseur_id: 'f1', prix_centimes: null, prix_pour_quantite: null, prix_source: null, seuil_alerte: null },
    { id: 'oeuf', organisation_id: ORG, nom: 'Œufs', unite: 'piece', allergenes: ['oeufs'], fournisseur_id: null, prix_centimes: null, prix_pour_quantite: null, prix_source: null },
  ],
  atelier_mouvements: [
    { id: 'm1', organisation_id: ORG, ingredient_id: 'farine', type: 'entree', quantite: 1000, le: jour(-3) + 'T08:00:00Z' },
    { id: 'm2', organisation_id: ORG, ingredient_id: 'farine', type: 'sortie', quantite: 400, le: jour(-2) + 'T08:00:00Z' },
    { id: 'm3', organisation_id: ORG, ingredient_id: 'beurre', type: 'inventaire', quantite: 250, le: jour(-1) + 'T08:00:00Z' },
  ],
  atelier_recettes: [{ id: 'r1', organisation_id: ORG, nom: 'Galette', produit: 'Galette fictive', rendement: 1, delai_jours: 1, lignes: [{ ingredient_id: 'farine', quantite: 500 }, { ingredient_id: 'beurre', quantite: 300 }, { ingredient_id: 'oeuf', quantite: 2 }] }],
  atelier_achats: [], atelier_clients: [{ id: 'k1', organisation_id: ORG, nom: 'Cliente directe fictive', allergies: 'fruits à coque', consentement_contact: true }], atelier_preparations: [],
};
const RPC = {
  partenaire_mes_commandes: [
    { id: 'c1', reference: 'CMD-1', statut: 'envoyee', date_retrait: jour(0), part_fournisseur_centimes: 4500, simulation: false, lignes: [{ quantite: 2, nom: 'Bûche fictive' }], created_at: jour(0) },
    { id: 'c2', reference: 'CMD-2', statut: 'confirmee', date_retrait: jour(1), part_fournisseur_centimes: 3000, simulation: false, lignes: [{ quantite: 2, nom: 'Galette fictive' }], created_at: jour(0) },
    { id: 'c3', reference: 'SIM-1', statut: 'confirmee', date_retrait: jour(1), part_fournisseur_centimes: 9999, simulation: true, lignes: [{ quantite: 9, nom: 'Galette fictive' }], created_at: jour(0) },
  ],
  partenaire_mes_produits: [],
};
async function scenario(nom, appareil) {
  const b = await chromium.launch(); const p = await (await b.newContext({ ...appareil })).newPage();
  const erreurs = []; p.on('pageerror', e => erreurs.push(String(e)));
  let base = 'absente', coupe = false; const ecritures = [];
  await p.route(SB + '/**', r => {
    const u = new URL(r.request().url()); const fin = u.pathname.split('/').pop(); const m = r.request().method();
    if (fin === 'mes_acces') return r.fulfill({ status: 200, json: { fondatrice: true, roles: [], permissions: [], hote_bsh: false } });
    if (u.pathname.includes('/rpc/')) return r.fulfill({ status: 200, json: RPC[fin] ?? [] });
    if (fin.startsWith('atelier_')) {
      if (coupe) return r.abort('internetdisconnected');
      if (base === 'absente') return r.fulfill({ status: 404, json: { code: 'PGRST205', message: `Could not find the table 'public.${fin}' in the schema cache` } });
      if (m === 'POST') { ecritures.push({ table: fin, corps: r.request().postDataJSON() }); return r.fulfill({ status: 201, body: '' }); }
      return r.fulfill({ status: 200, json: ATELIER[fin] || [] });
    }
    return r.fulfill({ status: 200, json: DATA[fin] || [] });
  });
  const T = s => `[${nom}] ${s}`;
  const onglet = async (k, sel) => { await p.click(`[data-test="vildor-onglet-${k}"]`); await p.waitForSelector(sel, { timeout: 20000 }); };
  const deborde = () => p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  await p.goto(BASE + '/apercu/vildor?prenom=Elsa'); await p.waitForSelector('[data-test="vildor-tableau"]', { timeout: 120000 });
  t(T('accueil : tuiles Atelier du jour, Stocks, Achats, Clients'), await p.isVisible('[data-test="tuile-jour"]') && await p.isVisible('[data-test="tuile-stocks"]') && await p.isVisible('[data-test="tuile-achats"]') && await p.isVisible('[data-test="tuile-clients"]'));

  // 1. Sans 0151 : mode préparation, rien d'inventé ; l'atelier du jour vient des commandes réelles
  await onglet('jour', '[data-test="atelier-jour"]'); await p.waitForSelector('[data-test="atelier-preparation"]');
  t(T('sans 0151 : mode préparation affiché'), await p.isVisible('[data-test="atelier-preparation"]'));
  const prep = await p.$$eval('[data-test="jour-preparation"]', l => l.map(e => e.textContent));
  t(T('atelier du jour : seule la commande confirmée réelle (ni « envoyée », ni simulation)'), prep.length === 1 && prep[0].includes('Galette fictive') && prep[0].includes('CMD-2'));
  t(T('sans base : aucun bouton « Marquer fait »'), (await p.$$('text=Marquer fait')).length === 0);
  await onglet('stocks', '[data-test="atelier-stocks"]');
  t(T('stocks sans base : aucun chiffre inventé (« — »)'), (await p.textContent('[data-test="atelier-stocks"]')).includes('inconnu') && (await p.$$('[data-test="stock-ligne"]')).length === 0);
  await onglet('clients', '[data-test="clients-revente"]');
  t(T('clients sans base : Bella\'Studio d\'après les commandes réelles (simulation exclue)'), /Bella'Studio.*2 commande/.test(await p.textContent('[data-test="clients-revente"]')));
  t(T('sans base : aucun débordement'), !(await deborde()));

  // 2. Avec 0151
  base = 'ok'; await p.reload(); await p.waitForSelector('[data-test="vildor-tableau"]', { timeout: 60000 });
  await onglet('stocks', '[data-test="stocks-liste"]');
  const st = await p.textContent('[data-test="stocks-liste"]');
  t(T('stock courant : farine 600 g, beurre 250 g, œufs « — (jamais inventorié) »'), st.includes('600 g') && st.includes('250 g') && st.includes('jamais inventorié'));
  t(T('alertes : farine sous le seuil, œufs jamais inventoriés'), /Farine T55\s*sous le seuil/.test(await p.textContent('[data-test="stocks-alertes"]')) && (await p.textContent('[data-test="stocks-alertes"]')).includes('jamais inventorié'));
  await p.selectOption('[data-test="mvt-ingredient"]', 'farine'); await p.selectOption('[data-test="mvt-type"]', 'sortie'); await p.fill('[data-test="mvt-quantite"]', '700'); await p.click('[data-test="mvt-enregistrer"]');
  t(T('sortie supérieure au stock refusée avant envoi (jamais de stock négatif)'), (await p.textContent('[data-test="mvt-erreur"]')).includes('Stock insuffisant') && ecritures.length === 0);
  await p.selectOption('[data-test="mvt-type"]', 'perte'); await p.fill('[data-test="mvt-quantite"]', '10'); await p.click('[data-test="mvt-enregistrer"]');
  t(T('perte sans motif refusée'), (await p.textContent('[data-test="mvt-erreur"]')).includes('motif') && ecritures.length === 0);
  await p.selectOption('[data-test="mvt-type"]', 'entree'); await p.fill('[data-test="mvt-quantite"]', '1,5'); await p.selectOption('[data-test="mvt-unite"]', 'kg'); await p.click('[data-test="mvt-enregistrer"]'); await p.waitForSelector('text=Mouvement enregistré');
  const mv = ecritures.find(e => e.table === 'atelier_mouvements');
  t(T('entrée enregistrée pour CETTE entreprise, en unité de base (1,5 kg → 1500 g)'), mv && mv.corps.organisation_id === ORG && mv.corps.ingredient_id === 'farine' && mv.corps.type === 'entree' && mv.corps.quantite === 1500);

  await onglet('ingredients', '[data-test="ingredients-liste"]');
  const il = await p.textContent('[data-test="ingredients-liste"]');
  t(T('prix réel affiché avec sa source ; prix inconnu = « — »'), il.includes('facture') && il.includes('prix : —'));
  t(T('recette : coût « — » tant qu\'un prix manque (jamais 0)'), /coût : —.*prix manquant : Beurre doux, Œufs/.test(await p.textContent('[data-test="recettes-liste"]')));
  await p.fill('[data-test="ing-nom"]', 'Rhum ambré');
  t(T('exclusion signalée à la saisie (alcool)'), (await p.textContent('[data-test="ing-exclusion"]')).includes('alcool'));
  await p.click('[data-test="ing-enregistrer"]');
  t(T('ingrédient exclu jamais envoyé'), (await p.textContent('[data-test="ing-erreur"]')).includes('Refusé') && !ecritures.some(e => e.table === 'atelier_ingredients'));
  await p.fill('[data-test="ing-nom"]', 'Sucre de canne'); await p.click('[data-test="ing-enregistrer"]'); await p.waitForSelector('text=Ingrédient ajouté');
  const ing = ecritures.find(e => e.table === 'atelier_ingredients');
  t(T('ingrédient sans prix : prix et source vides (rien d\'inventé)'), ing && ing.corps.prix_centimes === null && ing.corps.prix_source === null && ing.corps.organisation_id === ORG);

  await onglet('achats', '[data-test="achats-liste"]');
  const ac = await p.textContent('[data-test="achats-liste"]');
  t(T('achats : farine 1000 − 600 = 400 g chez le grossiste, beurre 600 − 250 = 350 g'), ac.includes('Grossiste fictif') && ac.includes('400 g') && ac.includes('350 g'));
  t(T('estimation « — » dès qu\'un prix manque ; œufs : fournisseur à choisir'), ac.includes('estimation : —') && ac.includes('Fournisseur à choisir') && ac.includes('4 pièces'));
  await onglet('jour', '[data-test="jour-preparation"]');
  await p.click('text=Marquer fait'); await p.waitForSelector('text=préparation notée faite');
  t(T('préparation notée faite (échéance et jour de fabrication)'), ecritures.some(e => e.table === 'atelier_preparations' && e.corps.statut === 'fait' && e.corps.produit === 'Galette fictive' && e.corps.echeance === jour(1) && e.corps.a_faire_le === jour(0)));
  await onglet('clients', '[data-test="clients-directs"]');
  t(T('clients directs : allergies et consentement affichés'), /fruits à coque.*contact accepté/.test(await p.textContent('[data-test="clients-directs"]')));
  t(T('avec base : aucun débordement, boutons ≥ 40 px'), !(await deborde()) && await p.evaluate(() => Math.min(...[...document.querySelectorAll('[data-test="atelier-clients"] button, [data-test^="vildor-onglet-"]')].map(e => e.getBoundingClientRect().height))) >= 40);

  // 3. Coupure réseau : dernières données connues, datées ; jamais « 0 »
  coupe = true; await p.reload(); await p.waitForSelector('[data-test="vildor-tableau"]', { timeout: 60000 });
  await onglet('stocks', '[data-test="atelier-hors-ligne"]');
  const hl = await p.textContent('[data-test="atelier-hors-ligne"]');
  t(T('coupure : dernières données connues datées'), hl.includes('Dernières données connues du'));
  t(T('coupure : stocks connus toujours affichés (600 g), pas de faux zéro'), (await p.textContent('[data-test="stocks-liste"]')).includes('600 g'));
  t(T('coupure : saisie désactivée (aucun formulaire)'), (await p.$$('[data-test="mvt-enregistrer"]')).length === 0);
  t(T('aucune erreur JavaScript'), erreurs.length === 0); if (erreurs.length) console.log(erreurs.slice(0, 3));
  await b.close();
}
(async () => { await scenario('iPhone 13', devices['iPhone 13']); await scenario('Pixel 7', devices['Pixel 7']); console.log(`RÉSULTAT : ${ok}/${n}`); process.exit(ok === n ? 0 : 1); })().catch(e => { console.error(e); process.exit(1); });
