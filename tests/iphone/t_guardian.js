// Bellaïa Guardian — recette sur SIMULATEUR Chromium iPhone 13 (pas un iPhone réel).
// /api/guardian est simulé par page.route avec le rapport calculé par la vraie bibliothèque d'évaluation à partir de
// l'état RÉEL publié le 10/12 (etat/guardian.json, exécution 48622913279), puis : jeton absent, réseau coupé (dernier état connu).
const { chromium, devices } = require('playwright'); const path = require('path');
const { charger } = require('../unit/charger_ts');
const G = charger(path.join(__dirname, '../../src/lib/guardian/evaluation.ts'));
const BASE = process.env.BASE || 'http://localhost:3160'; const MOCK = 'http://localhost:54337';
const CAP = path.join(__dirname, '../../docs/guardian/captures');
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; console.log(v ? '✅' : '❌', nom); };
const F = '00000000-0000-0000-0000-0000000000f0';
const jwt = sub => { const b = o => Buffer.from(JSON.stringify(o)).toString('base64url'); return `${b({ alg: 'HS256' })}.${b({ role: 'authenticated', sub, iss: MOCK + '/auth/v1', exp: Math.floor(Date.now() / 1000) + 7200 })}.x`; };
const etatReel = { version: 1, date: '2026-12-10T19:05:29Z', declenchement: 'manuel', mode: 'complete', archive: 'sauvegarde-2026-12-10-1904-complete', sauvegarde: 'success', verification: 'success',
  verdict: 'COMPLET : sauvegarde intègre, restaurée et identique à la production', reussite: true, acces: null, tables: '223 sur 223', auth: '26 sur 26', erreurs_attendues: 9, erreurs_inattendues: 0, ecarts: 0,
  execution: 'https://github.com/Renee-Lise/bellaia-sauvegardes/actions/runs/48622913279',
  derniere_reussite: { date: '2026-12-10T19:05:29Z', archive: 'sauvegarde-2026-12-10-1904-complete', execution: 'https://github.com/Renee-Lise/bellaia-sauvegardes/actions/runs/48622913279' },
  derniere_complete: { date: '2026-12-10T19:05:29Z', archive: 'sauvegarde-2026-12-10-1904-complete', execution: 'https://github.com/Renee-Lise/bellaia-sauvegardes/actions/runs/48622913279' } };
const execs = [{ evenement: 'workflow_dispatch', date: '2026-12-10T19:00:13Z', conclusion: 'success' }, { evenement: 'schedule', date: '2026-12-10T16:52:11Z', conclusion: 'success' }];
const rapport = g => G.evaluer({ maintenant: '2026-12-10T21:00:00Z', github: g, supabase: { etat: 'ok', latenceMs: 92 }, version: { version: '3.2', date: '10/12/2026', commit: 'aa16854', environnement: 'production' }, vercel: { etat: 'non_configure' } });
(async () => {
  const b = await chromium.launch(); const c = await b.newContext({ ...devices['iPhone 13'] });
  await c.addInitScript(([u, tk]) => { localStorage.setItem('bellaia_user', JSON.stringify(u)); localStorage.setItem('bellaia_token', tk); localStorage.setItem('bellaia_brief_vu', new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10)); localStorage.setItem('bellaia_expiry', String(Math.floor(Date.now() / 1000) + 7000)); }, [{ id: F, role: 'fondatrice', prenom: 'Renée-Lise' }, jwt(F)]);
  let mode = 'ok';
  await c.route('**/api/guardian', r => mode === 'reseau' ? r.abort() : r.fulfill({ status: 200, contentType: 'application/json',
    body: JSON.stringify({ rapport: mode === 'ok' ? rapport({ etat: 'ok', guardian: etatReel, executions: execs, alertesOuvertes: 0 }) : rapport({ etat: 'jeton_absent' }) }) }));
  const p = await c.newPage(); const err = []; p.on('pageerror', e => err.push(String(e)));
  const T = s => p.locator(`[data-test="${s}"]`);
  await p.goto(BASE + '/'); await p.waitForSelector('[data-test="coque-signature"]', { timeout: 90000 });
  await T('sig-espace-auto').click(); await T('sig-lien-guardian').first().click();
  await p.waitForSelector('[data-test="guardian-synthese"]', { timeout: 20000 });
  const txt = await p.locator('body').innerText();
  t('écran ouvert depuis Accueil › Automatisations', true);
  t('dernière sauvegarde : 10/12/2026 à 20 h 05 (Paris), conforme', /10\/12\/2026 à 20 h 05/.test(await T('guardian-derniere_sauvegarde').innerText()) && await T('guardian-derniere_sauvegarde').locator('[data-test="guardian-statut-conforme"]').count() === 1);
  t('tables 223/223 et 26/26', /223\/223 tables métier, 26\/26/.test(await T('guardian-tables').innerText()));
  t('erreurs : 0 inattendue, 9 attendues', /Aucune erreur inattendue \(9 attendue/.test(await T('guardian-erreurs').innerText()));
  t('Vercel « Non vérifié » (aucun jeton)', await T('guardian-vercel').locator('[data-test="guardian-statut-non_verifie"]').count() === 1);
  t('liens de preuve présents', await p.locator('a', { hasText: 'Voir la preuve' }).count() >= 5);
  t('aucun secret affiché', !/BACKUP_PASSPHRASE=|ghp_|github_pat_|service_role|eyJ/.test(txt));
  t('aucune intervention requise', /Aucune : Bellaïa surveille/.test(await T('guardian-interventions').innerText()));
  const larg = await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1); t('pas de défilement horizontal (390 px)', larg);
  await p.screenshot({ path: path.join(CAP, 'guardian_conforme.png') }); await p.screenshot({ path: path.join(CAP, 'guardian_conforme_page.png'), fullPage: true });
  mode = 'jeton'; await T('guardian-actualiser').click(); await p.waitForTimeout(800);
  t('jeton absent : « Intervention requise » visible', await T('guardian-interventions').locator('[data-test="guardian-statut-intervention_requise"]').count() >= 1);
  t('jeton absent : sauvegarde « Contrôle impossible », jamais 0', await T('guardian-derniere_sauvegarde').locator('[data-test="guardian-statut-controle_impossible"]').count() === 1 && !/0 sauvegarde/.test(await p.locator('body').innerText()));
  await p.screenshot({ path: path.join(CAP, 'guardian_jeton_absent.png') });
  mode = 'ok'; await T('guardian-actualiser').click(); await p.waitForTimeout(800); mode = 'reseau'; await T('guardian-actualiser').click(); await p.waitForTimeout(800);
  t('réseau coupé : dernier état connu, daté', /Dernier état connu, du 10\/12\/2026 à 22 h 00/.test(await T('guardian-dernier-connu').innerText()) && await T('guardian-tables').count() === 1);
  await p.screenshot({ path: path.join(CAP, 'guardian_dernier_connu.png') });
  t('aucune erreur JavaScript', err.length === 0); if (err.length) console.log(err);
  await b.close(); console.log(`RÉSULTAT : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
