// Atelier de production pédagogique (règles pures). Usage : node tests/unit/t_atelier_pedagogique.js
const path = require('path'); const { charger } = require('./charger_ts');
const R = charger(path.join(__dirname, '../../src/modules/editions/atelier/regles.ts'));
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; else console.log('ÉCHEC', nom); };

// 1. Référentiels
t('16 niveaux de la TPS à la terminale', R.NIVEAUX.length === 16 && R.NIVEAUX[0].code === 'TPS' && R.NIVEAUX[15].code === 'TLE');
t('cycle de la GS = 1, du CE1 = 2, du CM1 = 3', R.cycleDe('GS') === '1' && R.cycleDe('CE1') === '2' && R.cycleDe('CM1') === '3');
t('libellés collège', R.libelleNiveau('6E') === '6e' && R.libelleNiveau('TLE') === 'Terminale');
t('9 types de support', R.SUPPORTS.length === 9);
t('Guyane présente comme matière', R.libelleMatiere('guyane').includes('Guyane'));

// 2. Circuit en 10 statuts
t('10 statuts dans l’ordre demandé', R.CIRCUIT.map(x => x[1]).join(' → ') === 'Idée → À étudier → À produire → En cours → À corriger → À valider → Validé → Prêt à publier → Publié → Archivé');
t('assistante : En cours → À valider permis', R.transitionPermise('en_cours', 'a_valider', false).ok);
t('assistante : Idée → À étudier permis', R.transitionPermise('idee', 'a_etudier', false).ok);
t('assistante : À valider → Validé REFUSÉ', !R.transitionPermise('a_valider', 'valide', false).ok);
t('assistante : Prêt à publier → Publié REFUSÉ', !R.transitionPermise('pret_publier', 'publie', false).ok);
t('assistante : archivage REFUSÉ', !R.transitionPermise('en_cours', 'archive', false).ok);
t('fondatrice : À valider → Validé permis', R.transitionPermise('a_valider', 'valide', true).ok);
t('fondatrice : Prêt à publier → Publié permis', R.transitionPermise('pret_publier', 'publie', true).ok);
t('saut hors circuit refusé même pour la fondatrice (Idée → Publié)', !R.transitionPermise('idee', 'publie', true).ok);
t('raison lisible en français', /réservé à la fondatrice/.test(R.transitionPermise('a_valider', 'valide', false).raison));
t('suivants de l’assistante depuis À corriger : En cours, À valider', R.suivantsPermis('a_corriger', false).join() === 'en_cours,a_valider');

// 3. Classement par métadonnées
const c1 = R.classer({ nom: 'MTP-L01-GS-12.pdf' });
t('code de collection MTP-L01-GS-12 : niveau GS certain', c1.niveau === 'GS' && c1.confiance.niveau === 'certain');
t('sans indice de matière : matière absente (non devinée)', c1.matiere === null && c1.confiance.matiere === 'absent' && c1.aValider);
const c2 = R.classer({ nom: 'J-ecris-en-cursive-a-m.pdf', texte: 'Repasse sur les pointillés, écriture cursive minuscule' });
t('cursive → Graphisme et écriture (probable, à valider)', c2.matiere === 'graphisme_ecriture' && c2.confiance.matiere === 'probable' && c2.aValider);
const c3 = R.classer({ nom: 'Fiche addition avec les dés - grande section.pdf' });
t('addition + grande section → maths, GS, fiche', c3.matiere === 'mathematiques' && c3.niveau === 'GS' && c3.support === 'fiche');
const c4 = R.classer({ nom: 'Jeu memory animaux de Guyane CE1.pdf' });
t('plusieurs matières possibles : signalé et à valider', c4.aValider && c4.raisons.some(r => /plusieurs matières/.test(r)));
t('jeu détecté', c4.support === 'jeu');
const c5 = R.classer({ nom: 'scan_0042.pdf' });
t('nom muet : rien d’inventé', c5.niveau === null && c5.matiere === null && c5.support === null && c5.aValider);
t('« CP » au milieu d’un mot ne compte pas (« CAPITALES »)', R.classer({ nom: 'CAPITALES-imprimerie.pdf' }).niveau === null);

