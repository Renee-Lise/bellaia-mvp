// Service des paiements par entreprise, avec un faux SumUp à DEUX marchands indépendants (Vil'Dor, Bella'Studio)
// et un dépôt en mémoire qui reproduit les contraintes de 0149. Aucun appel réseau réel, aucun encaissement.
// Usage : node tests/unit/t_paiements_service.js
const path = require('path'); const crypto = require('crypto'); const { charger } = require('./charger_ts');
const Sv = charger(path.join(__dirname, '../../src/lib/paiementsOrganisation/service.ts'));
const So = charger(path.join(__dirname, '../../src/lib/sumupOrganisation.ts'));
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; else console.log('ÉCHEC', nom); };
const VD = '11111111-1111-1111-1111-111111111111', BS = '22222222-2222-2222-2222-222222222222';
const ELSA = 'e', FOND = 'f', ASSIST = 'a', INCONNU = 'x';
const env = { PAIEMENTS_ORGANISATION_ACTIF: 'true', PAIEMENTS_CLE_CHIFFREMENT: crypto.randomBytes(32).toString('base64'), SUMUP_OAUTH_CLIENT_ID: 'cid', SUMUP_OAUTH_CLIENT_SECRET: 'csec', NEXT_PUBLIC_APP_URL: 'https://app.exemple' };
let horloge = Date.parse('2026-11-30T10:00:00Z'); const maintenant = () => horloge;

// ── Faux SumUp ──
const sumup = { codes: { 'code-vd': 'MVILDOR', 'code-bs': 'MBELLA', 'code-multi': '*' }, jetons: {}, refresh: {}, checkouts: {}, appels: [], refundsRefuse: false, portees: 'transactions.history user.profile_readonly payments' };
function jetonPour(m) { const j = 'at-' + m + '-' + crypto.randomBytes(4).toString('hex'); sumup.jetons[j] = { m, exp: horloge + 3599000 }; const r = 'rt-' + m + '-' + crypto.randomBytes(4).toString('hex'); sumup.refresh[r] = m; return { access_token: j, refresh_token: r, expires_in: 3599, scope: sumup.portees }; }
const rep = (status, corps) => ({ ok: status >= 200 && status < 300, status, json: async () => corps, text: async () => JSON.stringify(corps) });
async function fauxFetch(url, init = {}) {
  const u = new URL(url); sumup.appels.push(`${init.method || 'GET'} ${u.pathname}`);
  if (u.pathname === '/token') {
    const b = new URLSearchParams(init.body);
    if (b.get('grant_type') === 'authorization_code') { const m = sumup.codes[b.get('code')]; return m ? rep(200, jetonPour(m)) : rep(400, { error: 'invalid_grant' }); }
    if (b.get('grant_type') === 'refresh_token') { const m = sumup.refresh[b.get('refresh_token')]; if (!m) return rep(400, { error: 'invalid_grant' }); delete sumup.refresh[b.get('refresh_token')]; return rep(200, jetonPour(m)); }
  }
  const auth = String(init.headers?.Authorization || '').replace('Bearer ', ''); const j = sumup.jetons[auth];
  if (!j || j.exp <= horloge) return rep(401, { error: 'invalid_token' });
  const proprio = (code) => j.m === code;
  if (u.pathname === '/v0.1/memberships') return rep(200, { total_count: j.m === '*' ? 2 : 1, items: j.m === '*' ? [{ resource: { type: 'merchant', id: 'MVILDOR' } }, { resource: { type: 'merchant', id: 'MBELLA' } }] : [{ resource: { type: 'merchant', id: j.m, name: j.m === 'MVILDOR' ? "Vil'Dor (fictif)" : 'Bella (fictif)', attributes: { sandbox: true } } }] });
  let mm;
  if ((mm = u.pathname.match(/^\/v1\/merchants\/([^/]+)$/))) return proprio(mm[1]) ? rep(200, { merchant_code: mm[1], country: 'FR' }) : rep(403, {});
  if (u.pathname === '/v0.1/checkouts' && init.method === 'POST') {
    const b = JSON.parse(init.body); if (!proprio(b.merchant_code)) return rep(403, { error: 'merchant' });
    const id = 'chk-' + crypto.randomBytes(5).toString('hex'); sumup.checkouts[id] = { ...b, id, status: 'PENDING', transactions: [] }; return rep(201, { ...sumup.checkouts[id], hosted_checkout_url: 'https://checkout.exemple/' + id });
  }
  if ((mm = u.pathname.match(/^\/v0\.1\/checkouts\/([^/]+)$/))) { const c = sumup.checkouts[mm[1]]; return c && proprio(c.merchant_code) ? rep(200, c) : rep(404, {}); }
  if ((mm = u.pathname.match(/^\/v2\.1\/merchants\/([^/]+)\/transactions\/history$/))) return proprio(mm[1]) ? rep(200, { items: Object.values(sumup.checkouts).filter(c => c.merchant_code === mm[1]).flatMap(c => c.transactions) }) : rep(403, {});
  if ((mm = u.pathname.match(/^\/v1\.0\/merchants\/([^/]+)\/payouts$/))) return proprio(mm[1]) ? rep(200, [{ id: 1, type: 'PAYOUT', amount: 29.1, fee: 0.9, date: '2026-11-30', status: 'SUCCESSFUL', currency: 'EUR' }]) : rep(403, {});
  if ((mm = u.pathname.match(/^\/v1\.0\/merchants\/([^/]+)\/payments\/([^/]+)\/refunds$/))) return proprio(mm[1]) && !sumup.refundsRefuse ? rep(204, null) : rep(403, {});
  return rep(404, {});
}
const payer = (id, statut = 'PAID') => { const c = sumup.checkouts[id]; c.status = statut; if (statut === 'PAID') c.transactions = [{ id: 'tx-' + id, transaction_code: 'TC' + id.slice(-4), status: 'SUCCESSFUL', amount: c.amount, currency: 'EUR', timestamp: new Date(horloge).toISOString() }]; };

