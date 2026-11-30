// Paiements par entreprise — règles pures. Usage : node tests/unit/t_paiements_multi.js
const path = require('path'); const { charger } = require('./charger_ts');
const P = charger(path.join(__dirname, '../../src/modules/paiements/multiEntreprises.ts'));
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; else console.log('ÉCHEC', nom); };
const VD = 'org-vildor', BS = 'org-bella';
const orgVD = { id: VD, type: 'partenaire', ventes_actives: false }, orgBS = { id: BS, type: 'interne', ventes_actives: true };
const kVD = { id: 'k1', organisation_id: VD, prestataire: 'sumup', mode: 'sandbox', statut: 'connecte', merchant_code: 'MVD', encaissements_actifs: false, portees: ['payments', 'transactions.history'] };
const kBS = { id: 'k2', organisation_id: BS, prestataire: 'sumup', mode: 'production', statut: 'connecte', merchant_code: 'MBS', encaissements_actifs: true, portees: ['payments'] };

// Routage et isolation
let d = P.choisirCompte(VD, orgVD, [kBS]); t('sans compte Vil\'Dor : refus, jamais de repli vers Bella\'Studio', !d.ok && d.code === 'AUCUN_COMPTE');
d = P.choisirCompte(VD, orgVD, [kBS, kVD]); t('Vil\'Dor encaisse sur SON compte', d.ok && d.compte.id === 'k1');
d = P.choisirCompte(BS, orgBS, [kBS, kVD]); t('Bella\'Studio encaisse sur SON compte', d.ok && d.compte.id === 'k2');
d = P.choisirCompte(VD, orgBS, [kVD]); t('organisation incohérente refusée', !d.ok);
d = P.choisirCompte(VD, orgVD, [{ ...kVD, mode: 'preparation', statut: 'non_connecte' }]); t('mode préparation : simulation seulement', d.ok && d.simulation === true);
d = P.choisirCompte(VD, orgVD, [{ ...kVD, mode: 'production', encaissements_actifs: true }]); t('production : refus tant que les ventes ne sont pas validées', !d.ok && d.code === 'ENCAISSEMENTS_DESACTIVES');
d = P.choisirCompte(VD, { ...orgVD, ventes_actives: true }, [{ ...kVD, mode: 'production', encaissements_actifs: false }]); t('production : refus tant que la dirigeante n\'a pas activé', !d.ok && d.code === 'ENCAISSEMENTS_DESACTIVES');
d = P.choisirCompte(VD, { ...orgVD, ventes_actives: true }, [{ ...kVD, mode: 'production', encaissements_actifs: true }]); t('production : double accord → encaissement réel', d.ok && !d.simulation);
d = P.choisirCompte(VD, orgVD, [{ ...kVD, portees: ['transactions.history'] }]); t('sans portée « payments » accordée par SumUp : refus explicite', !d.ok && d.code === 'PORTEE_PAYMENTS_ABSENTE');
d = P.choisirCompte(VD, orgVD, [{ ...kVD, statut: 'expire' }]); t('autorisation expirée : refus', !d.ok && d.code === 'COMPTE_NON_CONNECTE');
t('marchand concordant', P.marchandConcorde(kVD, 'MVD') && !P.marchandConcorde(kVD, 'MBS') && !P.marchandConcorde(kVD, null));

// Permissions
const elsa = { user_id: 'e', dirigeante_de: [VD], permissions: [], partages: [] };
const fond = { user_id: 'f', dirigeante_de: [BS], permissions: [], partages: [{ organisation_id: VD, perimetre: ['chiffre_affaires_agrege'] }] };
const assist = { user_id: 'a', dirigeante_de: [], permissions: [{ permission: 'paiements.consulter', organisation_id: VD }, { permission: 'paiements.rembourser', organisation_id: VD, expire_le: '2020-01-01' }], partages: [] };
t('Elsa : tous les droits sur Vil\'Dor', P.ACTIONS.every(a => P.peut(elsa, VD, a)));
t('Elsa : aucun droit sur Bella\'Studio', !P.peut(elsa, BS, 'consulter'));
t('fondatrice générale : aucun accès automatique à Vil\'Dor', P.ACTIONS.every(a => !P.peut(fond, VD, a)));
t('fondatrice : périmètre partagé limité', JSON.stringify(P.perimetrePartage(fond, VD)) === '["chiffre_affaires_agrege"]');
t('assistante : consulter oui', P.peut(assist, VD, 'consulter'));
t('assistante : permission expirée = refus', !P.peut(assist, VD, 'rembourser'));
t('assistante : encaisser non accordé', !P.peut(assist, VD, 'encaisser'));

