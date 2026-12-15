// Centre universel des notifications (règles pures). Usage : node tests/unit/t_centre_notifications.js — données fictives.
const path = require('path'); const { charger } = require('./charger_ts');
const N = charger(path.join(__dirname, '../../src/modules/notifications/centre.ts'));
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; else console.log('ÉCHEC', nom); };
const M = new Date('2026-12-15T12:00:00Z'); const il = j => new Date(M.getTime() - j * 864e5).toISOString(); const dans = j => new Date(M.getTime() + j * 864e5).toISOString().slice(0, 10);
const req = N.requetesCentre('u1', M);
t('6 sources lues', req.length === 6);
t('alertes : uniquement celles de la personne connectée', /user_id=eq\.u1/.test(req[0].query));
t('pôle : BSH, Vil\'Dor, Food, Événements, Éditions, Général', N.poleDe('bsh_members') === 'BSH' && N.poleDe('Commande Vil\'Dor Pâtisse') === 'VILDOR' && N.poleDe('FOOD') === 'FOOD' && N.poleDe('mariage') === 'EVENTS' && N.poleDe('manuscrit') === 'EDITIONS' && N.poleDe('autre') === 'GENERAL');
const L = {
  alerte: [{ id: 'a1', type: 'paiement_echoue', titre: 'Paiement refusé', lu: false, created_at: il(0.1) }, { id: 'a2', type: 'commande', titre: 'Nouvelle commande Food', lu: false, created_at: il(0.2), meta: { pole: 'FOOD' } }, { id: 'a3', type: 'info', titre: 'Info', lu: true, created_at: il(1) }, { id: 'a4', type: 'info', titre: 'Note', lu: false, created_at: il(0.5) }],
  demande: [{ id: 'd1', reference: 'EV-1', type_evenement: 'Mariage', date_souhaitee: dans(5), created_at: il(0.1) }, { id: 'd2', reference: 'EV-2', type_evenement: 'Anniversaire', date_souhaitee: dans(60), created_at: il(3) }],
  candidature_hote: [{ id: 'h1', statut: 'en_attente', created_at: il(10) }],
  candidature_pro: null,
  paiement: [{ id: 'p1', reference: 'PAY-1', module: 'FOOD', montant_total: 100, montant_paye: 40, date_echeance: dans(-2), statut: 'partiel' }, { id: 'p2', reference: 'PAY-2', module: 'BSH', montant_total: 20, montant_paye: 0, date_echeance: dans(30), statut: 'en_attente' }],
  compte: [{ id: 'u9', prenom: '', nom: '', role: 'client', created_at: il(1) }],
};
const C = N.construireCentre(L, M);
const by = k => C.items.find(i => i.cle === k);
t('alerte paiement échoué non lue → urgente', by('alerte:a1').priorite === 'urgente');
t('alerte commande non lue → importante, pôle Food', by('alerte:a2').priorite === 'importante' && by('alerte:a2').pole === 'FOOD');
t('alerte lue → normale, marquée lue', by('alerte:a3').priorite === 'normale' && by('alerte:a3').lu === true);
t('demande à moins de 7 jours → urgente ; > 48 h sans réponse → importante', by('demande:d1').priorite === 'urgente' && by('demande:d2').priorite === 'importante');
t('demande sans pôle → Événements', by('demande:d2').pole === 'EVENTS');
t('candidature hôte > 7 jours → importante, pôle BSH', by('candidature_hote:h1').priorite === 'importante' && by('candidature_hote:h1').pole === 'BSH');
t('paiement échu → urgent, reste 60 € (jamais présumé encaissé)', by('paiement:p1').priorite === 'urgente' && /reste 60,00 €/.test(by('paiement:p1').detail));
t('paiement lointain → « en attente (non encaissé) »', by('paiement:p2').priorite === 'normale' && /non encaissé/.test(by('paiement:p2').motif));
t('compte sans nom → profil à compléter, important', by('compte:u9').priorite === 'importante' && /compléter/.test(by('compte:u9').titre));
t('source illisible signalée, pas vide', C.illisibles.length === 1 && C.illisibles[0] === 'candidature_pro');
t('tri : urgents d\'abord', C.items.slice(0, 3).every(i => i.priorite === 'urgente'));
t('chaque élément a un motif de priorité lisible', C.items.every(i => i.motif && i.motif.length > 3));
// À traiter = alertes non lues (a1, a2, a4) + autres urgents/importants (d1, d2, h1, p1, u9) = 8
t('compteur « à traiter » = 8 (alerte lue et paiement lointain exclus)', C.compteur === 8);
t('filtre pôle BSH', N.filtrer(C.items, { pole: 'BSH' }).map(i => i.cle).sort().join() === 'candidature_hote:h1,paiement:p2');
t('filtre urgentes', N.filtrer(C.items, { priorite: 'urgente' }).length === 3);
t('filtre non lues : l\'alerte lue disparaît, le reste reste', !N.filtrer(C.items, { nonLues: true }).some(i => i.cle === 'alerte:a3') && N.filtrer(C.items, { nonLues: true }).length === C.items.length - 1);
t('pôles présents seulement', N.polesPresents(C.items).map(x => x.pole).join() === 'FOOD,BSH,EVENTS,GENERAL');
t('lien interne seulement (pas d\'URL externe)', N.construireCentre({ alerte: [{ id: 'x', titre: 'X', lien: 'https://evil.test', lu: false }] }, M).items[0].page === 'notifications');
(async () => {
  const l = await N.lireCentre('u1', async (table) => { if (table === 'profiles') throw new Error('403'); return []; }, M);
  t('lireCentre : échec → null, vide → []', l.compte === null && Array.isArray(l.alerte));
  console.log(`${ok}/${n}`); process.exit(ok === n ? 0 : 1);
})();
