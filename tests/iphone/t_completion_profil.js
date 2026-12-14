// Bellaïa Identity — complétion du profil à la connexion. SIMULATEUR Chromium iPhone 13 (pas un iPhone réel).
// Prérequis : MOCK_PROFIL_VIDE=1 node tests/iphone/mockapp.js (profil cliente au prénom et nom vides, comme 5 comptes réels).
const { chromium, devices } = require('playwright'); const path = require('path');
const BASE = process.env.BASE || 'http://localhost:3160'; const MOCK = 'http://localhost:54337';
const CAP = path.join(__dirname, '../../docs/identite/captures'); require('fs').mkdirSync(CAP, { recursive: true });
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; console.log(v ? '✅' : '❌', nom); };
const CL = '00000000-0000-0000-0000-0000000000a0', F = '00000000-0000-0000-0000-0000000000f0';
const jwt = sub => { const b = o => Buffer.from(JSON.stringify(o)).toString('base64url'); return `${b({ alg: 'HS256' })}.${b({ role: 'authenticated', sub, iss: MOCK + '/auth/v1', exp: Math.floor(Date.now() / 1000) + 7200 })}.x`; };
const ouvrir = async (b, user, sub) => {
  const c = await b.newContext({ ...devices['iPhone 13'] });
  await c.addInitScript(([u, tk]) => { localStorage.setItem('bellaia_user', JSON.stringify(u)); localStorage.setItem('bellaia_token', tk); localStorage.setItem('bellaia_expiry', String(Math.floor(Date.now() / 1000) + 7000)); localStorage.setItem('bellaia_brief_vu', new Date().toISOString().slice(0, 10)); }, [user, jwt(sub)]);
  const p = await c.newPage(); const err = []; p.on('pageerror', e => err.push(String(e))); await p.goto(BASE + '/'); return { c, p, err };
};
(async () => {
  const b = await chromium.launch();
  // 1. Cliente dont la base indique un prénom et un nom vides
  const { p, err } = await ouvrir(b, { id: CL, role: 'cliente', prenom: 'Cliente' }, CL);
  const T = s => p.locator(`[data-test="${s}"]`);
  await p.waitForSelector('[data-test="completion-profil"]', { timeout: 90000 }).catch(() => {});
  t('profil vide en base : écran « Complétez votre profil » affiché', await T('completion-profil').count() === 1);
  t('identifiant interne affiché (aucune identité inventée)', /#00000000/.test(await T('completion-profil').innerText()));
  t('aucune case commerciale ni question de genre', !/(publicit|newsletter|offres commerciales|genre|civilit)/i.test(await T('completion-profil').innerText()) && await p.locator('[data-test="completion-profil"] input[type="checkbox"]').count() === 0);
  t('aucun débordement horizontal', await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
  await p.screenshot({ path: path.join(CAP, 'completion_profil.png') });
  await T('cp-prenom').fill(''); await T('cp-enregistrer').click(); await p.waitForTimeout(300);
  t('prénom vide refusé, rien enregistré', /Prénom requis/.test(await T('cp-erreurs').innerText()));
  await T('cp-prenom').fill('  Lina '); await T('cp-nom').fill('Testeur'); await T('cp-tel').fill('06 94 12 34 56');
  await T('cp-enregistrer').click();
  await p.waitForSelector('[data-test="completion-profil"]', { state: 'detached', timeout: 15000 }).catch(() => {});
  t('après enregistrement : écran fermé, accès à l\'espace client', await T('completion-profil').count() === 0);
  const ecr = await (await fetch(MOCK + '/rest/v1/__ecritures')).json();
  const w = ecr.filter(e => e.table === 'profiles').pop() || {};
  t('PATCH de SON profil : prénom nettoyé, téléphone international, ni rôle ni âge vérifié', w.prenom === 'Lina' && w.nom === 'Testeur' && w.telephone === '+594694123456' && !('role' in w) && !('age_verifi' in w));
  t('identité gardée sur l\'appareil (même identifiant)', await p.evaluate(() => { const u = JSON.parse(localStorage.getItem('bellaia_user')); return u.id === '00000000-0000-0000-0000-0000000000a0' && u.prenom === 'Lina' && u.profil_incomplet === false; }));
  t('aucune erreur JavaScript (cliente)', err.length === 0); if (err.length) console.log(err.slice(0, 3));
  // 2. Fondatrice : la base ne transmet pas de nom vide → jamais bloquée
  const f = await ouvrir(b, { id: F, role: 'fondatrice', prenom: 'Renée-Lise' }, F);
  await f.p.waitForSelector('[data-test="coque-signature"]', { timeout: 90000 }).catch(() => {});
  t('fondatrice : accès direct, pas d\'écran de complétion', await f.p.locator('[data-test="completion-profil"]').count() === 0 && await f.p.locator('[data-test="coque-signature"]').count() === 1);
  console.log(`complétion du profil (simulateur iPhone 13) : ${ok}/${n}`); await b.close(); process.exit(ok === n ? 0 : 1);
})();
