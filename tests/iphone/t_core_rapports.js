// Core › Rapports et tâches — SIMULATEURS iPhone 13 et Pixel 7. Base simulée (page.route) : aucune donnée réelle.
// Usage : node tests/iphone/t_core_rapports.js   (application sur :3160, NEXT_PUBLIC_SUPABASE_URL=http://localhost:54337)
const { chromium, devices } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:3160';
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; else console.log('ÉCHEC', nom); };
const lignes = (avec0150) => [
  { id: 'a1', cle: 'apercu_boutiques', titre: 'Valider la refonte des boutiques clientes', statut: 'a_faire', priorite: 1, historique: [] },
  { id: 'a2', cle: 'sumup_vildor', titre: "Paiements SumUp de Vil'Dor indépendants", statut: 'a_faire', priorite: 2, historique: [] },
  { id: 'a3', cle: 'food_couts', titre: 'Coûts réels des ingrédients', statut: 'en_cours', priorite: 2, historique: [] },
].map(a => avec0150 ? { ...a, identifiant: 'ACT-' + a.id.slice(1).padStart(4, '0'), etape_livraison: 'cahier_des_charges', preuves: [] } : a);
const RAPPORT = `Boutiques clientes : refonte des boutiques clientes déployée en production, commit 0b3c20a, tests 26/26.
Paiements SumUp Vil'Dor : assistant développé et testé sur simulateurs, tests 64/64, commit 7fbb38c.`;
async function scenario(nomAppareil, appareil, avec0150) {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...appareil }); const p = await ctx.newPage();
  const erreurs = []; p.on('pageerror', e => erreurs.push(String(e)));
  let DATA = lignes(avec0150); const patchs = []; let coupe = false; let evts = 0;
  await p.route('http://localhost:54337/**', async r => {
    const u = new URL(r.request().url()); const m = r.request().method();
    if (u.pathname.endsWith('/rpc/mes_acces')) return r.fulfill({ status: 200, json: { fondatrice: true, roles: [], permissions: [], hote_bsh: false } });
    if (u.pathname.endsWith('/bellaia_actions')) {
      if (coupe) return r.abort('internetdisconnected');
      if (m === 'GET') return r.fulfill({ status: 200, json: DATA });
      if (m === 'PATCH') { const id = u.searchParams.get('id').replace('eq.', ''); const corps = r.request().postDataJSON(); patchs.push({ id, corps }); DATA = DATA.map(a => a.id === id ? { ...a, ...corps } : a); return r.fulfill({ status: 200, json: DATA.filter(a => a.id === id) }); }
    }
    if (u.pathname.endsWith('/bellaia_rapports')) return avec0150 ? r.fulfill({ status: 201, body: '' }) : r.fulfill({ status: 404, json: { code: '42P01', message: 'relation does not exist' } });
    return r.fulfill({ status: 200, json: [] });
  });
  const T = s => `[${nomAppareil}${avec0150 ? ' · 0150' : ''}] ${s}`;
  await p.goto(BASE + '/apercu/core-rapports'); await p.waitForSelector('[data-test="core-compteurs"]', { timeout: 90000 });
  await p.waitForFunction(() => document.querySelector('[data-test="core-compteurs"]').textContent.includes('À traiter'));
  await p.evaluate(() => window.addEventListener('bellaia:actions-maj', () => { window.__evts = (window.__evts || 0) + 1; }));
  const cpt = async () => (await p.textContent('[data-test="core-compteurs"]')).replace(/\s+/g, ' ');
  t(T('compteurs : 2 à traiter, 1 en cours'), /À traiter\s*2/.test(await cpt()) && /En cours\s*1/.test(await cpt()));
  await p.fill('[data-test="core-texte"]', RAPPORT); await p.click('[data-test="core-analyser"]');
  const idB = avec0150 ? 'ACT-0001' : 'apercu_boutiques', idS = avec0150 ? 'ACT-0002' : 'sumup_vildor';
  await p.waitForSelector(`[data-test="core-prop-${idB}"]`);
  const txtB = await p.textContent(`[data-test="core-prop-${idB}"]`);
  t(T('proposition « déployé » prouvée par commit, classée « su »'), txtB.includes('Déployé') && txtB.includes('0b3c20a') && txtB.includes('Su'));
  t(T('seconde proposition « testé » avec preuve 64/64'), (await p.textContent(`[data-test="core-prop-${idS}"]`)).includes('64/64'));
  // Accepter « testé »
  await p.click(`[data-test="core-accepter-${idS}"]`); await p.waitForSelector('[role="status"]');
  const pa = patchs.find(x => x.id === 'a2');
  t(T(avec0150 ? 'accepter : étape « testé », preuves, vérification' : 'accepter sans 0150 : historique seulement'), avec0150 ? pa.corps.etape_livraison === 'teste' && pa.corps.preuves.length >= 1 && !!pa.corps.verifie_le : Object.keys(pa.corps).join() === 'historique' && /0150/.test(pa.corps.historique[0].note));
  t(T('accepter : statut inchangé, compteur inchangé'), !('statut' in pa.corps) && /À traiter\s*2/.test(await cpt()));
  // Clôturer « déployé » avec confirmation
  p.once('dialog', d => d.accept()); await p.click(`[data-test="core-cloturer-${idB}"]`);
  await p.waitForFunction(() => /À traiter\s*1/.test(document.querySelector('[data-test="core-compteurs"]').textContent.replace(/\s+/g, ' ')));
  const pc = patchs.find(x => x.id === 'a1');
  t(T('clôture : statut fait, résolue, historique de la décision'), pc.corps.statut === 'fait' && !!pc.corps.resolu_le && pc.corps.historique.at(-1).rapprochement === 'cloturer');
  t(T('compteur actualisé (2 → 1) et badge prévenu'), (await p.evaluate(() => window.__evts || 0)) === 1);
  t(T('aucune action modifiée sans geste (2 écritures exactement)'), patchs.length === 2);
  // Rapport conservé (0150) / message clair (sans 0150)
  await p.click('[data-test="core-conserver"]'); await p.waitForTimeout(300);
  t(T('conservation du rapport'), (await p.textContent('[role="status"]')).includes(avec0150 ? 'conservé' : '0150'));
  // Hors ligne : dernières données connues, datées, jamais 0
  coupe = true; await p.reload(); await p.waitForSelector('[data-test="core-hors-ligne"]');
  t(T('hors ligne : données connues datées (1 à traiter), pas de « 0 »'), /À traiter\s*1/.test(await cpt()));
  const deborde = await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  t(T('aucun débordement horizontal'), !deborde);
  t(T('aucune erreur JavaScript'), erreurs.length === 0); if (erreurs.length) console.log(erreurs.slice(0, 3));
  // Sans cache ni réseau : aucun chiffre
  await ctx.clearCookies(); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(1500);
  t(T('ni réseau ni cache : aucun chiffre affiché'), (await cpt()).includes('aucun chiffre'));
  await b.close();
}
async function automatique(nomAppareil, appareil) {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...appareil }); const p = await ctx.newPage();
  const erreurs = []; p.on('pageerror', e => erreurs.push(String(e)));
  let DATA = lignes(true); const patchs = [];
  const RB = { genere_le: '2026-11-30T15:00:00Z', production: '0b3c20a', depot: 'https://github.com/x/y', commits: [
    { hash: 'abc1234', date: '', sujet: 'Boutiques clientes : refonte des boutiques clientes développée et testée, tests 26/26', corps: '' },
    { hash: 'def5678', date: '', sujet: "Paiements SumUp de Vil'Dor indépendants déployés en production", corps: '' } ] };
  await p.route('**/core/rapport-branche.json', r => r.fulfill({ status: 200, json: RB }));
  await p.route('http://localhost:54337/**', async r => {
    const u = new URL(r.request().url()); const m = r.request().method();
    if (u.pathname.endsWith('/rpc/mes_acces')) return r.fulfill({ status: 200, json: { fondatrice: true, roles: [], permissions: [], hote_bsh: false } });
    if (u.pathname.endsWith('/bellaia_actions')) {
      if (m === 'GET') return r.fulfill({ status: 200, json: DATA });
      if (m === 'PATCH') { const id = u.searchParams.get('id').replace('eq.', ''); const corps = r.request().postDataJSON(); patchs.push({ id, corps }); DATA = DATA.map(a => a.id === id ? { ...a, ...corps } : a); return r.fulfill({ status: 200, json: DATA.filter(a => a.id === id) }); }
    }
    return r.fulfill({ status: 200, json: [] });
  });
  const T = s => `[${nomAppareil} · automatique] ${s}`;
  await p.goto(BASE + '/apercu/core-rapports'); await p.waitForSelector('[data-test="core-auto"]', { timeout: 90000 });
  t(T('relevé des commits non déployés affiché (2, production 0b3c20a)'), (await p.textContent('[data-test="core-auto"]')).includes('0b3c20a'));
  await p.waitForFunction(() => document.querySelector('[data-test="core-compteurs"]').textContent.includes('À traiter'));
  await p.click('[data-test="core-analyser-auto"]'); await p.waitForSelector('[data-test="core-groupes"]');
  const g = await p.textContent('[data-test="core-groupes"]');
  t(T('groupes : 1 sûre, 1 à vérifier (déployé non prouvé)'), g.includes('1 sûre') && g.includes('1 à vérifier'));
  t(T('« déployé » sur commit de branche : ni acceptation ni clôture possibles'), !(await p.isVisible('[data-test="core-cloturer-ACT-0002"]')) && await p.isDisabled('[data-test="core-accepter-ACT-0002"]'));
  t(T('preuve : lien vers le commit du dépôt public'), (await p.getAttribute(`[data-test="core-prop-ACT-0001"] a`, 'href')) === 'https://github.com/x/y/commit/abc1234');
  p.once('dialog', d => d.accept()); await p.click('[data-test="core-accepter-sures"]');
  await p.waitForFunction(() => /Décision : acceptée/.test(document.querySelector('[data-test="core-prop-ACT-0001"]').textContent));
  t(T('acceptation groupée : 1 écriture, étape « testé », aucune clôture'), patchs.length === 1 && patchs[0].corps.etape_livraison === 'teste' && !('statut' in patchs[0].corps));
  t(T('aucun débordement / aucune erreur JavaScript'), !(await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)) && erreurs.length === 0);
  await b.close();
}
(async () => {
  await automatique('iPhone 13', devices['iPhone 13']);
  await automatique('Pixel 7', devices['Pixel 7']);
  await scenario('iPhone 13', devices['iPhone 13'], false);
  await scenario('Pixel 7', devices['Pixel 7'], false);
  await scenario('iPhone 13', devices['iPhone 13'], true);
  console.log(`RÉSULTAT : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
