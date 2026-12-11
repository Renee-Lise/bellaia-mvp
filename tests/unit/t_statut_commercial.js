// Statuts commerciaux publics (décision du 11/12/2026, migration 0164). Usage : node tests/unit/t_statut_commercial.js
const path = require('path'); const { charger } = require('./charger_ts');
const S = charger(path.join(__dirname, '../../src/lib/statutCommercial.ts'));
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; else console.log('ÉCHEC', nom); };
t('stock > 0 sans réglage → disponible', S.calculerStatut(null, 3) === 'disponible');
t('stock 0 sans réglage → épuisé (jamais sur commande)', S.calculerStatut(null, 0) === 'epuise' && S.calculerStatut(undefined, null) === 'epuise');
t('stock négatif → épuisé', S.calculerStatut(null, -2) === 'epuise');
t('réglage sur commande prime, même à 0', S.calculerStatut('sur_commande', 0) === 'sur_commande');
t('réglage précommande prime', S.calculerStatut('precommande', 5) === 'precommande');
t('réglage inconnu ignoré (jamais « disponible » forcé)', S.calculerStatut('disponible', 0) === 'epuise' && S.calculerStatut('n_importe', 0) === 'epuise');
t('libellés des 4 statuts', S.LIBELLES_STATUT.disponible === 'Disponible' && S.LIBELLES_STATUT.epuise === 'Épuisé' && S.LIBELLES_STATUT.sur_commande === 'Sur commande' && S.LIBELLES_STATUT.precommande === 'Précommande');
t('normalisation : valeur inconnue → null (jamais devinée)', S.normaliserStatut('stock:3') === null && S.normaliserStatut(undefined) === null && S.normaliserStatut('epuise') === 'epuise');
t('épuisé non commandable, les autres oui', !S.statutCommandable('epuise') && S.statutCommandable('disponible') && S.statutCommandable('sur_commande') && S.statutCommandable('precommande'));
t('statut inconnu (base avant 0164) : pas de blocage', S.statutCommandable(null));
t('3 modes proposés à la fondatrice, automatique par défaut', S.MODES_COMMERCIAUX.length === 3 && S.MODES_COMMERCIAUX[0].valeur === null);
t('aperçu fondatrice', S.calculerStatutLibelle(null, '4') === '« Disponible »' && S.calculerStatutLibelle('precommande', 0) === '« Précommande »');
t('couleurs définies pour chaque statut', ['disponible', 'epuise', 'sur_commande', 'precommande'].every(s => S.couleursStatut(s).fond && S.couleursStatut(s).texte));
console.log(`statut commercial : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