// 4. Contrôles
t('infos manquantes : niveau, matière, compétence, support', R.infosManquantes({ titre: 'X' }).join() === 'niveau,matière,compétence,type de support');
t('source externe sans droits : signalée', R.infosManquantes({ titre: 'X', niveau: 'GS', matiere: 'arts', competence: 'c', type_support: 'fiche', source_url: 'https://pin.it/abc' }).includes("droits d'utilisation de la source externe"));
const d = R.doublons([{ id: 'a', sha256: 'h1' }, { id: 'b', sha256: 'h1' }, { id: 'c', sha256: 'h2' }, { id: 'd' }]);
t('doublons par empreinte : 1 groupe de 2', d.length === 1 && d[0].length === 2);
const inc = R.collectionsIncompletes([1, 2, 4, 5, 7].map(k => ({ identifiant: 'MTP-L01-GS-' + String(k).padStart(2, '0') })));
t('collection incomplète : 3 et 6 manquants sur 7', inc.length === 1 && inc[0].manquants.join() === '3,6' && inc[0].total === 7);
t('collection complète : rien signalé', R.collectionsIncompletes([1, 2, 3].map(k => ({ identifiant: 'X-' + k }))).length === 0);
const lot = Array.from({ length: 6 }, (_, k) => ({ id: 'f' + k, niveau: 'GS', matiere: 'mathematiques', statut_production: k < 5 ? 'valide' : 'en_cours' }));
const p = R.packsProposes(lot, 5);
t('pack proposé avec les 5 ressources validées seulement', p.length === 1 && p[0].ids.length === 5 && /Pack GS · Mathématiques \(5 ressources\)/.test(p[0].titre));
t('pas de pack sous le minimum', R.packsProposes(lot.slice(0, 4).map(x => ({ ...x, statut_production: 'valide' })), 5).length === 0);
const q1 = R.quota(500 * 1024 ** 2, 400 * 1024 ** 2);
t('quota : 900 Mo sur 1 Go = alerte, accepté', q1.ok && q1.alerte);
const q2 = R.quota(900 * 1024 ** 2, 200 * 1024 ** 2);
t('quota dépassé : import refusé avec explication', !q2.ok && /Import refusé/.test(q2.message));
t('Pinterest = inspiration uniquement', R.droitsSource('https://www.pinterest.fr/pin/123').categorie === 'inspiration');
t('site inconnu = droits à vérifier', R.droitsSource('https://exemple.org/fiche.pdf').categorie === 'a_verifier');
t('nom de page extraite', R.nomPage('Lot 01 — Grande Section.pdf', 3) === 'lot-01-grande-section-p03.pdf');
t('archive : PDF accepté', R.entreeArchiveAcceptee('lot/fiche-01.pdf'));
t('archive : remontée de dossier refusée', !R.entreeArchiveAcceptee('../../etc/passwd.pdf'));
t('archive : exécutable refusé', !R.entreeArchiveAcceptee('outil.exe') && !R.entreeArchiveAcceptee('script.js'));
t('archive : fichiers système macOS ignorés', !R.entreeArchiveAcceptee('__MACOSX/._fiche.pdf') && !R.entreeArchiveAcceptee('lot/.DS_Store'));

// Conformité Mo Ti-Péyi, rappels, productions à réaliser
t('conformité : écriture = 7 règles', R.reglesApplicables('graphisme_ecriture').length === 7);
t('conformité : maths sans cursive ni lignage', R.reglesApplicables('mathematiques').length === 5 && !R.reglesApplicables('mathematiques').includes('cursive'));
t('conformité : manquantes listées', R.conformiteManquante('mathematiques', { capitales: true }).length === 4);
t('conformité : complète', R.conformiteManquante('mathematiques', { capitales: true, consigne: true, laicite: true, impression: true, droits: true }).length === 0);
const rap = R.rappels([{ echeance: '2026-12-08', statut: 'en_cours' }, { echeance: '2026-12-09', statut: 'a_produire' }, { echeance: '2026-12-12', statut: 'idee' }, { echeance: '2026-12-30', statut: 'idee' }, { echeance: '2026-12-01', statut: 'publie' }], '2026-12-09');
t('rappels : 3 retenus, triés', rap.length === 3 && rap.map(x => x.etat).join() === 'en_retard,aujourdhui,bientot');
const pr = R.productionsARealiser([{ titre: 'B', statut: 'en_cours', priorite: 'normale', echeance: '2026-12-20' }, { titre: 'A', statut: 'a_corriger', priorite: 'urgente' }, { titre: 'C', statut: 'idee', priorite: 'urgente' }, { titre: 'D', statut_production: 'a_produire', priorite: 'normale', echeance: '2026-12-10' }]);
t('productions : filtre et tri', pr.map(x => x.titre).join() === 'A,D,B');
t('productions : texte', /1\. A — À corriger/.test(R.texteListeProductions(pr)) && /échéance 10\/12\/2026/.test(R.texteListeProductions(pr)));

console.log(`RÉSULTAT : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
