// Paramètres → Moyens de paiement → SumUp (entreprise partenaire) — SIMULATEURS iPhone 13 et Pixel 7 (Android).
// Base et routes serveur SIMULÉES (page.route) : aucun appel à SumUp, aucun encaissement.
const { chromium, devices } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:3160';
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; else console.log('ÉCHEC', nom); };
const ORG = '00000000-0000-0000-0000-0000000000c1';
const COMPTE = { id: 'k1', organisation_id: ORG, prestataire: 'sumup', mode: 'sandbox', statut: 'connecte', merchant_code: 'MFICTIF01', nom_marchand: "Vil'Dor (fictif)", portees: ['transactions.history', 'user.profile_readonly'], encaissements_actifs: false, derniere_synchro: '2026-11-30T08:00:00Z', derniere_erreur: null };
const auj = new Date().toISOString();
const DATA = {
  paiement_comptes: [COMPTE],
  paiement_transactions: [{ id: 't1', id_prestataire: 'T1', transaction_code: 'TC1', montant_centimes: 4500, statut: 'SUCCESSFUL', horodatage: auj, montant_rembourse_centimes: 0 }, { id: 't2', id_prestataire: 'T2', montant_centimes: 9999, statut: 'FAILED', horodatage: auj, montant_rembourse_centimes: 0 }],
  paiement_versements: [{ id: 'v1', type: 'PAYOUT', montant_centimes: 4400, frais_centimes: 100, date_versement: auj.slice(0, 10), statut: 'SUCCESSFUL' }],
  paiement_commandes: [{ id: 'c1', reference: 'VD-0001', nature: 'vente_directe', total_centimes: 10000, acompte_centimes: 3000, cout_production_centimes: null, statut_paiement: 'acompte_recu' }],
  paiement_operations: [{ id: 'o1', commande_id: 'c1', type: 'acompte', montant_centimes: 3000, statut: 'paye', verifie_serveur: true, montant_rembourse_centimes: 0 }],
  paiement_journal: [],
};
async function scenario(nomAppareil, appareil) {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...appareil }); const p = await ctx.newPage();
  const erreurs = []; p.on('pageerror', e => erreurs.push(String(e)));
  let base = 'absente'; const appels = []; let serviceFerme = false;
  await p.route('http://localhost:54337/**', r => {
    const u = new URL(r.request().url());
    if (u.pathname.endsWith('/rpc/mes_acces')) return r.fulfill({ status: 200, json: { fondatrice: true, roles: [], permissions: [], hote_bsh: false } });
    const table = u.pathname.split('/').pop();
    if (base === 'absente') return r.fulfill({ status: 404, json: { code: '42P01', message: `relation "public.${table}" does not exist` } });
    return r.fulfill({ status: 200, json: DATA[table] || [] });
  });
  await p.route('**/api/paiements/organisation/**', r => {
    const a = r.request().url().split('/').pop(); appels.push({ a, corps: r.request().postDataJSON() });
    if (a === 'sumup-verifier') return r.fulfill({ status: 200, json: { statut: 'connecte', merchant_code: 'MFICTIF01' } });
    if (a === 'sumup-synchroniser') return r.fulfill({ status: 200, json: { transactions: 2, versements: 1, erreurs: [] } });
    if (a === 'sumup-connecter' && serviceFerme) return r.fulfill({ status: 503, json: { code: 'PAIEMENTS_FERMES', message: 'fermé' } });
    if (a === 'sumup-connecter') return r.fulfill({ status: 200, json: { url: BASE + '/apercu/moyens-paiement?retour=sumup' } });
    if (a === 'sumup-deconnecter') return r.fulfill({ status: 200, json: { statut: 'deconnecte', rappel: 'Retirez aussi l’autorisation dans SumUp.' } });
    return r.fulfill({ status: 404, json: {} });
  });
  const T = s => `[${nomAppareil}] ${s}`;
  // 1. Base sans 0149 : écran de préparation
  await p.goto(BASE + '/apercu/moyens-paiement'); await p.waitForSelector('[data-test="moyens-paiement"]', { timeout: 90000 });
  await p.waitForSelector('[data-test="pmt-preparation"]', { timeout: 15000 }).catch(() => {});
  t(T('sans migration 0149 : mode préparation affiché, préparation non bloquée'), await p.isVisible('[data-test="pmt-preparation"]'));
  // 1 bis. Assistant guidé (vue par défaut) : étape base bloquée, aucun bouton d'action
  await p.waitForSelector('[data-test="pmt-assistant"]');
  t(T('assistant : 8 étapes, « base » bloquée, suite en attente'), (await p.$$('[data-test^="pmt-etape-"][data-statut]')).length === 8 && await p.getAttribute('[data-test="pmt-etape-base"]', 'data-statut') === 'bloque' && await p.getAttribute('[data-test="pmt-etape-connexion"]', 'data-statut') === 'en_attente');
  t(T('assistant sans base : aucun bouton d\'action proposé'), (await p.$$('[data-test^="pmt-etape-action-"]')).length === 0);
  // 1 ter. Base active, aucun compte, service fermé côté serveur
  base = 'ok'; DATA.paiement_comptes = []; serviceFerme = true; await p.reload(); await p.waitForSelector('[data-test="pmt-etape-action-connexion"]');
  t(T('sans compte : prochaine étape = réglage serveur à vérifier'), (await p.textContent('[data-test="pmt-assistant-avancement"]')).includes('Service ouvert sur le serveur'));
  await p.click('[data-test="pmt-etape-action-connexion"]'); await p.waitForSelector('[data-test="pmt-etape-serveur"][data-statut="bloque"]');
  t(T('service fermé : étape serveur bloquée, explication lisible, connexion en attente'), (await p.textContent('[data-test="pmt-etape-serveur"]')).includes("pas encore ouvert") && await p.getAttribute('[data-test="pmt-etape-connexion"]', 'data-statut') === 'en_attente');
  serviceFerme = false; DATA.paiement_comptes = [COMPTE];
  // 2. Compte connecté (bac à sable)
  await p.reload(); await p.waitForSelector('[data-test="pmt-etape-test"][data-statut="fait"]');
  const av = await p.textContent('[data-test="pmt-assistant-avancement"]');
  t(T('connecté en test : 6/8 faites, prochaine = autorisation d\'encaisser (SumUp)'), av.includes('6 étape(s) faite(s) sur 8') && av.includes("Autorisation d'encaisser") && av.includes('SumUp'));
  t(T('autorisation manquante affichée : payments'), (await p.textContent('[data-test="pmt-manquantes"]')).includes('payments'));
  t(T('fonctions disponibles / non activées distinguées'), (await p.textContent('[data-test="pmt-dispo"]')).includes('Historique des transactions') && (await p.textContent('[data-test="pmt-non-actives"]')).includes('Paiement en ligne'));
  t(T('encaissements réels : désactivés volontairement'), await p.getAttribute('[data-test="pmt-etape-reel"]', 'data-statut') === 'desactive');
  await p.click('[data-test="pmt-etape-action-connexion"]'); await p.waitForSelector('[role="status"]');
  t(T('assistant : « vérifier ma connexion » appelle le serveur'), appels.some(x => x.a === 'sumup-verifier'));
  await p.click('button[data-test="pmt-sumup"]'); await p.waitForSelector('[data-test="pmt-statut"]');
  const tout = async () => p.textContent('[data-test="moyens-paiement"]');
  t(T('statut « Connecté »'), (await p.textContent('[data-test="pmt-statut"]')).includes('Connecté'));
  t(T('compte marchand et mode bac à sable affichés'), (await tout()).includes('MFICTIF01') && (await tout()).includes('bac à sable'));
  t(T('indépendance vis-à-vis de Bella\'Studio expliquée'), (await tout()).includes("indépendant de celui de Bella'Studio"));
  t(T('aucun champ mot de passe ni clé'), (await p.$$('input[type="password"], input[name*="secret"], input[name*="cle"]')).length === 0);
  t(T('lecture seule : condition « payments » expliquée'), (await tout()).includes('« payments »'));
  await p.click('[data-test="pmt-verifier"]'); await p.waitForSelector('[role="status"]');
  t(T('vérifier ma connexion → route serveur avec l\'organisation'), appels.some(x => x.a === 'sumup-verifier' && x.corps.organisation_id === ORG));
  await p.click('[data-test="pmt-synchroniser"]'); await p.waitForSelector('text=synchronisés');
  t(T('synchroniser mes transactions'), appels.some(x => x.a === 'sumup-synchroniser'));
  t(T('erreurs de synchronisation : rubrique présente'), await p.isVisible('[data-test="pmt-aucune-erreur"]'));
  // 3. Tableau de bord
  await p.click('button[data-test="pmt-finances"]'); await p.waitForSelector('div[data-test="pmt-finances"]');
  const fin = await p.textContent('div[data-test="pmt-finances"]');
  const montant = (libelle, valeur) => new RegExp(libelle + '\\s*' + valeur.replace(',', ',') + '\\s*€').test(fin.replace(/ | /g, ' '));
  t(T('CA du jour = transaction réussie seulement (échec exclu)'), montant("Aujourd'hui", '45,00'));
  t(T('restant dû et acompte'), montant('Restant dû', '70,00') && montant('Acomptes reçus', '30,00'));
  t(T('versements et frais'), montant('Versé sur le compte bancaire', '44,00') && montant('Frais SumUp', '1,00'));
  t(T('marge non inventée sans coût de production'), fin.includes('Non renseigné') && fin.includes('sans coût de production'));
  t(T('statut de commande lisible'), fin.includes('Acompte reçu'));
  // 4. Fonctions SumUp
  await p.click('button[data-test="pmt-fonctions"]'); const fo = await p.textContent('div[data-test="pmt-fonctions"]');
  t(T('fonctions classées : depuis Bellaïa / dans SumUp / sous condition'), fo.includes('Depuis Bellaïa') && fo.includes('Dans SumUp') && fo.includes('Sous condition'));
  // 5. Débordement, cible tactile
  const deborde = await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  t(T('aucun débordement horizontal'), !deborde);
  await p.click('button[data-test="pmt-sumup"]'); await p.waitForSelector('[data-test="pmt-deconnecter"]');
  const h = await p.evaluate(() => Math.min(...[...document.querySelectorAll('button[data-test^="pmt-"]')].map(e => e.getBoundingClientRect().height)));
  t(T('boutons ≥ 40 px de haut'), h >= 40);
  // 6. Déconnexion avec confirmation, puis reconnexion
  p.once('dialog', d => d.accept()); await p.click('[data-test="pmt-deconnecter"]'); await p.waitForSelector('text=Compte déconnecté');
  t(T('déconnexion demandée après confirmation'), appels.some(x => x.a === 'sumup-deconnecter'));
  DATA.paiement_comptes = [{ ...COMPTE, statut: 'expire' }]; await p.reload(); await p.waitForSelector('[data-test="pmt-etape-action-connexion"]');
  t(T('assistant : autorisation expirée → « Reconnecter »'), (await p.textContent('[data-test="pmt-etape-action-connexion"]')).includes('Reconnecter'));
  await p.click('button[data-test="pmt-sumup"]'); await p.waitForSelector('[data-test="pmt-reconnecter"]');
  t(T('autorisation expirée : bouton « Reconnecter »'), await p.isVisible('[data-test="pmt-reconnecter"]'));
  await p.click('[data-test="pmt-reconnecter"]'); await p.waitForURL('**retour=sumup**');
  t(T('reconnexion : redirection vers l\'adresse renvoyée par le serveur'), appels.some(x => x.a === 'sumup-connecter' && x.corps.encaissement === true));
  DATA.paiement_comptes = [COMPTE];
  // 7. Vue fondatrice générale : aucune donnée financière privée
  await p.goto(BASE + '/apercu/moyens-paiement?vue=fondatrice'); await p.waitForSelector('[data-test="paiements-vue-fondatrice"]');
  t(T('vue fondatrice : données privées non affichées'), !(await p.isVisible('[data-test="pmt-statut"]')) && (await p.textContent('body')).includes('Données financières privées'));
  t(T('aucune erreur JavaScript'), erreurs.length === 0); if (erreurs.length) console.log(erreurs.slice(0, 3));
  await b.close();
}
(async () => {
  await scenario('iPhone 13', devices['iPhone 13']);
  await scenario('Pixel 7', devices['Pixel 7']);
  console.log(`RÉSULTAT : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
