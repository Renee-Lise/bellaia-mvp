// Facturation à la voix : compréhension des 7 demandes de la fondatrice + réponses calculées sur des données SYNTHÉTIQUES.
const { charger } = require('./charger_ts');
const path = require('path');
const F = charger(path.join(__dirname, '../../src/lib/facturationVocale.ts'));
const I = charger(path.join(__dirname, '../../src/modules/assistant/intentions.ts'));
const M = charger(path.join(__dirname, '../../src/lib/moteurInterne.ts'));
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; else console.log('ÉCHEC :', nom); };
const maintenant = new Date('2026-12-20T12:00:00');
const P = (o) => ({ type: 'facture', statut: 'brouillon', numero: null, bu: 'ODYSSEE', date_document: '2026-12-14', total_ttc: 0, destinataire: { nom: 'Cliente Alpha' }, ...o });
const pieces = [
  P({ numero: 'FAC-2026-0001', statut: 'valide', total_ttc: 70 }),
  P({ numero: 'FAC-2026-0002', statut: 'paye', total_ttc: 20, bu: 'BSH' }),
  P({ total_ttc: 85, bu: 'FOOD', destinataire: { nom: 'Société Beta' } }),
  P({ numero: 'FAC-2026-0003', statut: 'valide', total_ttc: 30, date_document: '2026-11-10', destinataire: { nom: 'Société Beta' } }),
  P({ type: 'avoir', numero: 'AV-2026-0001', statut: 'valide', total_ttc: 10 }),
  P({ type: 'devis', numero: 'DEV-2026-0001', statut: 'envoye', total_ttc: 120 }),
  P({ numero: 'FAC-2026-0004', statut: 'annule', total_ttc: 999 }),
];
const intent = (q) => I.comprendre ? I.comprendre(q) : I.interpreter(q);
const phrases = ['Bellaïa, quelles factures restent à régler ?', 'Retrouve toutes les factures Bella\'Odyssée', 'Prépare mes devis en attente', 'Quel montant ai-je facturé ce mois-ci ?', 'Quel montant ai-je réellement encaissé ?', 'Prépare mon récapitulatif pour la comptabilité', 'Retrouve toutes les factures d\'Alpha'];
const fn = I.analyser || I.comprendre || I.interpreter || Object.values(I).find(v => typeof v === 'function' && /phrase/.test(String(v).slice(0, 80)));
for (const q of phrases) { const r = fn(q); t(`compris comme consultation de facturation : « ${q} »`, r && r.type === 'consulter' && r.titre === 'Facturation' && r.ouvrir.page === 'administratif'); }
t('création d\'une facture par la voix : pas une consultation (écran ouvert, rien émis)', fn('Bellaïa, prépare une facture pour Audélise').type !== 'consulter');
t('ordre « encaisse la facture » : action sensible, jamais exécutée ni lue comme une question', fn('Bellaïa, encaisse la facture FAC-2026-0001').type === 'sensible');
t('ordre « règle la facture » : action sensible', fn('règle la facture de Beta').type === 'sensible');
t('moteur interne : sujet facturation', M.comprendre('Quelles factures restent à régler ?').sujet === 'facturation');
t('« Quels paiements ce mois ? » reste une consultation des commandes', M.comprendre('Quels paiements ce mois ?').sujet === 'paiements');

const reste = F.repondreFacturation('Quelles factures restent à régler ?', pieces, maintenant);
t('restant à régler : émises non payées seulement (70 + 30 − avoir 10 = 90 de reste)', /FAC-2026-0001/.test(reste) && /FAC-2026-0003/.test(reste) && !/FAC-2026-0002/.test(reste) && /90,00/.test(reste));
t('brouillon signalé comme non-créance', /Brouillons non émis/.test(reste));
t('document annulé exclu', !/999/.test(reste));
const enc = F.repondreFacturation('Quel montant ai-je réellement encaissé ?', pieces, maintenant);
t('encaissé = règlements confirmés seulement (20 €)', /Encaissé : 20,00/.test(enc) && /lien de paiement prévu n'est pas un encaissement/.test(enc));
const mois = F.repondreFacturation('Quel montant ai-je facturé ce mois-ci ?', pieces, maintenant);
t('ce mois-ci : mois civil entier (1er au 31/12), facture de novembre exclue', /ce mois-ci/.test(mois) && !/FAC-2026-0003/.test(mois));
const ody = F.repondreFacturation('Retrouve toutes les factures Bella\'Odyssée', pieces, maintenant);
t('filtre par pôle (Odyssée)', /Bella'Odyssée/.test(ody) && /FAC-2026-0001/.test(ody) && !/FAC-2026-0002/.test(ody));
const cli = F.repondreFacturation('Retrouve toutes les factures de Beta', pieces, maintenant);
t('filtre par client cité (nom réel trouvé dans les documents)', /Société Beta/.test(cli) && /FAC-2026-0003/.test(cli) && !/FAC-2026-0001/.test(cli));
const dev = F.repondreFacturation('Prépare mes devis en attente', pieces, maintenant);
t('devis en attente', /DEV-2026-0001/.test(dev));
const rec = F.repondreFacturation('Prépare mon récapitulatif pour la comptabilité', pieces, maintenant);
t('récapitulatif : facturé, encaissé, reste, brouillons, devis, export', /Facturé/.test(rec) && /Encaissé \(confirmé\)/.test(rec) && /Reste à recevoir/.test(rec) && /CSV/.test(rec));
t('erreur de lecture : jamais « aucune facture »', /n'a pas pu se faire/.test(F.repondreFacturation('Quelles factures restent à régler ?', null, maintenant, 'réseau')));
console.log(`${ok}/${n} tests facturation vocale`); process.exit(ok === n ? 0 : 1);
