// Intelligence centrale : Academy, Finance, Business, Projets, Fichiers, Automatisations (lecture seule, jamais « 0 » sur erreur).
const path = require('path'); const { charger } = require('./charger_ts');
const D = charger(path.join(__dirname, '../../src/modules/assistant/domainesIntentions.ts'));
const I = charger(path.join(__dirname, '../../src/modules/assistant/intentions.ts'));
const R = []; const ok = (n, c) => R.push(`${c ? '✅' : '❌'} ${n}`);
const maintenant = new Date('2026-12-23T15:00:00Z');
const base = {
  academy_planning: [{ titre: 'Module 3 — Communication', prevu_le: '2026-12-24', fait: false }],
  academy_actions: [{ titre: 'Rendre le livrable 2', pole: 'academy', statut: 'a_faire' }],
  bellaia_pieces: [
    { type: 'facture', numero: 'F-1', statut: 'emise', date_document: '2026-12-02', date_echeance: '2026-12-10', total_ttc: 120 },
    { type: 'facture', numero: 'F-2', statut: 'payee', date_document: '2026-12-05', date_echeance: '2026-12-15', total_ttc: 80 },
    { type: 'facture', numero: 'F-0', statut: 'emise', date_document: '2026-11-02', date_echeance: '2027-01-10', total_ttc: 50 }],
  bellaia_clients: [{ id: 1, created_at: '2026-12-03' }, { id: 2, created_at: '2026-12-20' }],
  bellaia_commandes: [{ reference: 'C1', bu: 'food', statut: 'COMMANDE', total: 40 }],
  bellaia_missions: [{ titre: 'Relire tome 2', statut: 'a_faire', echeance: '2026-12-01' }, { titre: 'Maquette', statut: 'en_cours', echeance: '2027-01-05' }],
  projets_editoriaux: [{ titre: 'Mo Ti-Péyi', avancement: 60 }],
};
const lire = async (t, q) => { lus.push([t, q]); if (!(t in base)) throw new Error('absente'); return base[t]; };
const panne = async () => { throw new Error('réseau'); };
let lus = [];
(async () => {
  const cas = [['Où j\'en suis dans ma formation ?', 'academy'], ['Point commercial', 'business'], ['Où en sont mes projets ?', 'projets'], ['Mes fichiers récents', 'fichiers'], ['Qu\'est-ce que tu surveilles ?', 'automatisations'], ['Ouvre la trésorerie', 'finance'], ['Mes clients', 'business']];
  cas.forEach(([p, d]) => ok(`« ${p} » → ${d}`, D.comprendreDomaine(p) === d));
  ok('écriture (« ajoute un client ») jamais captée en lecture', D.comprendreDomaine('Ajoute un client Paul') === null);
  ok('budget perso → Life, jamais la finance pro', D.comprendreDomaine('Mon budget perso du mois') === null && D.comprendreDomaine('les finances de la famille') === null);
  ok('« Factures impayées » reste au moteur existant (priorité)', I.comprendre('Factures impayées').type !== 'inconnu');
  const a = await D.repondreDomaine('academy', lire, maintenant); ok('Academy : prochaine séance + action + samedi libre', /Module 3/.test(a) && /Rendre le livrable 2/.test(a) && /samedi reste libre/.test(a));
  const f = await D.repondreDomaine('finance', lire, maintenant);
  ok('Finance : 2 factures du mois, 200,00 € TTC', /2 factures émises ce mois \(200,00 € TTC\)/.test(f));
  ok('Finance : 1 facture échue non réglée (120 €), la payée exclue', /1 facture échue non réglée : 120,00 €/.test(f));
  ok('Finance : rappel budget perso séparé (Life)', /Bellaïa Life/.test(f));
  const b = await D.repondreDomaine('business', lire, maintenant); ok('Business : 2 nouveaux clients, 1 commande food', /2 nouveaux clients/.test(b) && /1 commande en cours \(food 1\)/.test(b));
  const p = await D.repondreDomaine('projets', lire, maintenant); ok('Projets : 2 missions, 1 en retard, projet éditorial 60 %', /2 missions ouvertes, dont 1 en retard \(Relire tome 2\)/.test(p) && /Mo Ti-Péyi \(60 %\)/.test(p));
  const stock = { getItem: k => k === 'bellaia_import_studio_v1' ? JSON.stringify([{ nom: 'devis.pdf' }]) : null };
  const fi = await D.repondreDomaine('fichiers', lire, maintenant, stock); ok('Fichiers : Import Studio (1, devis.pdf) + brouillons', /1 élément dans Import Studio.*devis\.pdf/.test(fi));
  const au = await D.repondreDomaine('automatisations', lire, maintenant, null, async () => ({ rapport: { etat: 'sauvegarde COMPLET' } })); ok('Automatisations : surveillance sans IA payante + Guardian', /sans IA payante/.test(au) && /COMPLET/.test(au) && /sans votre accord/.test(au));
  // Erreur réseau : jamais « 0 »
  for (const d of ['academy', 'finance', 'business', 'projets']) { const t = await D.repondreDomaine(d, panne, maintenant); ok(`${d} hors ligne : « indisponible », jamais 0`, /indisponible/.test(t) && !/\b0 (facture|client|mission|commande)/.test(t)); }
  const g = await D.repondreDomaine('automatisations', lire, maintenant, null, async () => { throw new Error('x'); }); ok('Guardian illisible : indisponible', /Guardian : indisponible/.test(g));
  // Lecture seule : aucune requête d'écriture, uniquement des select
  ok('lecture seule : toutes les requêtes sont des select', lus.length > 0 && lus.every(([, q]) => q.startsWith('select=')));
  ok('commandes annulées et brouillons exclus', lus.some(([t, q]) => t === 'bellaia_commandes' && /ANNULE,annule,BROUILLON/.test(q)));
  console.log(R.join('\n')); const n = R.filter(x => x.startsWith('✅')).length; console.log(`${n}/${R.length}`); process.exit(n === R.length ? 0 : 1);
})();
