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
// Réconciliation du 03/12 : chaque action a un responsable ; le badge ne compte que les interventions personnelles.
t('mes décisions : RGPD (non classée → décision par prudence)', v.mesDecisions.map(a => a.cle).join() === 'rgpd');
// Révisé le 10/12/2026 (délégation de la fondatrice) : les aperçus sont remplacés par l'intégration Signature → Claude.
t('mes validations : GO seul (aperçu confié à Claude depuis le 10/12)', v.mesValidations.map(a => a.cle).join() === 'go_p1');
t('prestataire externe : régime fiscal (comptable)', v.prestataires.map(a => a.cle).join() === 'regime_fiscal');
t('tâches de Claude : aperçu (Signature), manuscrits (retrouvés au Drive) et travail en cours', ['apercu_boutiques', 'ticolibri_manuscrits', 'hotes_docs'].every(c => v.claude.some(a => a.cle === c)));
t('récurrente : coûts réels', v.recurrentes.map(a => a.cle).join() === 'food_couts');
t('migrations 0130-0132 planifiées = bloquées (pas terminées)', v.bloquees.map(a => a.cle).includes('migrations_0130_0131') && v.aCloturer.length === 0);
t('ligne technique exclue de toutes les vues', !Object.values(v).flat().some(a => a.cle === 'suivi_exigences'));
t('échues', v.echues.length === 1 && v.echues[0].cle === 'rgpd');
t('terminées', v.terminees.length === 1);
t('badge = 2 interventions immédiatement réalisables (RGPD, GO P1) ; l\'aperçu attend le déploiement', A.compterActions(L).personnelles === 2);
t('aucune action ouverte perdue : le total reste 8', A.compterActions(L).ouvertes === 8);
const ap = [1, 2, 3, 4].map(i => ({ statut: 'a_faire', cle: ['apercu_bsh_hotes', 'apercu_boutiques', 'apercu_secret_stories', 'apercu_portails_assistante_cliente'][i - 1] }));
t('4 aperçus : 0 tant que le lot A-bis n\'est pas déployé (pas immédiatement réalisables)', A.compterActions(ap).personnelles === 0);
const acc = [{ statut: 'a_faire', cle: 'go_visuels_premium_production' }, { statut: 'a_faire', cle: 'premium_phase1' }];
t('direction graphique validée le 10/12 : plus aucune intervention pour les visuels premium', A.compterActions(acc).personnelles === 0);
t('chaque action classée porte responsable, dépendances, prochaine étape et preuve', Object.values(A.CLASSEMENT).every(k => k.responsable && Array.isArray(k.dependances) && k.suite && k.preuve));
// 15/12/2026 : le registre compte 64 actions (3 ajoutées depuis l'écriture du test) ; on vérifie que chacune est classée dans un type connu.
t('64 actions classées, chacune dans un des 13 types', Object.keys(A.CLASSEMENT).length === 64 && Object.keys(A.LIBELLES_TYPE).length === 13 && Object.values(A.CLASSEMENT).every(k => k.type in A.LIBELLES_TYPE));
t('décision prise (en cours) : hors badge, sauf la transmission CNIL qui reste personnelle (révisé le 10/12)', A.classer({ cle: 'allergenes_recettes', statut: 'en_cours' }).type === 'execution' && A.compterActions([{ cle: 'allergenes_recettes', statut: 'en_cours' }]).personnelles === 0 && A.compterActions([{ cle: 'rgpd_incident_1811', statut: 'en_cours' }]).personnelles === 1);
t('reporté : décision prise, hors badge', A.compterActions([{ cle: 'test_import_reel', statut: 'reporte' }]).personnelles === 0);
t('masqué ou planifié n\'est pas terminé (BSH, 0130-0132)', A.CLASSEMENT.bsh_prix_provisoires_publics.type !== 'a_cloturer' && A.CLASSEMENT.migrations_0130_0131.type !== 'a_cloturer');
t('les 5 actions vérifiées gardent une preuve datée ; les actions réellement terminées sont à clôturer', ['bsh_prix_provisoires_publics', 'assistante_compte', 'migrations_0130_0131', 'assistante_espace_fondatrice', 'typescript_lots'].every(k => /\d/.test(A.CLASSEMENT[k].preuve)) && Object.entries(A.CLASSEMENT).filter(([, k]) => k.type === 'a_cloturer').map(([c]) => c).sort().join() === 'assistante_espace_fondatrice,migration_0129_secret_stories,typescript_lots');   // 0129 appliquée le 10/12 ; TypeScript 0 en production depuis a75185c (12/12)
// Badge
let b = A.lireBadgeCache(null); t('sans cache : valeur inconnue (pas 0)', b.valeur === null && b.synchro === 'inconnu');
b = A.badgeApresLecture(b, { ok: false }); t('erreur réseau sans historique : inconnu, jamais 0', b.valeur === null && b.synchro === 'inconnu');
b = A.badgeApresLecture(b, { ok: true, actions: L }, new Date('2026-11-30T12:00:00Z')); t('lecture réussie : 2 interventions personnelles, à jour', b.valeur === 2 && b.synchro === 'a_jour');
const b2 = A.badgeApresLecture(b, { ok: false }); t('coupure réseau : dernière valeur conservée, marquée hors ligne', b2.valeur === 2 && b2.synchro === 'hors_ligne' && b2.le === b.le);
const stock = { v: JSON.stringify({ valeur: 2, le: b.le }), getItem() { return this.v; } };
t('reconnexion : valeur relue du cache puis actualisée', A.lireBadgeCache(stock).valeur === 2 && A.badgeApresLecture(A.lireBadgeCache(stock), { ok: true, actions: L.slice(0, 3) }).valeur === 1);
t('cache illisible ignoré', A.lireBadgeCache({ getItem: () => '{oops' }).valeur === null);
console.log(`RÉSULTAT : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
