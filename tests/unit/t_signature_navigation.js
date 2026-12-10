// Bellaïa Signature — navigation en 5 entrées : aucun écran existant perdu. Usage : node tests/unit/t_signature_navigation.js
const path = require('path'); const fs = require('fs'); const { charger } = require('./charger_ts');
const N = charger(path.join(__dirname, '../../src/modules/signature/navigation.ts'));
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; else console.log('ÉCHEC', nom); };
t('5 entrées dans l\'ordre Accueil, Pôles, Bellaïa, Fichiers, Compte', N.SECTIONS.map(s => s.libelle).join('|') === 'Accueil|Pôles|Bellaïa|Fichiers|Compte');
t('6 espaces sur l\'accueil (Import Studio, Pilotage, Organisation, Création, Univers interactifs, Automatisations)', N.ESPACES_ACCUEIL.map(e => e.libelle).join('|') === 'Import Studio|Pilotage|Organisation|Création|Univers interactifs|Automatisations');
// Toutes les pages de l'ancienne navigation fondatrice restent joignables
const app = fs.readFileSync(path.join(__dirname, '../../src/components/BellaiaApp.tsx'), 'utf8');
const bloc = app.slice(app.indexOf('const NAV_GROUPES:'), app.indexOf('const NAV_GROUPES_ASSISTANTE'));
const anciennes = [...bloc.matchAll(/\["([a-z_]+)","/g)].map(m => m[1]);
const joignables = N.pagesJoignables();
const manquantes = anciennes.filter(p => !joignables.has(p));
t(`les ${anciennes.length} écrans de l'ancienne navigation restent joignables`, anciennes.length > 40 && manquantes.length === 0);
if (manquantes.length) console.log('   manquantes :', manquantes.join(', '));
// Chaque lien de hub pointe vers une page qui existe dans l'application (vue déclarée)
const vues = new Set([...app.matchAll(/^\s{4}([a-z_]+):/gm)].map(m => m[1]));
const liens = [...N.pagesJoignables()].filter(p => !N.PAGES_SIGNATURE.includes(p));
const sansVue = liens.filter(p => !vues.has(p));
t('chaque lien ouvre un écran existant (aucun bouton sans effet)', sansVue.length === 0);
if (sansVue.length) console.log('   sans vue :', sansVue.join(', '));
t('section active : Pilotage → Accueil, BSH → Pôles, Library → Fichiers… ', N.sectionDe('finances') === 'accueil' && N.sectionDe('bsh') === 'poles' && N.sectionDe('documents_bib') === 'fichiers' && N.sectionDe('ia') === 'bellaia' && N.sectionDe('voix') === 'bellaia' && N.sectionDe('sig_compte') === 'compte' && N.sectionDe('jeux') === 'accueil');
t('retour : depuis un hub vers le hub d\'origine', N.parentDe('finances', 'sig_pilotage') === 'sig_pilotage' && N.parentDe('acces', 'sig_compte') === 'sig_compte');
t('retour sans origine : hub de rattachement, puis accueil', N.parentDe('compta') === 'sig_pilotage' && N.parentDe('odyssee') === 'sig_poles' && N.parentDe('jeux') === 'dashboard');
t('pas de bouton retour sur une entrée principale', N.parentDe('dashboard') === null && N.parentDe('sig_poles') === null && N.parentDe('voix') === null);
t('BSH présenté comme adulte, Vil\'Dor indépendante', N.POLES.find(p => p.code === 'BSH').adulte === true && N.POLES.find(p => p.code === 'VILDOR').independant === true);
t('4 pôles prioritaires présents (BSH, Odyssée, Éditions, Food)', ['BSH', 'ODYSSEE', 'EDITIONS', 'FOOD'].every(c => N.POLES.some(p => p.code === c)));
t('titres lisibles', N.titreDe('jeux') === 'Bellaïa Play' && N.titreDe('import_studio') === 'Import Studio' && N.titreDe('sig_pilotage') === 'Pilotage' && N.titreDe('compta') === 'Comptabilité');
t('aucun émoji dans les libellés de navigation', ![...N.SECTIONS.map(s => s.libelle), ...N.ESPACES_ACCUEIL.map(e => e.libelle), ...Object.values(N.HUBS).flatMap(h => h.groupes.flatMap(g => g.liens.map(l => l.libelle)))].some(x => /\p{Extended_Pictographic}/u.test(x)));
console.log(`RÉSULTAT : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
