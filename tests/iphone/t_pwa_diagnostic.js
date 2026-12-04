// PWA : identité de la préversion, connexion refusée, session d'une autre base, « Diagnostic de Bellaïa », cache.
// SIMULATEUR Chromium iPhone 13 (PAS un iPhone réel). Le Safari d'iOS n'est pas émulé : le mode « écran d'accueil »
// est simulé par navigator.standalone = true.
// Usage (préversion reliée à la base de TEST isolée, jamais la production) :
//   VERCEL_ENV=preview NEXT_PUBLIC_SUPABASE_URL=<base de test> NEXT_PUBLIC_SUPABASE_ANON_KEY=<clé publique de test> next dev -p 3160
//   node tests/iphone/t_pwa_diagnostic.js [dossier_captures]
// La connexion refusée est un VRAI appel à la base de test, avec un compte inexistant (@bellaia-test.invalid).
const { chromium, devices } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:3160';
const DOSSIER = process.argv[2] || null;
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; else console.log('ÉCHEC', nom); console.log(v ? '✅' : '❌', nom); };
const URL_PROD_SB = 'https://juewoennvtumkgbrbhme.supabase.co';
const jeton = (iss) => ['eyJhbGciOiJIUzI1NiJ9', Buffer.from(JSON.stringify({ iss, sub: '00000000-0000-0000-0000-0000000000aa', exp: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'), 'x'].join('.');
const capture = async (p, nom) => { if (DOSSIER) await p.screenshot({ path: `${DOSSIER}/${nom}.png`, fullPage: false }); };

(async () => {
  const b = await chromium.launch();

  // ── 1. Identité de la préversion (manifeste, titre, icône)
  { const p = await (await b.newContext({ ...devices['iPhone 13'] })).newPage();
    await p.goto(BASE + '/', { waitUntil: 'domcontentloaded' });
    const man = await p.getAttribute('link[rel="manifest"]', 'href');
    t('préversion : manifeste de test', man === '/manifest-test.json');
    const titre = await p.getAttribute('meta[name="apple-mobile-web-app-title"]', 'content');
    t('préversion : nom d\'écran d\'accueil « Bellaïa TEST »', titre === 'Bellaïa TEST');
    const ico = await p.getAttribute('link[rel="apple-touch-icon"]', 'href');
    t('préversion : icône marquée TEST', ico === '/test/apple-touch-icon.png');
    const m = await (await p.request.get(BASE + man)).json();
    t('manifeste de test servi, id distinct', m.id === '/?app=test' && m.short_name === 'Bellaïa TEST');
    t('icône de test servie', (await p.request.get(BASE + '/test/icon-192.png')).status() === 200);
    await p.context().close(); }

  // ── 2. Connexion refusée sur la base de test (vrai appel) + avertissement + diagnostic avant connexion
  { const ctx = await b.newContext({ ...devices['iPhone 13'] });
    await ctx.addInitScript(() => { Object.defineProperty(navigator, 'standalone', { get: () => true }); });
    const p = await ctx.newPage();
    await p.goto(BASE + '/'); if (!(await p.$('input[type="email"]'))) { const l = await p.$('text=/Se connecter|Connexion|Mon compte/i'); if (l) await l.click(); }
    await p.waitForSelector('input[type="email"]', { timeout: 120000 });
    t('écran de connexion : avertissement « version de test » avec l\'adresse officielle', (await p.getByTestId('connexion-avertissement-test').innerText()).includes('bellaia-11-azure.vercel.app'));
    await p.fill('input[type="email"]', 'inexistant.pwa@bellaia-test.invalid'); await p.fill('input[type="password"]', 'Mauvais-Mot-2026!');
    const rep = p.waitForResponse(r => r.url().includes('/api/auth/login'), { timeout: 60000 });
    await p.click('[data-test="auth-valider"]'); const r = await rep; const corps = await r.json().catch(() => ({}));
    t('base de test : identifiants refusés (401)', r.status() === 401);
    t('message d\'origine conservé', /mot de passe incorrect/i.test(corps.error || ''));
    t('message : version de TEST et adresse officielle', /version de TEST/.test(corps.error || '') && (corps.error || '').includes('https://bellaia-11-azure.vercel.app'));
    await p.waitForTimeout(800);
    t('message affiché à l\'écran', (await p.locator('text=/version de TEST/').count()) > 0);
    await capture(p, '1_connexion_refusee_test');
    await p.getByTestId('connexion-diagnostic').click();
    await p.waitForSelector('[data-testid="diagnostic-bellaia"]', { timeout: 15000 });
    t('diagnostic ouvert AVANT connexion', true);
    t('diagnostic : environnement Test', /^Test/.test(await p.getByTestId('diag-env').innerText()));
    t('diagnostic : base de test isolée', /test isolée/.test(await p.getByTestId('diag-base').innerText()));
    t('diagnostic : version installée affichée', (await p.getByTestId('diag-version').innerText()).includes('51410bc'));
    t('diagnostic : dernière mise à jour datée', !/inconnue/.test(await p.getByTestId('diag-maj').innerText()));
    t('diagnostic : application installée détectée', /installée/.test(await p.getByTestId('diag-mode').innerText()));
    t('diagnostic : consignes de réinstallation depuis l\'adresse officielle', /écran d'accueil/.test(await p.getByTestId('diag-avertissement-test').innerText()));
    t('diagnostic : réseau en ligne', (await p.getByTestId('diag-reseau').innerText()) === 'En ligne');
    t('diagnostic : non connectée', /Non connectée/.test(await p.getByTestId('diag-session').innerText()));
    await p.waitForFunction(() => !/Vérification/.test(document.querySelector('[data-testid="diag-etat-version"]')?.textContent || ''), null, { timeout: 20000 });
    t('rechercher une mise à jour : version identique = à jour', /dernière version/.test(await p.getByTestId('diag-etat-version').innerText()));
    await capture(p, '2_diagnostic_avant_connexion');
    // Hors ligne : jamais « à jour » par défaut
    await ctx.setOffline(true); await p.getByTestId('diag-verifier').click(); await p.waitForTimeout(1500);
    t('hors ligne : état inconnu, jamais « à jour »', /Hors ligne/.test(await p.getByTestId('diag-etat-version').innerText()) && (await p.getByTestId('diag-reseau').innerText()) === 'Hors ligne');
    await ctx.setOffline(false);
    // Nouvelle version simulée : bouton d'installation de la mise à jour
    await p.route('**/api/version', rt => rt.fulfill({ json: { version: 'ffff999', date: new Date().toISOString() } }));
    await p.getByTestId('diag-verifier').click(); await p.waitForTimeout(1200);
    t('nouvelle version détectée', /Nouvelle version disponible \(ffff999\)/.test(await p.getByTestId('diag-etat-version').innerText()));
    t('bouton « Installer la mise à jour »', (await p.getByTestId('diag-actualiser').innerText()) === 'Installer la mise à jour');
    await p.unroute('**/api/version');
    await ctx.close(); }

  // ── 3. Session enregistrée pour une AUTRE base (production) : écartée au démarrage ; brouillons intacts
  { const ctx = await b.newContext({ ...devices['iPhone 13'] });
    await ctx.addInitScript(([tok]) => { if (!sessionStorage.getItem('init')) { sessionStorage.setItem('init', '1');
      localStorage.setItem('bellaia_token', tok); localStorage.setItem('bellaia_user', JSON.stringify({ id: 'x', role: 'cliente' }));
      localStorage.setItem('bellaia_expiry', String(Math.floor(Date.now() / 1000) + 3600)); localStorage.setItem('bellaia-voix:x:brouillon1', '{"texte":"brouillon"}'); } }, [jeton(URL_PROD_SB + '/auth/v1')]);
    const p = await ctx.newPage(); await p.goto(BASE + '/'); await p.waitForTimeout(4000);
    const etat = await p.evaluate(() => ({ tok: localStorage.getItem('bellaia_token'), user: localStorage.getItem('bellaia_user'), br: localStorage.getItem('bellaia-voix:x:brouillon1'), j: localStorage.getItem('bellaia-diagnostic') || '' }));
    t('session d\'une autre base écartée', !etat.tok && !etat.user);
    t('brouillon conservé', etat.br === '{"texte":"brouillon"}');
    t('incident journalisé sans jeton', etat.j.includes('session_autre_base_ecartee') && !/eyJ/.test(etat.j));
    t('écran de connexion proposé (pas d\'écran vide)', (await p.$('input[type="email"]')) !== null || (await p.locator('text=/Se connecter|Connexion/i').count()) > 0);
    await ctx.close(); }

  // ── 4. Session de CETTE base : conservée (pas de déconnexion intempestive)
  { const ctx = await b.newContext({ ...devices['iPhone 13'] });
    await ctx.addInitScript(([tok]) => { if (!sessionStorage.getItem('init')) { sessionStorage.setItem('init', '1'); localStorage.setItem('bellaia_token', tok); } }, [jeton('https://ypxqpecnrxxpqqmnngkz.supabase.co/auth/v1')]);
    const p = await ctx.newPage(); await p.goto(BASE + '/'); await p.waitForTimeout(3000);
    t('session de la base servie non écartée par la purge', (await p.evaluate(() => (localStorage.getItem('bellaia-diagnostic') || '').includes('session_autre_base_ecartee'))) === false);
    await ctx.close(); }

  // ── 5. Réinitialisation du cache : confirmation, brouillons et préférences protégés
  { const ctx = await b.newContext({ ...devices['iPhone 13'] });
    await ctx.addInitScript(() => { if (!sessionStorage.getItem('init')) { sessionStorage.setItem('init', '1');
      const s = { 'bellaia-voix:u:a': 'A', 'bellaia-voix:u:b': 'B', 'atelier_brouillon_1': 'C', 'bellaia-panier': '[1]', 'bsh_partie_active': 'p', 'bellaia_library': '{}',
        'bellaia_centre_cache': 'x', 'bellaia_core_actions_cache': 'x', 'bellaia_badge_actions': 'x', 'bellaia-voix-missions:u': 'x', 'sb-juewoennvtumkgbrbhme-auth-token': 'ancien' };
      Object.entries(s).forEach(([k, v]) => localStorage.setItem(k, v)); } });
    const p = await ctx.newPage(); await p.goto(BASE + '/');
    await p.evaluate(() => caches.open('ancien-cache-v1').then(c => c.put('/x', new Response('x'))));
    await p.waitForSelector('[data-testid="connexion-diagnostic"]', { timeout: 120000 });
    await p.getByTestId('connexion-diagnostic').click(); await p.waitForSelector('[data-testid="diagnostic-bellaia"]');
    await p.getByTestId('diag-reinitialiser').click();
    const conf = await p.getByTestId('diag-confirmation').innerText();
    t('confirmation demandée avant toute suppression', /Réinitialiser le cache \?/.test(conf) && (await p.evaluate(() => localStorage.getItem('bellaia_centre_cache'))) === 'x');
    t('confirmation : brouillons conservés annoncés (3)', /brouillons \(3\)/.test(conf));
    t('confirmation : ancienne session d\'une autre base annoncée', /1 ancienne\(s\) session\(s\)/.test(conf));
    await capture(p, '3_confirmation_reinitialisation');
    const nav = p.waitForEvent('framenavigated', { timeout: 15000 }).catch(() => null);
    await p.getByTestId('diag-confirmer').click();
    t('message de réinitialisation affiché', /Cache réinitialisé/.test(await p.getByTestId('diag-message').innerText()));
    await nav; await p.waitForTimeout(2500);
    const s = await p.evaluate(async () => ({ k: Object.fromEntries(Object.keys(localStorage).map(k => [k, localStorage.getItem(k)])), c: await caches.keys() }));
    t('brouillons conservés', s.k['bellaia-voix:u:a'] === 'A' && s.k['bellaia-voix:u:b'] === 'B' && s.k['atelier_brouillon_1'] === 'C');
    t('panier, partie en cours, préférences conservés', s.k['bellaia-panier'] === '[1]' && s.k['bsh_partie_active'] === 'p' && s.k['bellaia_library'] === '{}');
    t('caches supprimés', !('bellaia_centre_cache' in s.k) && !('bellaia_core_actions_cache' in s.k) && !('bellaia_badge_actions' in s.k) && !('bellaia-voix-missions:u' in s.k));
    t('ancienne session Supabase (autre base) supprimée', !('sb-juewoennvtumkgbrbhme-auth-token' in s.k));
    t('caches du navigateur vidés', !s.c.includes('ancien-cache-v1'));
    t('application rechargée', (await p.$('input[type="email"]')) !== null || (await p.locator('text=/Se connecter|Connexion/i').count()) > 0);
    await ctx.close(); }

  await b.close(); console.log(`RÉSULTAT : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
