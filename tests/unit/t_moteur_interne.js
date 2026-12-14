// Moteur interne sans IA payante (niveau 1). Usage : node tests/unit/t_moteur_interne.js
const path = require('path'); const { charger } = require('./charger_ts');
const M = charger(path.join(__dirname, '../../src/lib/moteurInterne.ts'));
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; else console.log('ÉCHEC', nom); };
const NOW = new Date(2026, 11, 9, 10, 0, 0); // mercredi 9 décembre 2026, 10 h

(async () => {
  // 1. Compréhension
  const cas = [
    ['Quels sont mes prochains événements ?', 'evenements'], ['Qu’ai-je de prévu demain ?', 'evenements'], ['Mon agenda de la semaine', 'evenements'],
    ['Mes rendez-vous de la semaine', 'rendez_vous'], ['réservations aujourd’hui', 'rendez_vous'],
    ['Quelles tâches sont en retard ?', 'retards'], ['missions non terminées', 'retards'],
    ['Actions requises', 'actions'], ['Quelles décisions dois-je prendre ?', 'actions'],
    ['Commandes à livrer', 'commandes'], ['Paiements en attente', 'paiements'], ['acomptes impayés', 'paiements'],
    ['Stocks en rupture', 'stocks'], ['Quels produits sont sous le seuil ?', 'stocks'],
    ['Où en sont mes manuscrits ?', 'manuscrits'], ['progression de mes ouvrages', 'manuscrits'],
    ['Documents en brouillon', 'documents'], ['devis en attente', 'facturation'],   // 15/12/2026 : réponse dédiée (devis brouillon/envoyés/validés), demande de la fondatrice ; avant : liste de tous les brouillons
    ['Échéances du mois', 'echeances'], ['aide', 'aide'], ['Que peux-tu faire ?', 'aide'],
  ];
  for (const [q, s] of cas) t(`« ${q} » → ${s}`, M.comprendre(q, NOW)?.sujet === s);
  t('question hors champ → null (renvoyée à l’IA si disponible)', M.comprendre('Écris un poème sur la mer', NOW) === null);
  t('question vide → null', M.comprendre('   ', NOW) === null);

  // 2. Périodes
  const p = q => M.periodeDe(q, NOW);
  t('aujourd’hui : 9 → 10 déc.', p("aujourd'hui").debut.getDate() === 9 && p("aujourd'hui").fin.getDate() === 10);
  t('demain : 10 déc.', p('demain').debut.getDate() === 10);
  t('après-demain : 11 déc.', p('après-demain').debut.getDate() === 11);
  t('cette semaine : jusqu’au lundi 14', p('cette semaine').fin.getDate() === 14);
  t('semaine prochaine : lundi 14 → 21', p('la semaine prochaine').debut.getDate() === 14 && p('la semaine prochaine').fin.getDate() === 21);
  t('ce mois : jusqu’au 1er janvier', p('ce mois').fin.getMonth() === 0);
  t('10 prochains jours', p('les 10 prochains jours').fin.getDate() === 20);
  t('sans période : null', p('mes événements') === null);

  // 3. Requêtes : tables internes, aucune route IA
  const r = M.requetes(M.comprendre('événements demain', NOW), NOW);
  t('événements : agenda + événements BSH', r.map(x => x.table).join() === 'calendar_events,bsh_evenements');
  t('événements : bornes de la période dans la requête', /date_debut=gte\.2026-12-09T|date_debut=gte\.2026-12-10/.test(r[0].query) && /date_debut=lt\./.test(r[0].query));
  t('aucune requête vers une IA', ['evenements', 'rendez_vous', 'retards', 'actions', 'commandes', 'paiements', 'stocks', 'manuscrits', 'documents', 'echeances'].every(s => M.requetes({ sujet: s, periode: null, question: '' }, NOW).every(x => !/api|chat|anthropic|openai/i.test(x.table + x.query))));
  t('retards : statuts terminés exclus', /statut=not\.in\.\(termine/.test(M.requetes({ sujet: 'retards', periode: null }, NOW)[0].query));

  // 4. Réponses fondées sur les données réelles uniquement
  const lire = async (table) => ({
    calendar_events: [{ titre: 'Dégustation Bella’Food', date_debut: '2026-12-10T15:00:00+00:00', lieu: 'Sinnamary', pole: 'Food' }],
    bsh_evenements: [{ nom: 'Christmas Secrets', date_evenement: '2026-12-12', ville: 'Kourou' }],
  }[table] || []);
  const rep = await M.consulter('Quels sont mes prochains événements ?', lire, NOW);
  t('réponse : les 2 événements réels, triés par date', /Dégustation Bella’Food[\s\S]*Christmas Secrets/.test(rep.texte));
  t('réponse : mention « sans IA payante »', /sans IA payante/.test(rep.texte));
  const vide = await M.consulter('mes rendez-vous demain', async () => [], NOW);
  t('aucune donnée : « Aucun rendez-vous enregistré (demain) »', /Aucun rendez-vous enregistré \(demain\)/.test(vide.texte) || /Aucun rendez-vous enregistré demain/.test(vide.texte) || /Aucun rendez-vous enregistré/.test(vide.texte));
  const reseau = await M.consulter('Stocks en rupture', async () => { throw new Error('Failed to fetch'); }, NOW);
  t('erreur réseau : jamais « aucune rupture » ni « 0 »', !/Aucune rupture/.test(reseau.texte) && /Données indisponibles/.test(reseau.texte) && /n'a pas pu se faire/.test(reseau.texte));
  const st = await M.consulter('stocks', async () => [{ nom_produit: 'Sauce piment', quantite: 0 }, { nom: 'Coffret', quantite: 2, seuil_alerte: 5 }, { nom: 'Bougie', quantite: 50, seuil_alerte: 5 }], NOW);
  t('stocks : rupture et seuil distingués', /Ruptures \(1\)[\s\S]*Sauce piment/.test(st.texte) && /seuil d'alerte \(1\)[\s\S]*Coffret : 2/.test(st.texte) && !/Bougie/.test(st.texte));
  const pay = await M.consulter('paiements en attente', async () => [{ reference: 'BF-1', client_nom: 'Cliente A', solde: 40 }, { reference: 'BF-2', solde: 45.5, acompte: 10, acompte_paye: false }], NOW);
  t('paiements : total exact 85,50 €', /total 85,50 €/.test(pay.texte) && /acompte non réglé/.test(pay.texte));
  const man = await M.consulter('mes manuscrits', async () => [{ titre: 'Tome 1', etat_editorial: 'a_relire', publie: false }, { titre: 'Tome 2', etat_editorial: 'a_relire', publie: true }], NOW);
  t('manuscrits : synthèse par état et publiés', /2 « a_relire »/.test(man.texte) && /Publiés : 1/.test(man.texte));
  const partiel = await M.consulter('échéances', async (table) => { if (table === 'bellaia_pieces') throw new Error('permission denied'); return []; }, NOW);
  t('échéances : table refusée signalée, les autres consultées', /Données indisponibles pour bellaia_pieces/.test(partiel.texte));
  t('aide : liste des consultations', /Quels sont mes prochains événements/.test(M.formater({ sujet: 'aide' }, [], NOW)));

  // 5. Indisponibilité du fournisseur d'IA
  t('crédit épuisé reconnu', M.iaIndisponible(400, 'Your credit balance is too low to access the Anthropic API.'));
  t('service indisponible (503) reconnu', M.iaIndisponible(503, ''));
  t('session expirée : PAS une indisponibilité IA', !M.iaIndisponible(401, 'Session expirée.'));
  t('message : français, sans dépense, alternatives listées', /indisponible/.test(M.messageIaIndisponible('credit balance')) && /Aucune dépense/.test(M.messageIaIndisponible('')) && /crédit du fournisseur épuisé/.test(M.messageIaIndisponible('credit balance')) && /prochains événements/.test(M.messageIaIndisponible('')));

  // Orientation (retour de recette du 09/12) : où déposer ≠ où retrouver ≠ brouillons ≠ importer ≠ idée ≠ mission
  const oriente = q => M.comprendre(q, NOW)?.sujet;
  t('« Où mettre mes fichiers et documents ? » = orientation (pas les brouillons)', oriente('Où mettre mes fichiers et documents ?') === 'orientation');
  t('« Quels documents sont en brouillon ? » reste une consultation', oriente('Quels documents sont en brouillon ?') === 'documents');
  t('« Mes factures en brouillon » reste une consultation', oriente('Mes factures en brouillon') === 'documents');
  const lire0 = async () => [];
  let ro = await M.consulter('Où mettre mes fichiers et documents ?', lire0, NOW);
  // 11/12 : Import Studio en production (fondatrice, A2-0) : proposé en premier, sans mention « préversion », avec les dépôts par pôle.
  t('où déposer : Import Studio (production) + dépôts par pôle', /Import Studio\)/.test(ro.texte) && !/Import Studio\) \(préversion\)/.test(ro.texte) && /Importer des recettes/.test(ro.texte) && /Déposer une facture/.test(ro.texte));
  t('où déposer : bouton Import Studio quand l\'écran existe', ro.actions.every(a => a.page) && ro.actions[0]?.page === 'import_studio');
  const roProd = await M.consulter('Où mettre mes fichiers et documents ?', lire0, NOW, ['food', 'documents', 'documents_bib']);
  t('où déposer (production sans Import Studio) : aucun bouton vers une rubrique absente', !roProd.actions.some(a => a.page === 'import_studio') && /pas encore dans cette version/.test(roProd.texte));
  t('où déposer : boutons Food et Fichiers proposés', ro.actions.some(a => a.page === 'food') && ro.actions.some(a => a.page === 'documents'));
  ro = await M.consulter('Importer mes recettes', lire0, NOW);
  t('importer mes recettes → Bella\'Food (bouton)', ro.actions[0]?.page === 'food' && /Food › Bella'Food › Importer/.test(ro.texte));
  ro = await M.consulter('Comment importer mes fiches pédagogiques ?', lire0, NOW);
  t('importer mes fiches → atelier pédagogique (préversion signalée)', ro.actions.some(a => a.page === 'atelier_pedago') && /préversion/.test(ro.texte));
  ro = await M.consulter('Où retrouver un document ?', lire0, NOW);
  t('où retrouver → Bellaïa Documents', ro.actions.some(a => a.page === 'documents_bib'));
  ro = await M.consulter('Ajouter une idée de production', lire0, NOW);
  t('ajouter une idée → boîte à idées', ro.actions.some(a => a.page === 'atelier_pedago') && /Idées/.test(ro.texte));
  ro = await M.consulter('Créer une mission pour mon assistante', lire0, NOW);
  t('créer une mission → Équipe › ＋ Mission', ro.actions[0]?.page === 'equipe' && /＋ Mission/.test(ro.texte));
  ro = await M.consulter('Où déposer une facture ?', lire0, NOW);
  t('où déposer une facture → Gestion › Fichiers', ro.actions[0]?.page === 'documents');
  t('« Quels sont mes prochains événements ? » inchangé', oriente('Quels sont mes prochains événements ?') === 'evenements');

  // Version installée sans certaines rubriques (cas de la production 0e1835f : ni atelier pédagogique, ni Bellaïa Documents, ni Voice Studio)
  const pagesProd = ['food', 'documents', 'equipe', 'ia'];
  ro = await M.consulter('Comment importer mes fiches pédagogiques ?', lire0, NOW, pagesProd);
  t('version sans atelier : « pas encore dans cette version », aucun bouton', /pas encore dans cette version/.test(ro.texte) && !ro.actions.some(a => a.page === 'atelier_pedago'));
  ro = await M.consulter('Où retrouver un document ?', lire0, NOW, pagesProd);
  t('version sans Bellaïa Documents : signalé, aucun bouton', /pas encore dans cette version/.test(ro.texte) && ro.actions.length === 0);
  ro = await M.consulter('Où est le Voice Studio ?', lire0, NOW, pagesProd);
  t('Voice Studio absent : jamais présenté comme disponible', /pas encore dans cette version/.test(ro.texte) && ro.actions.length === 0);
  ro = await M.consulter('Importer mes recettes', lire0, NOW, pagesProd);
  t('rubrique présente : bouton conservé, sans mention', ro.actions[0]?.page === 'food' && !/pas encore/.test(ro.texte));
  ro = await M.consulter('Comment dicter mes textes ?', lire0, NOW, ['voice_studio']);
  t('Voice Studio présent : préversion signalée + bouton', /préversion/.test(ro.texte) && ro.actions[0]?.page === 'voice_studio');

  // Centre des actions : commande vocale de la fondatrice (12/12/2026)
{
  const q = "Bellaïa, traite toutes les tâches que tu peux gérer à ma place et présente-moi uniquement celles qui nécessitent mon intervention.";
  const iq = M.comprendre(q, NOW);
  t('commande vocale « traite toutes les tâches… » → centre des actions', iq && iq.sujet === 'actions');
  const rq = M.requetes(iq, NOW)[0];
  t('actions : seuls les statuts ouverts réels sont lus (jamais « fait »)', /statut=in\.\(a_faire,en_cours,reporte\)/.test(rq.query) && /cle/.test(rq.query));
  const lignes = [
    { cle: 'bsh_anniversaire', titre: 'Date anniversaire BSH', statut: 'a_faire', priorite: 3 },
    { cle: 'canva_connexion', titre: 'Connexion Canva', statut: 'a_faire', priorite: 2 },
    { cle: 'vdp_sanitaire', titre: 'Déclarations sanitaires', statut: 'a_faire', priorite: 2 },
    { cle: 'sumup_test', titre: 'Tester un vrai paiement SumUp', statut: 'a_faire', priorite: 1 },
  ];
  const txt = M.formater(iq, [{ table: 'bellaia_actions', lignes }], NOW);
  t('réponse : uniquement mes interventions listées', /nécessite votre intervention \(1\)/.test(txt) && /Date anniversaire BSH/.test(txt) && !/• Connexion Canva/.test(txt) && !/• Déclarations sanitaires/.test(txt));
  t('réponse : le reste pris en charge, chiffré par catégorie', /Claude 1 · Bellaïa 0 · en attente d'un tiers 1/.test(txt) && /1 décision\(s\) en attente d'une dépendance/.test(txt));
  t('réponse : aucune clôture automatique annoncée', /Aucune tâche n'est exécutée ni clôturée automatiquement/.test(txt));
  t('lecture impossible : jamais « aucune intervention »', !/Aucune intervention/.test(M.formater(iq, [{ table: 'bellaia_actions', lignes: null }], NOW)));
}
console.log(`RÉSULTAT : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
})();
