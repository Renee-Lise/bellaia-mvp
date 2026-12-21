// Voix unique de Bellaïa : résolution (jamais la première voix venue, jamais de remplacement silencieux), tons,
// persistance, attente du chargement des voix, et aucun module de Bellaïa ne choisit sa voix lui-même.
const path = require('path'); const fs = require('fs'); const { charger } = require('./charger_ts');
const V = charger(path.join(__dirname, '../../src/lib/voix/syntheseVocale.ts'));
const P = charger(path.join(__dirname, '../../src/lib/pwa.ts'));
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; else console.log('ÉCHEC', nom); };
const vx = (name, lang = 'fr-FR') => ({ name, lang, voiceURI: 'uri:' + name });
const iphone = [vx('Thomas'), vx('Audrey'), vx('Amélie (Améliorée)'), vx('Marie'), vx('Samantha', 'en-US')];

t('01 sans choix : voix officielle (Amélie améliorée), pas la première de la liste (Thomas)', V.resoudreVoix(iphone, { voix: null, secoursAutorise: false }).voix.name === 'Amélie (Améliorée)');
t('02 statut « officielle »', V.resoudreVoix(iphone, { voix: null, secoursAutorise: false }).statut === 'officielle');
t('03 Chrome : Google français, jamais une voix masculine', V.resoudreVoix([vx('Thomas'), vx('Google français')], { voix: null, secoursAutorise: false }).voix.name === 'Google français');
t('04 voix choisie respectée exactement', V.resoudreVoix(iphone, { voix: 'Audrey', secoursAutorise: false }).voix.name === 'Audrey');
t('05 voix choisie reconnue aussi par son identifiant', V.resoudreVoix(iphone, { voix: 'uri:Marie', secoursAutorise: false }).voix.name === 'Marie');
const abs = V.resoudreVoix(iphone, { voix: 'Denise', secoursAutorise: false });
t('06 voix choisie absente, sans secours : AUCUNE voix, statut indisponible, motif explicite', abs.voix === null && abs.statut === 'indisponible' && /Réponse écrite/.test(abs.motif));
const sec = V.resoudreVoix(iphone, { voix: 'Denise', secoursAutorise: true });
t('07 secours seulement si autorisé, et féminin', sec.statut === 'secours' && !/Thomas/.test(sec.voix.name));
t('08 appareil sans voix officielle ni secours : indisponible (pas de voix au hasard)', V.resoudreVoix([vx('Céline'), vx('Thomas')], { voix: null, secoursAutorise: false }).statut === 'indisponible');
t('09 secours ne choisit jamais une voix masculine', V.resoudreVoix([vx('Thomas'), vx('Nicolas')], { voix: null, secoursAutorise: true }).voix === null);
t('10 aucune voix française : indisponible', V.resoudreVoix([vx('Samantha', 'en-US')], { voix: null, secoursAutorise: true }).statut === 'indisponible');

// Échantillons
const e = V.echantillons([vx('Thomas'), vx('Marie'), vx('Audrey (Enhanced)'), vx('Amélie'), vx('Google français'), vx('Audrey')]);
t('11 trois échantillons féminins, ordre officiel', e.length === 3 && e.map(x => x.name).join('|') === 'Audrey (Enhanced)|Amélie|Audrey');

// Tons : même voix, écarts bornés
const id = { ...V.REGLAGES_OFFICIELS };
const g = V.parametresPourTon(id, 'gestion');
t('12 ton « gestion » = paramètres de base', g.rate === 1 && g.pitch === 1 && g.volume === 1);
t('13 six tons, écarts ≤ 0,14 même à expressivité maximale', Object.keys(V.TONS).length === 6 && Object.keys(V.TONS).every(k => { const p = V.parametresPourTon({ ...id, expressivite: 1 }, k); return Math.abs(p.rate - 1) <= 0.141 && Math.abs(p.pitch - 1) <= 0.141; }));
t('14 expressivité 0 : tous les tons identiques à la base', Object.keys(V.TONS).every(k => { const p = V.parametresPourTon({ ...id, expressivite: 0 }, k); return p.rate === 1 && p.pitch === 1; }));
t('15 alerte plus grave et plus lente que salutation', V.parametresPourTon(id, 'alerte').pitch < V.parametresPourTon(id, 'salutation').pitch && V.parametresPourTon(id, 'alerte').rate < 1);

// Persistance
const mem = (() => { const m = {}; return { getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); } }; })();
V.ecrireIdentite({ voix: 'Audrey', verrouillee: true, vitesse: 0.95 }, mem);
const relu = V.lireIdentite(mem);
t('16 choix conservé (voix, verrou, vitesse) et langue imposée fr-FR', relu.voix === 'Audrey' && relu.verrouillee === true && relu.vitesse === 0.95 && relu.langue === 'fr-FR');
t('17 clé inchangée depuis le 15/12 (choix existants conservés)', V.CLE_IDENTITE === 'bellaia_voix_reglages_v1');
const plan = P.planReinitialisation(['bellaia_voix_reglages_v1', 'bellaia_centre_cache'], 'https://abcdefghijklmnopqrst.supabase.co');
t('18 réinitialisation de l\'application : la voix choisie est conservée', plan.conserver.includes('bellaia_voix_reglages_v1') && !plan.supprimer.includes('bellaia_voix_reglages_v1'));

