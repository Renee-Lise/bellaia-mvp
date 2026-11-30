// Vil'Dor Pâtisse — Coûts & marges, Traçabilité, Encaissements SumUp, réception d'achat. SIMULATEURS iPhone 13 et Pixel 7.
// Base SIMULÉE (page.route), données FICTIVES : sans 0151/0153 (préparation), avec, puis coupure réseau. Aucun appel réel.
// Usage : BASE=http://localhost:3162 SB_URL=http://localhost:54339 node tests/iphone/t_vildor_gestion.js
const { chromium, devices } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:3160';
const SB = process.env.SB_URL || 'http://localhost:54337';
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; else console.log('ÉCHEC', nom); };
const jour = d => new Date(Date.now() + d * 86400000).toISOString().slice(0, 10);
const ORG = 'org-vd';
const DATA = { bellaia_organisations: [{ id: ORG, nom_commercial: "Vil'Dor Pâtisse (fictif)", statut_admin: 'en_creation', ventes_actives: false, type: 'partenaire' }], bellaia_autorisations: [], bellaia_documents_partenaire: [] };
const T0 = {
  atelier_parametres: [{ organisation_id: ORG, taux_horaire_centimes: 1800 }],
  atelier_ingredients: [
    { id: 'farine', organisation_id: ORG, nom: 'Farine T55', unite: 'g', prix_centimes: 120, prix_pour_quantite: 1000, prix_source: 'facture' },
    { id: 'beurre', organisation_id: ORG, nom: 'Beurre doux', unite: 'g', prix_centimes: 900, prix_pour_quantite: 1000, prix_source: 'facture', allergenes: ['lait'] },
    { id: 'vanille', organisation_id: ORG, nom: 'Gousse de vanille', unite: 'piece', prix_centimes: null, prix_pour_quantite: null, prix_source: null },
  ],
  atelier_recettes: [
    { id: 'r1', organisation_id: ORG, nom: 'Sablés', produit: 'Sablés fictifs', rendement: 20, lignes: [{ ingredient_id: 'farine', quantite: 500 }, { ingredient_id: 'beurre', quantite: 250 }], temps_minutes: 60, emballage_centimes_par_unite: 10, energie_centimes_par_fournee: 50, prix_vente_centimes: 150, prix_vente_valide: false },
    { id: 'r2', organisation_id: ORG, nom: 'Flan', produit: 'Flan vanille fictif', rendement: 8, lignes: [{ ingredient_id: 'vanille', quantite: 1 }], temps_minutes: 30, emballage_centimes_par_unite: null, energie_centimes_par_fournee: 40, prix_vente_centimes: null },
  ],
  atelier_lots: [{ id: 'l1', organisation_id: ORG, ingredient_id: 'beurre', numero_lot: 'B-77', dlc: jour(-1), date_reception: jour(-10) }, { id: 'l2', organisation_id: ORG, ingredient_id: 'farine', numero_lot: 'F-12', dlc: jour(2), date_reception: jour(-5) }],
  atelier_lots_production: [{ id: 'p1', organisation_id: ORG, numero: 'VD-01', produit: 'Sablés fictifs', quantite: 20, fabrique_le: jour(-2) }],
  atelier_lots_composition: [{ organisation_id: ORG, lot_production_id: 'p1', lot_ingredient_id: 'l1' }],
  atelier_temperatures: [{ id: 't1', organisation_id: ORG, enceinte: 'Frigo 1', valeur: 3, seuil_min: 0, seuil_max: 4, releve_le: jour(0) + 'T07:00:00Z' }],
  atelier_commande_lignes: [{ id: 'x1', organisation_id: ORG, paiement_commande_id: 'pc1', lot_production_id: 'p1', recette_id: 'r1', produit: 'Sablés fictifs', quantite: 40, prix_unitaire_centimes: 150 }],
  atelier_achats: [{ id: 'a1', organisation_id: ORG, statut: 'commande', created_at: jour(-1), lignes: [{ ingredient: 'Farine T55', quantite: '5 kg', ingredient_id: 'farine', quantite_base: 5000 }, { ingredient: 'Sucre', quantite: '2 kg' }] }],
  atelier_mouvements: [], atelier_fournisseurs: [], atelier_clients: [], atelier_preparations: [],
};
const PAY = {
  paiement_commandes: [{ id: 'pc1', organisation_id: ORG, reference: 'VD-0001', total_centimes: 6000, client_nom: 'Cliente fictive' }],
  paiement_operations: [
    { id: 'o1', organisation_id: ORG, commande_id: 'pc1', type: 'acompte', montant_centimes: 3000, statut: 'paye', verifie_serveur: true },
    { id: 'o1', organisation_id: ORG, commande_id: 'pc1', type: 'acompte', montant_centimes: 3000, statut: 'paye', verifie_serveur: true },
  ],
};
async function scenario(nom, appareil) {
  const b = await chromium.launch(); const p = await (await b.newContext({ ...appareil })).newPage();
  const erreurs = []; p.on('pageerror', e => erreurs.push(String(e)));
  let base = 'absente', coupe = false; const ecritures = [];
  await p.route(SB + '/**', r => {
    const u = new URL(r.request().url()); const fin = u.pathname.split('/').pop(); const m = r.request().method();
    if (fin === 'mes_acces') return r.fulfill({ status: 200, json: { fondatrice: true, roles: [], permissions: [], hote_bsh: false } });
    if (u.pathname.includes('/rpc/')) return r.fulfill({ status: 200, json: [] });
    if (fin.startsWith('atelier_') || fin.startsWith('paiement_')) {
      if (coupe) return r.abort('internetdisconnected');
      if (base === 'absente') return r.fulfill({ status: 404, json: { code: 'PGRST205', message: `Could not find the table 'public.${fin}' in the schema cache` } });
      if (m === 'POST' || m === 'PATCH') { ecritures.push({ table: fin, m, corps: r.request().postDataJSON(), url: u.search }); return r.fulfill({ status: m === 'POST' ? 201 : 200, json: [] }); }
      return r.fulfill({ status: 200, json: (fin.startsWith('paiement_') ? PAY : T0)[fin] || [] });
    }
    return r.fulfill({ status: 200, json: DATA[fin] || [] });
  });
  const T = s => `[${nom}] ${s}`;
  const onglet = async (k, sel) => { await p.click(`[data-test="vildor-onglet-${k}"]`); await p.waitForSelector(sel, { timeout: 20000 }); };
  const deborde = () => p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  const txt = async sel => (await p.textContent(sel)).replace(/\s+/g, ' ');
  await p.goto(BASE + '/apercu/vildor?prenom=Elsa'); await p.waitForSelector('[data-test="vildor-tableau"]', { timeout: 120000 });

  // 1. Sans les migrations : préparation, rien d'inventé
  await onglet('couts', '[data-test="gestion-couts"]'); await p.waitForSelector('[data-test="gestion-preparation"]');
  t(T('sans 0151/0153 : coûts en mode préparation, aucun chiffre'), !(await p.isVisible('[data-test="couts-recette"]')));
  await onglet('encaissements', '[data-test="gestion-encaissements"]'); await p.waitForSelector('[data-test="encaissements-preparation"]');
  t(T('sans 0149 : encaissements en préparation'), await p.isVisible('[data-test="encaissements-preparation"]'));

  // 2. Avec les migrations
  base = 'ok'; await p.reload(); await p.waitForSelector('[data-test="vildor-tableau"]', { timeout: 60000 });
  await onglet('couts', '[data-test="couts-recette"]');
  const c1 = await txt('[data-test="couts-recette"]');
  t(T('coût complet par unité 1,17 € (ingrédients + emballage + main-d\'œuvre + énergie)'), c1.includes('1,17'));
  t(T('marge par unité 0,33 € (22 %) ; prix « proposition »'), c1.includes('0,33') && c1.includes('22') && c1.includes('proposition'));
  const c2 = (await p.$$eval('[data-test="couts-recette"]', e => e.map(x => x.textContent)))[1].replace(/\s+/g, ' ');
  t(T('recette incomplète : « — » et manques listés (jamais 0)'), c2.includes('—') && c2.includes('emballage') && c2.includes('prix de Gousse de vanille'));
  t(T('taux horaire actuel affiché (18,00 € / h)'), (await txt('[data-test="couts-taux-actuel"]')).includes('18,00'));
  await p.click('[data-test="couts-valider-prix"]'); await p.waitForSelector('[role="status"]');
  t(T('validation du prix : écriture « prix_vente_valide » sur la recette'), ecritures.some(e => e.table === 'atelier_recettes' && e.m === 'PATCH' && e.corps.prix_vente_valide === true));
  t(T('coûts : aucun débordement'), !(await deborde()));

  await onglet('tracabilite', '[data-test="trac-alertes"]');
  const al = await txt('[data-test="trac-alertes"]');
  t(T('alertes : DLC dépassée (B-77) et DLC proche (F-12)'), al.includes('B-77') && al.includes('dépassée') && al.includes('F-12') && al.includes('proche'));
  await p.fill('[data-test="trac-enceinte"]', 'Frigo 2'); await p.fill('[data-test="trac-valeur"]', '7');
  await p.waitForSelector('[data-test="trac-action"]');
  t(T('relevé hors seuil : action corrective exigée, enregistrement bloqué'), (await txt('[data-test="trac-controle"]')).includes('action corrective') && await p.isDisabled('[data-test="trac-enregistrer"]'));
  await p.fill('[data-test="trac-action"]', 'Produits déplacés (fictif)'); await p.click('[data-test="trac-enregistrer"]'); await p.waitForSelector('[role="status"]');
  t(T('relevé hors seuil avec action corrective enregistré'), ecritures.some(e => e.table === 'atelier_temperatures' && e.corps.valeur === 7 && e.corps.action_corrective));
  await p.selectOption('[data-test="trac-rappel-lot"]', 'I:l1'); await p.waitForSelector('[data-test="trac-rappel-resultat"]');
  const rp = await txt('[data-test="trac-rappel-resultat"]');
  t(T('rappel du lot B-77 : lot VD-01, commande VD-0001 et cliente'), rp.includes('VD-01') && rp.includes('VD-0001') && rp.includes('Cliente fictive'));
  t(T('traçabilité : aucun débordement'), !(await deborde()));

  await onglet('encaissements', '[data-test="encaissements"]');
  t(T('encaissé 30,00 € (opération rejouée comptée une fois), marge sur l\'encaissé'), (await txt('[data-test="encaissements-total"]')).includes('30,00') && (await txt('[data-test="encaissements-marge"]')).includes('16,80'));

  await onglet('achats', '[data-test="achat-receptionner"]');
  await p.click('[data-test="achat-receptionner"]'); await p.waitForSelector('[data-test="achat-reception"]');
  t(T('réception : ligne libre signalée (entrée manuelle)'), (await txt('[data-test="achat-reception"]')).includes('saisie libre'));
  await p.fill('[data-test="achat-reception"] input[aria-label="Numéro de lot"]', 'F-13');
  await p.click('[data-test="achat-confirmer-reception"]'); await p.waitForSelector('[data-test="achat-reception"] [role="status"]');
  const rec = ecritures.find(e => e.table === 'atelier_achats' && e.m === 'PATCH');
  t(T('réception : statut « reçu » + lot transmis (entrée de stock créée par la base, une seule fois)'), rec && rec.corps.statut === 'recu' && rec.corps.lignes[0].lot === 'F-13' && rec.corps.lignes[0].quantite_base === 5000);
  const h = await p.evaluate(() => Math.min(...[...document.querySelectorAll('[data-test="achat-reception"] button, [data-test^="gestion-"] button')].map(e => e.getBoundingClientRect().height).filter(x => x > 0)));
  t(T('boutons ≥ 44 px'), h >= 44);

  // 3. Coupure réseau : dernières données connues, datées, jamais 0
  coupe = true; await p.reload(); await p.waitForSelector('[data-test="vildor-tableau"]', { timeout: 60000 });
  await onglet('couts', '[data-test="gestion-hors-ligne"]');
  t(T('hors ligne : bandeau daté et dernières données connues (1,17 €)'), (await txt('[data-test="gestion-hors-ligne"]')).includes('Dernières données connues') && (await txt('[data-test="gestion-couts"]')).includes('1,17'));
  await p.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('vildor-gestion')).forEach(k => localStorage.removeItem(k)));
  await p.reload(); await p.waitForSelector('[data-test="vildor-tableau"]', { timeout: 60000 });
  await onglet('couts', '[data-test="gestion-hors-ligne"]');
  t(T('hors ligne sans cache : aucun chiffre (pas de 0 inventé)'), !(await p.isVisible('[data-test="couts-recette"]')) && (await txt('[data-test="gestion-hors-ligne"]')).includes('Aucune donnée connue'));
  t(T('aucune erreur JavaScript'), erreurs.length === 0); if (erreurs.length) console.log(erreurs.slice(0, 3));
  await b.close();
}
(async () => {
  await scenario('iPhone 13', devices['iPhone 13']);
  await scenario('Pixel 7', devices['Pixel 7']);
  console.log(`RÉSULTAT : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
