// Bellaïa Caisse — SIMULATEUR Chromium iPhone 13 (pas un iPhone réel). Catalogue FICTIF servi par page.route.
// Cas 1 : table de caisse absente (production sans 0165) → mode entraînement, rien n'est enregistré.
// Cas 2 : table présente (bellaia-test) → ouverture, vente en espèces avec rendu, annulation, clôture.
// CAISSE_CONFIG=production (compilation VERCEL_ENV=production) : même table présente, la caisse RESTE en entraînement
// (pas de GO encaissements réels) et AUCUNE écriture de caisse ne part vers la base.
const PROD = process.env.CAISSE_CONFIG === 'production';
const { chromium, devices } = require('playwright'); const path = require('path');
const BASE = process.env.BASE || 'http://localhost:3160'; const MOCK = 'http://localhost:54337';
const CAP = path.join(__dirname, '../../docs/caisse/captures'); require('fs').mkdirSync(CAP, { recursive: true });
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; console.log(v ? '✅' : '❌', nom); };
const F = '00000000-0000-0000-0000-0000000000f0';
const jwt = sub => { const b = o => Buffer.from(JSON.stringify(o)).toString('base64url'); return `${b({ alg: 'HS256' })}.${b({ role: 'authenticated', sub, iss: MOCK + '/auth/v1', exp: Math.floor(Date.now() / 1000) + 7200 })}.x`; };
const PRODUITS = [
  { id: 'a1', nom: 'Bokit poulet (fictif)', prix: 7.5, prix_promotion: null, tva: 10, categorie_slug: 'Bokits' },
  { id: 'a2', nom: 'Jus de prune de Cythère (fictif)', prix: 3.5, prix_promotion: null, tva: 5.5, categorie_slug: 'Boissons' },
  { id: 'a3', nom: 'Article sans prix (fictif)', prix: null, prix_promotion: null, tva: null, categorie_slug: 'Boissons' },
];
async function lancer(b, tablePresente) {
  const c = await b.newContext({ ...devices['iPhone 13'] });
  await c.addInitScript(([u, tk]) => { localStorage.setItem('bellaia_user', JSON.stringify(u)); localStorage.setItem('bellaia_token', tk); localStorage.setItem('bellaia_brief_vu', new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10)); localStorage.setItem('bellaia_expiry', String(Math.floor(Date.now() / 1000) + 7000)); }, [{ id: F, role: 'fondatrice', prenom: 'Renée-Lise' }, jwt(F)]);
  const memoire = { sessions: [], ventes: [], ecritures: 0 };
  await c.route('**/rest/v1/catalogue_produits?*', r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(PRODUITS) }));
  await c.route(/\/rest\/v1\/(caisse_sessions|caisse_ventes|rpc\/caisse_cloturer)/, async r => {
    if (!tablePresente) return r.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ code: 'PGRST205', message: "Could not find the table 'public.caisse_sessions' in the schema cache" }) });
    const u = new URL(r.request().url()); const m = r.request().method(); if (m !== 'GET') memoire.ecritures++;
    if (u.pathname.endsWith('caisse_sessions') && m === 'GET') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(memoire.sessions.filter(s => s.statut === 'ouverte')) });
    if (u.pathname.endsWith('caisse_sessions') && m === 'POST') { const s = { id: 's1', ouverte_le: new Date().toISOString(), statut: 'ouverte', ...JSON.parse(r.request().postData()) }; memoire.sessions.push(s); return r.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify([s]) }); }
    if (u.pathname.endsWith('caisse_ventes') && m === 'GET') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(u.search.includes('numero=like') ? [] : memoire.ventes) });
    if (u.pathname.endsWith('caisse_ventes') && m === 'POST') { const v = { id: `v${memoire.ventes.length + 1}`, cree_le: new Date().toISOString(), ...JSON.parse(r.request().postData()) }; v.numero = `C-20261211-000${memoire.ventes.length + 1}`; memoire.ventes.push(v); return r.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify([v]) }); }
    if (u.pathname.endsWith('caisse_cloturer')) { const s = memoire.sessions[0]; const esp = memoire.ventes.reduce((x, v) => x + v.paiements.filter(p => p.mode === 'especes').reduce((y, p) => y + p.montant_centimes, 0) - (v.rendu_centimes || 0), 0); const a = JSON.parse(r.request().postData());
      Object.assign(s, { statut: 'fermee', attendu_centimes: s.fond_centimes + esp, compte_centimes: a.p_compte, ecart_centimes: a.p_compte - (s.fond_centimes + esp) }); return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(s) }); }
    r.fulfill({ status: 400, body: '{}' });
  });
  const p = await c.newPage(); const err = []; p.on('pageerror', e => err.push(String(e)));
  await p.goto(BASE + '/'); await p.waitForSelector('[data-test="coque-signature"]', { timeout: 90000 });
  await p.locator('[data-test="sig-espace-pilotage"]').click(); await p.locator('[data-test="sig-lien-caisse"]').first().click();
  await p.waitForSelector('[data-test="caisse"]'); await p.waitForTimeout(800);
  return { c, p, err, memoire };
}
(async () => {
  const b = await chromium.launch(); const T = (p, s) => p.locator(`[data-test="${s}"]`);
  // Cas 1 : entraînement
  let { c, p, err } = await lancer(b, false);
  t('caisse ouverte depuis Accueil › Pilotage › Caisse', await T(p, 'caisse').count() === 1);
  t('table absente : mode entraînement annoncé', /aucune vente n'est enregistrée/i.test(await T(p, 'caisse-entrainement').innerText()));
  t('mention « non certifié » visible', /non certifié/.test(await T(p, 'caisse').innerText()));
  t('article sans prix non proposé (prix jamais inventé)', await T(p, 'caisse-article').count() === 2 && /1 article\(s\) sans prix validé/.test(await T(p, 'caisse').innerText()));
  await T(p, 'caisse-article').first().click(); await T(p, 'caisse-article').first().click(); await T(p, 'caisse-article').nth(1).click();
  t('panier : total 18,50 €', (await T(p, 'caisse-total').innerText()) === '18,50 €');
  await p.screenshot({ path: path.join(CAP, 'caisse_vente.png') });
  await T(p, 'caisse-encaisser').click(); await T(p, 'caisse-billet-2000').click();
  t('espèces : rendu 1,50 € et coupures', (await T(p, 'caisse-rendu').innerText()) === '1,50 €' && /1 × 1,00 € \+ 1 × 0,50 €/.test(await T(p, 'caisse-coupures').innerText()));
  await p.screenshot({ path: path.join(CAP, 'caisse_reglement.png') });
  await T(p, 'caisse-valider').click(); await p.waitForSelector('[data-test="caisse-ticket"]');
  t('ticket d\'entraînement : non enregistré', /n'est pas enregistré/.test(await T(p, 'caisse-ticket').innerText()) && /TOTAL  18,50 €/.test(await T(p, 'caisse-ticket').innerText()));
  t('aucune erreur JavaScript (entraînement)', err.length === 0); if (err.length) console.log(err);
  await c.close();
  // Cas 2 : table présente
  let memoire; ({ c, p, err, memoire } = await lancer(b, true));
  if (PROD) {
    t('production sans GO : entraînement forcé même si la table existe', /pas encore autorisés en production/.test(await T(p, 'caisse-entrainement').innerText()) && await T(p, 'caisse-ouverture').count() === 0);
    t('production : pas de bouton pour quitter l\'entraînement', await T(p, 'caisse-bascule-entrainement').count() === 0);
    await T(p, 'caisse-article').first().click(); await T(p, 'caisse-encaisser').click(); await T(p, 'caisse-billet-2000').click(); await T(p, 'caisse-valider').click(); await p.waitForSelector('[data-test="caisse-ticket"]');
    t('production : ticket non enregistré, régime de TVA « à confirmer »', /n'est pas enregistré/.test(await T(p, 'caisse-ticket').innerText()) && /Régime de TVA à confirmer/.test(await T(p, 'caisse-ticket').innerText()));
    t('production : AUCUNE écriture de caisse envoyée à la base', memoire.ecritures === 0);
    t('aucune erreur JavaScript', err.length === 0); if (err.length) console.log(err);
    await b.close(); console.log(`RÉSULTAT : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
  }
  t('caisse fermée : écran d\'ouverture', await T(p, 'caisse-ouverture').count() === 1);
  await T(p, 'caisse-fond').fill('100'); await T(p, 'caisse-ouvrir').click(); await p.waitForTimeout(500);
  await T(p, 'caisse-article').first().click(); await T(p, 'caisse-article').first().click(); await T(p, 'caisse-article').nth(1).click();
  await T(p, 'caisse-encaisser').click(); await T(p, 'caisse-billet-2000').click(); await T(p, 'caisse-valider').click(); await p.waitForSelector('[data-test="caisse-ticket"]');
  t('vente enregistrée (numéro attribué)', /Ticket C-20261211-0001/.test(await T(p, 'caisse-ticket').innerText()) && !/n'est pas enregistré/.test(await T(p, 'caisse-ticket').innerText()));
  await p.screenshot({ path: path.join(CAP, 'caisse_ticket.png') });
  await T(p, 'caisse-onglet-journal').click(); p.once('dialog', d => d.accept()); await p.locator('[data-test="caisse-journal"] button', { hasText: 'Annuler' }).first().click(); await p.waitForSelector('[data-test="caisse-ticket"]');
  t('annulation : ticket « ANNULATION », remboursement espèces net', /ANNULATION — Ticket/.test(await T(p, 'caisse-ticket').innerText()) && /Espèces : −18,50 €/.test(await T(p, 'caisse-ticket').innerText()));
  await T(p, 'caisse-onglet-cloture').click(); await T(p, 'caisse-compte').fill('100');
  t('clôture : attendu 100 € (fond, vente annulée), caisse juste', (await T(p, 'caisse-attendu').innerText()) === '100,00 €' && /caisse juste/.test(await T(p, 'caisse-ecart').innerText()));
  await p.screenshot({ path: path.join(CAP, 'caisse_cloture.png') });
  await T(p, 'caisse-cloturer').click(); await p.waitForTimeout(600);
  t('clôture enregistrée : écart 0,00 €', /écart 0,00 €/.test(await T(p, 'caisse-message').innerText()));
  t('pas de défilement horizontal (390 px)', await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
  t('aucune erreur JavaScript', err.length === 0); if (err.length) console.log(err);
  await b.close(); console.log(`RÉSULTAT : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
