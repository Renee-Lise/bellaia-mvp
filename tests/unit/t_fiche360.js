// CRM : fiche personne 360° (lecture seule, aucun rapprochement deviné présenté comme certain). Usage : node tests/unit/t_fiche360.js
// Données fictives uniquement (aucune donnée réelle de cliente).
const path = require('path'); const { charger } = require('./charger_ts');
const F = charger(path.join(__dirname, '../../src/modules/crm/fiche360.ts'));
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; else console.log('ÉCHEC', nom); };
const P = { id: 'c1', nom: 'Martin-Doré', prenom: 'Élise', telephone: '+594 694 11 22 33', email: 'Elise@Exemple.test', preferences: { liens: { profil_cliente: 'u1', fiche_hote_bsh: 'h1' } } };
t('téléphone : +594 et 0694 équivalents', F.normTel('+594 694 11 22 33') === '0694112233' && F.normTel('06 94 11 22 33') === '0694112233' && F.normTel('0033 6 12 34 56 78') === '0612345678');
t('téléphone trop court ignoré', F.normTel('123') === '');
t('même nom : ordre et accents indifférents', F.memeNom(P, 'DORE MARTIN Elise') && F.memeNom(P, 'Élise Martin-Doré'));
t('même nom : prénom différent → non', !F.memeNom(P, 'Paul Martin-Doré'));
t('même nom : nom seul partiel → non', !F.memeNom(P, 'Élise Martin'));
t('fragment sûr : pas d\'injection dans le filtre', F.fragmentSur("Doré),id.eq.x(") === 'Dore' && F.fragmentSur('O\'Neil*') === 'Neil');
const req = F.requetes360(P);
t('6 lectures : documents, commandes, rendez-vous, agenda (repère CRM exact), compte, fiche hôte', req.map(r => r.id).join() === 'pieces,commandes,rendez_vous,agenda,profil,hote' && /crm%3Ac1/.test(req[3].query));
t('documents : lien CRM explicite inclus', /destinataire->>client_crm\.eq\.c1/.test(req[0].query));
t('fiche hôte : colonnes minimales (pas de notes internes)', !/notes_internes|identite|telephone/.test(req[5].query));
t('personne sans nom ni contact : seule la lecture exacte par identifiant subsiste', (r => r.length === 2 && r[0].id === 'pieces' && !/ilike/.test(r[0].query) && r[1].id === 'agenda')(F.requetes360({ id: 'x', nom: '' })));
const lignes = {
  pieces: [
    { type: 'facture', numero: 'FAC-2026-0001', statut: 'paye', total_ttc: 70, destinataire: { nom: 'X', client_crm: 'c1' } },
    { type: 'facture', numero: 'FAC-2026-0002', statut: 'valide', total_ttc: 20, destinataire: { nom: 'Élise MARTIN-DORÉ' } },
    { type: 'facture', numero: null, statut: 'brouillon', total_ttc: 85, destinataire: { nom: 'Autre', telephone: '0694112233' } },
    { type: 'avoir', numero: 'AV-2026-0001', statut: 'valide', total_ttc: 5, destinataire: { client_crm: 'c1' } },
    { type: 'devis', numero: 'DEV-2026-0001', statut: 'envoye', total_ttc: 40, destinataire: { client_crm: 'c1' } },
    { type: 'facture', numero: 'FAC-2026-0003', statut: 'paye', total_ttc: 999, destinataire: { nom: 'Paul Martin-Doré' } },
  ],
  commandes: [{ reference: 'C1', client_nom: 'Elise Martin Dore', statut: 'EN_PREPARATION', total: 30 }, { reference: 'C2', client_nom: 'Quelqu\'un', client_tel: '0694 11 22 33', statut: 'LIVREE', total: 12 }, { reference: 'C3', client_nom: 'Inconnue', statut: 'NOUVELLE', total: 50 }],
  rendez_vous: [{ client_id: 'u1', client_nom: '?', date_rdv: '2026-12-20T10:00:00Z' }, { client_nom: 'Z', client_email: 'elise@exemple.test', date_rdv: '2026-12-01T10:00:00Z' }],
  profil: [{ role: 'client', statut: 'actif' }], hote: [{ statut: 'candidat', autorise_missions: false }],
};
const v = F.vue360(P, lignes, new Date('2026-12-15T12:00:00Z'));
const niv = v.documents.liste.map(x => x.ligne.numero + ':' + x.niveau).join();
t('documents : lien > nom > contact, homonyme exclu', niv === 'FAC-2026-0001:lien,FAC-2026-0002:nom,null:contact,AV-2026-0001:lien,DEV-2026-0001:lien');
t('émis 85 € (70 + 20 − 5), réglé 70 € (statut payé seul), reste 15 €', v.documents.emis === 85 && v.documents.regle === 70 && v.documents.resteARegler === 15);
t('préparés (non numérotés) 85 € distincts des émis', v.documents.prepares === 85);
t('devis en attente : 1', v.documents.devisEnAttente === 1);
t('brouillons non numérotés comptés : 1', v.documents.brouillons === 1);
t('devis en brouillon (jamais envoyé) : pas « en attente de réponse »', F.vue360(P, { ...lignes, pieces: [...lignes.pieces, { type: 'devis', numero: null, statut: 'brouillon', total_ttc: 10, destinataire: { client_crm: 'c1' } }] }, new Date('2026-12-15T12:00:00Z')).documents.devisEnAttente === 1);
t('commandes : 2 rapprochées (nom, téléphone), 1 en cours, total 42 €', v.commandes.liste.length === 2 && v.commandes.enCours === 1 && v.commandes.total === 42);
t('rendez-vous : compte lié + courriel ; 1 à venir, 1 passé', v.rendezVous.liste.length === 2 && v.rendezVous.liste[0].niveau === 'lien' && v.rendezVous.aVenir === 1 && v.rendezVous.passes === 1);
t('rôles : compte client et fiche hôte, sans fusion', v.roles.length === 2 && /client · actif/.test(v.roles[0].detail) && /candidat/.test(v.roles[1].detail));
t('éléments à vérifier comptés (rapprochés par nom seul)', v.aVerifier === 2);
const vide = F.vue360(P, { pieces: null, commandes: [], rendez_vous: null, profil: null, hote: [] }, new Date());
t('lecture impossible : « indisponible », jamais 0', vide.documents.etat === 'indisponible' && vide.rendezVous.etat === 'indisponible' && vide.commandes.etat === 'ok');
t('compte illisible : dit tel quel ; fiche hôte absente : dite introuvable', vide.roles[0].etat === 'indisponible' && /introuvable/.test(vide.roles[1].detail));
(async () => {
  const l = await F.lire360(P, async (table) => { if (table === 'reservations') throw new Error('réseau'); return []; });
  t('lire360 : échec réseau → null, succès vide → []', l.rendez_vous === null && Array.isArray(l.pieces) && l.pieces.length === 0);
  console.log(`${ok}/${n}`); process.exit(ok === n ? 0 : 1);
})();
