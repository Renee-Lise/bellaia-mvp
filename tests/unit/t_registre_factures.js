// Registre des factures : regroupement année/pôle, encaissé confirmé seulement, séries et trous (données synthétiques).
const { charger } = require('./charger_ts');
const path = require('path');
const R = charger(path.join(__dirname, '../../src/modules/admin/registreFactures.ts'));
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; else console.log('ÉCHEC :', nom); };
const P = (numero, date, bu, total, statut = 'valide', type = 'facture', extra = {}) => ({ id: numero || Math.random().toString(), numero, date_document: date, bu, total_ttc: total, statut, type, destinataire: { nom: 'Client' }, ...extra });
const pieces = [
  P('FAC-2026-0001', '2026-12-15', 'ODYSSEE', 70), P('FAC-2026-0002', '2026-12-16', 'BSH', 20, 'paye'), P('FAC-2026-0004', '2026-12-17', 'ODYSSEE', 30),
  P('AV-2026-0001', '2026-12-18', 'ODYSSEE', 10, 'valide', 'avoir'), P(null, '2026-12-18', 'FOOD', 85, 'brouillon'),
  P('BF00004', '2026-12-06', 'FOOD', 85, 'valide', 'facture', { source_table: 'import_pdf_archive' }), P('FAC-2026-0003', '2026-12-10', 'FOOD', 5, 'annule'),
];
const b = R.registreParAnneeEtPole(pieces);
const ody = b.find(x => x.bu === 'ODYSSEE');
t('brouillons et documents annulés exclus du registre', R.lignesRegistre(pieces).length === 5);
t('avoir déduit du facturé', ody.facture === 90);
t('rien d\'encaissé sans confirmation', ody.encaisse === 0 && ody.reste === 90);
t('payé confirmé compté comme encaissé', b.find(x => x.bu === 'BSH').encaisse === 20 && b.find(x => x.bu === 'BSH').reste === 0);
t('archive importée conservée avec son numéro', R.lignesRegistre(pieces).some(l => l.numero === 'BF00004' && l.archive));
const s = R.controleSeries(pieces);
const fac = s.find(x => x.serie === 'FAC-2026');
t('séries distinguées (FAC-2026, AV-2026, BF)', ['FAC-2026', 'AV-2026', 'BF'].every(k => s.some(x => x.serie === k)));
t('trou signalé (FAC-2026-0003 annulée absente du registre)', fac.manquants.includes('FAC-2026-0003'));
t('BF : série d\'archives, aucun numéro BF00001-3 créé', s.find(x => x.serie === 'BF').nombre === 1 && s.find(x => x.serie === 'BF').archive);
const desordre = [P('FAC-2027-0001', '2027-01-10', 'GENERAL', 1), P('FAC-2027-0002', '2027-01-05', 'GENERAL', 1)];
t('ordre chronologique à vérifier signalé', R.controleSeries(desordre)[0].desordre.includes('FAC-2027-0002'));
t('CSV : en-tête et règlement honnête', /Règlement/.test(R.csvRegistre(pieces)) && /à recevoir/.test(R.csvRegistre(pieces)) && /réglée \(confirmé\)/.test(R.csvRegistre(pieces)));
t('série d\'un numéro', R.serieDe('FAC-2026-0003').serie === 'FAC-2026' && R.serieDe('BF00004').serie === 'BF' && R.serieDe('BF00004').rang === 4);
console.log(`${ok}/${n} tests registre factures`); process.exit(ok === n ? 0 : 1);
