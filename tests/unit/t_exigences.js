// Suivi des exigences : statut « a_decider » reconnu et décompte réconcilié des décisions. Usage : node tests/unit/t_exigences.js
const path = require('path'); const { charger } = require('./charger_ts');
const E = charger(path.join(__dirname, '../../src/lib/exigences.ts'));
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; else console.log('ÉCHEC', nom); };
t('le statut a_decider est reconnu', E.STATUTS_EXIGENCE.some(s => s[0] === 'a_decider'));
t('GO de migration regroupé dans la vague', E.natureDecision({ s: 'bloque', dec: 'GO migration 0132' }) === 'go_vague');
t('accord de déploiement regroupé dans le GO de lot', E.natureDecision({ s: 'a_valider', dec: 'Accord de déploiement' }) === 'go_lot');
t('validation de la fondatrice = validation groupable', E.natureDecision({ s: 'a_valider', dec: 'Validation de la fondatrice' }) === 'validation');
t('budget = décision financière', E.natureDecision({ s: 'en_cours', dec: 'Budget et quotas IA' }) === 'financiere');
t('fichier à fournir', E.natureDecision({ s: 'bloque', dec: 'Fournir les 22 fichiers ou transcriptions' }) === 'a_fournir');
t('décision de la fondatrice', E.natureDecision({ s: 'a_decider', dec: 'Fondatrice', resp: 'Fondatrice (décision)' }) === 'decision');
t('champ vide ou tiret : aucune décision', E.natureDecision({ s: 'a_faire', dec: '—' }) === 'aucune' && E.natureDecision({ s: 'a_faire', dec: null }) === 'aucune');
t('exigence archivée ou validée : aucune décision', E.natureDecision({ s: 'archive', dec: 'Choisir' }) === 'aucune' && E.natureDecision({ s: 'valide', dec: 'Choisir' }) === 'aucune');
const d = E.decompteDecisions([{ s: 'a_faire', dec: 'Choisir le premier roman', resp: 'Fondatrice (choix)' }, { s: 'a_faire', dec: 'Accord de dépense éventuelle' }, { s: 'bloque', dec: 'GO migration 0129' }, { s: 'a_valider', dec: 'Validation de la fondatrice' }]);
t('décompte : 1 décision + 1 financière = 2 personnelles', d.personnelles === 2 && d.go_vague === 1 && d.validation === 1);
console.log(`RÉSULTAT : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