// ── Dépôt en mémoire (mêmes contraintes que 0149) ──
const db = { orgs: { [VD]: { id: VD, type: 'partenaire', ventes_actives: false }, [BS]: { id: BS, type: 'interne', ventes_actives: true } }, comptes: {}, secrets: {}, etats: {}, commandes: {}, ops: {}, transitions: new Set(), tx: {}, vers: {}, demandes: {}, journal: [], perms: [{ user_id: ASSIST, permission: 'paiements.consulter', organisation_id: VD }] };
const id = () => crypto.randomUUID();
const depot = {
  async acteur(u) { return { user_id: u, suspendu: false, dirigeante_de: u === ELSA ? [VD] : u === FOND ? [BS] : [], permissions: db.perms.filter(p => p.user_id === u), partages: [] }; },
  async organisation(o) { return db.orgs[o] || null; },
  async comptes(o) { return Object.values(db.comptes).filter(c => c.organisation_id === o); },
  async compte(c) { return db.comptes[c] || null; },
  async comptesParMarchand(code) { return Object.values(db.comptes).filter(c => c.merchant_code === code); },
  async creerCompte(o, p) { const c = { id: id(), organisation_id: o, prestataire: p, mode: 'preparation', statut: 'non_connecte', merchant_code: null, encaissements_actifs: false, portees: [] }; db.comptes[c.id] = c; return c; },
  async majCompte(c, ch) { if (ch.merchant_code && Object.values(db.comptes).some(x => x.id !== c && x.merchant_code === ch.merchant_code)) throw new Error('unique'); Object.assign(db.comptes[c], ch); },
  async secret(c) { return db.secrets[c] || null; }, async ecrireSecret(s) { db.secrets[s.compte_id] = s; }, async effacerSecret(c) { delete db.secrets[c]; },
  async creerEtat(e, c, u) { db.etats[e] = { compte_id: c, user_id: u, exp: horloge + 600000, utilise: false }; },
  async consommerEtat(e) { const x = db.etats[e]; if (!x || x.utilise || x.exp < horloge) return null; x.utilise = true; return x; },
  async commande(c) { return db.commandes[c] || null; },
  async operations(c) { return Object.values(db.ops).filter(o => o.commande_id === c).sort((a, b) => a.t - b.t); },
  async operationParCheckout(c, chk) { return Object.values(db.ops).find(o => o.compte_id === c && o.checkout_id === chk) || null; },
  async operation(o) { return db.ops[o] || null; },
  async creerOperation(o) {
    if (Object.values(db.ops).some(x => x.cle_idempotence === o.cle_idempotence)) return { ok: false, doublon: true };
    if (o.statut === 'en_attente' && Object.values(db.ops).some(x => x.commande_id === o.commande_id && x.statut === 'en_attente')) return { ok: false, doublon: true };
    const c = db.comptes[o.compte_id]; if (!c || c.organisation_id !== o.organisation_id) throw new Error('clé composée');
    const x = { ...o, id: id(), verifie_serveur: false, montant_rembourse_centimes: 0, t: Object.keys(db.ops).length }; db.ops[x.id] = x; return { ok: true, id: x.id };
  },
  async majOperation(o, ch) { const x = { ...db.ops[o], ...ch }; if (x.statut === 'paye' && !x.verifie_serveur && !x.simulation) throw new Error('check'); if (x.montant_rembourse_centimes > x.montant_centimes) throw new Error('check'); db.ops[o] = x; },
  async majStatutCommande(c, s) { db.commandes[c].statut_paiement = s; },
  async noterTransition(c, ty, o, e) { if (db.transitions.has(e)) return false; db.transitions.add(e); return true; },
  async enregistrerTransactions(c, o, l) { l.forEach(x => db.tx[c + x.id] = { compte_id: c, organisation_id: o, ...x }); return l.length; },
  async enregistrerVersements(c, o, l) { l.forEach(x => db.vers[c + x.id] = { compte_id: c, organisation_id: o, ...x }); return l.length; },
  async creerDemande(d) { if (Object.values(db.demandes).some(x => x.cle_idempotence === d.cle_idempotence)) return { ok: false, doublon: true }; const x = { ...d, id: id(), statut: 'demande', cree_le: new Date(horloge).toISOString() }; db.demandes[x.id] = x; return { ok: true, id: x.id }; },
  async demande(d) { return db.demandes[d] || null; },
  async majDemande(d, ch) { const x = db.demandes[d]; if (ch.statut === 'confirme' && x.statut !== 'demande') return false; Object.assign(x, ch); return true; },
  async journal(o, c, u, action, niveau, details) { db.journal.push({ o, c, u, action, niveau, details }); },
};
const ctx = { depot, fetch: fauxFetch, env, maintenant, alea: () => crypto.randomBytes(6).toString('hex') };
const connecterVia = async (u, org, code) => { const a = await Sv.connecter(ctx, u, org, true); if (a.status !== 200) return a; const etat = new URL(a.corps.url).searchParams.get('state'); return Sv.retourOAuth(ctx, code, etat, null); };

