// Compteur « actions requises » (version de production + lot 7) : 75 lignes simulées
// = 60 « à faire » + 2 « en cours » + 10 terminées/annulées + 1 ligne technique + 2 sans objet → badge 60, liste 60.
// Usage : node tests/iphone/t_compteur_actions_prod.js <dossier_sorties> [iphone|ordinateur]   (mockapp.js + application sur :3160)
const { chromium, devices } = require('playwright');
const jwt = sub => { const b = o => Buffer.from(JSON.stringify(o)).toString('base64url'); return `${b({ alg: 'HS256' })}.${b({ role: 'authenticated', sub, exp: Math.floor(Date.now() / 1000) + 7200 })}.x`; };
const A = (i, statut, priorite = 2, extra = {}) => ({ id: 'act' + i, cle: 'c' + i, titre: `Action d'essai ${i}`, univers: 'STUDIO', priorite, date_limite: null, statut, decision: null, bloque: null, ...extra });
const lignes = [
  ...Array.from({ length: 60 }, (_, i) => A(i, 'a_faire', i < 12 ? 1 : 2 + (i % 3))),
  A(60, 'en_cours'), A(61, 'en_cours'),
  ...Array.from({ length: 6 }, (_, i) => A(70 + i, 'fait')), A(80, 'annule'), A(81, 'annulee'), A(82, 'abandonne'), A(83, 'fait'),
  A(90, 'sans_objet'), A(91, 'sans_objet'),
  A(99, 'a_faire', 1, { cle: 'suivi_exigences', titre: 'Registre (ligne technique)' }),
];
(async () => {
  const out = process.argv[2] || '.'; const mode = process.argv[3] || 'iphone'; const R = []; const ok = (n, v) => R.push(`${n} : ${v ? 'OK' : 'ÉCHEC'}`);
  const b = await chromium.launch(); const ctx = await b.newContext(mode === 'ordinateur' ? { viewport: { width: 1366, height: 900 } } : { ...devices['iPhone 13'] });
  const u = { id: '00000000-0000-0000-0000-0000000000f0', role: 'fondatrice', prenom: 'Test' };
  await ctx.addInitScript(([u, t]) => { localStorage.setItem('bellaia_user', JSON.stringify(u)); localStorage.setItem('bellaia_token', t); localStorage.setItem('bellaia_brief_vu', new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10)); localStorage.setItem('bellaia_expiry', String(Math.floor(Date.now() / 1000) + 7000)); }, [u, jwt(u.id)]);
  let limite = false; let coupe = false;
  await ctx.route(/\/rest\/v1\/bellaia_actions\?/, async r => { if (coupe) return r.abort('internetdisconnected'); const q = decodeURIComponent(r.request().url()); if (/limit=50\b/.test(q)) limite = true; if (/cle=eq\.suivi_exigences|id=eq\./.test(q)) return r.continue(); await r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(lignes) }); });
  const p = await ctx.newPage(); const err = []; p.on('pageerror', e => err.push(e.message));
  await p.goto('http://localhost:3160/', { waitUntil: 'networkidle', timeout: 120000 }); await p.waitForSelector('text=Bonjour'); await p.waitForTimeout(2500);
  const bouton = p.locator('button', { hasText: 'Actions requises' }).first();
  const txt = (await bouton.textContent()) || '';
  ok(`badge du menu = 60 (lu : « ${txt.trim()} »)`, /\b60\b/.test(txt) && !/\b50\b/.test(txt));
  await bouton.click(); await p.waitForTimeout(2500);
  const corps = await p.evaluate(() => document.body.innerText);
  ok('écran : 60 interventions personnelles (actions non classées comptées par prudence)', /60\s*(interventions? personnelles?|action|à traiter|en attente)/i.test(corps));
  ok('écran : « 2 en cours » affiché', /2\s*en cours/i.test(corps));
  ok('ligne technique du registre absente de la liste', !/Registre \(ligne technique\)/.test(corps));
  ok('actions terminées / annulées absentes', !/Action d'essai 7[0-5]\b|Action d'essai 8[0-3]\b|Action d'essai 9[01]\b/.test(corps));
  ok('aucune requête plafonnée à 50', !limite);
  ok('aucune erreur JavaScript', err.length === 0);
  // Centre de missions : vues distinctes avec leurs compteurs
  ok('vues du centre de missions affichées', await p.isVisible('[data-test="vues-missions"]') && /Mes validations/.test(corps) && /Terminées/.test(corps));
  await p.click('[data-test="vue-terminees"]'); await p.waitForTimeout(800);
  const term = await p.evaluate(() => document.body.innerText);
  ok('vue « Terminées » : actions faites visibles', /Action d'essai 70\b/.test(term));
  // Coupure réseau : l'absence de réponse n'est jamais « 0 action »
  coupe = true; await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForSelector('button:has-text("Actions requises")', { timeout: 60000 }); await p.waitForTimeout(3000);
  const txt2 = (await p.locator('button', { hasText: 'Actions requises' }).first().textContent()) || '';
  ok(`coupure réseau : badge conservé à 60, marqué non synchronisé (lu : « ${txt2.trim()} »)`, /\b60\b/.test(txt2) && /non synchronisé/.test(txt2));
  await p.waitForSelector('[data-test="actions-hors-ligne"]', { timeout: 15000 }).catch(() => {});
  ok('coupure réseau : dernières données affichées avec avertissement', await p.isVisible('[data-test="actions-hors-ligne"]') && /Action d'essai 1\b/.test(await p.evaluate(() => document.body.innerText)));
  coupe = false; await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForSelector('button:has-text("Actions requises")', { timeout: 60000 }); await p.waitForTimeout(3000);
  const txt3 = (await p.locator('button', { hasText: 'Actions requises' }).first().textContent()) || '';
  ok('reconnexion : badge actualisé sans mention hors ligne', /\b60\b/.test(txt3) && !/non synchronisé/.test(txt3));
  await p.screenshot({ path: `${out}/compteur_actions_${mode}.png` });
  await b.close(); console.log(`[${mode}]\n` + R.join('\n')); console.log(`${R.filter(x => x.endsWith('OK')).length}/${R.length}`);
})();
