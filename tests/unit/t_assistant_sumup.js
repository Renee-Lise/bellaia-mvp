// Assistant de configuration SumUp guidé (règle pure). Usage : node tests/unit/t_assistant_sumup.js
const path = require('path'); const { charger } = require('./charger_ts');
const M = charger(path.join(__dirname, '../../src/modules/paiements/multiEntreprises.ts'));
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; else console.log('ÉCHEC', nom); };
const st = (a, cle) => a.etapes.find(e => e.cle === cle).statut;
const lecture = ['transactions.history', 'user.profile_readonly'];
// 1. Base absente (0149 non appliquée)
let a = M.assistantSumup({ baseActive: false, compte: null });
t('8 étapes, ordre stable', a.total === 8 && a.etapes.map(e => e.cle).join() === 'base,serveur,application,connexion,test,lecture,encaissement,reel');
t('base absente : étape bloquée, la suite en attente', st(a, 'base') === 'bloque' && st(a, 'connexion') === 'en_attente' && a.prochaine.cle === 'base');
t('encaissement réel jamais actif par défaut', st(a, 'reel') === 'desactive');
// 2. Base active, jamais connecté
a = M.assistantSumup({ baseActive: true, compte: null });
t('base active sans compte : prochaine = réglage serveur à vérifier', st(a, 'base') === 'fait' && st(a, 'serveur') === 'a_verifier' && a.prochaine.cle === 'serveur');
t('connexion à faire, bouton « connecter », par la dirigeante', st(a, 'connexion') === 'a_faire' && a.etapes[3].action === 'connecter' && a.etapes[3].acteur === 'dirigeante');
// 3. Codes serveur
a = M.assistantSumup({ baseActive: true, compte: null, dernierCode: 'PAIEMENTS_FERMES' });
t('service fermé : bloqué, connexion en attente, explication lisible', st(a, 'serveur') === 'bloque' && st(a, 'connexion') === 'en_attente' && /pas encore ouvert/.test(a.etapes[1].explication));
a = M.assistantSumup({ baseActive: true, compte: null, dernierCode: 'APPLICATION_OAUTH_ABSENTE' });
t('application absente : étape « application » bloquée (fondatrice)', st(a, 'application') === 'bloque' && a.etapes[2].acteur === 'fondatrice');
a = M.assistantSumup({ baseActive: true, compte: null, dernierCode: 'MARCHAND_DEJA_RELIE' });
t('compte déjà relié à une autre entreprise : expliqué, reste à faire', st(a, 'connexion') === 'a_faire' && /autre entreprise/.test(a.etapes[3].explication));
// 4. Connecté en test, lecture seule
const cpt = { statut: 'connecte', mode: 'sandbox', portees: lecture, encaissements_actifs: false, derniere_synchro: null };
a = M.assistantSumup({ baseActive: true, compte: cpt });
t('connecté : serveur, application, connexion et test faits', ['serveur', 'application', 'connexion', 'test'].every(k => st(a, k) === 'fait'));
t('lecture à synchroniser (bouton), encaissement en attente de SumUp', st(a, 'lecture') === 'a_faire' && a.etapes[5].action === 'synchroniser' && st(a, 'encaissement') === 'en_attente' && a.etapes[6].acteur === 'sumup');
t('autorisation manquante listée : payments', a.autorisationsManquantes.join() === 'payments');
t('fonctions non activées : paiement en ligne, remboursement, terminal', ['Paiement en ligne', 'Remboursement', 'Encaissement par terminal'].every(p => a.fonctionsNonActivees.some(f => f.startsWith(p))));
t('fonctions disponibles : historique, versements, profil', ['Historique', 'Versements', 'Informations'].every(p => a.fonctionsDisponibles.some(f => f.startsWith(p))));
t('opérations manuelles dans SumUp (déconnexion, factures)', a.dansSumup.length === 2);
a = M.assistantSumup({ baseActive: true, compte: { ...cpt, derniere_synchro: '2026-11-30T08:00:00Z' } });
t('après synchronisation : lecture faite, prochaine = encaissement (SumUp)', st(a, 'lecture') === 'fait' && a.prochaine.cle === 'encaissement');
// 5. Lecture refusée par SumUp
a = M.assistantSumup({ baseActive: true, compte: { ...cpt, portees: ['user.profile_readonly'] } });
t('historique non accordé : lecture bloquée avec consigne', st(a, 'lecture') === 'bloque' && /reconnectez/.test(a.etapes[5].explication) && a.autorisationsManquantes.includes('transactions.history'));
// 6. Expiré
a = M.assistantSumup({ baseActive: true, compte: { ...cpt, statut: 'expire' } });
t('autorisation expirée : bouton « reconnecter »', st(a, 'connexion') === 'a_faire' && a.etapes[3].action === 'reconnecter' && st(a, 'lecture') === 'en_attente');
// 7. Encaissement accordé mais réel désactivé
a = M.assistantSumup({ baseActive: true, compte: { ...cpt, portees: [...lecture, 'payments'], derniere_synchro: 'x' } });
t('payments accordé en test : encaissement fait, réel toujours désactivé, aucune prochaine étape', st(a, 'encaissement') === 'fait' && st(a, 'reel') === 'desactive' && a.prochaine === null && a.faites === 7);
a = M.assistantSumup({ baseActive: true, compte: { ...cpt, mode: 'production', portees: [...lecture, 'payments'], encaissements_actifs: true, derniere_synchro: 'x' } });
t('réel actif seulement si production + payments + activation explicite', st(a, 'reel') === 'fait' && a.faites === 8);
a = M.assistantSumup({ baseActive: true, compte: { ...cpt, mode: 'production', portees: lecture, encaissements_actifs: true, derniere_synchro: 'x' } });
t('activation sans « payments » : jamais comptée comme active', st(a, 'reel') === 'desactive');
t('aucune étape ne demande de mot de passe ou de clé', a.etapes.every(e => !/saisi(ssez|r) (votre|le) mot de passe|clé secrète/i.test(e.explication)));
console.log(`RÉSULTAT : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
