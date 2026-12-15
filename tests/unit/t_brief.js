// Bellaïa Autopilot — brief quotidien (règles pures). Usage : node tests/unit/t_brief.js
const path = require('path'); const { charger } = require('./charger_ts');
const B = charger(path.join(__dirname, '../../src/modules/autopilot/brief.ts'));
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; else console.log('ÉCHEC', nom); };
const maintenant = new Date('2026-12-11T11:30:00Z'); // 08:30 à Cayenne
t('jour de Cayenne', B.jourCayenne(maintenant) === '2026-12-11' && B.jourCayenne(new Date('2026-12-12T02:00:00Z')) === '2026-12-11');
t('minuit de Cayenne = 03:00 UTC', B.minuitCayenne('2026-12-11').toISOString() === '2026-12-11T03:00:00.000Z');
const R = B.requetesBrief(maintenant);
t('14 lectures (dont 6 « nouveautés » et les factures à encaisser), rendez-vous du jour bornés à Cayenne', R.length === 14 && /date_rdv=gte\.2026-12-11T03:00:00\.000Z&date_rdv=lt\.2026-12-12T03:00:00\.000Z/.test(R.find(r => r.id === 'reservations').query));
t('stocks : quantités lues pour la fondatrice seulement (table privée, jeton)', R.find(r => r.id === 'stocks').table === 'stocks');
const L = {
  reservations: [{ prestation: 'Soin visage', client_nom: 'Cliente A', date_rdv: '2026-12-11T14:00:00Z', statut: 'confirme' }, { prestation: 'Annulé', date_rdv: '2026-12-11T15:00:00Z', statut: 'annule' }],
  agenda: [{ titre: 'Marché de Noël', date_debut: '2026-12-11T20:00:00Z', lieu: 'Cayenne' }],
  commandes: [
    { reference: 'C1', client_nom: 'Léa', statut: 'EN_COURS', total: 60, solde: 30, acompte: 30, acompte_paye: true, date_livraison: '2026-12-09' },
    { reference: 'C2', client_nom: 'Max', statut: 'EN_COURS', total: 40, solde: 0, acompte: 10, acompte_paye: false, date_livraison: '2026-12-11' },
  ],
  missions: [
    { titre: 'Photos BSH', pole: 'BSH', echeance: '2026-12-08', statut: 'a_faire', assigne_a: 'x' },
    { titre: 'Menu du jour', pole: 'FOOD', date_prevue: '2026-12-11', statut: 'a_faire', assigne_a: 'x' },
    { titre: 'Affiche', pole: 'STUDIO', echeance: '2026-12-14', statut: 'a_faire', assigne_a: null },
    { titre: 'Ancienne', echeance: '2026-12-01', statut: 'termine' },
  ],
  actions: [
    { titre: 'Valider le tarif', univers: 'FOOD', bloque: true, date_limite: '2026-12-10', statut: 'ouvert' },
    { titre: 'Choisir le visuel', decision: 'A ou B', date_limite: '2026-12-13', statut: 'ouvert' },
  ],
  pieces: [{ type: 'devis', numero: 'D-12', statut: 'brouillon', total_ttc: 250, date_echeance: '2026-12-15' }],
  stocks: [
    { nom: 'Bougie', univers: 'BSH', quantite: 0, seuil_alerte: 2, prix_vente: 20, statut: 'actif' },
    { nom: 'Kimono', univers: 'BSH', quantite: 0, seuil_alerte: 2, prix_vente: 89, statut: 'actif', mode_commercial: 'precommande' },
    { nom: 'Huile', univers: 'BSH', quantite: 1, seuil_alerte: 3, prix_vente: null, statut: 'actif' },
    { nom: 'Erreur', univers: 'BSH', quantite: -2, seuil_alerte: 1, prix_vente: 5, statut: 'actif' },
    { nom: 'Livre', univers: 'ODYSSEE', quantite: 10, seuil_alerte: 2, prix_vente: 12, statut: 'actif' },
  ],
};
const b = B.composerBrief(L, maintenant);
const s = c => b.sections.find(x => x.cle === c);
t('12 rubriques dans l\'ordre demandé (nouveautés en tête)', b.sections.map(x => x.cle).join() === 'nouveautes,rendez_vous,commandes,missions,echeances,retards,stocks,anomalies,bellaia,claude,decisions,opportunites');
t('rendez-vous du jour (annulé exclu, heure de Cayenne)', s('rendez_vous').elements.length === 2 && /^11:00 — Soin visage/.test(s('rendez_vous').elements[0].texte));
t('commande en retard de livraison = urgente et en tête', s('commandes').elements[0].gravite === 'urgent' && /C1/.test(s('commandes').elements[0].texte));
t('missions du jour', s('missions').elements.length === 1 && /Menu du jour/.test(s('missions').elements[0].texte));
t('retards : mission et action dépassées (terminée exclue)', s('retards').elements.length === 2 && !s('retards').elements.some(e => /Ancienne/.test(e.texte)));
t('échéances à 7 jours (mission, action, devis)', s('echeances').elements.length === 3);
t('stocks : épuisé urgent ; précommande non signalée en rupture', s('stocks').elements.some(e => /Bougie.*épuisé/.test(e.texte) && e.gravite === 'urgent') && !s('stocks').elements.some(e => /Kimono/.test(e.texte)));
t('anomalies : stock négatif, sans prix, livraison passée, mission sans personne', ['négatif', 'sans prix', 'livraison est passée', 'sans personne'].every(m => s('anomalies').elements.some(e => e.texte.includes(m))));
t('Bellaïa prépare (relance de solde, réassort) sans rien envoyer', s('bellaia').elements.some(e => /relance.*30,00 €.*après votre validation/.test(e.texte)) && s('bellaia').elements.some(e => /réassort/.test(e.texte)));
t('décisions : action bloquée + choix + devis à valider', s('decisions').elements.length === 3);
t('opportunités : devis 250 €, acompte non réglé, précommande', s('opportunites').elements.length === 3 && /250,00 €/.test(s('opportunites').elements[0].texte));
t('résumé chiffré', /2 rendez-vous, 2 commande\(s\) en cours, 2 retard\(s\), 3 décision\(s\)/.test(b.resume));
// Erreur réseau : jamais « 0 »
const b2 = B.composerBrief({ ...L, commandes: null, stocks: null }, maintenant);
t('table illisible signalée, jamais comptée 0', b2.tablesIllisibles.includes('commandes') && b2.sections.find(x => x.cle === 'commandes').etat === 'indisponible' && b2.sections.find(x => x.cle === 'anomalies').elements.some(e => /illisibles/.test(e.texte)));
t('rubrique partiellement lisible : source manquante nommée', (b2.sections.find(x => x.cle === 'bellaia').manquantes || []).includes('stocks'));
const vide = B.composerBrief(Object.fromEntries(R.map(r => [r.id, null])), maintenant);
t('aucune donnée lisible : message honnête', /aucune de vos données/.test(vide.resume));
const tx = B.texteBrief(b);
t('texte : date, résumé, rubriques', /^Brief du vendredi 11 décembre/.test(tx) && /Tâches en retard :/.test(tx));
t('ouverture automatique le matin, une fois par jour', B.briefAOuvrir(null, maintenant) && !B.briefAOuvrir('2026-12-11', maintenant) && !B.briefAOuvrir(null, new Date('2026-12-11T18:00:00Z')));
// Centre des actions relié au brief : décisions personnelles, tâches de Claude, tâches des tiers absentes
const bc = B.composerBrief({ commandes: [], missions: [], pieces: [], stocks: [], reservations: [], agenda: [], actions: [
  { cle: 'creole_relecture', titre: 'Validation des mots créoles', statut: 'a_faire', priorite: 2 },
  { cle: 'canva_connexion', titre: 'Connexion Canva', statut: 'a_faire', priorite: 2 },
  { cle: 'vdp_sanitaire', titre: 'Déclarations sanitaires', statut: 'a_faire', priorite: 2 },
] }, maintenant);
const sc = k => bc.sections.find(x => x.cle === k);
t('centre → brief : décision personnelle listée avec sa prochaine étape', sc('decisions').elements.some(e => /mots créoles — Donner un nom/.test(e.texte)));
t('centre → brief : tâche de Claude dans « Ce que Claude prend en charge »', sc('claude').elements.some(e => /Connexion Canva/.test(e.texte)) && !sc('decisions').elements.some(e => /Canva/.test(e.texte)));
t('centre → brief : tâche d\'un tiers jamais présentée comme décision', !sc('decisions').elements.some(e => /sanitaires/.test(e.texte)));
// Correctif du 14/12 (premier brief réel : 81 « décisions » pour 31 réelles)
const bd = B.composerBrief({ commandes: [], missions: [], pieces: [], stocks: [], reservations: [], agenda: [], actions: [
  { cle: 'vdp_sanitaire', titre: 'Déclarations sanitaires', statut: 'a_faire', priorite: 2, decision: 'Faire vérifier auprès des services de l\'État', bloque: 'Publication' },
  { cle: 'canva_connexion', titre: 'Connexion Canva', statut: 'a_faire', priorite: 2, decision: 'Texte obligatoire' },
  { cle: 'creole_relecture', titre: 'Validation des mots créoles', statut: 'fait', priorite: 2, decision: 'Désigner la personne' },
] }, maintenant);
const sd = k => bd.sections.find(x => x.cle === k);
t('champ « decision » rempli : une tâche de tiers ou de Claude n\'est pas une décision', !sd('decisions').elements.some(e => /sanitaires|Canva/.test(e.texte)));
t('action « fait » jamais listée comme décision', !sd('decisions').elements.some(e => /créoles/.test(e.texte)));
t('requête : seuls les statuts ouverts réels (a_faire, en_cours, reporte)', R.find(r => r.id === 'actions').query.includes('statut=in.(a_faire,en_cours,reporte)'));
(async () => {
  const lu = await B.lireBrief(async (table) => { if (table === 'stocks') throw new Error('réseau'); return [{ x: 1 }]; }, maintenant);
  t('lecture en échec → null (illisible)', lu.stocks === null && Array.isArray(lu.commandes));
  { // Nouveautés (15/12/2026)
  const nb = B.composerBrief({ notifications: [{ titre: 'Nouvelle demande BSH Members' }, { type: 'x' }], nouveaux: [{ id: 'a', prenom: '', nom: '' }], demandes: [{ type_evenement: 'Mariage' }], candidatures_hotes: [], candidatures_pro: null, paiements: [{ montant_total: 100, montant_paye: 40, date_echeance: '2026-12-01' }] }, maintenant);
  const nv = nb.sections.find(s => s.cle === 'nouveautes');
  t('nouveautés : notifications non lues, comptes, devis, paiement en retard (urgent)', nv.elements.length === 4 && /2 notification/.test(nv.elements[0].texte) && /profil\(s\) à compléter/.test(nv.elements[1].texte) && /Mariage/.test(nv.elements[2].texte) && /60,00 €/.test(nv.elements[3].texte) && nv.elements[3].gravite === 'urgent');
  t('nouveautés : table absente signalée, jamais comptée 0', (nv.manquantes || []).includes('candidatures professionnelles') && !nv.elements.some(e => /0 candidature/.test(e.texte)));
}
  { const fd = B.composerBrief({ factures_dues: [
      { type: 'facture', numero: 'FAC-2026-0102', statut: 'valide', total_ttc: 30, date_echeance: '2026-12-01', destinataire: { nom: 'Camille Fictive' } },
      { type: 'facture', numero: 'FAC-2026-0103', statut: 'envoye', total_ttc: 20, destinataire: { nom: 'camille fictive' } },
      { type: 'facture_acompte', numero: 'FA-2026-0004', statut: 'valide', total_ttc: 100, destinataire: { nom: 'Élise Martin' } }] }, maintenant);
    const rel = fd.sections.find(x => x.cle === 'bellaia').elements.filter(e => /Relance de paiement/.test(e.texte));
    t('relances : regroupées par cliente, échue en tête (urgent), phrase vocale fournie', rel.length === 2 && /Camille Fictive : 2 facture\(s\), 50,00 €, échéance dépassée/.test(rel[0].texte) && rel[0].gravite === 'urgent' && /« prépare un message de relance pour Camille Fictive »/.test(rel[0].texte) && rel[0].page === 'crm_central');
    const il = B.composerBrief({ factures_dues: null, commandes: [], stocks: [], pieces: [], actions: [] }, maintenant);
    t('factures à encaisser illisibles : signalé, jamais « rien à relancer »', il.tablesIllisibles.includes('factures à encaisser') && !il.sections.find(x => x.cle === 'bellaia').elements.some(e => /Relance de paiement/.test(e.texte)));
    t('lecture : factures numérotées non soldées uniquement (ni brouillon, ni payée, ni annulée)', /numero=not\.is\.null&statut=not\.in\.\(paye,annule,brouillon\)/.test(R.find(r => r.id === 'factures_dues').query)); }
console.log(`brief : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
})();
