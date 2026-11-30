// Bellaïa Core — rapprochement rapports / actions. Usage : node tests/unit/t_rapprochement.js
const path = require('path'); const { charger } = require('./charger_ts');
const R = charger(path.join(__dirname, '../../src/modules/core/rapprochement.ts'));
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; else console.log('ÉCHEC', nom); };
const actions = [
  { identifiant: 'ACT-0001', titre: 'Valider la refonte des boutiques clientes (aperçu)', cle: 'apercu_boutiques', etape_livraison: 'cahier_des_charges', statut: 'a_faire' },
  { identifiant: 'ACT-0002', titre: 'Coûts réels des ingrédients', cle: 'food_couts', etape_livraison: 'cahier_des_charges', statut: 'a_faire' },
  { identifiant: 'ACT-0003', titre: 'Paiements SumUp de Vil\'Dor indépendants', cle: 'sumup_vildor', etape_livraison: 'teste', statut: 'en_cours' },
  { identifiant: 'ACT-0004', titre: 'Ancienne action', cle: 'x', etape_livraison: 'cahier_des_charges', statut: 'fait' },
];
const rapport = `Boutiques clientes : refonte des boutiques développée et testée sur simulateurs, tests 26/26, commit f8216b9.
Paiements SumUp Vil'Dor : écran développé, non déployé en production.
Ancienne action reprise : développée.
ACT-0002 : tableau des coûts ingrédients ajouté, commit 1ead88f.`;
const ex = R.extraire(rapport);
t('extraction : commits et tests', ex.commits.includes('f8216b9') && ex.commits.includes('1ead88f') && ex.tests.length === 1 && ex.tousReussis);
t('état déclaré : testé', R.etatDeclare('refonte développée et testée sur simulateurs, tests 26/26') === 'teste');
t('négation respectée : « non déployé » ≠ déployé', R.etatDeclare('écran développé, non déployé en production') === 'developpe');
t('déployé reconnu', R.etatDeclare('fonction déployée en production le 25/11') === 'deploye');
const p = R.rapprocher(rapport, actions);
const pb = p.find(x => x.action === 'ACT-0001');
t('boutiques : proposition « testé », SU (commit + tests)', pb && pb.etape_proposee === 'teste' && pb.confiance === 'su' && pb.preuves.some(x => x.ref === '26/26'));
const pc = p.find(x => x.action === 'ACT-0002');
t('action citée par identifiant : rapprochée, preuve commit', pc && pc.etape_proposee === 'developpe' && pc.preuves.some(x => x.ref === '1ead88f'));
const ps = p.find(x => x.action === 'ACT-0003');
t('recul d\'étape (testé → développé) : à vérifier, jamais appliqué', ps && ps.confiance === 'a_verifier' && !R.acceptable(ps).ok);
t('actions closes ignorées', !p.some(x => x.action === 'ACT-0004'));
t('déployé sans commit refusé', !R.acceptable({ action: 'A', titre: '', etape_actuelle: 'teste', etape_proposee: 'deploye', preuves: [{ type: 'declaration', ref: 'x' }], confiance: 'suppose', raison: '', passage: '' }).ok);
t('tests en échec : à vérifier', R.rapprocher('Boutiques clientes refonte testée : tests 24/26', actions)[0].confiance === 'a_verifier');
t('passage sans rapport avec les actions : aucune proposition', R.rapprocher('Météo du jour : soleil, développé', actions).length === 0);
console.log(`RÉSULTAT : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
