// Environnement affiché et bandeau des préversions. Usage : node tests/unit/t_environnement.js
const path = require('path'); const { charger } = require('./charger_ts');
const E = charger(path.join(__dirname, '../../src/lib/environnement.ts'));
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; else console.log('ÉCHEC', nom); };
t('production reconnue', E.environnementDe('production') === 'production');
t('préversion reconnue', E.environnementDe('preview') === 'preversion');
t('absent = développement (jamais supposé production)', E.environnementDe(undefined) === 'developpement' && E.environnementDe('') === 'developpement');
t('aucun bandeau en production', E.texteBandeau('production', true, 'abc1234', 'main') === null);
const b = E.texteBandeau('preversion', true, '6f87ef2', 'claude/session-sdcuy0');
t('préversion sur base réelle : avertissement explicite avec commit et branche', /PRODUCTION/.test(b) && /6f87ef2/.test(b) && /claude\/session-sdcuy0/.test(b));
t('base isolée annoncée comme telle', /isolée/.test(E.texteBandeau('developpement', false, 'locale', '')));
t('libellé production sans branche', E.libelleEnvironnement('production', '0b3c20a', 'main') === 'Production · commit 0b3c20a');
console.log(`RÉSULTAT : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
