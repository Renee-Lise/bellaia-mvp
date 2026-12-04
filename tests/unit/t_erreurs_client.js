// Erreurs du navigateur : classement, décision, anonymisation (P0 iPhone « Script error. » au partage).
// Usage : node tests/unit/t_erreurs_client.js
const path = require('path'); const { charger } = require('./charger_ts');
const E = charger(path.join(__dirname, '../../src/lib/erreursClient.ts'));
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; else console.log('ÉCHEC', nom); };
const O = 'https://bellaia-11-azure.vercel.app';

// 1. L'anomalie exacte : « Script error. » sans fichier (menu Partager d'iOS)
t('« Script error. » sans fichier = erreur extérieure opaque', E.classer({ message: 'Script error.', filename: '', lineno: 0 }, O) === 'externe_opaque');
t('erreur opaque : ignorée (jamais d\'écran d\'erreur)', E.decision('externe_opaque') === 'ignorer');
t('« Script error » sans point aussi', E.classer({ message: 'Script error' }, O) === 'externe_opaque');
t('erreur vide sans fichier = opaque', E.classer({ message: '' }, O) === 'externe_opaque');

// 2. Scripts extérieurs
t('extension Safari = script extérieur', E.classer({ message: 'x is undefined', filename: 'safari-web-extension://abc/content.js', stack: 'at f' }, O) === 'externe_script');
t('script masqué par WebKit = extérieur', E.classer({ message: 'TypeError', filename: 'webkit-masked-url://hidden/', stack: 'a' }, O) === 'externe_script');
t('autre domaine = extérieur', E.classer({ message: 'boom', filename: 'https://exemple.com/a.js', stack: 'a' }, O) === 'externe_script');
t('script extérieur : ignoré', E.decision('externe_script') === 'ignorer');

// 3. Erreurs de Bellaïa
const app = E.classer({ message: "Cannot read properties of undefined (reading 'x')", filename: O + '/_next/static/chunks/app.js?v=1', lineno: 12, colno: 3, stack: "TypeError: ...\n    at f (" + O + "/_next/static/chunks/app.js:12:3)" }, O);
t('erreur du code de Bellaïa = application', app === 'application');
t('application : bandeau discret (pas d\'écran plein)', E.decision('application') === 'bandeau');
t('promesse rejetée avec pile = application', E.classer({ message: 'oups', stack: 'Error: oups\n at g (' + O + '/x.js:1:1)', rejet: true }, O) === 'application');

// 4. Version obsolète, réseau, bruit
t('module introuvable = version obsolète', E.classer({ message: 'Loading chunk 123 failed.', rejet: true }, O) === 'version_obsolete');
t('import dynamique iOS = version obsolète', E.classer({ message: 'Importing a module script failed.', rejet: true }, O) === 'version_obsolete');
t('version obsolète : mise à jour proposée', E.decision('version_obsolete') === 'mise_a_jour');
t('« Load failed » (Safari hors ligne) = réseau, ignoré', E.classer({ message: 'Load failed', rejet: true }, O) === 'reseau' && E.decision('reseau') === 'ignorer');
t('« Failed to fetch » = réseau', E.classer({ message: 'TypeError: Failed to fetch', rejet: true }, O) === 'reseau');
t('ResizeObserver = sans gravité', E.classer({ message: 'ResizeObserver loop completed with undelivered notifications.' }, O) === 'sans_gravite');
t('AbortError (partage annulé) = sans gravité', E.classer({ message: 'The user aborted a request.', nom: 'AbortError', rejet: true }, O) === 'sans_gravite');
t('partage refusé (NotAllowedError) = sans gravité', E.classer({ message: 'NotAllowedError: The request is not allowed by the user agent or the platform in the current context.', rejet: true }, O) === 'sans_gravite');

// 5. Anonymisation
const sale = 'Erreur pour marie.dupont@exemple.fr jeton eyJhbGciOi.eyJzdWIiOi.abc tel +594 694 12 34 56 id 123e4567-e89b-12d3-a456-426614174000 https://x.supabase.co/rest/v1/t?apikey=abc&select=* cle sb_secret_ABCdef123 password=hunter2';
const propre = E.anonymiser(sale);
t('courriel masqué', !propre.includes('@') && propre.includes('[courriel]'));
t('jeton masqué', !propre.includes('eyJ') && propre.includes('[jeton]'));
t('numéro masqué', !/694/.test(propre));
t('identifiant masqué', !propre.includes('123e4567'));
t('paramètres d\'adresse retirés', !propre.includes('apikey=abc') && !propre.includes('select='));
t('clé masquée', !propre.includes('sb_secret_ABC'));
t('mot de passe masqué', !propre.includes('hunter2'));
t('longueur bornée', E.anonymiser('x'.repeat(1000)).length === 240);
t('fichier de Bellaïa réduit au chemin, sans paramètres', E.fichierCourt(O + '/_next/static/chunks/app.js?token=abc', O) === '/_next/static/chunks/app.js');
t('fichier extérieur non détaillé', E.fichierCourt('https://exemple.com/x.js', O) === 'externe');
t('pile sans domaine', !E.premiereLigne('Error\n    at f (' + O + '/_next/a.js:1:2)', O).includes('vercel.app'));

// 6. Contexte « autour du partage » (visibilitychange / pagehide)
const now = Date.parse('2026-12-04T10:00:00Z');
t('page masquée = autour du partage', E.autourDuPartage({ visibilite: 'hidden' }, now));
t('moins de 5 s après un masquage = autour du partage', E.autourDuPartage({ visibilite: 'visible', dernierMasquageMs: now - 2000 }, now));
t('plus de 5 s après = non', !E.autourDuPartage({ visibilite: 'visible', dernierMasquageMs: now - 9000 }, now));
const inc = E.incident({ message: 'Script error.', filename: '', lineno: 0 }, O, { visibilite: 'hidden', installee: true, version: 'abc1234' }, new Date(now));
t('incident complet et anonyme', inc.categorie === 'externe_opaque' && inc.decision === 'ignorer' && inc.autourDuPartage && inc.installee && inc.fichier === '?' && inc.ligne === null);
t('doublon en moins de 10 s détecté', E.estDoublon([inc], { ...inc, quand: new Date(now + 3000).toISOString() }));
t('pas de doublon après 10 s', !E.estDoublon([inc], { ...inc, quand: new Date(now + 15000).toISOString() }));

console.log(`RÉSULTAT : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