// Statuts de commande
const op = (type, c, statut = 'paye', remb = 0, verif = true) => ({ type, montant_centimes: c, statut, montant_rembourse_centimes: remb, verifie_serveur: verif });
t('aucun paiement : en attente', P.statutCommande(10000, []).statut === 'en_attente');
t('acompte reçu', P.statutCommande(10000, [op('acompte', 3000)]).statut === 'acompte_recu');
t('acompte + solde : intégralement payé', P.statutCommande(10000, [op('acompte', 3000), op('solde', 7000)]).statut === 'integralement_paye');
t('paiement non vérifié par le serveur ignoré (redirection navigateur)', P.statutCommande(10000, [op('total', 10000, 'paye', 0, false)]).statut === 'en_attente');
t('échec', P.statutCommande(10000, [op('total', 10000, 'echoue')]).statut === 'echoue');
t('annulé / expiré', P.statutCommande(10000, [op('total', 10000, 'expire')]).statut === 'annule');
t('partiellement remboursé', P.statutCommande(10000, [op('total', 10000, 'paye', 2000)]).statut === 'partiellement_rembourse');
t('intégralement remboursé', P.statutCommande(10000, [op('total', 10000, 'paye', 10000)]).statut === 'integralement_rembourse');
t('partiellement payé (deux règlements partiels non acompte)', P.statutCommande(10000, [op('acompte', 3000), op('solde', 2000)]).statut === 'partiellement_paye');
t('reste dû', P.statutCommande(10000, [op('acompte', 3000)]).reste === 7000);

// Montants
let m = P.montantReglement(10000, 3000, [], 'acompte'); t('acompte : montant de la commande', m.ok && m.centimes === 3000);
m = P.montantReglement(10000, 3000, [op('acompte', 3000)], 'solde'); t('solde : reste dû', m.ok && m.centimes === 7000);
m = P.montantReglement(10000, 3000, [], 'solde'); t('solde sans acompte refusé', !m.ok);
m = P.montantReglement(10000, 3000, [op('acompte', 3000, 'en_attente')], 'solde'); t('paiement déjà en cours : refus (double encaissement)', !m.ok && m.code === 'PAIEMENT_DEJA_EN_COURS');
m = P.montantReglement(10000, 3000, [op('total', 10000)], 'total'); t('déjà réglé : refus', !m.ok && m.code === 'DEJA_REGLE');
m = P.montantReglement(10000, 3000, [op('acompte', 3000)], 'acompte'); t('second acompte refusé', !m.ok);

// Notifications et contrôle du checkout relu
t('notification valide', P.lireNotification({ event_type: 'CHECKOUT_STATUS_CHANGED', id: 'abc-123456' }).ok);
t('événement inconnu ignoré', !P.lireNotification({ event_type: 'AUTRE', id: 'abc-123456' }).ok);
t('identifiant douteux refusé', !P.lireNotification({ event_type: 'CHECKOUT_STATUS_CHANGED', id: '../x' }).ok);
const att = { checkout_reference: 'R1', montant_centimes: 3000, devise: 'EUR', merchant_code: 'MVD' };
t('checkout conforme', P.controlerCheckout(att, { checkout_reference: 'R1', amount: 30, currency: 'EUR', merchant_code: 'MVD' }).ok);
t('checkout d\'un autre marchand refusé', P.controlerCheckout(att, { checkout_reference: 'R1', amount: 30, currency: 'EUR', merchant_code: 'MBS' }).code === 'MARCHAND_DIFFERENT');
t('montant modifié refusé', P.controlerCheckout(att, { checkout_reference: 'R1', amount: 0.3, currency: 'EUR', merchant_code: 'MVD' }).code === 'MONTANT_DIFFERENT');
t('statuts SumUp', P.statutDepuisCheckout('PAID') === 'paye' && P.statutDepuisCheckout('EXPIRED') === 'expire' && P.statutDepuisCheckout('FAILED') === 'echoue' && P.statutDepuisCheckout(undefined) === 'en_attente');

