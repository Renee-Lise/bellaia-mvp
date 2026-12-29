// Règles communes d'affichage et de calcul des coûts (aucun 0 € supposé ; marge ≠ majoration).
const M = require('./charger_ts').charger(require('path').join(__dirname, '../../src/lib/couts.ts'));
let ok = 0, ko = 0; const t = (n, c) => { if (c) ok++; else { ko++; console.log('ÉCHEC', n); } };
t('0 = inconnu', M.coutConnu(0) === null && M.coutConnu('') === null && M.coutConnu(null) === null && M.coutConnu(NaN) === null && M.coutConnu(-1) === null);
t('valeur connue', M.coutConnu(1.5) === 1.5 && M.coutConnu('2,5') === 2.5);
t('affichage « À calculer » au lieu de 0 €', M.fmtCout(0) === 'À calculer' && M.fmtCout(undefined, M.NON_RENSEIGNE) === 'Non renseigné');
t('affichage d\'un coût connu', /1,50/.test(M.fmtCout(1.5)));
const r = M.ratios(2.5, 1);
t('marge sur prix 60 %', r.tauxMargePct === 60);
t('majoration 150 %', r.tauxMajorationPct === 150);
t('coefficient 2,5', r.coefficient === 2.5);
t('pas de ratio si coût inconnu', M.ratios(2, 0) === null && M.ratios(null, 1) === null);
t('prix pour marge 60 % = coût × 2,5', M.prixPourMarge(1.2, 60) === 3);
t('prix pour majoration 150 % = coût × 2,5', M.prixPourMajoration(1.2, 150) === 3);
t('conversions marge ↔ majoration', M.majorationDepuisMarge(60) === 150 && M.margeDepuisMajoration(150) === 60 && M.coefficientDepuisMarge(60) === 2.5);
t('marge 40 % ≠ majoration 40 %', M.prixPourMarge(10, 40) === 16.67 && M.prixPourMajoration(10, 40) === 14);
t('somme : obligatoire manquant → null', M.sommeCouts([1, 0], [2]) === null);
t('somme : facultatif absent ignoré', M.sommeCouts([1, 2], [0, null, 0.5]) === 3.5);
console.log(`t_couts : ${ok}/${ok + ko}`); if (ko) process.exit(1);
