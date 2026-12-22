// Bellaïa Academy — écran (simulateur iPhone 13, PAS un iPhone réel). Deux états : tables 0179 absentes, puis présentes (données fictives).
const { chromium, devices } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:3160'; const MOCK = 'http://localhost:54337';
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; console.log(v ? '✅' : '❌', nom); };
const F = '00000000-0000-0000-0000-0000000000f0';
const jwt = sub => { const b = o => Buffer.from(JSON.stringify(o)).toString('base64url'); return `${b({ alg: 'HS256' })}.${b({ role: 'authenticated', sub, iss: MOCK + '/auth/v1', exp: Math.floor(Date.now() / 1000) + 7200 })}.x`; };
async function scenario(b, tablesPresentes, v180 = false) {
  const c = await b.newContext({ ...devices['iPhone 13'] });
  await c.addInitScript(([u, tk]) => { if (window.top !== window) return; localStorage.setItem('bellaia_user', JSON.stringify(u)); localStorage.setItem('bellaia_token', tk); localStorage.setItem('bellaia_brief_vu', new Date().toISOString().slice(0, 10)); localStorage.setItem('bellaia_expiry', String(Math.floor(Date.now() / 1000) + 7000)); localStorage.setItem('bellaia-nav', JSON.stringify({ 'f:fondatrice': { v: 'academy', t: Date.now() } })); }, [{ id: F, role: 'fondatrice', prenom: 'Renée-Lise' }, jwt(F)]);
  // Synthèse vocale simulée (simulateur : aucune voix réelle) : on enregistre ce que Bellaïa lirait.
  await c.addInitScript(() => { window.__dits = []; window.SpeechSynthesisUtterance = function (t) { this.text = t; }; Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: { getVoices: () => [{ name: 'Amélie', lang: 'fr-FR', voiceURI: 'Amélie' }], speak(u) { if (u.text.trim()) window.__dits.push(u.text); setTimeout(() => u.onend && u.onend(), 5); }, cancel() {}, addEventListener() {}, removeEventListener() {} } }); });
  // Reconnaissance vocale simulée : chaque écoute consomme la prochaine phrase de window.__entendre.
  await c.addInitScript(() => { window.__entendre = []; window.SpeechRecognition = window.webkitSpeechRecognition = function () { this.start = () => setTimeout(() => { const t = window.__entendre.shift(); if (t != null && this.onresult) this.onresult({ results: [[{ transcript: t }]] }); this.onend && this.onend(); }, 30); this.abort = () => {}; this.stop = () => {}; }; });
  const chats = []; let chatEnPanne = false; let consoIA = 1.5;
  await c.route('**/rest/v1/ia_limites*', r => r.fulfill({ json: [{ espace: 'GENERAL', budget_mensuel_eur: 20, appels_jour: 200, suspendu: false }] }));
  await c.route('**/rest/v1/ia_consommation*', r => r.fulfill({ json: [{ cout_estime_eur: consoIA }] }));
  await c.route('**/api/chat', async r => { chats.push({ corps: r.request().postDataJSON(), auth: r.request().headers()['authorization'] || '' }); return chatEnPanne ? r.fulfill({ status: 429, json: { content: [{ type: 'text', text: '⚠️ Quota atteint' }] } }) : r.fulfill({ json: { content: [{ type: 'text', text: 'Explication personnalisée fictive. Avez-vous compris ?' }] } }); });
  const insertions = [];
  await c.route('**/rest/v1/academy_**', async r => {
    const u = new URL(r.request().url()); const table = u.pathname.split('/').pop();
    if (!tablesPresentes) return r.fulfill({ status: 404, contentType: 'application/json', body: '{"code":"42P01","message":"relation \\"public.' + table + '\\" does not exist"}' });
    if (r.request().method() === 'POST') { insertions.push({ table, corps: r.request().postDataJSON() }); return r.fulfill({ status: 201, body: '' }); }
    if (table === 'academy_lecons') return r.fulfill({ json: [{ id: 'l1', programme_id: 'academy-mini-dsa-bv', code: 'BV-L01', titre: 'Leçon fictive 1', ordre: 1, duree_min: 20 }, { id: 'l2', programme_id: 'academy-mini-dsa-bv', code: 'BV-L02', titre: 'Leçon fictive 2', ordre: 2, duree_min: 20 }] });
    if (v180 && (table === 'academy_preferences' || table === 'academy_livrables')) return r.fulfill({ json: [] });   // 0180 appliquée (base vide)
    if (v180 && table === 'academy_lecon_contenus') return r.fulfill({ json: [{ lecon_id: 'l1', objectif: 'Objectif fictif.', cours: 'Intertitre fictif\nTexte fictif un.\n\nSecond intertitre\nTexte fictif deux.', exemple: 'Exemple fictif.', etapes: ['Étape fictive 1', 'Étape fictive 2'], livrable_attendu: 'Livrable fictif attendu.', version: '3.0' }] });
    if (v180 && table === 'academy_exercices') return r.fulfill({ json: [{ id: 'e1', lecon_id: 'l1', numero: 1, consigne: 'Consigne fictive de l\'exercice.', criteres: { livrable: 'Livrable fictif attendu.' } }] });
    if (v180 && table === 'academy_criteres') return r.fulfill({ json: [{ code: 'bv-final-01', titre: 'Socle', max_points: 6, preuves: ['Preuve fictive'], ordre: 1 }, { code: 'bv-final-02', titre: 'Offre', max_points: 6, ordre: 2 }, { code: 'bv-final-03', titre: 'Visibilité', max_points: 6, ordre: 3 }, { code: 'bv-final-04', titre: 'Traçabilité', max_points: 2, ordre: 4 }] });
    if (table === 'academy_preferences' || table === 'academy_livrables') return r.fulfill({ status: 404, contentType: 'application/json', body: '{"code":"42P01","message":"relation does not exist"}' });   // 0180 non appliquée
    if (table === 'academy_quiz') return r.fulfill({ json: [{ id: 'q1', lecon_id: 'l2', numero: 1, question: 'Question fictive 1 ?', choix: [{ id: 'A', text: 'Choix A' }, { id: 'B', text: 'Choix B' }] }, { id: 'q2', lecon_id: 'l2', numero: 2, question: 'Question fictive 2 ?', choix: [{ id: 'A', text: 'Choix A' }, { id: 'B', text: 'Choix B' }] }] });
    if (table === 'academy_competences') return r.fulfill({ json: [{ id: 'c1', code: 'bv-m01', libelle: 'Compétence fictive 1' }] });
    if (table === 'academy_lecon_competences') return r.fulfill({ json: [{ lecon_id: 'l1', competence_id: 'c1' }] });
    if (table === 'academy_evaluations') return r.fulfill({ json: [{ lecon_id: 'l1', nature: 'quiz', score: 3, sur: 3, statut: 'validee' }] });
    return r.fulfill({ json: [] });
  });
  const envois = [];
  await c.route('**/api/academy/quiz', async r => { const corps = r.request().postDataJSON(); envois.push({ corps, auth: r.request().headers()['authorization'] || '' });
    const bon = { q1: 'B', q2: 'A' }; const details = Object.entries(corps.reponses).map(([id, v]) => ({ quiz_id: id, reponse: v, correcte: v === bon[id], bonne: bon[id], explication: 'Explication fictive ' + id }));
    return r.fulfill({ json: { score: details.filter(d => d.correcte).length, sur: 2, le: new Date(Date.now() + envois.length * 1000).toISOString(), details } }); });
  const envoisEx = [];
  await c.route('**/api/academy/exercice', async r => { const corps = r.request().postDataJSON(); envoisEx.push({ corps, auth: r.request().headers()['authorization'] || '' }); return r.fulfill({ json: { solution: 'Corrigé fictif détaillé.', criteres: null } }); });
  const p = await c.newPage(); const err = []; p.on('pageerror', e => err.push(String(e)));
  const T = s => p.locator(`[data-test="${s}"]`);
  await p.goto(BASE + '/'); await p.waitForSelector('[data-test="academy"]', { timeout: 90000 }).catch(() => {});
  t(`${tablesPresentes ? 'B' : 'A'} écran Academy ouvert`, await T('academy').count() === 1);
  t(`${tablesPresentes ? 'B' : 'A'} quatre programmes de référence (statuts déclarés)`, await p.locator('[data-test^="academy-programme-"]').count() === 4);
  t(`${tablesPresentes ? 'B' : 'A'} seuils signalés « à valider »`, /à valider/.test(await T('academy-seuils').innerText()));
  if (!tablesPresentes) {
    await p.waitForSelector('[data-test="academy-absente"]', { timeout: 15000 }).catch(() => {});
    t('A tables absentes : « migration 0179 n\'est pas appliquée », aucun progrès inventé', await T('academy-absente').count() === 1 && await T('academy-progression').count() === 0);
  } else {
    await p.waitForSelector('[data-test="academy-progression"]', { timeout: 15000 }).catch(() => {});
    t('B progression : 1 acquise sur 2 (50 %), validation fondatrice rappelée', /1 leçon\(s\) acquise\(s\) sur 2 \(50 %\)/.test(await T('academy-progression').innerText()));
    t('B planning : seule la leçon non acquise est planifiée', /Leçon fictive 2/.test(await T('academy-planning').innerText()) && !/Leçon fictive 1/.test(await T('academy-planning').innerText()));
    t('B planning : samedi (sabbat) annoncé libre, aucune séance proposée un samedi', /samedi \(sabbat\) libre/.test(await T('academy-planning-resume').innerText()) && !/\(samedi\)/.test(await T('academy-planning').innerText()));
    t('B aucun ajout automatique au planning à l\'ouverture', !insertions.some(i => i.table === 'academy_planning'));
    await T('academy-reglages-ouvrir').click();
    t('B réglages : le samedi est coché et verrouillé (sabbat)', await T('academy-pref-jour-6').isChecked() && await T('academy-pref-jour-6').isDisabled());
    await T('academy-obl-jour').selectOption('3'); await T('academy-obl-libelle').fill('Obligation familiale fictive'); await T('academy-obl-minutes').selectOption('1440'); await T('academy-obl-ajouter').click();
    await T('academy-pref-jour-0').check();
    const prefs = await p.evaluate(() => JSON.parse(localStorage.getItem('bellaia_academy_planning_prefs') || 'null'));
    t('B obligation et dimanche libre enregistrés sur l\'appareil (samedi conservé)', prefs && prefs.obligations.length === 1 && prefs.joursLibres.includes(0) && prefs.joursLibres.includes(6));
    const txt = await T('academy-planning').innerText();
    t('B planning recalculé : ni mercredi, ni dimanche, ni samedi', !/\((mercredi|dimanche|samedi)\)/.test(txt) && /1 obligation/.test(await T('academy-planning-resume').innerText()));
    t('B toujours aucun ajout au planning sans accord', !insertions.some(i => i.table === 'academy_planning'));
    await T('academy-seance-ajouter').first().click(); await p.waitForSelector('[data-test="academy-seance-ajoutee"]', { timeout: 10000 }).catch(() => {});
    t('B accord explicite : une seule séance ajoutée, après pression', insertions.filter(i => i.table === 'academy_planning').length === 1 && await T('academy-seance-ajoutee').count() === 1);
    await T('academy-action-BV-L01').click(); await p.waitForSelector('[data-test="academy-message"]', { timeout: 10000 }).catch(() => {});
    t('B action professionnelle proposée (statut « proposée »)', insertions.some(i => i.table === 'academy_actions' && i.corps[0].statut === 'proposee' && /Leçon fictive 1/.test(i.corps[0].titre)));
    // Vague 2 : programmes séparés, quiz corrigé côté serveur, nouvelle tentative, seuils, compétences, livrables, synchronisation
    t('C leçons regroupées par programme (Mini-DSA BV distinct)', /Mini-DSA BV Académie/.test(await T('academy-groupe-academy-mini-dsa-bv').innerText()));
    await T('academy-quiz-ouvrir-BV-L02').click();
    t('C quiz : 2 questions, aucune réponse ni explication avant soumission', await p.locator('[data-test="academy-quiz-BV-L02"] fieldset').count() === 2 && await T('academy-explication').count() === 0 && await T('academy-quiz-soumettre-BV-L02').isDisabled());
    await T('academy-choix-BV-L02-1-A').check(); await T('academy-choix-BV-L02-2-A').check(); await T('academy-quiz-soumettre-BV-L02').click();
    await p.waitForSelector('[data-test="academy-quiz-score"]', { timeout: 10000 }).catch(() => {});
    t('C correction serveur : 1/2, explications affichées, session envoyée', /1\/2/.test(await T('academy-quiz-score').innerText()) && await T('academy-explication').count() === 2 && /^Bearer /.test(envois[0]?.auth || ''));
    t('C la tentative n\'est jamais écrite directement par le navigateur', !insertions.some(i => i.table === 'academy_tentatives'));
    await T('academy-voix-revision-BV-L02').click(); await p.waitForTimeout(1500);
    const ditsRev = await p.evaluate(() => window.__dits.join(' | '));
    t('C voix : révision après correction (question manquée, bonne réponse, explication)', /1 question à revoir sur 2/.test(ditsRev) && /bonne réponse est B/.test(ditsRev) && /Explication fictive q1/.test(ditsRev) && !/Question 2/.test(ditsRev));
    await T('academy-quiz-retenter-BV-L02').click();
    t('C nouvelle tentative : réponses remises à zéro, correction masquée', !(await T('academy-choix-BV-L02-1-A').isChecked()) && await T('academy-explication').count() === 0);
    await T('academy-choix-BV-L02-1-B').check(); await T('academy-choix-BV-L02-2-A').check(); await T('academy-quiz-soumettre-BV-L02').click();
    await p.waitForSelector('[data-test="academy-quiz-score"]', { timeout: 10000 }).catch(() => {});
    t('C 2e tentative : 2/2, historique de 2 tentatives conservé', /2\/2/.test(await T('academy-quiz-score').innerText()) && /2 tentative\(s\)/.test(await T('academy-lecon-BV-L02').innerText()));
    t('C bilan du questionnaire et seuil provisoire 21/27', /Seuil provisoire : 21\/27/.test(await T('academy-bilan-quiz').innerText()));
    await T('academy-seuil-quiz').selectOption('24');
    t('C seuil personnalisé (24/27) enregistré, retour à 21/27 proposé', JSON.parse(await p.evaluate(() => localStorage.getItem('bellaia_academy_seuils'))).quiz.score === 24 && await T('academy-seuils-defaut').count() === 1);
    t('C compétence acquise (sa leçon est validée)', /Acquise/.test(await T('academy-competence-bv-m01').innerText()));
    if (!v180) {
    t('C livrables : indisponibles avant 0180, rien de simulé', await T('academy-livrables-indispo').count() === 1);
    t('C préférences : appareil seulement tant que 0180 n\'est pas appliquée', /cet appareil uniquement/.test(await T('academy-sync').innerText()));
    t('C sans contenus importés : aucun bouton « Cours et exercice » ni grille', await T('academy-cours-ouvrir-BV-L01').count() === 0 && await T('academy-grille').count() === 0);
    } else {
    // Parcours complet après 0180 : apprentissage → exercice → corrigé serveur → livrable → grille → synchronisation compte
    t('D synchronisation : « Synchronisé avec votre compte »', /Synchronisé avec votre compte/.test(await T('academy-sync').innerText()));
    t('D livrables disponibles (liste vide réelle, aucune donnée simulée)', await T('academy-livrables-indispo').count() === 0 && /Aucun livrable enregistré/.test(await T('academy-livrables').innerText()));
    await T('academy-cours-ouvrir-BV-L01').click();
    const cours = await T('academy-cours-BV-L01').innerText();
    t('D apprentissage : objectif, 2 sections, exemple, 2 étapes, livrable attendu', /Objectif fictif/.test(cours) && /Intertitre fictif/.test(cours) && /Second intertitre/.test(cours) && /Exemple fictif/.test(cours) && await p.locator('[data-test="academy-etapes"] li').count() === 2 && /Livrable fictif attendu/.test(cours));
    await p.evaluate(() => { window.__dits = []; }); await T('academy-voix-lecon-BV-L01').click(); await p.waitForTimeout(2500);
    const ditsL = await p.evaluate(() => window.__dits);
    t('D voix : leçon lue dans l\'ordre (titre, objectif, sections, exemple, étapes, livrable)', ditsL.length === 8 && /Leçon fictive 1/.test(ditsL[0]) && /Objectif fictif/.test(ditsL[1]) && /Livrable fictif attendu/.test(ditsL[7]));
    await p.evaluate(() => { window.__dits = []; }); await T('academy-voix-exercice-BV-L01').click(); await p.waitForTimeout(800);
    t('D voix : consigne lue, corrigé jamais lu avant la réponse', await p.evaluate(() => window.__dits.some(d => /Consigne fictive/.test(d)) && !window.__dits.some(d => /Corrigé/.test(d))));
    t('D exercice : corrigé absent avant réponse, bouton désactivé', await T('academy-exercice-corrige-BV-L01').count() === 0 && await T('academy-exercice-soumettre-BV-L01').isDisabled());
    await T('academy-exercice-reponse-BV-L01').fill('Ma réponse fictive rédigée pour l\'exercice pratique.');
    t('D brouillon de réponse gardé sur l\'appareil', /réponse fictive/.test(await p.evaluate(() => localStorage.getItem('bellaia_academy_ex_e1') || '')));
    await T('academy-exercice-soumettre-BV-L01').click(); await p.waitForSelector('[data-test="academy-exercice-corrige-BV-L01"]', { timeout: 10000 }).catch(() => {});
    t('D corrigé chargé par le serveur après la réponse (session envoyée)', /Corrigé fictif détaillé/.test(await T('academy-exercice-corrige-BV-L01').innerText()) && envoisEx.length === 1 && envoisEx[0].corps.exercice_id === 'e1' && /^Bearer /.test(envoisEx[0].auth));
    t('D aucun corrigé lu directement par le navigateur', !insertions.some(i => /corriges/.test(i.table)));
    await T('academy-exercice-livrable-BV-L01').click(); await p.waitForTimeout(500);
    const liv = insertions.find(i => i.table === 'academy_livrables');
    t('D réponse enregistrée comme livrable « déclaré », liée à la leçon', !!liv && liv.corps[0].lecon_id === 'l1' && /Exercice BV-L01/.test(liv.corps[0].titre) && !('statut' in liv.corps[0]));
    t('D grille : 4 critères, bilan inconnu avant notation complète', await p.locator('[data-test^="academy-grille-bv-final-"]').count() === 4 && /Notez chaque critère/.test(await T('academy-grille-bilan').innerText()));
    await T('academy-grille-bv-final-01').selectOption('5'); await T('academy-grille-bv-final-02').selectOption('5'); await T('academy-grille-bv-final-03').selectOption('4'); await T('academy-grille-bv-final-04').selectOption('1');
    t('D grille : 15/20, seuil pratique 15/20 atteint (à valider)', /15\/20/.test(await T('academy-grille-bilan').innerText()) && /Seuil atteint/.test(await T('academy-grille-bilan').innerText()));
    const syncs = insertions.filter(i => i.table === 'academy_preferences');
    t('D grille et seuils synchronisés avec le compte', syncs.length > 0 && syncs[syncs.length - 1].corps[0].prefs.grille['bv-final-04'] === 1 && syncs[syncs.length - 1].corps[0].prefs.seuils.quiz.score === 24);
    // ── Accompagnement interactif : questions orales, révision ciblée, suivi, tuteur ──
    await p.evaluate(() => { window.__dits = []; window.__entendre = ['la deuxième', 'je dis chocolat']; });
    if (await T('academy-quiz-retenter-BV-L02').count()) await T('academy-quiz-retenter-BV-L02').click();
    if (!(await T('academy-oral-BV-L02').count())) await T('academy-quiz-ouvrir-BV-L02').click();
    await T('academy-oral-BV-L02').click(); await p.waitForTimeout(1500);
    t('E oral : 1re réponse comprise (« la deuxième » → B), 2e incomprise → Bellaïa demande de répéter', await T('academy-oral').count() === 1 && await p.evaluate(() => window.__dits.some(d => /Question 1\. Question fictive 1/.test(d) && /Réponse B : Choix B/.test(d)) && window.__dits.some(d => /Je n'ai pas compris « je dis chocolat »/.test(d))));
    const nAvant = envois.length; await T('academy-oral-choix-B').click(); await p.waitForTimeout(1800);
    const eo = envois[envois.length - 1];
    t('E oral : correction SERVEUR du quiz complet (enregistré, session envoyée)', envois.length === nAvant + 1 && eo.corps.partiel === false && eo.corps.reponses.q1 === 'B' && eo.corps.reponses.q2 === 'B' && /^Bearer /.test(eo.auth) && /1 sur 2\. Tentative enregistrée/.test(await T('academy-oral-fin').innerText()));
    t('E oral : résultat et explication dits par Bellaïa (bonne réponse A)', await p.evaluate(() => window.__dits.some(d => /1 sur 2/.test(d)) && window.__dits.some(d => /bonne réponse est A/.test(d))));
    t('E suivi des acquis : leçon « À revoir » (1/2 sous le seuil 21/27)', await T('academy-suivi-a_revoir').count() === 1 && /Révision ciblée \(1\)/.test(await T('academy-revision-ciblee').innerText()));
    await T('academy-oral-arreter').click();
    await p.evaluate(() => { window.__dits = []; window.__entendre = ['A']; }); const nR = envois.length;
    await T('academy-revision-ciblee').click(); await p.waitForTimeout(2000);
    const er = envois[envois.length - 1];
    t('E révision ciblée : seule la question manquée, correction serveur partielle NON comptée', envois.length === nR + 1 && er.corps.partiel === true && Object.keys(er.corps.reponses).join() === 'q2' && /non comptée/.test(await T('academy-oral-fin').innerText()));
    await T('academy-oral-arreter').click();
    t('E révision : question réussie retirée de la liste', /Révision ciblée \(0\)/.test(await T('academy-revision-ciblee').innerText()));
    await p.evaluate(() => { window.__dits = []; }); await T('academy-suivi-ecouter').click(); await p.waitForTimeout(500);
    t('E « Où en suis-je ? » : bilan oral à partir des tentatives enregistrées', await p.evaluate(() => window.__dits.some(d => /Leçons acquises : 0 sur 1/.test(d) && /revoir d'abord/.test(d))));
    await T('academy-tuteur-question-BV-L01').fill('Pourquoi cette étape est-elle importante ?'); await p.evaluate(() => { window.__dits = []; });
    t('F IA désactivée par défaut, consommation et budget restant affichés', !(await T('academy-ia-activer').isChecked()) && /1\.50 € sur 20\.00 € · restant 18\.50 €/.test(await T('academy-ia-conso').innerText()) && /désactivée/.test(await T('academy-ia-etat').innerText()));
    const nChat0 = chats.length; await T('academy-tuteur-demander-BV-L01').click(); await p.waitForTimeout(600);
    t('F IA désactivée : AUCUN appel IA, explication tirée du cours (signalée)', chats.length === nChat0 && await T('academy-tuteur-secours').count() === 1 && /IA désactivée/.test(await T('academy-tuteur-secours').innerText()));
    await T('academy-ia-activer').check(); await p.waitForTimeout(300);
    t('F activation manuelle : état « IA active », préférence synchronisée avec le compte', /IA active : 18\.5 € restants/.test(await T('academy-ia-etat').innerText()) && (() => { const sy = insertions.filter(i => i.table === 'academy_preferences'); return sy.length > 0 && sy[sy.length - 1].corps[0].prefs.ia_tuteur === true; })());
    await p.evaluate(() => { window.__dits = []; });
    await T('academy-tuteur-demander-BV-L01').click(); await p.waitForTimeout(800);
    const ch = chats[chats.length - 1]; const corpsCh = JSON.stringify(ch ? ch.corps : {});
    t('E tuteur : explication personnalisée via la route IA existante (quotas), session envoyée', !!ch && /^Bearer /.test(ch.auth) && /Objectif fictif/.test(corpsCh) && /Pourquoi cette étape/.test(corpsCh) && /jamais la solution d'un exercice/.test(ch.corps.system) && /Explication personnalisée fictive/.test(await T('academy-tuteur-reponse-BV-L01').innerText()));
    t('E tuteur : aucun corrigé d\'exercice envoyé à l\'IA ; réponse dite par Bellaïa', !/Corrigé fictif/.test(corpsCh) && await p.evaluate(() => window.__dits.some(d => /Explication personnalisée fictive/.test(d))));
    consoIA = 20; const nChat1 = chats.length; await T('academy-tuteur-demander-BV-L01').click(); await p.waitForTimeout(800);
    t('F budget épuisé : blocage strict, aucun appel IA, fonctionnement sans IA', chats.length === nChat1 && await T('academy-tuteur-secours').count() === 1 && /épuisé/.test(await T('academy-ia-etat').innerText()));
    consoIA = 1.5; await T('academy-ia-reglages').click(); await p.waitForTimeout(800);
    t('F réglages existants intégrés (plafond, suspension, historique)', await T('academy-ia-couts').count() === 1);
    await T('academy-ia-reglages').click();
    chatEnPanne = true; await T('academy-tuteur-demander-BV-L01').click(); await p.waitForTimeout(800);
    t('E tuteur : quota atteint → secours signalé (passage du cours), jamais de réponse inventée', await T('academy-tuteur-secours').count() === 1 && /Intertitre fictif|Second intertitre|Objectif|fictif/.test(await T('academy-tuteur-reponse-BV-L01').innerText()));
    }
  }
  t(`${tablesPresentes ? 'B' : 'A'} aucun débordement horizontal`, await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
  t(`${tablesPresentes ? 'B' : 'A'} aucune erreur JavaScript`, err.length === 0 || (console.log(err), false));
  await c.close();
}
(async () => { const b = await chromium.launch(); await scenario(b, false); await scenario(b, true); await scenario(b, true, true); await b.close(); console.log(`\nt_academy (simulateur) : ${ok}/${n}`); process.exit(ok === n ? 0 : 1); })();
