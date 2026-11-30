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
// ── Décisions de la fondatrice ──
const base = { action: 'ACT-0009', titre: 'x', etape_actuelle: 'developpe', etape_proposee: 'teste', preuves: [{ type: 'commit', ref: 'abc1234' }, { type: 'test', ref: '12/12' }], confiance: 'su', raison: '', passage: '' };
const M0 = '2026-11-30T12:00:00Z';
let c = R.correctif(base, 'accepter', { schema0150: true, par: 'f1', maintenant: M0, historique: [{ le: 'avant' }], preuves: [{ type: 'commit', ref: 'abc1234' }], statut: 'en_cours' });
t('accepter (0150) : étape, preuves fusionnées sans doublon, vérifiée, historique conservé', c.ok && c.patch.etape_livraison === 'teste' && c.patch.preuves.length === 2 && c.patch.verifie_par === 'f1' && c.patch.historique.length === 2 && c.patch.historique[0].le === 'avant' && !('statut' in c.patch));
c = R.correctif(base, 'accepter', { schema0150: false, par: 'f1', maintenant: M0, historique: [] });
t('accepter (sans 0150) : historique seulement, à reporter', c.ok && Object.keys(c.patch).join() === 'historique' && /0150/.test(c.patch.historique[0].note));
c = R.correctif({ ...base, confiance: 'a_verifier' }, 'accepter', { schema0150: true, par: 'f1', maintenant: M0 });
t('proposition « à vérifier » : refusée', c.ok === false);
c = R.correctif(base, 'rejeter', { schema0150: true, par: 'f1', maintenant: M0, historique: [] });
t('rejeter : historique seulement, compteur inchangé', c.ok && Object.keys(c.patch).join() === 'historique' && c.patch.historique[0].rapprochement === 'rejeter' && c.changeCompteur === false);
c = R.correctif(base, 'cloturer', { schema0150: true, par: 'f1', maintenant: M0, statut: 'a_faire' });
t('clôturer une étape « testé » : refusé', c.ok === false);
const dep = { ...base, etape_proposee: 'deploye' };
c = R.correctif(dep, 'cloturer', { schema0150: false, par: 'f1', maintenant: M0, statut: 'a_faire', historique: [] });
t('clôturer « déployé » prouvé (sans 0150) : statut fait, résolue, compteur diminue', c.ok && c.patch.statut === 'fait' && c.patch.resolu_le === M0 && c.changeCompteur === true && !('etape_livraison' in c.patch));
c = R.correctif({ ...dep, preuves: [{ type: 'declaration', ref: 'x' }] }, 'cloturer', { schema0150: true, par: 'f1', maintenant: M0, statut: 'a_faire' });
t('clôturer sans commit : refusé', c.ok === false);
c = R.correctif(dep, 'cloturer', { schema0150: true, par: 'f1', maintenant: M0, statut: 'fait' });
t('clôturer une action déjà close : refusé', c.ok === false);
// ── Rapprochement automatique depuis les commits de la branche ──
const RB = { genere_le: '2026-11-30T15:00:00Z', production: '0b3c20a', depot: 'https://github.com/x/y', commits: [
  { hash: 'abc1234', date: '', sujet: 'Boutiques clientes : refonte développée et testée, tests 26/26', corps: '- Coûts réels des ingrédients : tableau ajouté' },
  { hash: 'def5678', date: '', sujet: "Paiements SumUp Vil'Dor indépendants déployés en production", corps: '' },
] };
const txt = R.texteDepuisCommits(RB);
t('texte : une ligne par sujet et par puce, commit cité', txt.split('\n').length === 3 && txt.includes('(commit abc1234)') && !txt.includes('- Coûts'));
const pa = R.rapprocherAuto(RB, actions);
const pBout = pa.find(x => x.action === 'ACT-0001'), pSum = pa.find(x => x.action === 'ACT-0003');
t('auto : « testé » prouvé par commit et tests → su', pBout && pBout.etape_proposee === 'teste' && pBout.confiance === 'su' && pBout.preuves.some(x => x.ref === 'abc1234'));
t('auto : « déployé » sur commit de branche → à vérifier (production 0b3c20a)', pSum && pSum.confiance === 'a_verifier' && /0b3c20a/.test(pSum.raison) && !R.acceptable(pSum).ok);
const g = R.regrouper(pa);
t('regroupement : sûres sans clôture ; à vérifier séparées', g.sures.every(x => x.confiance === 'su' && x.etape_proposee !== 'deploye') && g.aVerifier.includes(pSum) && g.sures.includes(pBout));
t('lien de preuve vers le dépôt public', R.lienPreuve('https://github.com/x/y/', { type: 'commit', ref: 'abc1234' }) === 'https://github.com/x/y/commit/abc1234' && R.lienPreuve('d', { type: 'test', ref: '1/1' }) === null);
console.log(`RÉSULTAT : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
