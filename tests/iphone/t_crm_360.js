// CRM : onglet 360° d'une fiche personne, SIMULATEUR Chromium iPhone 13 (pas un iPhone réel). Données fictives.
const { chromium, devices } = require('playwright'); const path = require('path');
const BASE = process.env.BASE || 'http://localhost:3160'; const MOCK = 'http://localhost:54337';
const CAP = path.join(__dirname, '../../docs/crm/captures'); require('fs').mkdirSync(CAP, { recursive: true });
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; console.log(v ? '✅' : '❌', nom); };
const F = '00000000-0000-0000-0000-0000000000f0';
const jwt = sub => { const b = o => Buffer.from(JSON.stringify(o)).toString('base64url'); return `${b({ alg: 'HS256' })}.${b({ role: 'authenticated', sub, iss: MOCK + '/auth/v1', exp: Math.floor(Date.now() / 1000) + 7200 })}.x`; };
const CLI = { id: 'c0000000-0000-0000-0000-000000000001', reference: 'CLI-TEST-1', nom: 'Fictive', prenom: 'Camille', telephone: '0694 00 00 01', email: 'camille@exemple.test', tags: [], statut: 'actif', business_units: ['FOOD'], preferences: { liens: { profil_cliente: 'u0000000-0000-0000-0000-000000000001' } }, rgpd_ok: true };
(async () => {
  const b = await chromium.launch(); const c = await b.newContext({ ...devices['iPhone 13'] });
  await c.addInitScript(([u, tk]) => { localStorage.setItem('bellaia_user', JSON.stringify(u)); localStorage.setItem('bellaia_token', tk); localStorage.setItem('bellaia_brief_vu', new Date().toISOString().slice(0, 10)); localStorage.setItem('bellaia_expiry', String(Math.floor(Date.now() / 1000) + 7000));
    localStorage.setItem('bellaia-nav', JSON.stringify({ 'f:fondatrice': { v: 'crm_central', t: Date.now() } })); }, [{ id: F, role: 'fondatrice', prenom: 'Fondatrice' }, jwt(F)]);
  let panneRdv = false; const urls = [];
  const json = (r, x) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(x) });
  await c.route('**/rest/v1/bellaia_clients**', r => json(r, [CLI]));
  await c.route(/rest\/v1\/bellaia_(adresses|contacts|client_historique)/, r => json(r, []));
  await c.route('**/rest/v1/bellaia_pieces**', r => { urls.push(r.request().url()); json(r, [
    { id: 'p1', type: 'facture', numero: 'FAC-2026-0101', statut: 'paye', total_ttc: 50, date_document: '2026-12-01', destinataire: { nom: 'X', client_crm: CLI.id } },
    { id: 'p2', type: 'facture', numero: 'FAC-2026-0102', statut: 'valide', total_ttc: 30, date_document: '2026-12-10', destinataire: { nom: 'Camille FICTIVE' } },
    { id: 'p3', type: 'devis', numero: null, statut: 'brouillon', total_ttc: 25, date_document: '2026-12-14', destinataire: { nom: 'Fictive Camille' } },
    { id: 'p4', type: 'facture', numero: 'FAC-2026-0103', statut: 'paye', total_ttc: 900, destinataire: { nom: 'Dominique Fictive' } }]); });
  await c.route('**/rest/v1/bellaia_commandes**', r => json(r, [{ id: 'k1', reference: 'CMD-77', bu: 'FOOD', client_nom: 'Autre nom', client_tel: '+594 694 00 00 01', statut: 'EN_PREPARATION', total: 18, date_commande: '2026-12-14' }]));
  await c.route('**/rest/v1/reservations**', r => panneRdv ? r.fulfill({ status: 503, body: '' }) : json(r, [{ id: 'r1', client_id: CLI.preferences.liens.profil_cliente, client_nom: '?', prestation: 'Atelier pâtisserie', date_rdv: new Date(Date.now() + 5 * 864e5).toISOString(), statut: 'confirme' }]));
  await c.route('**/rest/v1/profiles?**', r => /id=eq\.u000/.test(r.request().url()) ? json(r, [{ id: CLI.preferences.liens.profil_cliente, role: 'client', statut: 'actif' }]) : r.fallback());
  const posts = []; await c.route('**/rest/v1/calendar_events**', r => { if (r.request().method() === 'POST') { const corps = JSON.parse(r.request().postData() || '{}'); posts.push(corps); return json(r, [{ id: 'ev1', ...corps }]); } return json(r, []); });
  const p = await c.newPage(); const err = []; p.on('pageerror', e => err.push(String(e))); const toutes = []; p.on('request', q => toutes.push(q.url()));
  await p.goto(BASE + '/');
  await p.getByText('Fictive', { exact: false }).first().waitFor({ timeout: 60000 }); await p.getByText('Fictive', { exact: false }).first().tap();
  await p.getByTestId ? null : null; await p.waitForSelector('[data-test="crm-onglet-vue360"]', { timeout: 20000 });
  await p.tap('[data-test="crm-onglet-vue360"]'); await p.waitForSelector('[data-test="crm360"]', { timeout: 20000 });
  const tuiles = await p.locator('[data-test="crm360-tuiles"]').innerText();
  t('émis 80 €, réglé 50 € (payé confirmé seulement), reste 30 €', /80,00 €/.test(tuiles) && /50,00 €/.test(tuiles) && /30,00 €/.test(tuiles));
  t('homonyme (Dominique Fictive, 900 €) exclu', !/900/.test(await p.locator('[data-test="crm360"]').innerText()));
  t('3 documents ; lien, nom à vérifier distingués', (await p.locator('[data-test="crm360-doc"]').count()) === 3 && (await p.locator('[data-test="crm360-documents"] [data-niveau="lien"]').count()) === 1 && (await p.locator('[data-test="crm360-documents"] [data-niveau="nom"]').count()) === 2);
  t('avertissement « à vérifier, rien fusionné »', /Rien n'est fusionné/.test(await p.locator('[data-test="crm360-a-verifier"]').innerText()));
  t('commande retrouvée par téléphone (+594 ≡ 0694)', /CMD-77/.test(await p.locator('[data-test="crm360-commandes"]').innerText()) && (await p.locator('[data-test="crm360-commandes"] [data-niveau="contact"]').count()) === 1);
  t('rendez-vous via le compte lié, compté « à venir »', (await p.locator('[data-test="crm360-rdv"] [data-niveau="lien"]').count()) === 1 && /1\s*Rendez-vous à venir/.test(tuiles.replace(/\n/g, ' ')));
  t('rôle « Compte client · actif » affiché sans fusion', /client · actif/.test(await p.locator('[data-test="crm360-roles"]').innerText()));
  t('requête documents : lien CRM explicite', urls.some(u => decodeURIComponent(u).includes('destinataire->>client_crm.eq.' + CLI.id)));
  await p.screenshot({ path: path.join(CAP, 'crm360_01_fiche.png'), fullPage: true });
  // Actions depuis la fiche : en attente, message préparé (jamais envoyé seul), rendez-vous, fidélité honnête
  const cles = await p.locator('[data-test="action-attente"]').evaluateAll(l => l.map(e => e.getAttribute('data-cle')));
  t('actions en attente : reste à régler en tête, puis brouillon (devis non envoyé), rendez-vous, commande, fiche à compléter', cles[0] === 'reste' && !cles.includes('devis') && ['brouillons', 'rdv', 'commandes', 'coordonnees'].every(k => cles.includes(k)));
  await p.tap('[data-test="action-attente"][data-cle="reste"]'); await p.waitForSelector('[data-test="message-texte"]');
  const txt = await p.locator('[data-test="message-texte"]').inputValue();
  t('relance préparée avec le montant réel (30,00 €) et le prénom', /30,00/.test(txt) && /Camille/.test(txt));
  const wa = await p.locator('[data-test="message-whatsapp"]').getAttribute('href'), ml = await p.locator('[data-test="message-mail"]').getAttribute('href');
  t('WhatsApp : numéro Guyane +594, texte seul ; Mail : adresse de la fiche', /^https:\/\/wa\.me\/594694000001\?text=/.test(wa) && /^mailto:camille(@|%40)exemple\.test\?/.test(ml));
  t('rien n\'est envoyé automatiquement (aucune requête d\'envoi)', !toutes.some(u => /wa\.me|mailto|whatsapp|\/api\/(notif|envoi|messag)/.test(u)) && /Rien n'est envoyé automatiquement/.test(await p.locator('[data-test="message-fiche"]').innerText()));
  await p.tap('[data-test="rdv-programmer"]'); await p.tap('[data-test="rdv-enregistrer"]');
  t('rendez-vous incomplet : refusé avec les champs manquants, rien enregistré', /Date à indiquer/.test(await p.locator('[data-test="rdv-erreurs"]').innerText()) && posts.length === 0);
  const demain = new Date(Date.now() + 3 * 864e5 - 3 * 36e5).toISOString().slice(0, 10);
  let dialogues = []; const surDialogue = d => { dialogues.push(d.message()); dialogues.length === 1 ? d.dismiss() : d.accept(); }; p.on('dialog', surDialogue);
  await p.fill('[data-test="rdv-date"]', demain); await p.fill('[data-test="rdv-heure"]', '10:30'); await p.fill('[data-test="rdv-objet"]', 'Dégustation'); await p.fill('[data-test="rdv-lieu"]', 'Atelier');
  await p.tap('[data-test="rdv-enregistrer"]'); await p.waitForSelector('[data-test="actions-message"]', { timeout: 8000 });
  t('création effective : confirmation demandée ; refus = rien enregistré', dialogues.length === 1 && /Créer ce rendez-vous/.test(dialogues[0]) && posts.length === 0 && /non créé/.test(await p.locator('[data-test="actions-message"]').innerText()));
  await p.tap('[data-test="rdv-enregistrer"]'); await p.waitForFunction(() => /enregistré dans le calendrier/.test(document.querySelector('[data-test="actions-message"]')?.textContent || ''), null, { timeout: 8000 });
  p.off('dialog', surDialogue);
  const ev = posts[0] || {};
  t('rendez-vous enregistré : heure de Cayenne, repère CRM, fondatrice, aucun client_id hérité', posts.length === 1 && ev.date_debut === new Date(`${demain}T10:30:00-03:00`).toISOString() && ev.description.includes('[crm:' + CLI.id + ']') && ev.fondatrice_id === F && !('client_id' in ev) && ev.statut === 'planifié');
  t('fidélité : « pas encore activé », aucun solde inventé', /pas encore activé/.test(await p.locator('[data-test="fidelite-fiche"]').innerText()) && !/\d+\s*points?/.test(await p.locator('[data-test="fidelite-fiche"]').innerText()));
  const petits = await p.locator('[data-test="actions-fiche"] button').evaluateAll(l => l.filter(e => e.getBoundingClientRect().height < 44).length);
  t('actions : boutons ≥ 44 px, aucun débordement', petits === 0 && await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
  await p.locator('[data-test="actions-fiche"]').screenshot({ path: path.join(CAP, 'crm360_05_actions.png') });
  panneRdv = true; await p.tap('[data-test="crm360-actualiser"]'); await p.waitForSelector('[data-test="crm360-rdv"][data-etat="indisponible"]', { timeout: 15000 });
  t('panne des rendez-vous : « lecture impossible », tuile « — », jamais 0', /Lecture impossible/.test(await p.locator('[data-test="crm360-rdv"]').innerText()) && /—\s*Rendez-vous à venir/.test((await p.locator('[data-test="crm360-tuiles"]').innerText()).replace(/\n/g, ' ')));
  const bt = await p.locator('[data-test="crm360-actualiser"]').boundingBox(); t('bouton Actualiser : zone tactile ≥ 44 px', bt && bt.height >= 44);
  const sw = await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1); t('aucun débordement horizontal', sw);
  await p.screenshot({ path: path.join(CAP, 'crm360_02_panne.png'), fullPage: true });
  // Propagation : fiche modifiée → brouillons liés complétés ; divergence = confirmation ; émis jamais touchés
  const patchesP = []; p.on('dialog', d => d.accept());
  await c.route('**/api/admin/clients', r => json(r, { coordonnees: { valeurs: { nom: 'Camille Fictive', telephone: '0694 00 00 01', email: 'camille@exemple.test', adresse: '5 rue Neuve', code_postal: '97300', ville: 'Cayenne' }, origine: {}, manquants: [], client_crm: CLI.id, profil_id: CLI.preferences.liens.profil_cliente }, illisibles: [] }));
  await c.route('**/rest/v1/bellaia_pieces**', r => { const u = decodeURIComponent(r.request().url()), m = r.request().method();
    if (m === 'PATCH') { patchesP.push({ u, corps: JSON.parse(r.request().postData() || '{}') }); return json(r, [{}]); }
    if (/numero=is\.null/.test(u)) return json(r, [
      { id: 'd1', type: 'facture', numero: null, statut: 'brouillon', objet: 'Atelier', destinataire: { nom: 'Camille Fictive', client_crm: CLI.id }, champs: {}, historique: [] },
      { id: 'd2', type: 'devis', numero: null, statut: 'brouillon', destinataire: { nom: 'Camille Fictive', client_crm: CLI.id, telephone: '0694 99 99 99' }, champs: {}, historique: [] }]);
    return r.fallback(); });
  await p.tap('[data-test="crm-onglet-infos"]'); await p.getByText('✏ Modifier').first().tap(); await p.getByText('✅ Enregistrer').first().tap();
  await p.waitForSelector('[data-test="crm-propagation"]', { timeout: 10000 });
  const pr = await p.locator('[data-test="crm-propagation"]').innerText();
  t('fiche modifiée : 2 brouillons complétés automatiquement (champs vides)', /2 brouillons complétés/.test(pr) && patchesP.length === 2 && patchesP.find(x => /id=eq\.d1/.test(x.u)).corps.destinataire.code_postal === '97300');
  t('divergence de téléphone : conservée et soumise à confirmation', /Téléphone : brouillon « 0694 99 99 99 », fiche « 0694 00 00 01 »/.test(pr) && patchesP.find(x => /id=eq\.d2/.test(x.u)).corps.destinataire.telephone === '0694 99 99 99');
  await p.tap('[data-test="crm-remplacer"]'); await p.waitForTimeout(800);
  t('remplacement seulement après confirmation explicite', patchesP.length === 3 && patchesP[2].corps.destinataire.telephone === '0694 00 00 01' && /confirmé/.test(JSON.stringify(patchesP[2].corps.historique)));
  t('requête limitée aux brouillons non numérotés de cette fiche', patchesP.every(x => /id=eq\.d[12]/.test(x.u)));
  await p.screenshot({ path: path.join(CAP, 'crm360_04_propagation.png') });
  await p.tap('[data-test="crm-onglet-vue360"]');

  // Créer une facture directement depuis la fiche : Documents & factures s'ouvre sur un brouillon lié à l'identifiant CRM
  const appels = [];
  await c.route('**/api/admin/clients', r => { const corps = JSON.parse(r.request().postData() || '{}'); appels.push(corps);
    json(r, { coordonnees: { valeurs: { nom: 'Camille Fictive', telephone: '0694 00 00 01', email: 'camille@exemple.test' }, origine: {}, manquants: ['adresse', 'code_postal', 'ville'], client_crm: CLI.id, profil_id: CLI.preferences.liens.profil_cliente }, illisibles: [] }); });
  await c.route('**/rest/v1/bellaia_emetteurs**', r => json(r, []));
  await p.evaluate(() => { const e = document.querySelector('[data-test="crm-creer-facture"]'); e && e.scrollIntoView(); });
  await p.tap('[data-test="crm-creer-facture"]'); await p.waitForSelector('[data-testid="doc-editeur"]', { timeout: 30000 });
  await p.waitForFunction(() => document.querySelector('[data-testid="dest-email"]')?.value === 'camille@exemple.test', null, { timeout: 8000 }).catch(() => {});
  t('« Créer une facture » depuis la fiche : brouillon lié, coordonnées reprises', /Facture/.test(await p.locator('[data-testid="doc-editeur"]').innerText()) && (await p.getByTestId('dest-recherche').inputValue()) === 'Camille Fictive' && (await p.getByTestId('dest-telephone').inputValue()) === '0694 00 00 01' && appels.some(a => a.client_crm === CLI.id));
  t('… non enregistrée automatiquement, statut brouillon', /Brouillon/.test(await p.getByTestId('doc-statut-affiche').innerText()) && /non enregistrées/.test(await p.getByTestId('doc-statut-affiche').innerText()));
  await p.screenshot({ path: path.join(CAP, 'crm360_03_facture_depuis_fiche.png') });
  t('aucune erreur JavaScript', err.length === 0); if (err.length) console.log(err.slice(0, 3));
  console.log(`${ok}/${n}`); await b.close(); process.exit(ok === n ? 0 : 1);
})();
