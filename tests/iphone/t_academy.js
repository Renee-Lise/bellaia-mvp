// Bellaïa Academy — écran (simulateur iPhone 13, PAS un iPhone réel). Deux états : tables 0179 absentes, puis présentes (données fictives).
const { chromium, devices } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:3160'; const MOCK = 'http://localhost:54337';
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; console.log(v ? '✅' : '❌', nom); };
const F = '00000000-0000-0000-0000-0000000000f0';
const jwt = sub => { const b = o => Buffer.from(JSON.stringify(o)).toString('base64url'); return `${b({ alg: 'HS256' })}.${b({ role: 'authenticated', sub, iss: MOCK + '/auth/v1', exp: Math.floor(Date.now() / 1000) + 7200 })}.x`; };
async function scenario(b, tablesPresentes) {
  const c = await b.newContext({ ...devices['iPhone 13'] });
  await c.addInitScript(([u, tk]) => { if (window.top !== window) return; localStorage.setItem('bellaia_user', JSON.stringify(u)); localStorage.setItem('bellaia_token', tk); localStorage.setItem('bellaia_brief_vu', new Date().toISOString().slice(0, 10)); localStorage.setItem('bellaia_expiry', String(Math.floor(Date.now() / 1000) + 7000)); localStorage.setItem('bellaia-nav', JSON.stringify({ 'f:fondatrice': { v: 'academy', t: Date.now() } })); }, [{ id: F, role: 'fondatrice', prenom: 'Renée-Lise' }, jwt(F)]);
  const insertions = [];
  await c.route('**/rest/v1/academy_**', async r => {
    const u = new URL(r.request().url()); const table = u.pathname.split('/').pop();
    if (!tablesPresentes) return r.fulfill({ status: 404, contentType: 'application/json', body: '{"code":"42P01","message":"relation \\"public.' + table + '\\" does not exist"}' });
    if (r.request().method() === 'POST') { insertions.push({ table, corps: r.request().postDataJSON() }); return r.fulfill({ status: 201, body: '' }); }
    if (table === 'academy_lecons') return r.fulfill({ json: [{ id: 'l1', programme_id: 'academy-mini-dsa-bv', code: 'BV-L01', titre: 'Leçon fictive 1', ordre: 1, duree_min: 20 }, { id: 'l2', programme_id: 'academy-mini-dsa-bv', code: 'BV-L02', titre: 'Leçon fictive 2', ordre: 2, duree_min: 20 }] });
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
    await T('academy-quiz-retenter-BV-L02').click();
    t('C nouvelle tentative : réponses remises à zéro, correction masquée', !(await T('academy-choix-BV-L02-1-A').isChecked()) && await T('academy-explication').count() === 0);
    await T('academy-choix-BV-L02-1-B').check(); await T('academy-choix-BV-L02-2-A').check(); await T('academy-quiz-soumettre-BV-L02').click();
    await p.waitForSelector('[data-test="academy-quiz-score"]', { timeout: 10000 }).catch(() => {});
    t('C 2e tentative : 2/2, historique de 2 tentatives conservé', /2\/2/.test(await T('academy-quiz-score').innerText()) && /2 tentative\(s\)/.test(await T('academy-lecon-BV-L02').innerText()));
    t('C bilan du questionnaire et seuil provisoire 21/27', /Seuil provisoire : 21\/27/.test(await T('academy-bilan-quiz').innerText()));
    await T('academy-seuil-quiz').selectOption('24');
    t('C seuil personnalisé (24/27) enregistré, retour à 21/27 proposé', JSON.parse(await p.evaluate(() => localStorage.getItem('bellaia_academy_seuils'))).quiz.score === 24 && await T('academy-seuils-defaut').count() === 1);
    t('C compétence acquise (sa leçon est validée)', /Acquise/.test(await T('academy-competence-bv-m01').innerText()));
    t('C livrables : indisponibles avant 0180, rien de simulé', await T('academy-livrables-indispo').count() === 1);
    t('C préférences : appareil seulement tant que 0180 n\'est pas appliquée', /cet appareil uniquement/.test(await T('academy-sync').innerText()));
  }
  t(`${tablesPresentes ? 'B' : 'A'} aucun débordement horizontal`, await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
  t(`${tablesPresentes ? 'B' : 'A'} aucune erreur JavaScript`, err.length === 0 || (console.log(err), false));
  await c.close();
}
(async () => { const b = await chromium.launch(); await scenario(b, false); await scenario(b, true); await b.close(); console.log(`\nt_academy (simulateur) : ${ok}/${n}`); process.exit(ok === n ? 0 : 1); })();