// Remboursements
const opP = { montant_centimes: 10000, montant_rembourse_centimes: 2000, statut: 'paye', transaction_id: 'tx' };
let rb = P.controlerRemboursement(opP, null); t('remboursement intégral = disponible', rb.ok && rb.centimes === 8000 && !rb.partiel);
rb = P.controlerRemboursement(opP, 9000); t('au-delà du disponible refusé', !rb.ok);
rb = P.controlerRemboursement({ ...opP, statut: 'en_attente' }, 100); t('paiement non encaissé : non remboursable', !rb.ok);
const dem = { cree_le: new Date(Date.now() - 11 * 60000).toISOString(), demande_par: 'e', statut: 'demande' };
t('confirmation expirée après 10 min', P.confirmationValide(dem, 'e').code === 'CONFIRMATION_EXPIREE');
t('confirmation dans les délais', P.confirmationValide({ ...dem, cree_le: new Date().toISOString() }, 'e').ok);
t('demande déjà traitée', !P.confirmationValide({ ...dem, cree_le: new Date().toISOString(), statut: 'envoye' }, 'e').ok);

// Jetons
t('jeton expiré détecté (marge 60 s)', P.jetonAExpire(new Date(Date.now() + 30000).toISOString()) && !P.jetonAExpire(new Date(Date.now() + 3600000).toISOString()));
t('invalid_grant → reconnexion', P.statutApresRafraichissement({ ok: false, erreur: 'invalid_grant' }) === 'expire' && P.statutApresRafraichissement({ ok: false, erreur: 'http_500' }) === 'erreur');

// Tableau de bord : pas de double comptage
const ref = new Date('2026-11-30T12:00:00Z');
const tx = [{ id: 't1', montant_centimes: 5000, statut: 'SUCCESSFUL', horodatage: '2026-11-30T09:00:00Z' }, { id: 't2', montant_centimes: 3000, statut: 'SUCCESSFUL', horodatage: '2026-11-25T09:00:00Z', montant_rembourse_centimes: 1000 },
  { id: 't3', montant_centimes: 9999, statut: 'FAILED', horodatage: '2026-11-30T10:00:00Z' }, { id: 't4', montant_centimes: 2000, statut: 'SUCCESSFUL', horodatage: '2026-01-10T09:00:00Z' }];
const vs = [{ id: 'v1', type: 'PAYOUT', montant_centimes: 7800, frais_centimes: 200, date: '2026-11-28', statut: 'SUCCESSFUL' }, { id: 'v2', type: 'REFUND_DEDUCTION', montant_centimes: 1000, frais_centimes: 0, date: '2026-11-28', statut: 'SUCCESSFUL' }];
const tb = P.tableauDeBord(tx, vs, [{ total_centimes: 10000, ops: [op('acompte', 3000)], cout_production_centimes: 1200 }, { total_centimes: 4000, ops: [] }], ref);
t('CA du jour = transactions réussies du jour (échec exclu)', tb.ca_jour === 5000);
t('CA de la semaine (lundi 30/11)', tb.ca_semaine === 5000);
t('CA du mois', tb.ca_mois === 8000);
t('CA de l\'année', tb.ca_annee === 10000);
t('les versements ne s\'ajoutent pas au CA', tb.ca_annee === 10000 && tb.verse_net === 7800);
t('frais et remboursements', tb.frais === 200 && tb.rembourse === 1000 && tb.deductions === 1000);
t('acomptes et restant dû', tb.acomptes === 3000 && tb.restant_du === 7000 + 4000 && tb.en_attente === 4000);
t('marge réelle seulement si le coût est connu', tb.marge_reelle === 3000 - 1200 && tb.commandes_sans_cout === 1);

// Export, référence, fonctions
const csv = P.exportCsv([{ id: 't1', montant_centimes: 5000, statut: 'SUCCESSFUL', horodatage: '2026-11-30T09:00:00Z', reference: 'A;B', nature: 'vente_directe' }]);
t('export CSV : en-tête, virgule décimale, échappement', csv.split('\n')[0].startsWith('date;') && csv.includes('50,00') && csv.includes('"A;B"'));
const rf = P.referenceCheckout('8f2a1c3d-0000-0000-0000-000000000000', 'VD-0001', 'acompte', 'x'.repeat(40));
t('référence ≤ 64 caractères, rattachée à l\'organisation', rf.length <= 64 && rf.startsWith('ORG8F2A1C3D-VD-0001-ACO-'));
t('fonctions SumUp classées', P.FONCTIONS_SUMUP.length >= 10 && P.FONCTIONS_SUMUP.some(f => f.dispo === 'manuel') && P.FONCTIONS_SUMUP.some(f => f.dispo === 'sous_condition'));
t('portées soumises à vérification SumUp', P.PORTEES_A_DEMANDER_A_SUMUP.includes('payments'));

console.log(`RÉSULTAT : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
