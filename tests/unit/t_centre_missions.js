// Centre de missions : catégories, vues et badge résistant aux coupures réseau. Usage : node tests/unit/t_centre_missions.js
const path = require('path'); const { charger } = require('./charger_ts');
const A = charger(path.join(__dirname, '../../src/lib/actionsRequises.ts'));
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; else console.log('ÉCHEC', nom); };
const L = [
  { statut: 'a_faire', cle: 'regime_fiscal', titre: 'Régime fiscal et mention TVA', priorite: 1 },
  { statut: 'a_faire', cle: 'apercu_boutiques', titre: 'Valider la refonte des boutiques clientes (aperçu)', priorite: 2 },
  { statut: 'a_faire', cle: 'go_p1', titre: 'Valider la migration P1', priorite: 2 },
  { statut: 'a_faire', cle: 'migrations_0130_0131', titre: "Décider de l'application des migrations 0130 et 0131", priorite: 2 },
  { statut: 'a_faire', cle: 'ticolibri_manuscrits', titre: 'Manuscrits Ti-Colibri', priorite: 2, bloque: 'Lecteur album.' },
  { statut: 'a_faire', cle: 'food_couts', titre: 'Coûts réels des ingrédients', priorite: 2 },
  { statut: 'a_faire', cle: 'rgpd', titre: 'Décision RGPD', priorite: 1, date_limite: '2026-11-21' },
  { statut: 'en_cours', cle: 'hotes_docs', titre: 'Transmission sécurisée des documents (à développer)', priorite: 2 },
  { statut: 'en_cours', cle: 'suivi_exigences', titre: 'Suivi unique des exigences', priorite: 1 },
  { statut: 'fait', cle: 'go_p0', titre: 'Valider la mise en production P0', priorite: 1 },
];
const v = A.vuesMissions(L, new Date('2026-11-30T12:00:00Z'));
t('mes actions (décisions)', v.mesActions.map(a => a.cle).join() === 'regime_fiscal,rgpd');
t('mes validations (aperçus, GO, migrations)', v.mesValidations.map(a => a.cle).join() === 'apercu_boutiques,go_p1,migrations_0130_0131');
t('documents attendus', v.documentsAttendus.map(a => a.cle).join() === 'ticolibri_manuscrits,food_couts');
t('travaux en cours, ligne technique exclue', v.travauxEnCours.length === 1 && v.travauxEnCours[0].cle === 'hotes_docs');
t('bloquées', v.bloquees.length === 1);
t('échues', v.echues.length === 1 && v.echues[0].cle === 'rgpd');
t('terminées', v.terminees.length === 1);
t('les vues « à faire » couvrent exactement le badge', v.mesActions.length + v.mesValidations.length + v.documentsAttendus.length === A.compterActions(L).aTraiter);
// Badge
let b = A.lireBadgeCache(null); t('sans cache : valeur inconnue (pas 0)', b.valeur === null && b.synchro === 'inconnu');
b = A.badgeApresLecture(b, { ok: false }); t('erreur réseau sans historique : inconnu, jamais 0', b.valeur === null && b.synchro === 'inconnu');
b = A.badgeApresLecture(b, { ok: true, actions: L }, new Date('2026-11-30T12:00:00Z')); t('lecture réussie : 7 à traiter, à jour', b.valeur === 7 && b.synchro === 'a_jour');
const b2 = A.badgeApresLecture(b, { ok: false }); t('coupure réseau : dernière valeur conservée, marquée hors ligne', b2.valeur === 7 && b2.synchro === 'hors_ligne' && b2.le === b.le);
const stock = { v: JSON.stringify({ valeur: 7, le: b.le }), getItem() { return this.v; } };
t('reconnexion : valeur relue du cache puis actualisée', A.lireBadgeCache(stock).valeur === 7 && A.badgeApresLecture(A.lireBadgeCache(stock), { ok: true, actions: L.slice(0, 2) }).valeur === 2);
t('cache illisible ignoré', A.lireBadgeCache({ getItem: () => '{oops' }).valeur === null);
console.log(`RÉSULTAT : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
