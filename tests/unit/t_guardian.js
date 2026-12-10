// Bellaïa Guardian — évaluation des sauvegardes et réponses vocales. Usage : node tests/unit/t_guardian.js
const path = require('path'); const { charger } = require('./charger_ts');
const G = charger(path.join(__dirname, '../../src/lib/guardian/evaluation.ts'));
const I = charger(path.join(__dirname, '../../src/modules/assistant/intentions.ts'));
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; else console.log('ÉCHEC', nom); };
const maintenant = '2026-12-11T10:00:00Z';
const reussi = { version: 1, date: '2026-12-10T19:30:00Z', declenchement: 'manuel', mode: 'complete', archive: 'sauvegarde-2026-12-10-1930-complete',
  sauvegarde: 'success', verification: 'success', verdict: 'COMPLET : sauvegarde intègre, restaurée et identique à la production', reussite: true,
  tables: '223 sur 223', auth: '26 sur 26', erreurs_attendues: 9, erreurs_inattendues: 0, ecarts: 0, execution: 'https://github.com/x/y/actions/runs/1',
  derniere_reussite: { date: '2026-12-10T19:30:00Z', archive: 'a', execution: 'https://github.com/x/y/actions/runs/1' },
  derniere_complete: { date: '2026-12-10T19:30:00Z', archive: 'a', execution: 'https://github.com/x/y/actions/runs/1' } };
const execs = [{ evenement: 'workflow_dispatch', date: '2026-12-10T19:00:00Z', conclusion: 'success' }, { evenement: 'schedule', date: '2026-12-10T02:17:00Z', conclusion: 'success' }];
const base = (o = {}) => ({ maintenant, github: { etat: 'ok', guardian: reussi, executions: execs, alertesOuvertes: 0 }, supabase: { etat: 'ok', latenceMs: 80 },
  version: { version: '3.2', date: '09/12/2026', commit: 'aa16854abc', environnement: 'production' }, vercel: { etat: 'non_configure' }, ...o });
const val = (r, cle) => r.indicateurs.find(i => i.cle === cle);

// 1. Cas conforme
let r = G.evaluer(base());
t('conforme : sauvegarde du jour', val(r, 'derniere_sauvegarde').statut === 'conforme' && /il y a 14 heures/.test(val(r, 'derniere_sauvegarde').valeur));
t('conforme : restauration', val(r, 'restauration').statut === 'conforme' && val(r, 'tables').statut === 'conforme' && val(r, 'erreurs').statut === 'conforme');
t('Vercel sans jeton : « Non vérifié », jamais conforme', val(r, 'vercel').statut === 'non_verifie');
t('statut global = plus grave (non vérifié)', r.statut === 'non_verifie' && r.interventions.length === 0);
t('résumé cohérent : le non vérifié est nommé, jamais « tout est conforme »', /Non vérifié : vercel/.test(r.resume) && !/Tout est conforme/.test(r.resume));
t('aucune intervention', /Aucune opération ne nécessite votre intervention/.test(G.repondreGuardian('interventions', r)));
t('réponse « sauvegardées » : oui, datée, heure de Paris', /^Oui\. .*10\/12\/2026 à 20 h 30/.test(G.repondreGuardian('sauvegardees', r)));
t('réponse restauration : tables citées', /223\/223 tables métier/.test(G.repondreGuardian('restauration', r)));

// 2. Ancienneté
r = G.evaluer(base({ maintenant: '2026-12-11T23:00:00Z' })); t('27 h : anomalie', val(r, 'derniere_sauvegarde').statut === 'anomalie');
r = G.evaluer(base({ maintenant: '2026-12-13T00:00:00Z' })); t('52 h : échec', val(r, 'derniere_sauvegarde').statut === 'echec' && r.statut === 'echec');
r = G.evaluer(base({ maintenant: '2026-12-20T00:00:00Z' })); t('complète de plus de 8 jours : anomalie', val(r, 'derniere_complete').statut === 'anomalie');

