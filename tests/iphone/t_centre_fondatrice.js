// Centre de direction de la fondatrice — SIMULATEURS (320 px, iPhone 13, Pixel 7). Base simulée : aucune donnée réelle.
// Usage : node tests/iphone/t_centre_fondatrice.js   (application sur :3160)
const { chromium, devices } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:3160';
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; else console.log('ÉCHEC', nom); };
const DATA = {
  v_dashboard_finances: [{ ca_facture_mois: 4200, encaisse_mois: 3100, total_en_attente: 900, nb_factures_retard: 1 }],
  v_dashboard_crm: [{ nb_clientes_actives: 37, nb_prospects: 5 }],
  bellaia_commandes: [{ id: 'c1', total: 120, statut: 'payee' }, { id: 'c2', total: 80, statut: 'annulee' }],
  v_stocks_critiques: [{ id: 's1', nom: 'Farine T55 (fictif)', quantite: 2, quantite_min: 5 }],
  bellaia_actions: [{ id: 'a1', titre: 'Décision fictive prioritaire', priorite: 1, statut: 'a_faire', univers: 'FOOD' }, { id: 'a2', titre: 'Décision fictive', priorite: 2, statut: 'a_faire', univers: 'BSH' }],
  v_calendar_upcoming: [{ id: 'e1', titre: 'Échéance fictive', date_debut: '2026-12-05' }],
  business_units: [{ code: 'FOOD', nom: "Bella'Food", statut: 'actif', ordre: 1 }, { code: 'BSH', nom: 'Secret Home', statut: 'actif', ordre: 2 }],
};
async function scenario(nom, ctxOpts) {
  const b = await chromium.launch(); const ctx = await b.newContext(ctxOpts); const p = await ctx.newPage();
  const erreurs = []; p.on('pageerror', e => erreurs.push(String(e)));
  let coupe = false;
  await p.route('http://localhost:54337/**', r => {
    const u = new URL(r.request().url());
    if (u.pathname.endsWith('/rpc/mes_acces')) return r.fulfill({ status: 200, json: { fondatrice: true, roles: [], permissions: [], hote_bsh: false } });
    if (coupe) return r.abort('internetdisconnected');
    return r.fulfill({ status: 200, json: DATA[u.pathname.split('/').pop()] || [] });
  });
  await p.route('**/core/rapport-branche.json', r => r.fulfill({ status: 200, json: { genere_le: '2026-11-30T15:00:00Z', production: '0b3c20a', commits: [{}, {}, {}] } }));
  const T = s => `[${nom}] ${s}`;
  const corps = async () => (await p.textContent('[data-test="pf-centre"]')).replace(/\s+/g, ' ');
  const deborde = () => p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  await p.goto(BASE + '/apercu/centre-fondatrice'); await p.waitForSelector('[data-test="pf-bloc-indicateurs"]', { timeout: 90000 });
  t(T('indicateurs réels affichés (37 clientes, 2 commandes)'), (await corps()).includes('37') && /Commandes du mois\s*2/.test(await corps()));
  t(T('ordre par défaut : indicateurs puis actions'), await p.evaluate(() => [...document.querySelectorAll('[data-test^="pf-bloc-"]')].map(e => e.dataset.test).slice(0, 2).join()) === 'pf-bloc-indicateurs,pf-bloc-actions');
  t(T('aucun débordement horizontal'), !(await deborde()));
  t(T('bloc Core : 3 développements non déployés, production 0b3c20a'), /3 développement\(s\)[\s\S]*non déployé[\s\S]*0b3c20a/.test(await p.textContent('[data-test="pf-core"]')));
  // Personnalisation
  await p.click('[data-test="pf-personnaliser"]'); await p.waitForSelector('[data-test="pf-edition"]');
  t(T('mode personnalisation sans débordement'), !(await deborde()));
  const h = await p.evaluate(() => Math.min(...[...document.querySelectorAll('[data-test="pf-edition"] button')].map(e => e.getBoundingClientRect().height)));
  t(T('boutons de réglage ≥ 36 px (≥ 44 pour blocs)'), h >= 36);
  for (let i = 0; i < 5; i++) await p.click('[data-test="pf-monter-agenda"]');
  await p.click('[data-test="pf-voir-univers"]'); await p.click('[data-test="pf-choix-core"]'); await p.click('[data-test="pf-personnaliser"]');
  t(T('agenda monté en premier, univers masqué'), await p.evaluate(() => [...document.querySelectorAll('[data-test^="pf-bloc-"]')][0].dataset.test) === 'pf-bloc-agenda' && !(await p.isVisible('[data-test="pf-bloc-univers"]')));
  await p.reload(); await p.waitForSelector('[data-test="pf-bloc-agenda"]');
  t(T('réglages conservés après rechargement'), await p.evaluate(() => [...document.querySelectorAll('[data-test^="pf-bloc-"]')][0].dataset.test) === 'pf-bloc-agenda' && await p.isVisible('[data-test="pf-rac-core"]'));
  await p.click('[data-test="pf-rac-core"]');
  t(T('raccourci « Core » ouvre l\'écran'), (await p.evaluate(() => window.__ouvert)) === 'core');
  // Hors ligne avec données connues : valeurs datées, jamais 0
  coupe = true; await p.reload(); await p.waitForSelector('[data-test="pf-hors-ligne"]');
  t(T('hors ligne : dernières données connues (37) et bandeau daté'), (await corps()).includes('37') && /dernières données connues du \d/.test(await p.textContent('[data-test="pf-hors-ligne"]')));
  // Hors ligne sans données connues : « — », jamais 0
  await p.evaluate(() => localStorage.removeItem('bellaia_centre_cache')); await p.reload(); await p.waitForSelector('[data-test="pf-hors-ligne"]');
  const c = await corps();
  t(T('hors ligne sans cache : « — » et « indisponible », aucun 0 inventé'), c.includes('—') && c.includes('indisponible') && !/Clientes actives\s*0/.test(c) && !/Commandes du mois\s*0/.test(c) && !c.includes('Aucun stock critique'));
  t(T('aucune erreur JavaScript'), erreurs.length === 0); if (erreurs.length) console.log(erreurs.slice(0, 3));
  await b.close();
}
(async () => {
  await scenario('320 px', { viewport: { width: 320, height: 640 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  await scenario('iPhone 13', devices['iPhone 13']);
  await scenario('Pixel 7', devices['Pixel 7']);
  console.log(`RÉSULTAT : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
