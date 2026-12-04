// Application installée (PWA) : base servie, message de connexion, sessions d'une autre base, cache, manifestes.
// Usage : node tests/unit/t_pwa.js
const path = require('path'); const fs = require('fs'); const { charger } = require('./charger_ts');
const P = charger(path.join(__dirname, '../../src/lib/pwa.ts'));
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; else console.log('ÉCHEC', nom); };

const URL_PROD = 'https://juewoennvtumkgbrbhme.supabase.co', URL_TEST = 'https://ypxqpecnrxxpqqmnngkz.supabase.co';
const jeton = (iss) => ['x', Buffer.from(JSON.stringify({ iss, sub: 'u' })).toString('base64url'), 'sig'].join('.');

// 1. Base servie
t('base production reconnue', P.baseDe(URL_PROD) === 'production');
t('base de test reconnue', P.baseDe(URL_TEST) === 'test');
t('base locale reconnue', P.baseDe('http://localhost:54337') === 'locale');
t('base absente = inconnue (jamais supposée production)', P.baseDe('') === 'inconnue' && P.baseDe(undefined) === 'inconnue');
t('autre projet = inconnue', P.baseDe('https://abcdefghijklmnopqrst.supabase.co') === 'inconnue');
t('libellé de la base de test explicite', /comptes fictifs/.test(P.libelleBase('test')));
t('environnement production', /officielle/.test(P.libelleEnv('production', 'production')));
t('environnement test', /^Test/.test(P.libelleEnv('preversion', 'test')));

// 2. Message de connexion refusée
const M = 'Adresse e-mail ou mot de passe incorrect.';
t('production : message inchangé', P.messageConnexionRefusee(M, 'production', 'production') === M);
const mt = P.messageConnexionRefusee(M, 'preversion', 'test', 'https://bellaia-11-azure.vercel.app');
t('test : message d\'origine conservé', mt.startsWith(M));
t('test : version de TEST annoncée', /version de TEST/.test(mt) && /comptes fictifs/.test(mt));
t('test : adresse officielle donnée', mt.includes('https://bellaia-11-azure.vercel.app'));
t('test : message brut GoTrue aussi reconnu', /officielle/.test(P.messageConnexionRefusee('Invalid login credentials', 'preversion', 'test')));
t('autre erreur hors production : inchangée', P.messageConnexionRefusee('Trop de tentatives.', 'preversion', 'test') === 'Trop de tentatives.');
t('développement local : préversion annoncée', /préversion/.test(P.messageConnexionRefusee(M, 'developpement', 'locale')));

// 3. Session d'une autre base
t('jeton de la base servie : conservé', P.jetonDeCetteBase(jeton(URL_PROD + '/auth/v1'), URL_PROD) === true);
t('jeton de test servi en production : écarté', P.jetonDeCetteBase(jeton(URL_TEST + '/auth/v1'), URL_PROD) === false);
t('jeton de production servi en test : écarté', P.jetonDeCetteBase(jeton(URL_PROD + '/auth/v1'), URL_TEST) === false);
t('jeton local servi en local : conservé', P.jetonDeCetteBase(jeton('http://localhost:54337/auth/v1'), 'http://localhost:54337') === true);
t('jeton illisible : on ne touche à rien', P.jetonDeCetteBase('pas-un-jeton', URL_PROD) === null && P.jetonDeCetteBase(null, URL_PROD) === null);
t('jeton sans émetteur : on ne touche à rien', P.jetonDeCetteBase(['x', Buffer.from('{"sub":"u"}').toString('base64url'), 's'].join('.'), URL_PROD) === null);
t('clés de session listées', P.CLES_SESSION.join() === 'bellaia_token,bellaia_user,bellaia_expiry,bellaia_refresh');

