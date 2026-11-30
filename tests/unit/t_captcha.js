// Anti-robot Turnstile : règles et transmission du jeton aux appels d'authentification. Usage : node tests/unit/t_captcha.js
const path = require('path'); const { charger } = require('./charger_ts');
const C = charger(path.join(__dirname, '../../src/lib/captcha.ts'));
const S = charger(path.join(__dirname, '../../src/lib/securiteCompte.ts'));
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; else console.log('ÉCHEC', nom); };
(async () => {
  t('sans clé de site : anti-robot inactif, aucun contrôle bloquant', !C.captchaActif() && C.controleCaptcha(false, null).ok);
  t('actif sans jeton : envoi bloqué avec message clair', C.controleCaptcha(true, null).ok === false && /anti-robot/.test(C.controleCaptcha(true, '').message));
  t('actif avec jeton : envoi autorisé', C.controleCaptcha(true, 'jeton').ok);
  t('corps GoTrue : jeton placé dans gotrue_meta_security.captcha_token', C.avecCaptcha({ email: 'a@b.fr' }, 'XXXX.DUMMY.TOKEN.XXXX').gotrue_meta_security.captcha_token === 'XXXX.DUMMY.TOKEN.XXXX');
  t('corps GoTrue sans jeton : inchangé', JSON.stringify(C.avecCaptcha({ email: 'a' }, null)) === '{"email":"a"}');
  t('refus CAPTCHA traduit', /anti-robot/.test(C.messageAuth('captcha verification process failed')) && /incorrect/.test(C.messageAuth('Invalid login credentials')));
  const appels = []; global.fetch = async (url, o) => { appels.push({ url, corps: JSON.parse(o.body || '{}') }); return { ok: false, status: 400, json: async () => ({}), text: async () => '' }; };
  await S.verifierMotDePasseActuel('a@b.fr', 'mdp', 'JETON-1');
  t('revérification du mot de passe : jeton transmis', appels[0].url.includes('grant_type=password') && appels[0].corps.gotrue_meta_security.captcha_token === 'JETON-1');
  await S.demanderReinitialisation('A@B.fr ', 'https://x/', 'JETON-2');
  t('réinitialisation : jeton transmis, adresse normalisée', appels[1].url.includes('/recover') && appels[1].corps.gotrue_meta_security.captcha_token === 'JETON-2' && appels[1].corps.email === 'a@b.fr');
  await S.demanderReinitialisation('a@b.fr', 'https://x/');
  t('sans jeton (anti-robot non configuré) : appel identique à aujourd\'hui', !('gotrue_meta_security' in appels[2].corps));
  console.log(`RÉSULTAT : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
})();
