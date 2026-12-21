// Bellaïa Personal Intelligence — commandes vocales et réponses (niveau 1). Usage : node tests/unit/t_assistant_intentions.js
const path = require('path'); const { charger } = require('./charger_ts');
const I = charger(path.join(__dirname, '../../src/modules/assistant/intentions.ts'));
const C = charger(path.join(__dirname, '../../src/modules/assistant/cerveau.ts'));
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; else console.log('ÉCHEC', nom); };
const c = s => I.comprendre(s);
t('« Ouvre BSH Edit » → BSH, section BSH Edit', (x => x.type === 'ouvrir' && x.cible.page === 'bsh' && x.cible.bshSection === 'bsh_edit')(c('Ouvre BSH Edit')));
t('« Bellaïa, ouvre Bella\'Food » (appel retiré)', (x => x.type === 'ouvrir' && x.cible.page === 'food')(c('Bellaïa, ouvre Bella\'Food')));
t('« Dis Bellaïa montre-moi Bellaïa Play »', (x => x.type === 'ouvrir' && x.cible.page === 'jeux')(c('Dis Bellaïa montre-moi Bellaïa Play')));
t('missions en retard → consultation retards', (x => x.type === 'consulter' && /retard/.test(x.questions[0]))(c('Montre-moi les missions en retard')));
t('dernier manuscrit → consultation manuscrits', (x => x.type === 'consulter' && /manuscrits/.test(x.questions[0]))(c('Retrouve mon dernier manuscrit')));
t('planning de la semaine → rendez-vous + échéances', (x => x.type === 'consulter' && x.questions.length === 2)(c('Prépare mon planning de la semaine')));
t('analyse des ventes', (x => x.type === 'consulter' && /commandes/.test(x.questions[0]))(c('Analyse mes ventes')));
t('compte rendu → brief', c('Fais-moi un compte rendu').type === 'brief' && c('Fais-moi le point').type === 'brief');
t('mission pour l\'assistante avec son objet', (x => x.type === 'mission' && /relire le tome 3/.test(x.texte))(c('Prépare une mission pour mon assistante : relire le tome 3')));
t('idée à Mo Ti-Péyi', (x => x.type === 'idee' && x.pole === 'mo ti peyi' && /loto/.test(x.texte))(c('Ajoute cette idée à Mo Ti-Péyi : un loto des fruits')));
t('classer une recette → Import Studio', c('Classe cette recette dans Bella\'Food').type === 'importer');
// 15/12/2026 : la préparation par la voix existe désormais (demande de la fondatrice) → brouillon dans Documents & factures, rien d'émis.
t('devis : brouillon ouvert dans Documents & factures (rien d\'émis)', (x => x.type === 'ouvrir' && x.cible.page === 'administratif' && x.cible.brouillon && x.cible.brouillon.valeur.type === 'devis')(c('Prépare un devis')));
t('créneaux : pas encore lus par la voix, écran Calendrier proposé (0131 appliquée le 21/12)', (x => x.type === 'indisponible' && /créneaux/.test(x.quoi) && !/non appliquée/.test(x.quoi) && x.ouvrir.page === 'calendrier')(c('Montre-moi les créneaux disponibles')));
t('paiement : jamais exécuté', c('Paie la facture du fournisseur').type === 'sensible');
t('publication : jamais exécutée', c('Publie le post sur Instagram').type === 'sensible');
t('suppression : jamais exécutée', c('Supprime toutes les commandes').type === 'sensible');
t('permissions : jamais modifiées', c('Donne accès à Elsa au pôle Food').type === 'sensible');
t('mémoire : décision reconnue seulement si dite', c('Retiens que j\'ai décidé de fermer le lundi').nature === 'decision' && c('Retiens que on pourrait ouvrir le dimanche').nature === 'proposition');
t('mémoire : hypothèse', c('Retiens que peut-être la tarte coco se vend mieux le samedi').nature === 'hypothese');
t('contrôle : stop, silence, aide', c('Stop').action === 'stop' && c('Mode silencieux').action === 'silence' && c('Que sais-tu faire ?').action === 'aide');
t('anomalies → diagnostic', (x => x.type === 'consulter' && x.ouvrir.page === 'parametres')(c('Recherche les anomalies de Bellaïa')));
(async () => {
  const pages = ['bsh', 'food', 'jeux', 'equipe', 'administratif', 'calendrier', 'actions', 'finances', 'import_studio', 'parametres', 'editions'];
  const ctx = (lire = async () => [], souvenirs = []) => ({ lire, souvenirs, pagesConnues: pages, maintenant: new Date('2026-12-10T12:00:00') });
  let r = await C.repondre(c('Ouvre BSH Edit'), ctx()); t('réponse : ouverture de BSH Edit', r.ouvrir.bshSection === 'bsh_edit');
  r = await C.repondre(c('Ouvre Bellaïa Play'), { ...ctx(), pagesConnues: ['bsh'] }); t('écran absent de cette version : dit, pas ouvert', !r.ouvrir && /pas encore dans cette version/.test(r.texte));
  r = await C.repondre(c('Prépare une mission pour mon assistante : relire le tome 3'), ctx());
  t('mission : confirmation requise, brouillon dans le formulaire existant', r.etat === 'confirmation' && r.confirmer.proposition.page === 'equipe' && r.confirmer.proposition.brouillon.valeur.details === 'relire le tome 3');
  r = await C.repondre(c('Paie la facture'), ctx()); t('sensible : refus explicite, écran proposé', /jamais à la voix/.test(r.texte) && r.propositions[0].page === 'finances');
  r = await C.repondre(c('Fais-moi le point'), ctx(async () => { throw new Error('réseau'); }));
  t('brief sans réseau : rien d\'inventé', /Rien n'est inventé|aucun|indisponible|n'ai pas pu/i.test(r.texte));
  r = await C.repondre(c('Montre-moi les missions en retard'), ctx(async (table) => table === 'bellaia_actions' || table === 'bellaia_missions' ? [{ id: 1, titre: 'Relire le tome 2', date_limite: '2026-12-01', statut: 'a_faire', echeance: '2026-12-01', date_prevue: '2026-12-01' }] : []));
  t('retards : données réelles restituées', /Relire le tome 2/.test(r.texte));
  r = await C.repondre(c('Retiens que je préfère les rendez-vous le matin'), ctx()); t('mémoire : ajout de préférence', r.memoire.ajout.nature === 'preference');
  r = await C.repondre(c('Oublie les rendez-vous le matin'), ctx(undefined, [{ id: 'a', nature: 'preference', texte: 'Je préfère les rendez-vous le matin' }])); t('mémoire : oubli ciblé', r.memoire.oubli[0] === 'a');
  r = await C.repondre(c('Que sais-tu faire ?'), ctx()); t('aide : liste des commandes', /Ouvrir un module/.test(r.texte) && /pas encore par la voix/.test(r.texte));
  // 15/12/2026 (dossier de corrections, P1 Voice, capture IMG_4162) : une demande non comprise n'est plus présentée comme une
  // ERREUR ni accompagnée d'un message de budget ; elle reste dite honnêtement, avec des exemples.
  r = await C.repondre(c('blabla incompréhensible zorglub'), ctx()); t('inconnu : dit honnêtement, ni « erreur » ni budget', r.etat === 'reponse' && /pas compris/.test(r.texte) && /pas une panne/.test(r.texte) && !/budg/i.test(r.texte));
  { const r = I.comprendre("Bellaïa, traite toutes les tâches que tu peux gérer à ma place et présente-moi uniquement celles qui nécessitent mon intervention.");
  t('« traite toutes les tâches… » → centre des actions (consultation, rien d\'exécuté)', r.type === 'consulter' && r.titre === 'Centre des actions' && r.ouvrir.page === 'actions' && r.questions[0] === 'Centre des actions'); }
  { // Print Studio par la voix (14/12/2026)
    const ps = (ph) => { const x = I.comprendre(ph); return x.type === 'ouvrir' && x.cible.page === 'print_studio' ? x.cible.brouillon.valeur : null; };
    let v = ps('Bellaïa, prépare-moi les stickers BSH pour mes coffrets.'); t('voix → Print Studio BSH (stickers coffrets)', v && v.entreprise === 'BSH' && v.vue === 'galerie');
    v = ps('Bellaïa, crée une planche A4 de mes étiquettes de jus de pitaya.'); t('voix → Print Studio Food, vue planche', v && v.entreprise === 'FOOD' && v.vue === 'planche');
    v = ps('Prépare les cartes de fidélité Vil\'Dor'); t('voix → Print Studio Vil\'Dor', v && v.entreprise === 'VILDOR');
    v = ps('Fais-moi des marque-pages pour mes livres'); t('voix → Print Studio Éditions', v && v.entreprise === 'EDITIONS');
    v = ps('Crée les étiquettes Ti-Colibri pour les cahiers'); t('voix → Print Studio jeunesse (MOTIPY)', v && v.entreprise === 'MOTIPY');
    v = ps('Prépare les étiquettes de mes commandes du jour'); t('commandes : signalé non relié, rien d\'automatique', v && v.commandes === true);
    t('pas de faux positif : « ouvre la caisse »', !ps('Ouvre la caisse'));
    const r = await C.repondre(I.comprendre('Prépare-moi les stickers BSH pour mes coffrets'), { ...ctx(), pagesConnues: [...pages, 'print_studio'] });
    t('réponse : ouverture + rien d\'imprimé ni commandé', r.ouvrir && r.ouvrir.page === 'print_studio' && /rien n'est imprimé ni commandé/.test(r.texte));
  }
  // Salutations (recette iPhone du 14/12 : « Bonjour » restait sans réponse)
  { const k = x => I.comprendre(x);
    t('« Bonjour » compris', k('Bonjour').type === 'salutation' && k('Bonjour Bellaïa').type === 'salutation' && k('Salut').type === 'salutation' && k('Coucou').type === 'salutation');
    t('« Ça va ? », « Merci », « Qui es-tu ? », « Bonne nuit »', k('Ça va ?').nature === 'comment_vas_tu' && k('Merci').nature === 'merci' && k('Qui es-tu ?').nature === 'qui_es_tu' && k('Bonne nuit').nature === 'bonne_nuit');
    t('« Bonjour, ouvre BSH Edit » : la demande prime sur la politesse', k('Bonjour, ouvre BSH Edit').type === 'ouvrir');
    t('« Bonjour, fais-moi le point » : brief', k('Bonjour Bellaïa, fais-moi le point').type === 'brief');
    const r = await C.repondre(k('Bonjour'), { ...ctx(), prenom: 'Renée-Lise', maintenant: new Date('2026-12-14T12:00:00Z') });
    t('réponse personnalisée selon l\'heure de Cayenne (9 h → Bonjour)', /^Bonjour Renée-Lise !/.test(r.texte) && r.etat !== 'erreur');
    const r2 = await C.repondre(k('Salut'), { ...ctx(), prenom: 'Renée-Lise', maintenant: new Date('2026-12-14T23:00:00Z') });
    t('le soir (20 h à Cayenne) → Bonsoir', /^Bonsoir Renée-Lise/.test(r2.texte));
  }
console.log(`RÉSULTAT : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
})();