// 3. Dernier contrôle en échec (cas réel du 10/12 : 29 erreurs inattendues) — jamais masqué
const ko = { ...reussi, date: '2026-12-10T18:02:45Z', verification: 'failure', reussite: false, verdict: 'ÉCARTS : 29 — sauvegarde NON validée', erreurs_inattendues: 29, ecarts: 1, derniere_reussite: null, derniere_complete: null };
r = G.evaluer(base({ github: { etat: 'ok', guardian: ko, executions: [{ evenement: 'workflow_dispatch', date: '2026-12-10T17:52:00Z', conclusion: 'failure' }], alertesOuvertes: 1 } }));
t('échec : restauration en échec', val(r, 'restauration').statut === 'echec' && /NON validée/.test(val(r, 'restauration').valeur));
t('échec : erreurs inattendues comptées', val(r, 'erreurs').statut === 'echec' && /29 erreur/.test(val(r, 'erreurs').valeur));
t('échec : aucune sauvegarde validée', val(r, 'derniere_sauvegarde').statut === 'echec');
t('échec : calendrier non prouvé (manuel seulement)', val(r, 'automatisations').statut === 'anomalie' && /n'est pas prouvé/.test(val(r, 'automatisations').valeur));
t('échec : alerte ouverte signalée', val(r, 'alertes').statut === 'anomalie');
t('réponse restauration : « Non »', /^Non, pas au dernier contrôle/.test(G.repondreGuardian('restauration', r)));
t('anomalies listées', /point\(s\) non conforme/.test(G.repondreGuardian('anomalies', r)));

// 4. Accès
r = G.evaluer(base({ github: { etat: 'refuse', code: 403 } }));
t('403 : contrôle impossible, jamais « 0 sauvegarde »', val(r, 'derniere_sauvegarde').statut === 'controle_impossible' && /accès refusé \(403\)/.test(val(r, 'derniere_sauvegarde').valeur));
t('403 : réponse prudente', /ne veut pas dire qu'il n'y a pas de sauvegarde/.test(G.repondreGuardian('sauvegardees', r)) && !/\b0 sauvegarde/.test(G.repondreGuardian('sauvegardees', r)));
r = G.evaluer(base({ github: { etat: 'jeton_absent' } }));
t('jeton absent : intervention requise (une seule)', r.statut === 'intervention_requise' && r.interventions.map(i => i.cle).join() === 'permissions');
t('jeton absent : réponse interventions', /1 opération\(s\) nécessitent votre intervention/.test(G.repondreGuardian('interventions', r)));
r = G.evaluer(base({ github: { etat: 'ok', guardian: null, executions: [] } }));
t('état absent : non vérifié', val(r, 'derniere_sauvegarde').statut === 'non_verifie' && val(r, 'automatisations').statut === 'non_verifie');
r = G.evaluer(base({ supabase: { etat: 'erreur', code: 503 } })); t('Supabase injoignable : échec', val(r, 'supabase').statut === 'echec' && /503/.test(val(r, 'supabase').valeur));
t('entreprises : droits par entreprise « non vérifié »', /non vérifié/.test(G.repondreGuardian('entreprises', G.evaluer(base()))));

// 5. Compréhension des 6 questions (voix)
const q = s => { const i = I.comprendre(s); return i.type === 'guardian' ? i.question : i.type; };
t('Q1', q('Bellaïa, est-ce que mes données sont sauvegardées ?') === 'sauvegardees');
t('Q2', q('Quand a eu lieu la dernière sauvegarde ?') === 'derniere');
t('Q3', q('Est-ce que la restauration fonctionne ?') === 'restauration');
t('Q4', q('Y a-t-il des anomalies techniques ?') === 'anomalies');
t('Q5', q('Est-ce que mes entreprises sont correctement protégées ?') === 'entreprises');
t('Q6', q('Quelles opérations nécessitent mon intervention ?') === 'interventions');
t('ouvrir Guardian', (() => { const i = I.comprendre('ouvre Guardian'); return i.type === 'ouvrir' && i.cible.page === 'guardian'; })());
t('non-régression : brief', I.comprendre('fais le point').type === 'brief');
t('non-régression : diagnostic', I.comprendre('lance un diagnostic').type === 'consulter');

// 6. Nouvelles questions (11/12) : global, solutions, rapport, indisponibles
t('Q « tout fonctionne »', q('Bellaïa, est-ce que tout fonctionne correctement ?') === 'global');
t('Q « vérifie mes sauvegardes »', q('Vérifie mes sauvegardes') === 'sauvegardees');
t('Q « sécurité de mes entreprises »', q('Vérifie la sécurité de mes entreprises') === 'entreprises');
t('Q « identifie les anomalies »', q('Identifie les anomalies') === 'anomalies');
t('Q « fonctionnalités indisponibles »', q('Quelles fonctionnalités sont indisponibles ?') === 'indisponibles');
t('Q « tâches nécessitent mon intervention »', q('Quelles tâches nécessitent mon intervention ?') === 'interventions');
t('Q « prépare les solutions »', q('Prépare les solutions possibles') === 'solutions');
t('Q « rapport de sécurité »', q('Fais-moi un rapport de sécurité') === 'rapport');
t('non-régression : « recherche les anomalies de Bellaïa » → diagnostic', I.comprendre('Recherche les anomalies de Bellaïa').type === 'consulter');
const rok = G.evaluer(base());
t('global conforme : « Oui », non vérifié nommé', /^Oui\./.test(G.repondreGuardian('global', rok)) && /Non vérifié : vercel/.test(G.repondreGuardian('global', rok)));
t('solutions : rien à préparer si conforme (Vercel non vérifié exclu)', G.solutions(rok).length === 0 && /Aucune anomalie à résoudre/.test(G.repondreGuardian('solutions', rok)));
const rko = G.evaluer(base({ github: { etat: 'ok', guardian: ko, executions: [{ evenement: 'workflow_dispatch', date: '2026-12-10T17:52:00Z', conclusion: 'failure' }], alertesOuvertes: 1 } }));
const sol = G.solutions(rko);
t('solutions préparées pour chaque anomalie', sol.length >= 4 && sol.some(x => x.cle === 'restauration'));
t('mission : « détectée, non corrigée », jamais « corrigée »', sol.every(x => /DÉTECTÉE, non corrigée/.test(x.mission.details)) && !sol.some(x => /a été corrigée|est corrigée/.test(x.mission.details)));
t('global en échec : « Non, pas entièrement »', /^Non, pas entièrement/.test(G.repondreGuardian('global', rko)));
t('rapport : statut global + solutions non appliquées', /Rapport de sécurité — état global : Échec/.test(G.repondreGuardian('rapport', rko)) && /non appliquées/.test(G.repondreGuardian('rapport', rko)));
t('indisponibles : depuis le registre fourni', /2 fonctionnalité/.test(G.repondreGuardian('indisponibles', rok, { indisponibles: [{ libelle: 'A', chemin: 'x', disponibilite: 'preversion' }, { libelle: 'B', chemin: 'y', disponibilite: 'preparation' }] })));
// 7. Droit minimal : exécutions et alertes lues dans guardian.json ; expiration du jeton
const viaJson = G.evaluer(base({ github: { etat: 'ok', guardian: { ...reussi, executions: execs, alertes_ouvertes: 0 } } }));
t('exécutions et alertes lues dans guardian.json (droit « Contents » seul)', val(viaJson, 'automatisations').statut === 'conforme' && val(viaJson, 'alertes').statut === 'conforme');
const bientot = G.evaluer(base({ github: { etat: 'ok', guardian: reussi, executions: execs, alertesOuvertes: 0, jetonExpire: '2026-12-20 10:00:00 UTC' } }));
t('jeton expirant sous 14 jours : intervention requise', val(bientot, 'permissions').statut === 'intervention_requise' && /expire le 20\/12\/2026/.test(val(bientot, 'permissions').valeur));
const loin = G.evaluer(base({ github: { etat: 'ok', guardian: reussi, executions: execs, alertesOuvertes: 0, jetonExpire: '2027-03-10 10:00:00 UTC' } }));
t('jeton valable : conforme avec date', val(loin, 'permissions').statut === 'conforme' && /valable jusqu'au 10\/03\/2027/.test(val(loin, 'permissions').valeur));
console.log(`${ok}/${n} réussis`); process.exit(ok === n ? 0 : 1);
