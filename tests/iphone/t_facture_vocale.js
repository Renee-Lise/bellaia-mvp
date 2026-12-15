// « Prépare une facture pour … avec … » : brouillon prérempli dans Documents & factures — SIMULATEUR iPhone 13 (pas un iPhone réel).
// Données SYNTHÉTIQUES (mock). Rien n'est enregistré ni émis par le test.
const { chromium, devices } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:3160'; const MOCK = 'http://localhost:54337'; const D = process.argv[2] || null;
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; console.log(v ? '✅' : '❌', nom); };
const F = '00000000-0000-0000-0000-0000000000f0';
const jwt = sub => { const b = o => Buffer.from(JSON.stringify(o)).toString('base64url'); return `${b({ alg: 'HS256' })}.${b({ role: 'authenticated', sub, iss: MOCK + '/auth/v1', exp: Math.floor(Date.now() / 1000) + 7200 })}.x`; };
(async () => {
  await fetch(MOCK + '/rest/v1/bellaia_pieces', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type: 'facture', bu: 'ODYSSEE', statut: 'brouillon', objet: 'Ancienne', date_document: '2026-12-01', destinataire: { nom: 'Cliente Test', ville: 'Cayenne', adresse: '1 rue Exemple' }, lignes: [], champs: {}, historique: [] }) });
  const avant = (await (await fetch(MOCK + '/rest/v1/bellaia_pieces?select=*')).json()).length;
  const b = await chromium.launch();
  const c = await b.newContext({ ...devices['iPhone 13'] });
  await c.addInitScript(([u, tk]) => {
    localStorage.setItem('bellaia_user', JSON.stringify(u)); localStorage.setItem('bellaia_token', tk); localStorage.setItem('bellaia_brief_vu', new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10)); localStorage.setItem('bellaia_expiry', String(Math.floor(Date.now() / 1000) + 7000));
    localStorage.setItem('bellaia-nav', JSON.stringify({ 'f:fondatrice': { v: 'administratif', t: Date.now() } }));
    if (!sessionStorage.getItem('deja')) { sessionStorage.setItem('deja', '1'); sessionStorage.setItem('bellaia_brouillon_piece', JSON.stringify({ type: 'facture', client: 'Cliente Test', lignes: [{ designation: 'Crèmes ADEUS', qte: 2, pu: 35 }], bu: 'ODYSSEE', texte: 'prépare une facture pour Cliente Test avec deux crèmes ADEUS à 35 € l\'unité chez Bella\'Odyssée' })); }
  }, [{ id: F, role: 'fondatrice', prenom: 'Fondatrice' }, jwt(F)]);
  const p = await c.newPage();
  await p.goto(BASE + '/');
  const vu = await p.waitForSelector('[data-testid="doc-preparation-vocale"]', { timeout: 60000 }).catch(() => null);
  t('brouillon ouvert automatiquement dans Documents & factures', !!vu);
  const txt = vu ? await vu.innerText() : '';
  t('résumé : 2 × Crèmes ADEUS à 35 €, total 70 €', /2 × Crèmes ADEUS à 35,00 €/.test(txt) && /70,00 €/.test(txt));
  t('cliente retrouvée avec son adresse (aucune ressaisie demandée pour l\'adresse)', !/Adresse de facturation/.test(txt) && (await p.getByTestId('dest-ville').inputValue()) === 'Cayenne'); // 15/12 : identifiant stable (libellé « Commune »)
  t('seules les informations manquantes sont demandées (date de vente)', /Date de la vente/.test(txt));
  t('rien n\'est émis : statut brouillon, mention explicite', /Rien n'est émis/.test(txt));
  if (D) await p.screenshot({ path: `${D}/fv01_brouillon_vocal.png`, fullPage: true });
  const apres = (await (await fetch(MOCK + '/rest/v1/bellaia_pieces?select=*')).json()).length;
  t('aucun enregistrement automatique (la fondatrice enregistre elle-même)', apres === avant);
  await b.close();
  console.log(`${ok}/${n} facture vocale (simulateur iPhone 13)`); process.exit(ok === n ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
