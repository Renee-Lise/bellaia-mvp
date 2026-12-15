// Bellaïa Voice : contexte de conversation (détaille, continue, répète, commence par…) et « non compris » ≠ erreur technique.
// Usage : node tests/unit/t_conversation.js
const path = require('path'); const { charger } = require('./charger_ts');
const V = charger(path.join(__dirname, '../../src/modules/assistant/conversation.ts'));
const I = charger(path.join(__dirname, '../../src/modules/assistant/intentions.ts'));
const C = charger(path.join(__dirname, '../../src/modules/assistant/cerveau.ts'));
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; else console.log('ÉCHEC', nom); };
const c = s => I.comprendre(s);
const suite = (s) => { const x = c(s); return x.type === 'suite' ? x.demande : null; };

// 1. Reconnaissance des relances (normalisation, variantes de l'appel)
t('« Détaille » → détailler', suite('Détaille').nature === 'detailler');
t('« Donne-moi plus de détails » → détailler', suite('Donne-moi plus de détails').nature === 'detailler');
t('« Continue Bellaïa » (appel en fin) → continuer', suite('Continue Bellaïa').nature === 'continuer');
t('« Belaya, la suite ! » (variante, ponctuation) → continuer', suite('Belaya, la suite !').nature === 'continuer');
t('« Tu peux répéter ? » → répéter', suite('Tu peux répéter ?').nature === 'repeter');
t('« Commence par les commandes » → commencer_par commandes', (d => d.nature === 'commencer_par' && d.rubrique === 'commandes')(suite('Commence par les commandes')));
t('« D\'abord les rendez-vous » → rendez_vous', (d => d.nature === 'commencer_par' && d.rubrique === 'rendez_vous')(suite("D'abord les rendez-vous")));
t('« Et les stocks ? » → seulement stocks', (d => d.nature === 'seulement' && d.rubrique === 'stocks')(suite('Et les stocks ?')));
t('« Parle-moi des missions » → seulement missions', (d => d.nature === 'seulement' && d.rubrique === 'missions')(suite('Parle-moi des missions')));
t('pas de faux positif : « Ouvre les commandes » reste une ouverture/consultation', c('Ouvre les commandes').type !== 'suite');
t('pas de faux positif : « Montre-moi les missions en retard »', c('Montre-moi les missions en retard').type === 'consulter');
t('pas de faux positif : « Quelles factures restent à régler ? »', c('Quelles factures restent à régler ?').type === 'consulter');
t('« Comment se passe la journée ? » → brief', c('Comment se passe la journée ?').type === 'brief');
t('« Où en est-on ? » → brief', c('Où en est-on ?').type === 'brief');
t('« Merci Bellaïa » → remerciement', (x => x.type === 'salutation' && x.nature === 'merci')(c('Merci Bellaïa')));
t('« Parfait, merci » → remerciement', (x => x.type === 'salutation' && x.nature === 'merci')(c('Parfait merci')));
t('« Bonjour Belaya » → salutation', (x => x.type === 'salutation' && x.nature === 'bonjour')(c('Bonjour Belaya')));