// 4. Réinitialisation du cache : brouillons et session protégés
const cles = [
  'bellaia_token', 'bellaia_user', 'bellaia_expiry', 'bellaia_refresh',
  'bellaia-voix:u1:abc', 'bellaia-voix:u1:def', 'editeur_brouillon_42', 'draft-carte',
  'bellaia-voix-missions:u1', 'bellaia_centre_cache', 'bellaia_core_actions_cache', 'bellaia_library_cache', 'bellaia_badge_actions', 'bellaia_actions_liste',
  'bellaia-panier', 'bsh_partie_active', 'bsh_duo_partie_active', 'bsh-monde', 'bsh-club-local', 'bsh_salon_session', 'ss_lecture_x_audio',
  'bellaia_mdp_echecs', 'bsh_age_verified', 'bellaia-diagnostic', 'bellaia_library', 'bellaia-nav', 'cle_inconnue',
  'sb-ypxqpecnrxxpqqmnngkz-auth-token', 'sb-juewoennvtumkgbrbhme-auth-token', 'brouillon_cache',
];
const plan = P.planReinitialisation(cles, URL_PROD);
const garde = (k) => plan.conserver.includes(k), efface = (k) => plan.supprimer.includes(k);
t('session conservée', P.CLES_SESSION.every(garde));
t('brouillons vocaux conservés', garde('bellaia-voix:u1:abc') && garde('bellaia-voix:u1:def'));
t('tout brouillon conservé, même nommé « cache »', garde('editeur_brouillon_42') && garde('draft-carte') && garde('brouillon_cache'));
t('panier, parties, lectures conservés', ['bellaia-panier', 'bsh_partie_active', 'bsh_duo_partie_active', 'bsh-monde', 'bsh-club-local', 'bsh_salon_session', 'ss_lecture_x_audio'].every(garde));
t('sécurité, âge, journal, préférences conservés', ['bellaia_mdp_echecs', 'bsh_age_verified', 'bellaia-diagnostic', 'bellaia_library', 'bellaia-nav'].every(garde));
t('clé inconnue conservée (prudence)', garde('cle_inconnue'));
t('caches reconnus supprimés', ['bellaia-voix-missions:u1', 'bellaia_centre_cache', 'bellaia_core_actions_cache', 'bellaia_library_cache', 'bellaia_badge_actions', 'bellaia_actions_liste'].every(efface));
t('ancienne session Supabase d\'une autre base supprimée', efface('sb-ypxqpecnrxxpqqmnngkz-auth-token') && plan.sessionsAutreBase.length === 1);
t('session Supabase de la base servie conservée', garde('sb-juewoennvtumkgbrbhme-auth-token'));
t('partition complète sans doublon', plan.conserver.length + plan.supprimer.length === cles.length && !plan.conserver.some(efface));
t('nombre de brouillons annoncé', P.nbBrouillons(cles) === 5);
t('base inconnue : aucune session sb- supprimée', P.planReinitialisation(['sb-ypxqpecnrxxpqqmnngkz-auth-token'], '').supprimer.length === 0);

// 5. Mises à jour et mode d'ouverture
t('même version : à jour', P.etatVersion('abc1234', 'abc1234') === 'a_jour');
t('autre version : mise à jour disponible', P.etatVersion('abc1234', 'def5678') === 'mise_a_jour_disponible');
t('serveur injoignable : inconnu (jamais « à jour »)', P.etatVersion('abc1234', null) === 'inconnu');
t('version locale : inconnu', P.etatVersion('locale', 'abc1234') === 'inconnu');
t('iPhone écran d\'accueil', P.modeAffichage({ standalone: true }) === 'application_installee');
t('Android installée', P.modeAffichage({ displayModeStandalone: true }) === 'application_installee');
t('navigateur', P.modeAffichage({}) === 'navigateur');
t('adresse officielle par défaut', P.URL_PRODUCTION === 'https://bellaia-11-azure.vercel.app');

// 6. Manifestes : production inchangée pour les installations existantes, test distinct
const racine = path.join(__dirname, '../../public');
const prod = JSON.parse(fs.readFileSync(path.join(racine, 'manifest.json'), 'utf8'));
const test = JSON.parse(fs.readFileSync(path.join(racine, 'manifest-test.json'), 'utf8'));
t('production : id historique conservé', prod.id === '/' && prod.start_url === '/' && prod.scope === '/');
t('production : nom inchangé', prod.short_name === 'Bellaïa');
t('test : identité distincte', test.id !== prod.id && test.short_name === 'Bellaïa TEST' && /TEST/.test(test.name));
t('test : départ dans la portée', test.start_url.startsWith(test.scope));
t('test : icônes marquées existantes', test.icons.every(i => i.src.startsWith('/test/') && fs.existsSync(path.join(racine, i.src))));
t('icône iPhone de test présente', fs.existsSync(path.join(racine, 'test/apple-touch-icon.png')));
const sw = fs.readFileSync(path.join(racine, 'sw.js'), 'utf8');
t('service worker : aucune interception de requête (mise à jour sans réinstallation)', !/addEventListener\(\s*["']fetch["']/.test(sw));
t('service worker : activation immédiate', /skipWaiting\(\)/.test(sw) && /clients\.claim\(\)/.test(sw));
t('service worker : notifications conservées', /addEventListener\("push"/.test(sw) && /notificationclick/.test(sw));
const layout = fs.readFileSync(path.join(__dirname, '../../src/app/layout.tsx'), 'utf8');
t('layout : manifeste selon l\'environnement', /PROD \? "\/manifest\.json" : "\/manifest-test\.json"/.test(layout));

console.log(`RÉSULTAT : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
