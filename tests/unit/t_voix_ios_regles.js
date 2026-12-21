// Recette iPhone du 21/12 (P0-VOIX, 4/8) : transcription complète, relances, consultations libres. Règles pures.
const path = require('path'); const { charger } = require('./charger_ts');
const MV = charger(path.join(__dirname, '../../src/lib/voix/moteurVocal.ts'));
const C = charger(path.join(__dirname, '../../src/modules/assistant/conversation.ts'));
const I = charger(path.join(__dirname, '../../src/modules/assistant/intentions.ts'));
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; console.log(v ? '✅' : '❌', nom); };
const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
// 1. Moteur : segments provisoires multiples (comportement Safari iOS) → phrase complète
let inst; const w = { webkitSpeechRecognition: function () { inst = this; this.start = () => {}; this.stop = () => {}; } };
const recus = []; const m = new MV.MoteurVocal({ resultat: (x, d) => recus.push([x, d]), erreur() {}, fin() {} }, 'fr-FR', w); m.demarrer();
const seg = (x, f) => Object.assign([{ transcript: x }], { isFinal: f });
inst.onresult({ resultIndex: 1, results: [seg('quels sont mes', false), seg(' rendez-vous demain', false)] });
t('1 iOS : tous les segments provisoires assemblés (début de phrase conservé)', recus.at(-1)[0] === 'quels sont mes rendez-vous demain' && recus.at(-1)[1] === false);
inst.onresult({ resultIndex: 1, results: [seg('bonjour', true), seg(' ça va', false)] });
t('2 Chrome : définitif émis une fois, provisoire = seulement les segments non définitifs', recus.some(r => r[0] === '' || r[0] === 'ça va') && !recus.some(r => r[1] === true && r[0] === 'bonjour'));
inst.onresult({ resultIndex: 0, results: [seg('bonjour', true)] });
t('3 définitif depuis resultIndex', recus.some(r => r[1] === true && r[0] === 'bonjour'));
// 2. Relances libres
for (const p of ["Tu peux répéter s'il te plaît ?", 'Redis-moi ça', 'Encore une fois', 'Reprends', 'Peux-tu répéter ?']) t(`4 « ${p} » = répéter`, (C.demandeSuite(norm(p)) || {}).nature === 'repeter');
t('5 « Répète la liste » non détourné', C.demandeSuite(norm('Répète la liste')) === null);
t('6 « Et demain ? » complète la demande précédente (écriture d\'origine conservée)', C.completerRelance("Quels sont mes rendez-vous aujourd'hui ?", norm('Et demain ?')) === 'Quels sont mes rendez-vous demain');
t('6 bis la demande complétée est comprise par le moteur interne', (i => i.type === 'consulter' && i.titre === 'Rendez-vous')(I.comprendre(C.completerRelance("Quels sont mes rendez-vous aujourd'hui ?", norm('Et demain ?')))));
t('6 ter « Et après-demain ? » et « Et aujourd\'hui ? »', C.completerRelance('Mon agenda de demain', norm('Et après-demain ?')) === 'Mon agenda de après-demain' && C.completerRelance('Mon agenda de demain', norm("Et aujourd'hui ?")) === "Mon agenda de aujourd'hui");
t('7 « Et la semaine prochaine ? » sans période précédente : ajoutée', C.completerRelance('Quelles commandes ?', norm('Et la semaine prochaine ?')) === 'Quelles commandes la semaine prochaine');
t('8 relance sans période : aucune invention', C.completerRelance('Quelles commandes', norm('Et le premier ?')) === null && C.completerRelance(null, norm('Et demain ?')) === null);
// 3. Consultations libres
const att = { "Quel est mon programme aujourd'hui ?": 'Agenda', 'Quels sont mes rendez-vous demain ?': 'Rendez-vous', "Qu'est-ce que j'ai demain": 'Agenda', 'Quelles commandes cette semaine': 'Commandes', 'Mon agenda de demain': 'Agenda' };
for (const [p, ti] of Object.entries(att)) { const i = I.comprendre(p); t(`9 « ${p} » → consultation ${ti}`, i.type === 'consulter' && i.titre === ti && i.questions[0] === p); }
t('10 salutations et brief inchangés', I.comprendre('Bonjour Bellaïa').type === 'salutation' && I.comprendre("Qu'est-ce que j'ai aujourd'hui ?").type === 'brief');
console.log(`\nt_voix_ios_regles : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
