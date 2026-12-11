// Aperçus « voir comme » (client, assistante, hôte BSH) : aucune lecture avec les droits de la fondatrice — SIMULATEUR Chromium
// iPhone 13 (pas un iPhone réel), base simulée MOCK_ATELIER=1. Chaque requête émise pendant l'aperçu est enregistrée : seules les deux
// exceptions de src/lib/apercuDroits.ts (liste de l'équipe pour choisir la personne, missions de la personne vue) partent avec le jeton
// de la fondatrice ; tout le reste part avec la clé publique (droits d'un visiteur, contrôlés par la base).
// Navigation Bellaïa Signature (préversion) : les aperçus sont dans Compte › Aperçus rapides ; ancienne coque : en-tête.
async function ouvrirApercus(p) { await p.waitForSelector('[data-test="coque-signature"], button[title="Prévisualiser espace client"]', { timeout: 90000 }); if (await p.locator('[data-test="coque-signature"]').count()) await p.locator('[data-test="sig-nav-compte"]').click(); }
const { chromium, devices } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:3160'; const MOCK = 'http://localhost:54337';
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; console.log(v ? '✅' : '❌', nom); };
const F = '00000000-0000-0000-0000-0000000000f0';
const jwt = sub => { const b = o => Buffer.from(JSON.stringify(o)).toString('base64url'); return `${b({ alg: 'HS256' })}.${b({ role: 'authenticated', sub, iss: MOCK + '/auth/v1', exp: Math.floor(Date.now() / 1000) + 7200 })}.x`; };
const attendre = ms => new Promise(r => setTimeout(r, ms));
const EXCEPTION = u => /\/rest\/v1\/rpc\/fondatrice_equipe$/.test(u.split('?')[0]) || (/\/rest\/v1\/bellaia_missions\?/.test(u) && /assigne_a=eq\.[0-9a-f-]{36}/.test(u));

async function apercu(b, titre) {
  const c = await b.newContext({ ...devices['iPhone 13'] });
  await c.addInitScript(([u, tk]) => { localStorage.setItem('bellaia_user', JSON.stringify(u)); localStorage.setItem('bellaia_token', tk); localStorage.setItem('bellaia_brief_vu', new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10)); localStorage.setItem('bellaia_expiry', String(Math.floor(Date.now() / 1000) + 7000)); }, [{ id: F, role: 'fondatrice', prenom: 'Fondatrice' }, jwt(F)]);
  const p = await c.newPage(); const err = []; p.on('pageerror', e => err.push(String(e)));
  await p.goto(BASE + '/'); await ouvrirApercus(p); await p.waitForSelector(`button[title="${titre}"]`, { timeout: 90000 });
  const jetonF = jwt(F).split('.')[1];
  const requetes = [];
  p.on('request', r => { const u = r.url(); if (!u.startsWith(MOCK) || u.includes('/auth/v1/')) return; const a = r.headers()['authorization'] || ''; requetes.push({ u, fondatrice: a.includes(jetonF) }); });
  await p.locator(`button[title="${titre}"]`).click(); await attendre(5000);
  const texte = await p.locator('body').innerText();
  return { c, p, err, requetes, texte };
}

(async () => {
  const b = await chromium.launch();
  for (const [nom, titre] of [['client', 'Prévisualiser espace client'], ['assistante', 'Prévisualiser le profil assistante'], ['hôte BSH', 'Prévisualiser espace hôte BSH']]) {
    const { c, err, requetes, texte } = await apercu(b, titre);
    const fautives = requetes.filter(r => r.fondatrice && !EXCEPTION(r.u));
    t(`${nom} : ${requetes.length} lecture(s) pendant l'aperçu, aucune avec les droits de la fondatrice hors exceptions`, requetes.length > 0 && fautives.length === 0);
    if (fautives.length) console.log('   requêtes fautives :', JSON.stringify(fautives.slice(0, 5).map(r => r.u.replace(MOCK, ''))));
    t(`${nom} : jamais la table complète des stocks (prix d'achat) lue avec les droits de la fondatrice`, !requetes.some(r => r.fondatrice && /\/rest\/v1\/stocks\b/.test(r.u)));
    t(`${nom} : bandeau « Mode aperçu · lecture seule » affiché, aucune erreur JavaScript`, /Mode aperçu · lecture seule/.test(texte) && err.length === 0);
    await c.close();
  }
  await b.close();
  console.log(`\nRÉSULTAT : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
})();
