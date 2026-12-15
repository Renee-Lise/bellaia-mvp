// Documents & factures ↔ CRM ↔ Identity : préremplissage, autocomplétion, statuts, mise en page iPhone.
// SIMULATEUR Chromium iPhone 13 (pas un iPhone réel). Données fictives ; la route /api/admin/clients est simulée ici
// (ses règles sont couvertes par tests/unit/t_coordonnees_client.js).
const { chromium, devices } = require('playwright'); const path = require('path');
const BASE = process.env.BASE || 'http://localhost:3160'; const MOCK = 'http://localhost:54337';
const CAP = path.join(__dirname, '../../docs/administratif/captures');
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; console.log(v ? '✅' : '❌', nom); };
const F = '00000000-0000-0000-0000-0000000000f0';
const jwt = sub => { const b = o => Buffer.from(JSON.stringify(o)).toString('base64url'); return `${b({ alg: 'HS256' })}.${b({ role: 'authenticated', sub, iss: MOCK + '/auth/v1', exp: Math.floor(Date.now() / 1000) + 7200 })}.x`; };
const CRM = 'c0000000-0000-0000-0000-000000000001', PROF = 'u0000000-0000-0000-0000-000000000001';
const auj = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
const BROUILLON = { id: 'b0000000-0000-0000-0000-000000000001', type: 'facture', bu: 'ODYSSEE', numero: null, statut: 'valide' /* incohérent : à corriger */, date_document: auj, date_echeance: auj, objet: 'Essai', destinataire: { nom: 'Camille FICTIVE', ville: 'Cayenne', client_crm: CRM }, lignes: [{ designation: 'Atelier', qte: 1, unite: 'pièce', pu: 70, tva_pct: 0 }], champs: {}, historique: [], total_ttc: 70, remise_pct: 0, acompte: 0 };
const EMISE = { ...BROUILLON, id: 'b0000000-0000-0000-0000-000000000002', numero: 'FAC-2026-0009', statut: 'valide', destinataire: { nom: 'Camille FICTIVE', telephone: '0694 00 00 99', client_crm: CRM }, date_document: '2026-12-01' };
const COORD = { valeurs: { nom: 'Camille FICTIVE', telephone: '0694 00 00 01', email: 'camille@exemple.test', ville: 'Cayenne' }, origine: { nom: 'fiche CRM', telephone: 'compte client', email: 'compte client', ville: 'fiche CRM' }, manquants: ['adresse', 'code_postal'], client_crm: CRM, profil_id: PROF };
(async () => {
  const b = await chromium.launch(); const c = await b.newContext({ ...devices['iPhone 13'] });
  await c.addInitScript(([u, tk]) => { localStorage.setItem('bellaia_user', JSON.stringify(u)); localStorage.setItem('bellaia_token', tk); localStorage.setItem('bellaia_brief_vu', new Date().toISOString().slice(0, 10)); localStorage.setItem('bellaia_expiry', String(Math.floor(Date.now() / 1000) + 7000));
    localStorage.setItem('bellaia-nav', JSON.stringify({ 'f:fondatrice': { v: 'administratif', t: Date.now() } })); }, [{ id: F, role: 'fondatrice', prenom: 'Fondatrice' }, jwt(F)]);
  const json = (r, x, s = 200) => r.fulfill({ status: s, contentType: 'application/json', body: JSON.stringify(x) });
  const patches = []; const appelsClients = [];
  await c.route('**/rest/v1/bellaia_pieces**', r => {
    const m = r.request().method();
    if (m === 'PATCH') { const corps = JSON.parse(r.request().postData() || '{}'); patches.push(corps); return json(r, [{ ...BROUILLON, ...corps }]); }
    if (m === 'POST') { const corps = JSON.parse(r.request().postData() || '{}'); patches.push(corps); return json(r, [{ ...corps, id: 'b0000000-0000-0000-0000-000000000003' }], 201); }
    json(r, [BROUILLON, EMISE]); });
  await c.route('**/rest/v1/bellaia_emetteurs**', r => json(r, [{ bu: 'GENERAL', nom_commercial: 'Bella’Studio', siret: '90802217100023' }]));
  await c.route('**/api/admin/clients', r => { const corps = JSON.parse(r.request().postData() || '{}'); appelsClients.push(corps);
    if (corps.action === 'chercher') return json(r, { candidats: /cam/i.test(corps.q) ? [{ cle: 'crm:' + CRM, client_crm: CRM, profil_id: PROF, libelle: 'Camille FICTIVE', detail: 'Fiche CRM · compte lié' }] : [] });
    return json(r, { coordonnees: COORD, illisibles: [] }); });
  const p = await c.newPage(); const err = []; p.on('pageerror', e => err.push(String(e))); p.on('dialog', d => d.accept());
  await p.goto(BASE + '/'); await p.waitForSelector('text=+ Nouveau document', { timeout: 90000 });
  const listeTxt = await p.locator('text=FAC-2026-0009').locator('..').locator('..').innerText().catch(() => '');
  t('liste : la facture non numérotée n\'apparaît pas « Validé »', !(await p.getByText('Facture · brouillon').first().locator('..').locator('..').innerText()).includes('Validé'));
  await p.getByText('Facture · brouillon').first().tap(); await p.waitForSelector('[data-testid="doc-editeur"]');
  t('statut affiché « Brouillon (non numérotée) »', /Brouillon \(non numérotée\)/.test(await p.getByTestId('doc-statut-affiche').innerText()));
  t('anomalie de statut signalée', (await p.getByTestId('doc-statut-anomalie').count()) === 1);
  t('statuts proposés : brouillon et annulé seulement', (await p.locator('[data-testid="doc-statut"] option').allInnerTexts()).join() === 'Brouillon,Annulé');
  await p.waitForSelector('[data-testid="dest-coordonnees"]', { timeout: 10000 });
  t('préremplissage : téléphone et e-mail repris (identifiant CRM), nom inchangé', (await p.getByTestId('dest-telephone').inputValue()) === '0694 00 00 01' && (await p.getByTestId('dest-email').inputValue()) === 'camille@exemple.test' && (await p.getByTestId('dest-recherche').inputValue()) === 'Camille FICTIVE');
  t('appel avec l\'identifiant CRM unique', appelsClients.some(a => a.action === 'coordonnees' && a.client_crm === CRM));
  t('adresse et code postal : « à compléter », vides (rien d\'inventé)', (await p.getByTestId('dest-adresse').inputValue()) === '' && (await p.getByTestId('dest-code_postal').inputValue()) === '' && /à compléter/i.test(await p.getByTestId('dest-coordonnees').innerText()));
  const bd = await p.getByTestId('doc-date').boundingBox(), be = await p.getByTestId('doc-echeance').boundingBox();
  t('Date et Échéance ne se chevauchent pas et restent dans l\'écran', bd && be && bd.x + bd.width <= be.x + 0.5 && be.x + be.width <= 390 && bd.width > 100);
  const style = await p.getByTestId('dest-email').evaluate(e => { const s = getComputedStyle(e); return { fond: s.backgroundColor, texte: s.color, taille: parseFloat(s.fontSize), schema: s.colorScheme }; });
  t('champs lisibles en mode sombre : fond plein, texte blanc, 16 px, icônes claires', style.fond === 'rgb(31, 27, 39)' && style.texte === 'rgb(255, 255, 255)' && style.taille >= 16 && /dark/.test(style.schema));
  await p.getByTestId('doc-dates').evaluate(e => e.scrollIntoView({ block: 'start' })); await p.waitForTimeout(200);
  await p.screenshot({ path: path.join(CAP, 'docs_00_dates_destinataire.png') });
  // Défilement jusqu'en bas dans le VRAI conteneur défilant de l'application (pas la fenêtre)
  await p.evaluate(() => { const ed = document.querySelector('[data-testid="doc-editeur"]'); let e = ed.parentElement; while (e) { const s = getComputedStyle(e); if (/(auto|scroll)/.test(s.overflowY) && e.scrollHeight > e.clientHeight) { e.scrollTop = e.scrollHeight; return; } e = e.parentElement; } window.scrollTo(0, 1e6); }); await p.waitForTimeout(300);
  const dernier = await p.locator('[data-testid="doc-editeur"] input, [data-testid="doc-editeur"] textarea').last().boundingBox();
  const micro = await p.locator('[data-test="sig-bellaia-flottant"]').boundingBox().catch(() => null);
  t('micro flottant : ne recouvre pas le dernier champ en bas de page', !micro || !dernier || dernier.y + dernier.height <= micro.y || dernier.x + dernier.width <= micro.x);
  await p.screenshot({ path: path.join(CAP, 'docs_01_brouillon_prerempli.png'), fullPage: false });
  await p.getByText('💾 Enregistrer').tap(); await p.waitForTimeout(800);
  const sauve = patches[patches.length - 1] || {};
  t('enregistrement : statut ramené à « brouillon » (jamais « validé » sans numéro)', sauve.statut === 'brouillon');
  t('enregistrement : coordonnées et trace d\'origine', sauve.destinataire && sauve.destinataire.telephone === '0694 00 00 01' && sauve.destinataire.client_crm === CRM && sauve.champs && sauve.champs.coordonnees_client && sauve.champs.coordonnees_client.remplis.email === 'compte client');
  // Facture émise : figée
  await p.getByText('← Retour').tap(); await p.waitForSelector('text=+ Nouveau document'); const avant = appelsClients.length;
  await p.getByText('Facture · FAC-2026-0009').first().tap(); await p.waitForSelector('[data-testid="doc-editeur"]'); await p.waitForTimeout(600);
  t('facture émise : coordonnées figées, champs non modifiables, aucune relecture de la fiche', (await p.getByTestId('dest-fige').count()) === 1 && await p.getByTestId('dest-telephone').isDisabled() && (await p.getByTestId('dest-telephone').inputValue()) === '0694 00 00 99' && appelsClients.length === avant);
  // Nouveau document : recherche avec autocomplétion
  await p.getByText('← Retour').tap(); await p.waitForSelector('text=+ Nouveau document');
  await p.getByText('+ Nouveau document').tap(); await p.getByRole('button', { name: /Devis/ }).first().tap(); await p.waitForSelector('[data-testid="doc-editeur"]');
  await p.getByTestId('dest-recherche').fill('cam'); await p.waitForSelector('[data-testid="dest-suggestion"]', { timeout: 5000 });
  t('autocomplétion : suggestion de la fiche CRM', /Camille FICTIVE/.test(await p.getByTestId('dest-suggestions').innerText()));
  await p.getByTestId('dest-suggestion').first().tap(); await p.waitForFunction(() => document.querySelector('[data-testid="dest-email"]')?.value === 'camille@exemple.test', null, { timeout: 5000 }).catch(() => {});
  t('choix : coordonnées remplies sur un devis (tous les types)', (await p.getByTestId('dest-email').inputValue()) === 'camille@exemple.test' && (await p.getByTestId('dest-ville').inputValue()) === 'Cayenne');
  await p.screenshot({ path: path.join(CAP, 'docs_02_autocompletion.png') });
  t('aucun débordement horizontal', await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
  t('aucune erreur JavaScript', err.length === 0); if (err.length) console.log(err.slice(0, 3));
  console.log(`${ok}/${n}`); await b.close(); process.exit(ok === n ? 0 : 1);
})();