// Moteur : attend les voix, impose la voix résolue, ne parle pas si indisponible
function fenetre(voixInitiales, plusTard) {
  const ecouteurs = []; let liste = voixInitiales; const dits = [];
  const w = { speechSynthesis: { getVoices: () => liste, cancel() {}, speak(u) { dits.push(u); setTimeout(() => u.onend && u.onend(), 1); }, addEventListener: (e, f) => ecouteurs.push(f), removeEventListener() {} },
    SpeechSynthesisUtterance: function (txt) { this.text = txt; } };
  if (plusTard) setTimeout(() => { liste = plusTard; ecouteurs.forEach(f => f()); }, 20);
  return { w, dits };
}
(async () => {
  const f1 = fenetre([], iphone);
  const r1 = await V.direBellaia('Bonjour', { fenetre: f1.w, stockage: mem, ton: 'salutation' });
  t('19 voix chargées après coup : attend la liste, parle avec la voix choisie (Audrey)', r1.statut === 'choisie' && f1.dits.length === 1 && f1.dits[0].voice.name === 'Audrey' && f1.dits[0].lang === 'fr-FR');
  const mem2 = (() => { const m = {}; return { getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = v; } }; })();
  V.ecrireIdentite({ voix: 'Denise' }, mem2);
  const f2 = fenetre(iphone);
  const r2 = await V.direBellaia('Alerte', { fenetre: f2.w, stockage: mem2, ton: 'alerte' });
  t('20 voix choisie absente : rien n\'est dit avec une autre voix, statut indisponible', r2.statut === 'indisponible' && f2.dits.length === 0);
  const f3 = fenetre(iphone);
  const r3 = await V.direBellaia('Texte', { fenetre: f3.w, stockage: mem, ton: 'alerte' });
  t('21 ton appliqué sans changer de voix', f3.dits[0].voice.name === 'Audrey' && f3.dits[0].pitch < 1 && r3.voix === 'Audrey');
  const r4 = await V.direBellaia('X', { fenetre: {}, stockage: mem });
  t('22 synthèse absente : statut explicite, aucune erreur', r4.statut === 'synthese_absente');

  // Aucun module de Bellaïa ne parle hors du service central (productions exclues explicitement)
  const PRODUCTIONS = ['src/modules/jeux/ticode/TiCodePeyi.tsx', 'src/modules/voix/VoiceStudio.tsx', 'src/modules/secretStories/StudioSecretStories.tsx'];
  const fichiers = []; const parcourir = d => fs.readdirSync(d, { withFileTypes: true }).forEach(x => { const c = path.join(d, x.name); if (x.isDirectory()) parcourir(c); else if (/\.(tsx?|jsx?)$/.test(x.name)) fichiers.push(c); });
  parcourir(path.join(__dirname, '../../src'));
  const fautifs = fichiers.map(f => path.relative(path.join(__dirname, '../..'), f)).filter(f => f !== 'src/lib/voix/syntheseVocale.ts' && !PRODUCTIONS.includes(f))
    .filter(f => /new (window\.)?SpeechSynthesisUtterance|\.voice\s*=|getVoices\(\)\s*\.\s*find|speechSynthesis\.speak\(/.test(fs.readFileSync(path.join(__dirname, '../..', f), 'utf8')));
  t('23 aucun module de Bellaïa ne choisit ni ne lance une voix lui-même', fautifs.length === 0 || (console.log('   fautifs :', fautifs), false));
  const utilisateurs = ['src/modules/autopilot/BriefDuJour.tsx', 'src/modules/notifications/CentreNotifications.tsx', 'src/modules/one/AccueilOne.tsx', 'src/modules/editions/gscp/CahierGSCP.tsx', 'src/modules/editions/atelier/AtelierPedagogique.tsx'];
  t('24 brief, notifications, accueil One, GS-CP et atelier passent par direBellaia', utilisateurs.every(f => !fs.existsSync(path.join(__dirname, '../..', f)) || fs.readFileSync(path.join(__dirname, '../..', f), 'utf8').includes('direBellaia(')));
  // Lecture naturelle (marques, montants, dates, heures)
  const o = V.texteOral;
  t('25 marques : Bella’Studio, Bella\'Odyssée, Vil\'Dor, Mo Ti-Péyi, Ti-Colibri lisibles', o("Bella’Studio, Bella'Odyssée, Vil'Dor Pâtisse, Mo Ti-Péyi, Ti-Colibri") === 'Bella Studio, Bella Odyssée, Vil d\'Or Pâtisse, Mo Ti Péyi, Ti Colibri');
  t('26 montants : « 1 250,50 € » → « 1250 euros 50 », « 0,50 € » → « 50 centimes », « 1 € » → « 1 euro »', o('1 250,50 €') === '1250 euros 50' && o('0,50 €') === '50 centimes' && o('1 €') === '1 euro' && o('12€') === '12 euros');
  t('27 dates : « 16/12/2026 » → « 16 décembre 2026 », « 1/12 » → « 1er décembre », date impossible inchangée', o('16/12/2026') === '16 décembre 2026' && o('1/12') === '1er décembre' && o('45/13') === '45/13');
  t('28 heures : 14h30, 14:30, 8h, 12h00', o('14h30') === '14 heures 30' && o('14:30') === '14 heures 30' && o('8h') === '8 heures' && o('12h00') === '12 heures' && o('1h') === '1 heure');
  t('29 raccourcis Siri : même normalisation que dans Bellaïa', /normaliserOral\(texte\)/.test(fs.readFileSync(path.join(__dirname, '../../src/app/api/assistant/raccourci/route.ts'), 'utf8')));
  // Synchronisation sécurisée avec le compte (bellaia_memoire, sans migration)
  const SY = charger(path.join(__dirname, '../../src/lib/voix/syncIdentite.ts'));
  const enc = SY.encoderIdentite({ voix: 'Audrey', verrouillee: true, majLe: '2026-12-21T10:00:00Z', jeton: 'secret' });
  t('30 encodage : préfixe, champs autorisés seulement (aucun champ étranger)', enc.startsWith('[identite_vocale] ') && !/secret/.test(enc) && SY.decoderIdentite(enc).voix === 'Audrey');
  t('31 décodage : texte ordinaire ou corrompu → rien', SY.decoderIdentite('Je préfère le thé') === null && SY.decoderIdentite('[identite_vocale] {pas du json') === null && SY.decoderIdentite('[identite_vocale] {"voix":42}') === null);
  t('32 la version la plus récente l\'emporte ; une version non datée ne remplace jamais une version datée', SY.plusRecente({ majLe: '2026-12-21T10:00:00Z' }, { majLe: '2026-12-20T10:00:00Z' }) === 'local' && SY.plusRecente({ majLe: null }, { majLe: '2026-12-20T10:00:00Z' }) === 'distant' && SY.plusRecente({ majLe: 'x' }, null) === 'local');
  const st = (() => { const m = {}; return { getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = v; } }; })();
  V.ecrireIdentite({ voix: 'Marie', majLe: '2026-12-01T00:00:00Z' }, st);
  const appels = []; const fauxFetch = rep => async (u, init = {}) => { appels.push([init.method || 'GET', u]); return { ok: true, status: 200, json: async () => rep }; };
  const e1 = await SY.synchroniserIdentite({ url: 'https://x', cle: 'k', jeton: 'j', stockage: st, f: fauxFetch([{ id: 'abc', texte: SY.encoderIdentite({ voix: 'Audrey', majLe: '2026-12-21T00:00:00Z' }) }]) });
  t('33 compte plus récent : voix reprise sur l\'appareil', e1.etat === 'recu' && V.lireIdentite(st).voix === 'Audrey');
  V.ecrireIdentite({ voix: 'Amélie', majLe: '2026-12-22T00:00:00Z' }, st); appels.length = 0;
  const e2 = await SY.synchroniserIdentite({ url: 'https://x', cle: 'k', jeton: 'j', stockage: st, f: fauxFetch([{ id: 'abc', texte: SY.encoderIdentite({ voix: 'Audrey', majLe: '2026-12-21T00:00:00Z' }) }]) });
  t('34 appareil plus récent : enregistrement du compte mis à jour (PATCH de la même ligne)', e2.etat === 'envoye' && appels.some(([m, u]) => m === 'PATCH' && /id=eq\.abc/.test(u)));
  const e3 = await SY.synchroniserIdentite({ url: 'https://x', cle: 'k', jeton: null, stockage: st });
  const e4 = await SY.synchroniserIdentite({ url: 'https://x', cle: 'k', jeton: 'j', stockage: st, f: async () => { throw new Error('réseau'); } });
  t('35 sans connexion ou réseau coupé : appareil seul, signalé, voix locale inchangée', e3.etat === 'appareil_seul' && e4.etat === 'appareil_seul' && /cet appareil uniquement/.test(e4.motif) && V.lireIdentite(st).voix === 'Amélie');
  t('36 la préférence de voix est filtrée de la mémoire et de la conversation', /startsWith\("\[identite_vocale\] "\)/.test(fs.readFileSync(path.join(__dirname, '../../src/modules/assistant/memoire.ts'), 'utf8')));
  console.log(`t_voix_identite : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
})();
