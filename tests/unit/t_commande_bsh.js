// Commande BSH — règles pures. Usage : node tests/unit/t_commande_bsh.js
const path = require('path'); const { charger } = require('./charger_ts');
const R = charger(path.join(__dirname, '../../src/modules/boutique/commandeBsh.ts'));
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; else console.log('ÉCHEC', nom); };
const id = k => `00000000-0000-0000-0000-00000000000${k}`;
const P = [
  { id: id(1), nom: 'Nuisette', univers: 'BSH', prix_vente: 49, statut_commercial: 'disponible', tailles: 'S, M, L' },
  { id: id(2), nom: 'Coffret', univers: 'BSH', prix_vente: 35, statut_commercial: 'epuise', tailles: null },
  { id: id(3), nom: 'Kimono', univers: 'BSH', prix_vente: '89.90', statut_commercial: 'precommande', tailles: 'Taille unique' },
  { id: id(4), nom: 'Huile', univers: 'BSH', prix_vente: null, statut_commercial: 'disponible' },
  { id: id(5), nom: 'Livre', univers: 'ODYSSEE', prix_vente: 12, statut_commercial: 'disponible' },
  { id: id(6), nom: 'Bougie', univers: 'BSH', prix_vente: 19.9, statut_commercial: 'sur_commande' },
];
t('tailles : séparateurs variés, doublons retirés', R.taillesDe('S, M / L ; M').join() === 'S,M,L' && R.taillesDe(null).length === 0);
const ok1 = R.verifierCommande([{ stock_id: id(1), qte: 2, taille: 'm' }, { stock_id: id(3), qte: 1 }, { stock_id: id(6), qte: 3 }], P, 'virement');
t('commande valide : total serveur 247,60 €', !ok1.refus && ok1.total === 247.6);
t('taille normalisée (« m » → « M ») et taille unique reprise', ok1.lignes[0].taille === 'M' && ok1.lignes[1].taille === 'Taille unique');
t('précommande et sur commande acceptées avec mention', /Précommande/.test(ok1.lignes[1].mention) && /Sur commande/.test(ok1.lignes[2].mention));
t('épuisé refusé', R.verifierCommande([{ stock_id: id(2), qte: 1 }], P, 'virement').refus === 'ARTICLE_EPUISE');
t('sans prix refusé (jamais inventé)', R.verifierCommande([{ stock_id: id(4), qte: 1 }], P, 'virement').refus === 'SANS_PRIX');
t('autre univers ou article non public refusé', R.verifierCommande([{ stock_id: id(5), qte: 1 }], P, 'virement').refus === 'ARTICLE_INDISPONIBLE' && R.verifierCommande([{ stock_id: id(9), qte: 1 }], P, 'virement').refus === 'ARTICLE_INDISPONIBLE');
t('taille exigée si plusieurs', R.verifierCommande([{ stock_id: id(1), qte: 1 }], P, 'virement').refus === 'TAILLE_REQUISE');
t('taille inconnue refusée', R.verifierCommande([{ stock_id: id(1), qte: 1, taille: 'XXL' }], P, 'virement').refus === 'TAILLE_INCONNUE');
t('quantités bornées (0, 21, 1,5)', ['0', 21, 1.5].every(q => R.verifierCommande([{ stock_id: id(1), qte: q, taille: 'S' }], P, 'virement').refus === 'LIGNE_INVALIDE'));
t('lignes identiques fusionnées, plafond respecté', R.verifierCommande([{ stock_id: id(1), qte: 2, taille: 'S' }, { stock_id: id(1), qte: 3, taille: 'S' }], P, 'virement').lignes[0].qte === 5 && R.verifierCommande([{ stock_id: id(1), qte: 15, taille: 'S' }, { stock_id: id(1), qte: 6, taille: 'S' }], P, 'virement').refus === 'LIGNE_INVALIDE');
t('mode de règlement obligatoire et connu', R.verifierCommande([{ stock_id: id(6), qte: 1 }], P, 'cheque_cadeau').refus === 'MODE_INVALIDE');
t('panier vide ou trop grand', R.verifierCommande([], P, 'virement').refus === 'PANIER_VIDE' && R.verifierCommande(Array(31).fill({ stock_id: id(6), qte: 1 }), P, 'virement').refus === 'PANIER_TROP_GRAND');
t('identifiant non UUID refusé (aucune injection)', R.verifierCommande([{ stock_id: "1' or 1=1", qte: 1 }], P, 'virement').refus === 'LIGNE_INVALIDE');
t('pas d\'erreur d\'arrondi (3 × 19,90 = 59,70)', R.verifierCommande([{ stock_id: id(6), qte: 3 }], P, 'au_retrait').total === 59.7);
t('suivi : statuts internes → étapes', R.etapeSuivi('BROUILLON') === 'Demande reçue' && R.etapeSuivi('CONFIRMEE') === 'Confirmée' && R.etapeSuivi('PAYE') === 'Paiement complet reçu' && R.etapeSuivi('LIVREE') === 'Terminée' && R.etapeSuivi('ANNULEE') === 'Annulée');
t('chaque refus a un message', Object.keys(R.MESSAGES_REFUS).length === 9);
console.log(`commande BSH : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
