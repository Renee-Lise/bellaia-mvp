// CRM : actions depuis la fiche (actions en attente, messages de service, rendez-vous). Données fictives.
const path = require('path'); const { charger } = require('./charger_ts');
const A = charger(path.join(__dirname, '../../src/modules/crm/actionsFiche.ts'));
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; else console.log('ÉCHEC', nom); };
const M = new Date('2026-12-15T12:00:00Z');
const f = { id: 'c1', nom: 'MARTIN', prenom: 'Lise', telephone: '0694 11 22 33', email: 'lise@exemple.test', adresses: [] };
const v = {
  documents: { etat: 'ok', liste: [{ ligne: { type: 'facture', numero: 'FAC-2026-0003', statut: 'valide', total_ttc: 30 } }, { ligne: { type: 'facture', numero: 'FAC-2026-0001', statut: 'paye' } }], prepares: 90, emis: 80, regle: 50, resteARegler: 30, devisEnAttente: 1 },
  commandes: { etat: 'ok', liste: [], enCours: 2, total: 0 },
  rendezVous: { etat: 'ok', liste: [{ ligne: { date_rdv: '2026-12-20T14:00:00Z', lieu: 'Cayenne', prestation: 'Atelier' }, niveau: 'lien' }, { ligne: { date_rdv: '2026-12-01T14:00:00Z' }, niveau: 'lien' }], aVenir: 1, passes: 1 },
  roles: [], aVerifier: 0,
};
const acts = A.actionsEnAttente(f, v, M);
t('actions : reste à régler en tête (priorité haute)', acts[0].cle === 'reste' && /30,00 €/.test(acts[0].libelle));
t('actions : devis, brouillons, rendez-vous, commandes, adresse manquante', ['devis', 'brouillons', 'rdv', 'commandes', 'coordonnees'].every(k => acts.some(a => a.cle === k)));
t('actions : adresse manquante + brouillons → priorité haute', acts.find(a => a.cle === 'coordonnees').priorite === 'haute');
t('actions : prochain rendez-vous daté (20 décembre, 11 h 00 à Cayenne)', /20 décembre/.test(acts.find(a => a.cle === 'rdv').libelle) && /11 h 00/.test(acts.find(a => a.cle === 'rdv').libelle));
const illisible = { ...v, documents: { ...v.documents, etat: 'indisponible' }, rendezVous: { ...v.rendezVous, etat: 'indisponible' } };
t('source illisible : aucune action inventée (ni reste, ni devis, ni rdv)', !A.actionsEnAttente(f, illisible, M).some(a => ['reste', 'devis', 'brouillons', 'rdv'].includes(a.cle)));
t('fiche complète, rien en cours : aucune action', A.actionsEnAttente({ ...f, adresses: [{ ligne1: '1 rue' }] }, { ...v, documents: { ...v.documents, resteARegler: 0, devisEnAttente: 0, prepares: 0 }, commandes: { ...v.commandes, enCours: 0 }, rendezVous: { ...v.rendezVous, liste: [] } }, M).length === 0);
t('modèles proposés : seulement ceux qui ont des données', A.modelesDisponibles(v, M).join() === 'relance_paiement,devis,confirmation_rdv,remerciement' && A.modelesDisponibles(null, M).join() === 'remerciement');
const relance = A.texteMessage('relance_paiement', f, v, M);
t('relance : prénom, numéro non soldé seulement, montant réel', /Bonjour Lise/.test(relance) && /FAC-2026-0003/.test(relance) && !/FAC-2026-0001/.test(relance) && /30,00 €/.test(relance) && /déjà été effectué/.test(relance));
t('confirmation : date, heure, lieu et prestation', (x => /20 décembre/.test(x) && /11 h 00/.test(x) && /Cayenne/.test(x) && /Atelier/.test(x))(A.texteMessage('confirmation_rdv', f, v, M)));
t('téléphone : Guyane 0694 → 594 ; Martinique 0696 → 596 ; Guadeloupe 0690 → 590 ; Réunion 0692 → 262 ; métropole 06 → 33', A.telInternational('0694 11 22 33') === '594694112233' && A.telInternational('0696 00 00 00') === '596696000000' && A.telInternational('0690 00 00 00') === '590690000000' && A.telInternational('0692 00 00 00') === '262692000000' && A.telInternational('06 12 34 56 78') === '33612345678' && A.telInternational('+594 694 11 22 33') === '594694112233');
t('WhatsApp : texte seul encodé ; numéro invalide → pas de lien', /^https:\/\/wa\.me\/594694112233\?text=Bonjour/.test(A.lienWhatsApp(f.telephone, 'Bonjour')) && A.lienWhatsApp('123', 'x') === null);
t('e-mail invalide → pas de lien', A.lienMail('pas-un-mail', 's', 't') === null && /^mailto:/.test(A.lienMail('a@b.fr', 's', 't')));
let r = A.brouillonRdv(f, { date: '2026-12-22', heure: '09:30', duree_min: 60, objet: 'Essayage', lieu: 'Atelier', pole: 'EVENTS' }, M, 'fondatrice');
t('rendez-vous : heure de Cayenne (09:30 → 12:30 UTC), durée, repère CRM, statut planifié', r.ok && r.ligne.date_debut === '2026-12-22T12:30:00.000Z' && r.ligne.date_fin === '2026-12-22T13:30:00.000Z' && /\[crm:c1\]/.test(r.ligne.description) && r.ligne.statut === 'planifié' && !('client_id' in r.ligne));
r = A.brouillonRdv(f, { date: '2026-12-01', heure: '09:30', duree_min: 60, objet: 'x' }, M, 'fondatrice');
t('rendez-vous dans le passé refusé', !r.ok && /passé/.test(r.erreurs[0]));
r = A.brouillonRdv(f, { date: '', heure: '25:00', duree_min: 0, objet: ' ' }, M, 'fondatrice');
t('saisie incomplète : 4 erreurs explicites', !r.ok && r.erreurs.length === 4);
const vb = { ...v, documents: { ...v.documents, prepares: 0, brouillons: 2 } };
t('brouillons comptés même sans montant à facturer (devis en brouillon)', /2 brouillons à finaliser/.test((A.actionsEnAttente(f, vb, M).find(a => a.cle === 'brouillons') || {}).libelle || ''));
console.log(`${ok}/${n}`); process.exit(ok === n ? 0 : 1);
