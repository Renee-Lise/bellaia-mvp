// Vil'Dor Pâtisse — nouveau tableau de bord d'accueil. SIMULATEURS iPhone 13 et Pixel 7 (base simulée, données fictives).
const { chromium, devices } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:3160';
const SB = process.env.SB_URL || 'http://localhost:54337';
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; else console.log('ÉCHEC', nom); };
const auj = new Date().toISOString().slice(0, 10); const demain = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
const DATA = {
  bellaia_organisations: [{ id: 'org-vd', nom_commercial: "Vil'Dor Pâtisse (fictif)", statut_admin: 'en_creation', ventes_actives: false, siret: null, type: 'partenaire' }],
  bellaia_autorisations: [], bellaia_documents_partenaire: [{ id: 'd1', categorie: 'assurance', statut: 'a_verifier', titre: 'Assurance', created_at: auj }],
};
const RPC = {
  partenaire_mes_commandes: [
    { id: 'c1', reference: 'CMD-1', statut: 'envoyee', date_retrait: auj, part_fournisseur_centimes: 4500, simulation: false, lignes: [{ quantite: 2, nom: 'Bûche fictive' }], created_at: auj },
    { id: 'c2', reference: 'CMD-2', statut: 'confirmee', date_retrait: demain, part_fournisseur_centimes: 3000, simulation: false, lignes: [{ quantite: 1, nom: 'Galette fictive' }], created_at: auj },
    { id: 'c3', reference: 'SIM-1', statut: 'confirmee', date_retrait: demain, part_fournisseur_centimes: 9999, simulation: true, lignes: [], created_at: auj },
  ],
  partenaire_mes_produits: [{ id: 'p1', nom: 'Bûche fictive', famille: 'Bûches', prix_fournisseur_centimes: 2250, nb_parts: 8, parfums: [], allergenes: {} }],
};
async function scenario(nom, appareil) {
  const b = await chromium.launch(); const p = await (await b.newContext({ ...appareil })).newPage();
  const erreurs = []; p.on('pageerror', e => erreurs.push(String(e)));
  let coupeRpc = false;
  await p.route(SB + '/**', r => {
    const u = new URL(r.request().url()); const fin = u.pathname.split('/').pop();
    if (fin === 'mes_acces') return r.fulfill({ status: 200, json: { fondatrice: true, roles: [], permissions: [], hote_bsh: false } });
    if (u.pathname.includes('/rpc/')) return coupeRpc ? r.abort('internetdisconnected') : r.fulfill({ status: 200, json: RPC[fin] ?? [] });
    return r.fulfill({ status: 200, json: DATA[fin] || [] });
  });
  const T = s => `[${nom}] ${s}`;
  await p.goto(BASE + '/apercu/vildor?prenom=Elsa'); await p.waitForSelector('[data-test="vildor-tableau"]', { timeout: 120000 });
  await p.waitForFunction(() => !document.querySelector('[data-test="tuile-a-confirmer"]')?.textContent?.includes('—'), null, { timeout: 15000 }).catch(() => {});
  t(T('bonjour personnalisé'), /(Bonjour|Bel après-midi|Bonsoir) Elsa/.test(await p.textContent('[data-test="vildor-salut"]')));
  t(T('accueil sans formulaire administratif (autorisations en indicateur)'), await p.isVisible('[data-test="vildor-indicateur-autorisations"]') && !(await p.isVisible('text=Activation progressive')));
  t(T('mode préparation signalé sans bloquer'), await p.isVisible('[data-test="vildor-mode-preparation"]'));
  t(T('commandes à confirmer = 1'), (await p.textContent('[data-test="tuile-a-confirmer"]')).includes('1'));
  t(T('retraits du jour = 1'), (await p.textContent('[data-test="tuile-retraits"]')).includes('1'));
  const attendu = demain.slice(0, 7) === auj.slice(0, 7) ? '75,00' : '45,00';
  t(T(`rémunération du mois hors simulations = ${attendu} €`), new RegExp(attendu + '\\s€').test((await p.textContent('[data-test="tuile-remuneration"]')).replace(/ | /g, ' ')));
  t(T('documents : 1 à vérifier'), (await p.textContent('[data-test="tuile-documents"]')).includes('1 à vérifier'));
  t(T('modules non encore construits annoncés honnêtement'), (await p.textContent('[data-test="vildor-a-construire"]')).includes('En construction'));
  await p.click('[data-test="tuile-retraits"]'); await p.waitForSelector('[data-test="vildor-planning"]');
  t(T('planning : retraits à venir groupés par jour'), (await p.textContent('[data-test="vildor-planning"]')).includes('CMD-1') && (await p.textContent('[data-test="vildor-planning"]')).includes('CMD-2'));
  await p.click('[data-test="vildor-onglet-statistiques"]'); await p.waitForSelector('[data-test="vildor-statistiques"]');
  const st = (await p.textContent('[data-test="vildor-statistiques"]')).replace(/ | /g, ' ');
  t(T('statistiques : 2 commandes réelles, simulation exclue du calcul'), st.includes('Commandes réelles2') && /75,00\s€/.test(st) && st.includes('Simulations (hors calcul)1'));
  await p.click('[data-test="vildor-indicateur-autorisations"]').catch(async () => { await p.click('[data-test="vildor-onglet-accueil"]'); await p.click('[data-test="vildor-indicateur-autorisations"]'); });
  await p.click('[data-test="vildor-onglet-entreprise"]');
  t(T('autorisations dans leur rubrique dédiée'), await p.isVisible('text=Activation progressive'));
  await p.click('[data-test="vildor-onglet-paiements"]');
  t(T('finances & SumUp accessibles depuis la navigation'), await p.waitForSelector('[data-test="moyens-paiement"]', { timeout: 15000 }).then(() => true).catch(() => false));
  t(T('aucun débordement horizontal'), !(await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)));
  const h = await p.evaluate(() => Math.min(...[...document.querySelectorAll('[data-test^="vildor-onglet-"]')].map(e => e.getBoundingClientRect().height)));
  t(T('onglets ≥ 40 px (cible tactile)'), h >= 40);
  // Coupure réseau : jamais de faux zéro
  coupeRpc = true; await p.reload(); await p.waitForSelector('[data-test="vildor-tableau"]', { timeout: 60000 }); await p.waitForTimeout(2500);
  t(T('coupure réseau : « — » au lieu de 0 pour les commandes'), (await p.textContent('[data-test="tuile-a-confirmer"]')).includes('—'));
  await p.click('[data-test="vildor-onglet-planning"]');
  t(T('coupure réseau : planning signalé indisponible'), await p.isVisible('text=Planning indisponible'));
  t(T('aucune erreur JavaScript'), erreurs.length === 0); if (erreurs.length) console.log(erreurs.slice(0, 3));
  await b.close();
}
(async () => { await scenario('iPhone 13', devices['iPhone 13']); await scenario('Pixel 7', devices['Pixel 7']); console.log(`RÉSULTAT : ${ok}/${n}`); process.exit(ok === n ? 0 : 1); })().catch(e => { console.error(e); process.exit(1); });
