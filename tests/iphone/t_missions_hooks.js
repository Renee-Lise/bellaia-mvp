// Page Missions : non-régression de l'erreur React #300 (ordre des Hooks) — SIMULATEUR Chromium iPhone 13 (pas un iPhone réel).
// Parcours fondatrice et assistante : ouverture / fermeture d'une mission, onglets, chargement lent, permission refusée,
// coupure réseau. Une erreur est comptée si elle remonte (pageerror) OU si l'écran d'erreur de l'application s'affiche.
// Usage : node tests/iphone/mockapp.js & ; next start -p 3160 ; node tests/iphone/t_missions_hooks.js
const { chromium, devices } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:3160'; const MOCK = 'http://localhost:54337';
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; console.log(v ? '✅' : '❌', nom); };
const jwt = sub => { const b = o => Buffer.from(JSON.stringify(o)).toString('base64url'); return `${b({ alg: 'HS256' })}.${b({ role: 'authenticated', sub, iss: MOCK + '/auth/v1', exp: Math.floor(Date.now() / 1000) + 7200 })}.x`; };
const F = '00000000-0000-0000-0000-0000000000f0', A = '00000000-0000-0000-0000-0000000000e0';
const sem = j => new Date(Date.now() + j * 864e5).toISOString().slice(0, 10);
const MISSIONS = [['m1', 'Mission de démonstration A', 'a_faire'], ['m2', 'Mission de démonstration B', 'en_cours'], ['m3', 'Mission de démonstration C', 'a_valider']]
  .map(([id, titre, statut], i) => ({ id, titre, statut, type: 'autre', pole: 'STUDIO', univers: 'STUDIO', priorite: 2, date_prevue: sem(i), assigne_a: A, livrables: [], pieces_jointes: [], created_at: new Date().toISOString() }));
const attendre = ms => new Promise(r => setTimeout(r, ms));
async function session(b, role, uid, opts = {}) {
  const c = await b.newContext({ ...devices['iPhone 13'] });
  await c.addInitScript(([u, tk]) => { localStorage.setItem('bellaia_user', JSON.stringify(u)); localStorage.setItem('bellaia_token', tk); localStorage.setItem('bellaia_brief_vu', new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10)); localStorage.setItem('bellaia_expiry', String(Math.floor(Date.now() / 1000) + 7000)); if (u.role !== 'fondatrice') localStorage.setItem('bellaia_espace_' + u.id, 'assistante'); }, [{ id: uid, role, prenom: 'Test' }, jwt(uid)]);
  await c.route(/\/rest\/v1\/bellaia_missions\?select=\*/, async r => {
    if (opts.coupure) return r.abort('internetdisconnected');
    if (opts.lent) await attendre(2500);
    r.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(MISSIONS) });
  });
  if (opts.sansPermission) await c.route(/\/rest\/v1\/rpc\/mes_acces/, r => r.fulfill({ status: 401, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: '{"message":"JWT expired"}' }));
  const p = await c.newPage(); const err = []; p.on('pageerror', e => err.push(e.message));
  const ecranErreur = async () => /Une erreur est survenue|Minified React error|#300|#310/.test(await p.locator('body').innerText());
  await p.goto(BASE + '/'); await attendre(6000);
  return { c, p, err, ecranErreur };
}
async function ouvrirMissions(p, role) {
  if (role === 'fondatrice') { if (await p.locator('[data-test="coque-signature"]').count()) { await p.locator('[data-test="sig-espace-organisation"]').click(); await attendre(800); await p.locator('[data-test="sig-lien-equipe"]').click(); }   // navigation Bellaïa Signature
    else { await p.getByText('Organisation', { exact: true }).last().click(); await attendre(1000); await p.getByText(/Équipe/).first().click(); } }
  else await p.getByText('Mes missions', { exact: true }).last().click();   // portail assistante : la tuile « Mes missions » (le titre de section porte le même texte)
  await attendre(3500);
}
(async () => {
  const b = await chromium.launch();
  for (const [role, uid] of [['fondatrice', F], ['assistante', A]]) {
    let s = await session(b, role, uid); await ouvrirMissions(s.p, role);
    t(`${role} : page Missions affichée sans erreur`, !(await s.ecranErreur()) && s.err.length === 0);
    for (const onglet of ['À valider', 'Planning', 'Terminées', 'En cours']) { await s.p.locator('button', { hasText: new RegExp('^' + onglet + '$') }).last().click().catch(() => {}); await attendre(400); }   // .last() : l'onglet, et non la page « Planning » du menu du haut
    t(`${role} : 4 onglets parcourus sans erreur`, !(await s.ecranErreur()) && s.err.length === 0);
    for (let k = 0; k < 3; k++) {   // ouvrir puis fermer une mission, trois fois (changement du nombre de Hooks avant correction)
      await s.p.getByText(/Mission de démonstration [AB]/).first().click();   // onglet « En cours » : A (« À faire ») ou B selon le filtre await attendre(900);
      await s.p.getByRole('button', { name: '← Retour' }).first().click().catch(() => {});   // bouton de l'éditeur (et non « ‹ Ma maison Bellaïa ») await attendre(900);
    }
    t(`${role} : ouvrir / fermer une mission ×3 sans erreur #300`, !(await s.ecranErreur()) && s.err.length === 0);
    if (role === 'fondatrice') { await s.p.getByText('＋ Mission').first().click(); await attendre(1200); t('fondatrice : « ＋ Mission » sans erreur #300', !(await s.ecranErreur()) && s.err.length === 0); }
    if (s.err.length) console.log('   ', s.err.slice(0, 2).join(' | '));
    await s.c.close();
    s = await session(b, role, uid, { lent: true }); await ouvrirMissions(s.p, role); await attendre(1500);
    await s.p.locator('button', { hasText: 'Mission de démonstration B' }).first().click().catch(() => {}); await attendre(800);
    t(`${role} : chargement lent puis ouverture d'une mission sans erreur`, !(await s.ecranErreur()) && s.err.length === 0); await s.c.close();
    s = await session(b, role, uid, { sansPermission: true }); await ouvrirMissions(s.p, role);
    t(`${role} : permissions non lues (session expirée) sans plantage`, !(await s.ecranErreur()) && s.err.length === 0); await s.c.close();
    s = await session(b, role, uid, { coupure: true }); await ouvrirMissions(s.p, role);
    const txt = await s.p.locator('body').innerText();
    t(`${role} : coupure réseau sans plantage, message affiché`, !(await s.ecranErreur()) && s.err.length === 0 && /(Failed to fetch|connexion|réseau|erreur|❌)/i.test(txt)); await s.c.close();
  }
  await b.close(); console.log(`\nRÉSULTAT : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
