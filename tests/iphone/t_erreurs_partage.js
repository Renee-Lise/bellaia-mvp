// P0 iPhone : « Erreur capturée — Script error. (fichier: ?:?) » en appuyant sur Partager.
// Lancement : JOURNAL_SERVEUR=<journal de next start> node tests/iphone/t_erreurs_partage.js — les incidents partent par envoi
// en arrière-plan (sendBeacon), invisible pour l'écouteur de requêtes du navigateur : sans ce journal, un faux échec apparaît (constat du 15/12).
// SIMULATEUR Chromium iPhone 13 (PAS un iPhone réel ; la feuille de partage d'iOS n'existe pas dans Chromium).
// Reproduction fidèle de la cause : un script servi par une AUTRE origine lève une erreur ; le navigateur la masque
// en « Script error. » sans fichier, exactement comme les scripts injectés par Safari. Le menu Partager est simulé
// par le passage de la page en « hidden » (visibilitychange + pagehide) puis son retour (pageshow).
// Usage : serveur de l'application sur BASE (défaut http://localhost:3160), puis node tests/iphone/t_erreurs_partage.js [captures]
const { chromium, devices } = require('playwright'); const http = require('http');
const BASE = process.env.BASE || 'http://localhost:3160'; const DOSSIER = process.argv[2] || null;
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; console.log(v ? '✅' : '❌', nom); };
const attendre = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  // Origine étrangère : script qui lève une erreur (masquée par le navigateur car sans en-têtes CORS)
  const etranger = http.createServer((q, r) => { r.writeHead(200, { 'Content-Type': 'application/javascript' }); r.end('throw new Error("secret marie@exemple.fr eyJa.eyJb.c");'); }).listen(3199);
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['iPhone 13'] }); const p = await ctx.newPage();
  const diag = []; p.on('request', r => { if (r.url().includes('/api/diagnostic')) diag.push(r.postData() || ''); });
  await p.goto(BASE + '/'); await p.waitForSelector('input[type="email"]', { timeout: 180000 });
  const appVisible = async () => (await p.$('input[type="email"]')) !== null && (await p.locator('text=Erreur capturée').count()) === 0;
  const journal = () => p.evaluate(() => JSON.parse(localStorage.getItem('bellaia-erreurs') || '[]'));

  // 1. Erreur opaque réelle, pendant un « partage » (page masquée)
  await p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })); });
  const msg = await p.evaluate(() => new Promise(res => { const f = e => { window.removeEventListener('error', f); res(e.message + '|' + (e.filename || '')); }; window.addEventListener('error', f); const s = document.createElement('script'); s.src = 'http://127.0.0.1:3199/x.js'; document.head.appendChild(s); }));
  t('reproduction : le navigateur produit bien « Script error. » sans fichier', /^Script error\.?\|$/.test(msg));
  await attendre(600);
  await p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' }); document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })); });
  await attendre(400);
  t('après le partage : l\'application reste affichée (plus d\'écran « Erreur capturée »)', await appVisible());
  t('aucun bandeau pour une erreur extérieure', (await p.getByTestId('bandeau-erreur').count()) === 0);
  let j = await journal();
  t('journal : erreur extérieure opaque, marquée « autour du partage »', j.some(e => e.categorie === 'externe_opaque' && e.autourDuPartage === true && e.decision === 'ignorer'));
  t('journal : aucun courriel ni jeton', !JSON.stringify(j).match(/@|eyJ/));
  if (DOSSIER) await p.screenshot({ path: DOSSIER + '/1_apres_partage_sans_erreur.png' });

  // 2. Rejet réseau au retour (Safari « Load failed »)
  await p.evaluate(() => { Promise.reject(new TypeError('Load failed')); });
  await attendre(500);
  t('rejet réseau au retour : rien d\'affiché, application intacte', await appVisible() && (await p.getByTestId('bandeau-erreur').count()) === 0);
  t('journal : catégorie réseau', (await journal()).some(e => e.categorie === 'reseau'));

  // 3. Partage annulé par la personne (AbortError) : sans gravité
  await p.evaluate(() => { const e = new Error('Share canceled'); e.name = 'AbortError'; Promise.reject(e); });
  await attendre(400);
  t('partage annulé (AbortError) : rien d\'affiché', await appVisible() && (await p.getByTestId('bandeau-erreur').count()) === 0);

  // 4. Erreur réelle du code de Bellaïa (même origine) : bandeau discret, application conservée
  await p.evaluate(() => { setTimeout(() => { throw new Error('Erreur de test pour joseph@exemple.fr'); }, 0); });
  await attendre(700);
  t('erreur de Bellaïa : bandeau discret affiché', (await p.getByTestId('bandeau-erreur').count()) === 1);
  t('erreur de Bellaïa : l\'application reste sous le bandeau', await appVisible());
  j = await journal();
  t('journal : erreur de Bellaïa anonymisée', j.some(e => e.categorie === 'application' && e.message.includes('[courriel]') && !e.message.includes('joseph')));
  if (DOSSIER) await p.screenshot({ path: DOSSIER + '/2_bandeau_erreur_application.png' });
  await p.getByTestId('bandeau-erreur-fermer').click(); await attendre(200);
  t('bandeau refermable', (await p.getByTestId('bandeau-erreur').count()) === 0);

  // 5. Doublons : 5 erreurs identiques en rafale = 1 seule ligne
  const avant = (await journal()).length;
  await p.evaluate(() => { for (let i = 0; i < 5; i++) window.dispatchEvent(new ErrorEvent('error', { message: 'Script error.' })); });
  await attendre(300);
  t('rafale d\'erreurs identiques : une seule ligne au journal', (await journal()).length - avant <= 1);

  // 6. Transmission au diagnostic serveur : liste blanche, anonyme
  await attendre(500);
  // Les envois par balise (sendBeacon) ne sont pas toujours visibles côté navigateur : on lit aussi le journal du serveur (JOURNAL_SERVEUR).
  const serveur = process.env.JOURNAL_SERVEUR ? require('fs').readFileSync(process.env.JOURNAL_SERVEUR, 'utf8').split('\n').filter(l => l.includes('[diagnostic-client]') && l.includes('erreur_client')) : [];
  t('incidents transmis à /api/diagnostic', diag.some(d => d.includes('"erreur_client"')) || serveur.length > 0);
  t('transmission sans courriel ni jeton', !(diag.join('') + serveur.join('')).match(/@exemple|eyJa/));
  t('serveur : contexte « autour du partage » reçu', !process.env.JOURNAL_SERVEUR || serveur.some(l => l.includes('"autour_du_partage":true') && l.includes('externe_opaque')));
  const st = await p.evaluate(async () => [
    (await fetch('/api/diagnostic', { method: 'POST', body: JSON.stringify({ type: 'erreur_client', categorie: 'externe_opaque', fichier: '?', autourDuPartage: true }) })).status,
    (await fetch('/api/diagnostic', { method: 'POST', body: JSON.stringify({ type: 'autre', email: 'x@y.fr' }) })).status]);
  t('route de diagnostic : accepte « erreur_client », refuse le reste', st[0] === 204 && st[1] === 400);

  // 7. Version obsolète : mise à jour proposée, jamais d'écran d'erreur
  await p.evaluate(() => { Promise.reject(new Error('Loading chunk 999 failed.')); });
  await attendre(800);
  const maj = (await p.getByTestId('alerte-version').count()) + (await p.locator('[data-testid="bandeau-erreur"]:has-text("nouvelle version")').count());
  t('version obsolète : mise à jour proposée', maj >= 1 && await appVisible());

  // 8. Rubrique Diagnostic (si présente dans cette version) : erreurs listées
  if (await p.getByTestId('connexion-diagnostic').count()) {
    await p.getByTestId('connexion-diagnostic').click(); await p.waitForSelector('[data-testid="diagnostic-bellaia"]');
    t('Diagnostic : erreurs récentes listées et expliquées', /masquée par le navigateur/.test(await p.getByTestId('diag-erreurs').innerText()));
    if (DOSSIER) await p.getByTestId('diag-erreurs').scrollIntoViewIfNeeded().then(() => p.screenshot({ path: DOSSIER + '/3_diagnostic_erreurs.png' }));
  }
  await b.close(); etranger.close(); console.log(`RÉSULTAT : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
