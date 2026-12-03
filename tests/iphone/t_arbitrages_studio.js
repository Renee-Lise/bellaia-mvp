// Writing Studio › Arbitrages — SIMULATEURS iPhone 13 et Pixel 7. Textes FICTIFS ; base simulée (page.route).
// Usage : node tests/iphone/t_arbitrages_studio.js   (application sur :3160)
const { chromium, devices } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:3160';
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; else console.log('ÉCHEC', nom); };
const OEUVRE = { id: 'o1', titre: 'Œuvre fictive', type: 'roman', origine: 'idee', parametres: {}, avertissements: [], statut: 'ecriture', prive: true, updated_at: '2026-11-30T08:00:00Z' };
const ARB = { id: 'r1', oeuvre_id: 'o1', sujet: 'Ordre des scènes 3 et 4 (fictif)', statut: 'ouvert', priorite: 1, historique: [],
  options: [{ cle: 'A', libelle: 'Version A', texte: 'Elle ouvre la porte et voit la lettre sur la table.' }, { cle: 'B', libelle: 'Version B', texte: 'Elle ouvre la porte et trouve la lettre cachée sous la table.' }] };
async function scenario(nomAppareil, appareil, mode) {
  const b = await chromium.launch(); const p = await (await b.newContext({ ...appareil })).newPage();
  const erreurs = []; p.on('pageerror', e => erreurs.push(String(e)));
  const ecritures = []; let arbs = [JSON.parse(JSON.stringify(ARB))];
  await p.route((process.env.SUPA || 'http://localhost:54337') + '/**', async r => {
    const u = new URL(r.request().url()); const meth = r.request().method(); const table = u.pathname.split('/').pop();
    if (u.pathname.endsWith('/rpc/mes_acces')) return r.fulfill({ status: 200, json: { fondatrice: true, roles: [], permissions: [], hote_bsh: false } });
    if (mode === 'simulation') return r.fulfill({ status: 404, json: { message: 'absent' } });
    if (u.pathname.endsWith('/rpc/ss_studio')) return r.fulfill({ status: 200, json: true });
    if (table === 'ss_oeuvres') return r.fulfill({ status: 200, json: [OEUVRE] });
    if (table === 'ss_arbitrages') {
      if (meth === 'GET') return r.fulfill({ status: 200, json: arbs });
      const corps = r.request().postDataJSON(); ecritures.push({ meth, corps });
      if (meth === 'PATCH') { arbs = arbs.map(a => ({ ...a, ...corps, historique: [...a.historique, { le: new Date().toISOString(), statut: corps.statut, decision: corps.decision }] })); return r.fulfill({ status: 200, json: arbs }); }
      if (meth === 'POST') { const c = { ...corps, historique: [] }; arbs.push(c); return r.fulfill({ status: 201, json: [c] }); }
    }
    return r.fulfill({ status: 200, json: [] });
  });
  const T = s => `[${nomAppareil} · ${mode}] ${s}`;
  await p.goto(BASE + '/apercu/secret-stories'); await p.waitForSelector('text=Votre atelier', { timeout: 90000 });
  if (mode === 'simulation') {
    await p.click('[data-test="module-Manuscrits et chapitres"]'); await p.click('text=Créer un nouvel ouvrage');
    const titre = await p.$('input'); if (titre) await titre.fill('Ouvrage fictif');
    await (await p.$('button:has-text("Créer")')).click(); await p.waitForSelector('text=Ouvrage créé');
  } else {
    await p.click('[data-test="module-Manuscrits et chapitres"]'); await p.waitForSelector('text=Chapitres', { timeout: 8000 });
  }
  await p.click('button:has-text("Arbitrages")'); await p.waitForSelector('[data-test="ss-arbitrages"]');
  if (mode === 'simulation') {
    t(T('mode local signalé (rien n\'est enregistré)'), await p.isVisible('[data-test="ss-arb-local"]'));
    await p.click('[data-test="ss-arb-nouveau"]');
    await p.fill('[data-test="ss-arb-sujet"]', ARB.sujet); await p.fill('[data-test="ss-arb-a"]', ARB.options[0].texte); await p.fill('[data-test="ss-arb-b"]', ARB.options[1].texte);
    await p.click('[data-test="ss-arb-creer"]'); await p.waitForSelector('[data-test="ss-arb-ligne"]');
    t(T('arbitrage créé avec deux versions'), (await p.textContent('[data-test="ss-arb-ligne"]')).includes('2 versions'));
  } else {
    // La liste est lue en base de façon asynchrone : on attend le chargement (8 s au plus) au lieu de lire trop tôt.
    await p.waitForFunction(() => /1/.test(document.querySelector('[data-test="ss-arb-resume"]')?.textContent || ''), null, { timeout: 8000 }).catch(() => {});
    t(T('base privée : arbitrages chargés, pas de mode local'), !(await p.isVisible('[data-test="ss-arb-local"]')) && (await p.textContent('[data-test="ss-arb-resume"]')).includes('1'));
  }
  await p.click('[data-test="ss-arb-ligne"]'); await p.waitForSelector('[data-test="ss-arb-diff"]');
  const diff = await p.innerHTML('[data-test="ss-arb-diff"]');
  t(T('comparaison A/B : passages retirés et ajoutés surlignés'), diff.includes('line-through') && diff.includes('trouve') && diff.includes('cachée'));
  t(T('statistiques de similarité'), /\d+ % de texte commun/.test(await p.textContent('[data-test="ss-arb-stats"]')));
  await p.click('[data-test="ss-arb-retenir-B"]'); await p.waitForSelector('[role="status"]');
  t(T('sans justification : décision refusée'), (await p.textContent('[role="status"]')).includes('raison') && (await p.textContent('[data-test="ss-arb-ligne"]')).includes('Ouvert'));
  await p.fill('[data-test="ss-arb-justif"]', 'Plus cohérent avec la chronologie (fictif)');
  await p.click('[data-test="ss-arb-retenir-B"]'); await p.waitForFunction(() => document.querySelector('[data-test="ss-arb-ligne"]').textContent.includes('Tranché'));
  t(T('décision : B retenue, versions conservées'), (await p.textContent('[data-test="ss-arb-ligne"]')).includes('retenue : B') && (await p.textContent('[data-test="ss-arb-ligne"]')).includes('2 versions'));
  if (mode === 'base') {
    const w = ecritures.find(x => x.meth === 'PATCH');
    t(T('écriture : statut tranché + décision + justification, versions envoyées intactes, historique laissé à la base'), w && w.corps.statut === 'tranche' && w.corps.decision === 'B' && w.corps.options.length === 2 && !('historique' in w.corps));
  }
  t(T('aucun débordement horizontal'), !(await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)));
  t(T('aucune erreur JavaScript'), erreurs.length === 0); if (erreurs.length) console.log(erreurs.slice(0, 3));
  await b.close();
}
(async () => {
  await scenario('iPhone 13', devices['iPhone 13'], 'simulation');
  await scenario('Pixel 7', devices['Pixel 7'], 'simulation');
  await scenario('iPhone 13', devices['iPhone 13'], 'base');
  console.log(`RÉSULTAT : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
