// Raccourcis iOS / Siri : jeton d'appareil (forme, portées, expiration, révocation) et texte lu à voix haute.
const { charger } = require('./charger_ts'); const path = require('path');
const R = charger(path.join(__dirname, '../../src/lib/raccourcis.ts'));
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; else console.log('ÉCHEC', nom); };

t('forme du jeton : préfixe + 43 caractères', R.formeJetonValide('bla_' + 'A'.repeat(43)) && !R.formeJetonValide('bla_court') && !R.formeJetonValide('eyJhbGciOi...') && !R.formeJetonValide(null));
t('durée bornée à 90 jours', R.dureeBornee(365) === 90 && R.dureeBornee(0) === 1 && R.dureeBornee('x') === 30);
t('portées : lecture seule, inconnues ignorées, brief par défaut', R.porteesValides(['brief', 'supprimer_tout', 'commandes']).join() === 'brief,commandes' && R.porteesValides([]).join() === 'brief');
const now = new Date('2026-12-14T11:30:00Z');
const A = { id: 'a', libelle: 'iPhone', portees: ['brief'], expire_le: '2027-01-01T00:00:00Z', revoque_le: null };
t('appareil valide pour le brief', R.controlerAppareil(A, 'brief', now).ok === true);
t('portée non accordée : 403', R.controlerAppareil(A, 'commandes', now).statut === 403);
t('appareil révoqué : 401', R.controlerAppareil({ ...A, revoque_le: '2026-12-13T00:00:00Z' }, 'brief', now).statut === 401);
t('appareil expiré : 401', R.controlerAppareil({ ...A, expire_le: '2026-12-14T11:00:00Z' }, 'brief', now).statut === 401);
t('appareil inconnu : 401', R.controlerAppareil(null, 'brief', now).statut === 401);
t('heure parlée (Guyane) : 8 h 30', R.heureParlee(now) === 'il est 8 h 30' && R.heureParlee(new Date('2026-12-14T11:00:00Z')) === 'il est 8 h');

const brief = { date: '2026-12-14', libelleDate: 'lundi 14 décembre', genereLe: '', resume: '3 points importants.', tablesIllisibles: ['stocks'], sections: [
  { cle: 'commandes', titre: 'Commandes', icone: '', etat: 'ok', elements: [{ texte: 'Commande de Mme Dupont, 45 €', gravite: 'urgent' }, { texte: 'Commande B', gravite: 'info' }, { texte: 'Commande C' }] },
  { cle: 'stocks', titre: 'Stocks', icone: '', etat: 'indisponible', elements: [] },
  { cle: 'sauvegardes', titre: 'Sauvegardes', icone: '', etat: 'ok', elements: [{ texte: 'Sauvegarde conforme.' }] },
  { cle: 'anomalies', titre: 'Anomalies', icone: '', etat: 'ok', elements: [] },
] };
let x = R.texteOral(brief, { prenom: 'Renée-Lise', maintenant: now });
t('résumé : salutation, prénom et heure', x.startsWith('Bonjour Renée-Lise, il est 8 h 30.'));
t('résumé : 2 éléments puis « et 1 autre »', /Commande de Mme Dupont, 45 € ; Commande B, et 1 autre\./.test(x));
t('rubrique illisible : « indisponible », jamais zéro', /Stocks : données indisponibles/.test(x) && !/Stocks : 0/.test(x));
t('rubrique vide non lue', !/Anomalies/.test(x));
t('propose d\'approfondir', /approfondisse une rubrique/.test(x));
x = R.texteOral(brief, { maintenant: now, mode: 'complet' }); t('complet : tous les éléments', /Commande C/.test(x) && !/autre/.test(x));
x = R.texteOral(brief, { maintenant: now, discret: true });
t('discret : aucun nom ni montant, seulement les comptes', !/Dupont|45 €/.test(x) && /Commandes : 3 éléments, dont 1 urgent\./.test(x));
x = R.texteOral(brief, { maintenant: now, perime: true }); t('brief de la veille signalé comme tel', /pas encore prêt/.test(x));
t('annonce discrète : nature + pôle, sans détail', R.annonceEvenement({ categorie: 'commande', pole: "Bella'Food", prenom: 'Renée-Lise' }) === "Renée-Lise, vous avez reçu une nouvelle commande (Bella'Food). Ouvrez Bellaïa pour le détail.");

t('six raccourcis distincts', R.RACCOURCIS.length === 6 && R.RACCOURCIS.map(r => r.nom).join('|') === 'Bellaïa — Conversation|Bellaïa — Brief du matin|Bellaïa — Toutes mes notifications|Bellaïa — Nouvelles commandes|Bellaïa — Mes priorités|Bellaïa — Bilan du soir');
t('portées : priorités → actions, soir → brief, inconnue → null', R.porteeDe('priorites') === 'actions' && R.porteeDe('soir') === 'brief' && R.porteeDe('commandes') === 'commandes' && R.porteeDe('supprimer') === null);
t('détail d\'une rubrique', /1\. Commande de Mme Dupont/.test(R.texteRubrique(brief, 'commandes')) && /indisponibles/.test(R.texteRubrique(brief, 'stocks')));
t('détail discret : compte seulement', !/Dupont/.test(R.texteRubrique(brief, 'commandes', { discret: true })));
t('liste : lecture impossible dite, jamais « rien »', /lecture impossible/.test(R.texteListe('Notifications', null)) && /rien de nouveau/.test(R.texteListe('Notifications', [])));
t('liste discrète : nombre seulement', R.texteListe('Commandes', ['BF-1 Mme X 40 €'], { discret: true }) === 'Commandes : 1 élément. Détail disponible dans Bellaïa.');
{ // Limitation du débit et mode discret imposé (15/12/2026)
  const t0 = new Date('2026-12-15T12:00:00Z');
  let d = R.compterDebit({}, t0); t('débit : première lecture ouvre une fenêtre', !d.refuse && d.fenetre_nb === 1);
  d = R.compterDebit({ fenetre_debut: t0.toISOString(), fenetre_nb: 30 }, new Date(t0.getTime() + 60e3)); t('débit : 31e lecture en 10 min refusée', d.refuse);
  d = R.compterDebit({ fenetre_debut: t0.toISOString(), fenetre_nb: 30 }, new Date(t0.getTime() + 11 * 60e3)); t('débit : nouvelle fenêtre après 10 min', !d.refuse && d.fenetre_nb === 1);
  // Exigence renforcée le 14/12 (authentification nécessaire pour les détails confidentiels) : l'ancien test admettait
  // une lecture détaillée avec la portée « detail » ; elle est désormais impossible par raccourci.
  t('discret toujours imposé par raccourci, même avec une ancienne portée « detail »', R.discretImpose(['brief'], false) === true && R.discretImpose(['brief', 'detail'], false) === true && R.discretImpose(['brief', 'detail'], true) === true);
  t('« detail » n\'est jamais accordée à un appareil', !R.porteesValides([]).includes('detail') && !R.porteesValides(['detail']).includes('detail') && R.porteesValides(['detail']).join() === 'brief');
}
console.log(`raccourcis : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