(async () => {
  // Service fermé par défaut
  t('service fermé sans PAIEMENTS_ORGANISATION_ACTIF', (await Sv.connecter({ ...ctx, env: { ...env, PAIEMENTS_ORGANISATION_ACTIF: undefined } }, ELSA, VD, true)).status === 503);
  t('service fermé sans clé de chiffrement', (await Sv.connecter({ ...ctx, env: { ...env, PAIEMENTS_CLE_CHIFFREMENT: undefined } }, ELSA, VD, true)).status === 503);

  // Connexion
  const a = await Sv.connecter(ctx, ELSA, VD, true); const u = new URL(a.corps.url);
  t('connexion : page d\'autorisation SumUp (jamais de mot de passe dans Bellaïa)', a.status === 200 && u.origin === 'https://api.sumup.com' && u.pathname === '/authorize' && u.searchParams.get('scope').includes('payments'));
  t('état OAuth conservé en empreinte seulement', !Object.keys(db.etats).includes(u.searchParams.get('state')) && Object.keys(db.etats).includes(So.empreinte(u.searchParams.get('state'))));
  t('connexion refusée à la fondatrice générale pour Vil\'Dor', (await Sv.connecter(ctx, FOND, VD, true)).status === 403);
  t('connexion refusée à une personne sans compte', (await Sv.connecter(ctx, null, VD, true)).status === 401);
  t('connexion refusée à l\'assistante (consulter seulement)', (await Sv.connecter(ctx, ASSIST, VD, true)).status === 403);
  const r1 = await Sv.retourOAuth(ctx, 'code-vd', u.searchParams.get('state'), null);
  const kVD = Object.values(db.comptes).find(c => c.organisation_id === VD);
  t('retour : compte Vil\'Dor connecté au marchand Vil\'Dor', r1.status === 200 && kVD.statut === 'connecte' && kVD.merchant_code === 'MVILDOR');
  t('jetons chiffrés au repos (aucun jeton en clair)', !JSON.stringify(db.secrets).includes('at-MVILDOR') && db.secrets[kVD.id].jeton_acces_chiffre.startsWith('v1.'));
  t('compte bac à sable détecté, encaissements réels désactivés', kVD.mode === 'sandbox' && kVD.encaissements_actifs === false);
  t('état OAuth à usage unique', (await Sv.retourOAuth(ctx, 'code-vd', u.searchParams.get('state'), null)).corps.code === 'ETAT_INVALIDE');
  t('état OAuth inconnu refusé', (await Sv.retourOAuth(ctx, 'code-vd', 'falsifie', null)).status === 400);
  const rb = await connecterVia(FOND, BS, 'code-bs');
  const kBS = Object.values(db.comptes).find(c => c.organisation_id === BS);
  t('Bella\'Studio relie SON propre compte', rb.status === 200 && kBS.merchant_code === 'MBELLA' && kBS.id !== kVD.id);
  // Tentative de relier le compte marchand de Bella'Studio à Vil'Dor : refusée
  db.comptes[kVD.id].statut = 'deconnecte';
  const r2 = await connecterVia(ELSA, VD, 'code-bs');
  t('le compte marchand de Bella\'Studio ne peut pas être relié à Vil\'Dor', r2.corps.code === 'MARCHAND_DEJA_RELIE' && db.comptes[kVD.id].merchant_code === 'MVILDOR');
  await connecterVia(ELSA, VD, 'code-vd');
  const r3 = await (async () => { const x = await Sv.connecter(ctx, ELSA, VD, true); return Sv.retourOAuth(ctx, 'code-multi', new URL(x.corps.url).searchParams.get('state'), null); })();
  t('connexion donnant accès à plusieurs marchands : refusée', r3.corps.code === 'PLUSIEURS_MARCHANDS');
  await connecterVia(ELSA, VD, 'code-vd');
  t('refus dans SumUp géré', (await (async () => { const x = await Sv.connecter(ctx, ELSA, VD, true); return Sv.retourOAuth(ctx, null, new URL(x.corps.url).searchParams.get('state'), 'access_denied'); })()).corps.code === 'AUTORISATION_REFUSEE');

  // Vérification
  const v = await Sv.verifierConnexion(ctx, ELSA, VD);
  t('vérifier ma connexion', v.status === 200 && v.corps.statut === 'connecte' && v.corps.merchant_code === 'MVILDOR');
  t('l\'assistante autorisée consulte', (await Sv.verifierConnexion(ctx, ASSIST, VD)).corps.statut === 'connecte');
  t('la fondatrice générale ne consulte pas Vil\'Dor', (await Sv.verifierConnexion(ctx, FOND, VD)).status === 403);
  t('Elsa ne consulte pas Bella\'Studio', (await Sv.verifierConnexion(ctx, ELSA, BS)).status === 403);

  // Commande et paiements simulés (bac à sable)
  const cmd = { id: id(), organisation_id: VD, reference: 'VD-0001', total_centimes: 10000, acompte_centimes: 3000, statut_paiement: 'en_attente' }; db.commandes[cmd.id] = cmd;
  const cmdBS = { id: id(), organisation_id: BS, reference: 'BS-0001', total_centimes: 5000, acompte_centimes: 0, statut_paiement: 'en_attente' }; db.commandes[cmdBS.id] = cmdBS;
  t('Elsa ne peut pas encaisser une commande de Bella\'Studio via Vil\'Dor', (await Sv.creerPaiement(ctx, ELSA, VD, cmdBS.id, 'total', 'cle-00000001')).corps.code === 'COMMANDE_INTROUVABLE');
  t('l\'assistante (consulter seulement) ne crée pas de paiement', (await Sv.creerPaiement(ctx, ASSIST, VD, cmd.id, 'acompte', 'cle-00000002')).status === 403);
  const p1 = await Sv.creerPaiement(ctx, ELSA, VD, cmd.id, 'acompte', 'cle-00000003');
  const op1 = db.ops[p1.corps.operation_id];
  t('acompte créé sur le marchand Vil\'Dor (bac à sable)', p1.status === 200 && p1.corps.centimes === 3000 && sumup.checkouts[op1.checkout_id].merchant_code === 'MVILDOR');
  t('return_url propre au compte Vil\'Dor', sumup.checkouts[op1.checkout_id].return_url.endsWith(`?c=${kVD.id}`));
  t('double clic : second paiement refusé (déjà en cours)', (await Sv.creerPaiement(ctx, ELSA, VD, cmd.id, 'acompte', 'cle-00000004')).status === 409);
  t('même clé d\'idempotence : refusée', (await Sv.creerPaiement(ctx, ELSA, VD, cmd.id, 'acompte', 'cle-00000003')).status === 409);
  // Retour navigateur seul : rien n'est confirmé
  t('retour navigateur sans paiement réel : reste en attente', (await Sv.verifierPaiement(ctx, ELSA, op1.id)).corps.statut === 'en_attente' && db.commandes[cmd.id].statut_paiement === 'en_attente');
  payer(op1.checkout_id);
  t('notification falsifiée (mauvais événement) ignorée', (await Sv.notification(ctx, kVD.id, { event_type: 'X', id: op1.checkout_id })).corps.applique === undefined);
  t('notification adressée au compte Bella\'Studio : checkout inconnu pour ce compte', (await Sv.notification(ctx, kBS.id, { event_type: 'CHECKOUT_STATUS_CHANGED', id: op1.checkout_id })).corps.ignore === 'checkout_inconnu');
  const n1 = await Sv.notification(ctx, kVD.id, { event_type: 'CHECKOUT_STATUS_CHANGED', id: op1.checkout_id });
  t('notification : statut relu chez SumUp et appliqué', n1.corps.applique === true && db.ops[op1.id].statut === 'paye' && db.ops[op1.id].verifie_serveur);
  t('commande : acompte reçu', db.commandes[cmd.id].statut_paiement === 'acompte_recu');
  const n2 = await Sv.notification(ctx, kVD.id, { event_type: 'CHECKOUT_STATUS_CHANGED', id: op1.checkout_id });
  t('notification dupliquée : non retraitée', n2.corps.applique === false && n2.corps.code === 'DEJA_TRAITE');
  // Solde puis échec, puis reprise
  const p2 = await Sv.creerPaiement(ctx, ELSA, VD, cmd.id, 'solde', 'cle-00000005'); const op2 = db.ops[p2.corps.operation_id];
  t('solde = reste dû', p2.corps.centimes === 7000);
  payer(op2.checkout_id, 'FAILED'); await Sv.notification(ctx, kVD.id, { event_type: 'CHECKOUT_STATUS_CHANGED', id: op2.checkout_id });
  t('paiement échoué enregistré, acompte conservé', db.ops[op2.id].statut === 'echoue' && db.commandes[cmd.id].statut_paiement === 'acompte_recu');
  const p3 = await Sv.creerPaiement(ctx, ELSA, VD, cmd.id, 'solde', 'cle-00000006'); const op3 = db.ops[p3.corps.operation_id];
  payer(op3.checkout_id); await Sv.notification(ctx, kVD.id, { event_type: 'CHECKOUT_STATUS_CHANGED', id: op3.checkout_id });
  t('après le solde : intégralement payé', db.commandes[cmd.id].statut_paiement === 'integralement_paye');
  t('commande soldée : nouveau paiement refusé', (await Sv.creerPaiement(ctx, ELSA, VD, cmd.id, 'total', 'cle-00000007')).corps.code === 'DEJA_REGLE');
  // Montant falsifié chez le prestataire
  const cmd2 = { id: id(), organisation_id: VD, reference: 'VD-0002', total_centimes: 4000, acompte_centimes: 0, statut_paiement: 'en_attente' }; db.commandes[cmd2.id] = cmd2;
  const p4 = await Sv.creerPaiement(ctx, ELSA, VD, cmd2.id, 'total', 'cle-00000008'); const op4 = db.ops[p4.corps.operation_id];
  sumup.checkouts[op4.checkout_id].amount = 1; payer(op4.checkout_id);
  await Sv.notification(ctx, kVD.id, { event_type: 'CHECKOUT_STATUS_CHANGED', id: op4.checkout_id });
  t('montant payé différent : anomalie, rien n\'est validé', db.ops[op4.id].statut === 'en_attente' && db.journal.some(j => j.action === 'paiement.anomalie'));

  // Remboursements
  t('l\'assistante ne demande pas de remboursement', (await Sv.demanderRemboursement(ctx, ASSIST, op3.id, 2000, 'rb-1', null)).status === 403);
  t('remboursement au-delà du payé refusé', (await Sv.demanderRemboursement(ctx, ELSA, op3.id, 9000, 'rb-2', null)).status === 409);
  const d1 = await Sv.demanderRemboursement(ctx, ELSA, op3.id, 2000, 'rb-3', 'geste commercial');
  t('demande de remboursement partiel enregistrée, rien n\'est encore envoyé', d1.status === 200 && d1.corps.partiel && !sumup.appels.some(x => x.includes('/refunds')));
  t('confirmation sans la phrase exigée refusée', (await Sv.confirmerRemboursement(ctx, ELSA, d1.corps.demande_id, 'oui')).corps.code === 'CONFIRMATION_ABSENTE');
  const c1 = await Sv.confirmerRemboursement(ctx, ELSA, d1.corps.demande_id, 'REMBOURSER');
  t('remboursement confirmé puis envoyé à SumUp sur le marchand Vil\'Dor', c1.corps.statut === 'envoye' && sumup.appels.some(x => x.includes('/merchants/MVILDOR/payments/')));
  t('commande : partiellement remboursée', db.commandes[cmd.id].statut_paiement === 'partiellement_rembourse');
  t('double confirmation : un seul remboursement', (await Sv.confirmerRemboursement(ctx, ELSA, d1.corps.demande_id, 'REMBOURSER')).status === 409 && sumup.appels.filter(x => x.includes('/refunds')).length === 1);
  const d2 = await Sv.demanderRemboursement(ctx, ELSA, op1.id, null, 'rb-4', null); horloge += 11 * 60000;
  t('confirmation après 10 minutes : expirée', (await Sv.confirmerRemboursement(ctx, ELSA, d2.corps.demande_id, 'REMBOURSER')).corps.code === 'CONFIRMATION_EXPIREE');

  // Synchronisation et isolation des transactions
  const sy = await Sv.synchroniser(ctx, ELSA, VD);
  t('synchroniser mes transactions et versements', sy.status === 200 && sy.corps.transactions >= 2 && sy.corps.versements === 1);
  t('transactions synchronisées : uniquement celles du marchand Vil\'Dor', Object.values(db.tx).every(x => x.organisation_id === VD && x.compte_id === kVD.id));
  t('la fondatrice ne synchronise pas Vil\'Dor', (await Sv.synchroniser(ctx, FOND, VD)).status === 403);

  // Expiration des autorisations
  horloge += 2 * 3600000;
  const v2 = await Sv.verifierConnexion(ctx, ELSA, VD);
  t('jeton expiré : rafraîchi automatiquement', v2.corps.statut === 'connecte' && sumup.appels.filter(x => x === 'POST /token').length >= 5);
  sumup.refresh = {}; horloge += 2 * 3600000;
  const v3 = await Sv.verifierConnexion(ctx, ELSA, VD);
  t('rafraîchissement refusé (invalid_grant) : reconnexion demandée', v3.corps.statut === 'expire' && db.comptes[kVD.id].statut === 'expire');
  t('compte expiré : encaissement refusé', (await Sv.creerPaiement(ctx, ELSA, VD, cmd2.id, 'total', 'cle-00000009')).status === 409);

  // Mode préparation : simulation sans SumUp
  db.comptes[kVD.id].mode = 'preparation'; const avant = sumup.appels.length;
  const cmd3 = { id: id(), organisation_id: VD, reference: 'VD-0003', total_centimes: 2500, acompte_centimes: 0, statut_paiement: 'en_attente' }; db.commandes[cmd3.id] = cmd3;
  const ps = await Sv.creerPaiement(ctx, ELSA, VD, cmd3.id, 'total', 'cle-00000010');
  t('mode préparation : paiement simulé, aucun appel à SumUp', ps.corps.simulation === true && sumup.appels.length === avant);

  // Déconnexion
  const dc = await Sv.deconnecter(ctx, ELSA, VD);
  t('déconnexion : jetons effacés, encaissements coupés', dc.corps.statut === 'deconnecte' && !db.secrets[kVD.id] && db.comptes[kVD.id].encaissements_actifs === false);
  t('Bella\'Studio reste connecté après la déconnexion de Vil\'Dor', db.comptes[kBS.id].statut === 'connecte' && !!db.secrets[kBS.id]);
  t('tentatives refusées journalisées', db.journal.filter(j => j.action === 'acces.refuse').length >= 5);
  t('le journal ne contient aucun jeton', !JSON.stringify(db.journal).match(/at-M|rt-M|csec/));
  console.log(`RÉSULTAT : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
