// Panier Bella'Secret Home — parcours cliente complet. SIMULATEUR Chromium iPhone 13 (pas un iPhone réel).
// Base simulée (MOCK_PANIER_BSH=1) reproduisant les règles réelles ; la ROUTE SERVEUR réelle /api/bsh/commandes/create
// est exécutée par le serveur Next (SUPABASE_SERVICE_ROLE_KEY factice). Données FICTIVES.
const { chromium, devices } = require('playwright'); const path = require('path');
const BASE = process.env.BASE || 'http://localhost:3160'; const MOCK = 'http://localhost:54337';
const CAP = path.join(__dirname, '../../docs/boutique/captures'); require('fs').mkdirSync(CAP, { recursive: true });
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; console.log(v ? '✅' : '❌', nom); };
const CLIENTE = '00000000-0000-0000-0000-0000000000a0';
const jwt = sub => { const b = o => Buffer.from(JSON.stringify(o)).toString('base64url'); return `${b({ alg: 'HS256' })}.${b({ role: 'authenticated', sub, iss: MOCK + '/auth/v1', exp: Math.floor(Date.now() / 1000) + 7200 })}.x`; };
const etatBase = async () => (await fetch(MOCK + '/rest/v1/etat_test_panier')).json();
(async () => {
  const b = await chromium.launch(); const c = await b.newContext({ ...devices['iPhone 13'] });
  await c.addInitScript(([tk]) => { localStorage.setItem('bellaia_token', tk); localStorage.setItem('bellaia_expiry', String(Math.floor(Date.now() / 1000) + 7000)); localStorage.setItem('bsh_age_verified', '1'); }, [jwt(CLIENTE)]);
  const p = await c.newPage(); const err = []; p.on('pageerror', e => err.push(String(e)));
  const T = s => p.locator(`[data-test="${s}"]`);
  await p.goto(BASE + '/bsh/espace/panier'); await p.waitForSelector('[data-test="bsh-panier-ligne"]', { timeout: 60000 });
  t('le panier affiche les 4 articles de la cliente (anomalie corrigée)', await T('bsh-panier-ligne').count() === 4);
  t('jamais les articles d\'une autre cliente', !(await T('bsh-panier').innerText()).includes('× 7'));
  const txt = await T('bsh-panier').innerText();
  t('statuts affichés : Disponible, Épuisé, Précommande', /Disponible/.test(txt) && /Épuisé/.test(txt) && /Précommande/.test(txt));
  t('aucune quantité de stock affichée', !/en stock|restant/i.test(txt));
  t('article retiré de la boutique signalé, pas caché', /plus proposé en boutique/.test(txt));
  t('épuisé exclu du total ; total 2 × 49 + 89 = 187,00 €', (await T('bsh-panier-total').innerText()).replace(/\s/g, ' ').includes('187,00'));
  // Quantités
  const ligneDispo = T('bsh-panier-ligne').filter({ hasText: 'Nuisette' });
  await ligneDispo.locator('button').last().click(); await p.waitForTimeout(400);
  t('augmenter la quantité : total 236,00 €', (await T('bsh-panier-total').innerText()).includes('236,00'));
  await ligneDispo.locator('button').first().click(); await p.waitForTimeout(400);
  t('diminuer la quantité : total 187,00 €', (await T('bsh-panier-total').innerText()).includes('187,00'));
  await T('bsh-panier-ligne').filter({ hasText: 'plus proposé' }).locator('button').first().click(); await p.waitForTimeout(400);
  t('supprimer un article', await T('bsh-panier-ligne').count() === 3 && !(await etatBase()).panier.some(l => l.id === 'p4'));
  // Validation : contrôles
  await T('bsh-panier-valider').click();
  t('mode de règlement exigé', /mode de règlement/.test(await T('bsh-panier-message').innerText()));
  await T('bsh-mode-virement').click(); await T('bsh-panier-valider').click();
  t('taille exigée pour un article à plusieurs tailles', /taille/.test(await T('bsh-panier-message').innerText()));
  await T('bsh-panier-taille').selectOption('M');
  await T('bsh-panier-code').fill('BIENVENUE10');
  await p.screenshot({ path: path.join(CAP, 'panier_bsh_validation.png') });
  await T('bsh-panier-valider').click(); await p.waitForSelector('[data-test="bsh-confirmation"]', { timeout: 20000 });
  const conf = await T('bsh-confirmation').innerText();
  t('confirmation avec référence', /BSH-2026-\d{4}/.test(await T('bsh-confirmation-ref').innerText()));
  t('réduction serveur appliquée : 187 − 18,70 = 168,30 €', (await T('bsh-confirmation-total').innerText()).includes('168,30') && /BIENVENUE10/.test(conf));
  t('variante (taille M) et mention précommande sur la commande', /taille M/.test(conf) && /Précommande/.test(conf));
  await p.screenshot({ path: path.join(CAP, 'panier_bsh_confirmation.png') });
  const e1 = await etatBase(); const cmd = e1.commandes[0];
  t('une seule commande, en BROUILLON, créée par la cliente, total serveur', e1.commandes.length === 1 && cmd.statut === 'BROUILLON' && cmd.created_by === CLIENTE && cmd.total === 168.3 && cmd.bu === 'BSH');
  t('articles commandés retirés du panier ; épuisé conservé ; autre cliente intacte', e1.panier.filter(l => l.user_id === CLIENTE).map(l => l.stock_id).join() === '11111111-0000-4000-8000-000000000002' && e1.panier.some(l => l.id === 'pX' && l.quantite === 7));
  t('aucune écriture dans les stocks', e1.ecrituresStocks === 0);
  // Sécurité de la route serveur
  const appel = (corps, jeton = jwt(CLIENTE)) => p.evaluate(async ([c, j]) => { const r = await fetch('/api/bsh/commandes/create', { method: 'POST', headers: { 'Content-Type': 'application/json', ...(j ? { Authorization: 'Bearer ' + j } : {}) }, body: JSON.stringify(c) }); return { s: r.status, d: await r.json() }; }, [corps, jeton]);
  const cle = '22222222-0000-4000-8000-000000000001';
  const r1 = await appel({ idempotency_key: cle, mode_reglement: 'au_retrait', lignes: [{ stock_id: '11111111-0000-4000-8000-000000000003', qte: 1, prix: 0.01 }], total: 0.01 });
  const r2 = await appel({ idempotency_key: cle, mode_reglement: 'au_retrait', lignes: [{ stock_id: '11111111-0000-4000-8000-000000000003', qte: 1 }] });
  t('prix envoyé par le navigateur ignoré (89,00 € recalculés)', r1.s === 200 && r1.d.total === 89);
  t('double envoi : même commande renvoyée, aucun doublon', r2.d.dejaEnregistree === true && r2.d.reference === r1.d.reference && (await etatBase()).commandes.length === 2);
  t('article épuisé refusé par le serveur', (await appel({ idempotency_key: '22222222-0000-4000-8000-000000000002', mode_reglement: 'virement', lignes: [{ stock_id: '11111111-0000-4000-8000-000000000002', qte: 1 }] })).d.refus === 'ARTICLE_EPUISE');
  t('article non public refusé par le serveur', (await appel({ idempotency_key: '22222222-0000-4000-8000-000000000003', mode_reglement: 'virement', lignes: [{ stock_id: '11111111-0000-4000-8000-000000000004', qte: 1 }] })).d.refus === 'ARTICLE_INDISPONIBLE');
  t('sans connexion : refus 401', (await appel({ idempotency_key: '22222222-0000-4000-8000-000000000004', mode_reglement: 'virement', lignes: [] }, null)).s === 401);
  t('aucune donnée interne renvoyée (ni quantité, ni prix d\'achat)', !/quantite"|prix_achat|cout|marge/.test(JSON.stringify(r1.d)));
  // Historique
  await p.goto(BASE + '/bsh/espace/commandes'); await p.waitForTimeout(2500);
  const hist = await p.evaluate(() => document.body.innerText);
  t('historique : la commande apparaît « En attente de paiement » (jamais « payée » sans SumUp)', hist.includes(r1.d.reference) && /En attente de paiement/.test(hist) && !/Payée/.test(hist));
  // Paiement en ligne : honnête quand SumUp n'est pas configuré
  await p.goto(BASE + '/bsh/espace/panier'); await p.waitForTimeout(1500);
  await p.evaluate(async ([j]) => { await fetch('http://localhost:54337/rest/v1/panier_items', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + j }, body: JSON.stringify({ stock_id: '11111111-0000-4000-8000-000000000003', quantite: 1 }) }); }, [jwt(CLIENTE)]);
  await p.reload(); await p.waitForSelector('[data-test="bsh-panier-valider"]', { timeout: 20000 });
  await T('bsh-mode-carte_en_ligne').click(); await T('bsh-panier-valider').click(); await p.waitForSelector('[data-test="bsh-payer"]', { timeout: 20000 });
  await T('bsh-payer').click(); await p.waitForSelector('[data-test="bsh-paiement-message"]', { timeout: 20000 });
  await p.waitForFunction(() => !/Ouverture/.test(document.querySelector('[data-test="bsh-paiement-message"]')?.textContent || 'Ouverture'), null, { timeout: 30000 }).catch(() => {});
  console.log('   message paiement :', await T('bsh-paiement-message').innerText());
  t('carte en ligne indisponible : message honnête, commande conservée', /indisponible|injoignable/.test(await T('bsh-paiement-message').innerText()) && /reste enregistrée/.test(await T('bsh-paiement-message').innerText()));
  // Reprise du paiement depuis l'historique : même commande, aucune nouvelle commande
  const avantReprise = (await etatBase()).commandes.length;
  await p.goto(BASE + '/bsh/espace/commandes'); await p.waitForSelector('[data-test="reprendre-paiement"]', { timeout: 20000 });
  t('commande carte non réglée : bouton « Reprendre le paiement »', await T('reprendre-paiement').count() >= 1);
  await T('reprendre-paiement').first().click(); await p.waitForSelector('[data-test="paiement-message"]', { timeout: 20000 });
  await p.waitForFunction(() => !/Ouverture/.test(document.querySelector('[data-test="paiement-message"]')?.textContent || 'Ouverture'), null, { timeout: 30000 }).catch(() => {});
  t('reprise : message honnête si SumUp indisponible, aucune commande créée', /indisponible|configur|reste enregistrée/i.test(await T('paiement-message').first().innerText()) && (await etatBase()).commandes.length === avantReprise);
  await p.screenshot({ path: path.join(CAP, 'bsh_historique_reprise.png') });
  // Paiement confirmé par le serveur (simulation du webhook SumUp vérifié) → « Payée », plus de bouton, plus de second paiement
  const cmdCarte = (await etatBase()).commandes.find(x => /Carte bancaire en ligne/.test(x.notes || ''));
  await fetch(MOCK + '/rest/v1/etat_test_paiement', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ commande_id: cmdCarte.id, statut: 'reçu', montant: cmdCarte.total }) });
  await p.reload(); await p.waitForTimeout(2500);
  const carte = p.locator('div', { hasText: cmdCarte.reference }).last();
  const hist2 = await p.evaluate(() => document.body.innerText);
  t('paiement confirmé : « Payée » affiché', /Payée/.test(hist2));
  const reprise = await p.evaluate(async ([ref, j]) => { const r = await fetch('/api/payments/sumup/create-checkout', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + j }, body: JSON.stringify({ source: 'commande', reference: ref, option: 'total' }) }); return { s: r.status, d: await r.json() }; }, [cmdCarte.reference, jwt(CLIENTE)]);
  t('commande réglée : second paiement refusé par le serveur', reprise.s === 409 && reprise.d.code === 'DEJA_REGLEE');
  // Isolement : une autre cliente ne voit aucune commande de celle-ci
  const autre = await p.evaluate(async ([j]) => { const r = await fetch('/api/bsh/commandes/mes-commandes', { headers: { Authorization: 'Bearer ' + j } }); return r.json(); }, [jwt('00000000-0000-0000-0000-0000000000c0')]);
  t('isolement : un autre compte connecté, 0 commande', Array.isArray(autre.commandes) && autre.commandes.length === 0);
  t('historique : aucun lien ni identifiant SumUp renvoyé', !/lien_paiement|provider_ref|checkout/.test(JSON.stringify(autre)));
  t('pas de défilement horizontal (390 px)', await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
  t('aucune erreur JavaScript', err.length === 0); if (err.length) console.log(err);
  await b.close(); console.log(`RÉSULTAT : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
