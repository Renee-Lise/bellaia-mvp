// Bellaïa Play — lecteur isolé des jeux hébergés. Usage : node tests/unit/t_jeux_lecteur.js
const path = require('path'); const { charger } = require('./charger_ts');
const L = charger(path.join(__dirname, '../../src/modules/jeux/lecteur.ts'));
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; else console.log('ÉCHEC', nom); };
const html = '<!doctype html><html><head><meta charset=utf8><title>x</title></head><body>j</body></html>';
const d = L.preparerJeu(html, 'ticode_guyane', { niveau: '3' });
t('relais injecté juste après <head>', d.indexOf('<head><script>') > 0 && d.startsWith('<!doctype html>'));
t('sauvegarde rendue au jeu', d.includes('"niveau":"3"'));
t('JSON sûr : impossible de fermer la balise script', !L.preparerJeu(html, 'x', { a: '</script><script>alert(1)</script>' }).includes('</script><script>alert(1)'));
t('Odyssée : jeu en ligne (claude.ai seulement) masqué dans Bellaïa', L.preparerJeu(html, 'odyssee_guyanaise').includes('#b-ligne{display:none!important}') && !L.preparerJeu(html, 'ticode_guyane').includes('#b-ligne'));
t('sans <head> : après le doctype', L.preparerJeu('<!DOCTYPE html><p>x</p>', 'x').startsWith('<!DOCTYPE html><script>'));
t('message valide accepté', JSON.stringify(L.messageSauvegarde({ bellaiaJeu: 'a', cle: 'k', valeur: 'v' }, 'a')) === '{"cle":"k","valeur":"v"}');
t('message d\'un autre jeu refusé', L.messageSauvegarde({ bellaiaJeu: 'b', cle: 'k', valeur: 'v' }, 'a') === null);
t('message mal formé refusé', L.messageSauvegarde({ bellaiaJeu: 'a', cle: 'k', valeur: { x: 1 } }, 'a') === null && L.messageSauvegarde('texte', 'a') === null);
t('suppression d\'une clé', JSON.stringify(L.appliquerSauvegarde({ k: '1', j: '2' }, { cle: 'k', valeur: null })) === '{"j":"2"}');
t('sauvegarde trop grosse refusée', L.appliquerSauvegarde({}, { cle: 'k', valeur: 'x'.repeat(L.TAILLE_MAX_SAUVEGARDE + 10) }) === null);
// Exécution réelle du relais dans un contexte isolé (vm) : le jeu lit et écrit son stockage sans accès à Bellaïa
const vm = require('vm'); const envoyes = []; const ecouteurs = []; const ctx = { parent: { postMessage: m => envoyes.push(m) }, Object, JSON, String, addEventListener: (type, f) => ecouteurs.push(type) };
ctx.window = ctx; vm.createContext(ctx);
const script = L.relaisStockage('jeu1', { a: '1' }).replace(/^<script>|<\/script>$/g, '');
vm.runInContext(script, ctx);
vm.runInContext(L.redirigerStockage('localStorage.setItem("b", 2); var lu = window.localStorage.getItem("a"); var taille = localStorage.length;'), ctx);
t('stockage redirigé, original intact', L.redirigerStockage('x.localStorage; sessionStorage') === 'x.__bellaiaStockage; __bellaiaSession');
t('relais : liens internes gardés dans le jeu', ecouteurs.includes('click'));
t('relais : lecture, écriture, longueur, message vers Bellaïa', ctx.lu === '1' && ctx.taille === 2 && envoyes[0].cle === 'b' && envoyes[0].valeur === '2' && envoyes[0].bellaiaJeu === 'jeu1');
(async () => { t('empreinte SHA-256 identique à sha256sum', await L.empreinteTexte('abc') === 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'); console.log(`RÉSULTAT : ${ok}/${n}`); process.exit(ok === n ? 0 : 1); })();