// 2. Règles du fil (pur)
const T0 = Date.parse('2026-12-15T12:00:00Z');
const sections = [
  { cle: 'commandes', titre: 'Commandes en cours', etat: 'ok', elements: [1, 2, 3, 4, 5].map(i => ({ texte: `Commande ${i}` })) },
  { cle: 'stocks', titre: 'Stocks à surveiller', etat: 'indisponible', elements: [] },
  { cle: 'missions', titre: 'Missions du jour', etat: 'ok', elements: [{ texte: 'Relire tome 3' }] },
  { cle: 'retards', titre: 'Tâches en retard', etat: 'ok', elements: [] },
];
const fil = V.filDuBrief(sections, 'Brief…', 3, T0);
let r = V.repondreSuite({ nature: 'continuer' }, fil, 'Brief…', T0 + 1000);
t('continue : lit seulement ce qui n\'a pas été lu (4 et 5)', /Commande 4/.test(r.texte) && /Commande 5/.test(r.texte) && !/Commande 1/.test(r.texte) && !/Relire/.test(r.texte));
r = V.repondreSuite({ nature: 'continuer' }, r.fil, null, T0 + 2000);
t('continue une 2e fois : « c\'est tout », rien d\'inventé', /C'est tout/.test(r.texte));
r = V.repondreSuite({ nature: 'detailler' }, r.fil, null, T0 + 3000);
t('détaille quand tout est lu : le dit, propose l\'écran', /déjà tout lu/.test(r.texte));
r = V.repondreSuite({ nature: 'commencer_par', rubrique: 'commandes' }, fil, null, T0 + 1000);
t('commence par les commandes : les 5 commandes, puis annonce des autres rubriques', /Commande 1/.test(r.texte) && /Commande 5/.test(r.texte) && /Ensuite : Missions du jour \(1\)/.test(r.texte));
t('commence par : la rubrique vide n\'est pas annoncée, l\'illisible non plus', !/Tâches en retard/.test(r.texte) && !/Stocks/.test(r.texte));
const r2 = V.repondreSuite({ nature: 'continuer' }, r.fil, null, T0 + 2000);
t('… puis « continue » lit les autres rubriques en entier', /Relire tome 3/.test(r2.texte) && !/Commande 1/.test(r2.texte));
r = V.repondreSuite({ nature: 'seulement', rubrique: 'stocks' }, fil, null, T0 + 1000);
t('« et les stocks ? » illisibles : jamais « zéro »', /indisponibles/.test(r.texte) && /pas « zéro »/.test(r.texte));
r = V.repondreSuite({ nature: 'seulement', rubrique: 'retards' }, fil, null, T0 + 1000);
t('rubrique vide : « rien dans les données lues »', /rien dans les données lues/.test(r.texte));
r = V.repondreSuite({ nature: 'repeter' }, fil, 'Texte exact', T0 + 1000);
t('répète : redit le dernier texte à l\'identique', r.texte === 'Texte exact');
r = V.repondreSuite({ nature: 'continuer' }, fil, null, T0 + 11 * 60 * 1000);
t('fil expiré après 10 minutes : repart de zéro, le dit', r.sansContexte && /10 minutes/.test(r.texte));
r = V.repondreSuite({ nature: 'detailler' }, null, null, T0);
t('sans fil : pas de détail inventé', r.sansContexte);
const filC = { origine: 'consulter', titre: 'Retards', texte: 'Relire tome 2', le: T0, ouvrir: { page: 'equipe', libelle: 'Équipe et missions' } };
r = V.repondreSuite({ nature: 'detailler' }, filC, null, T0 + 1000);
t('consultation : « détaille » ne fabrique rien, propose l\'écran', /tout ce que j'ai lu/.test(r.texte) && r.ouvrir.page === 'equipe');

// 3. Non compris ≠ erreur technique
t('non compris : citation, exemples, pas de budget', (x => /« zorglub »/.test(x) && /pas une panne/.test(x) && !/budg/i.test(x))(V.texteIncompris('zorglub')));
t('hors ligne : connexion, demande comprise', /hors ligne/.test(V.texteErreurTechnique(new Error('x'), false)));
t('réseau : serveur sans réponse', /serveur n'a pas répondu/.test(V.texteErreurTechnique(new TypeError('Failed to fetch'), true)));
t('session expirée : reconnexion', /session/.test(V.texteErreurTechnique(new Error('401 JWT expired'), true)));
t('erreur interne : jamais présentée comme incompréhension', (x => /Problème technique/.test(x) && !/pas compris/.test(x))(V.texteErreurTechnique(new Error('undefined is not a function'), true)));

// 4. Chaîne complète comprendre → repondre avec le fil
(async () => {
  const pages = ['brief', 'actions', 'calendrier', 'equipe', 'administratif'];
  const lignes = (table) => table === 'bellaia_commandes' ? [1, 2, 3, 4, 5].map(i => ({ id: i, reference: `CMD-${i}`, client_nom: `Cliente ${i}`, statut: 'EN_PREPARATION', created_at: '2026-12-15T10:00:00Z', total: 10 })) : [];
  const ctx = (extra = {}) => ({ lire: async (t) => lignes(t), souvenirs: [], pagesConnues: pages, maintenant: new Date(T0), ...extra });
  let b = await C.repondre(c('Fais-moi le point'), ctx());
  t('brief : renvoie un fil exploitable', b.fil && b.fil.origine === 'brief' && b.fil.sections.length > 3);
  const cmd = b.fil.sections.find(s => s.cle === 'commandes');
  t('brief : les commandes réelles sont dans le fil', cmd && cmd.lignes.length >= 1);
  let s = await C.repondre(c('Continue'), ctx({ fil: b.fil, dernier: b.texte }));
  t('« continue » après le brief : réponse, pas d\'erreur', s.etat !== 'erreur' && s.texte.length > 0);
  s = await C.repondre(c('Répète'), ctx({ fil: b.fil, dernier: b.texte }));
  t('« répète » : le brief à l\'identique', s.texte === b.texte);
  s = await C.repondre(c('Commence par les commandes'), ctx());
  t('« commence par les commandes » sans brief récent : brief recalculé, commandes d\'abord', /^Commandes en cours/.test(s.texte) && s.fil && s.fil.origine === 'brief');
  s = await C.repondre(c('Détaille'), ctx());
  t('« détaille » sans contexte : le dit et propose le brief', /pas de réponse récente/.test(s.texte) && s.propositions[0].page === 'brief');
  const q = await C.repondre(c('Montre-moi les missions en retard'), ctx());
  t('consultation : fil de consultation conservé', q.fil && q.fil.origine === 'consulter' && q.fil.titre === 'Retards');
  s = await C.repondre(c('Commence par les stocks'), ctx({ lire: async () => { throw new Error('réseau'); } }));
  t('rubrique sans réseau : « indisponible », jamais « 0 »', /indisponibles/.test(s.texte));
  console.log(`${ok}/${n}`); process.exit(ok === n ? 0 : 1);
})();
