// Atelier pédagogique — reproduction du défaut de la recette iPhone du 14/12 : « column editions_ressources.titre does not exist »
// (migration 0159 absente en production). SIMULATEUR iPhone 13 (pas un iPhone réel) : la base simulée renvoie l'erreur réelle
// de PostgREST pour la lecture complète ; l'écran doit lire les ressources existantes (colonnes 0109), le dire, et ne jamais
// afficher « Lecture impossible » avec des compteurs à zéro.
const { chromium, devices } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:3160'; const MOCK = 'http://localhost:54337';
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; console.log(v ? '✅' : '❌', nom); };
const F = '00000000-0000-0000-0000-0000000000f0';
const jwt = sub => { const b = o => Buffer.from(JSON.stringify(o)).toString('base64url'); return `${b({ alg: 'HS256' })}.${b({ role: 'authenticated', sub, iss: MOCK + '/auth/v1', exp: Math.floor(Date.now() / 1000) + 7200 })}.x`; };
const BASE_LIGNES = [1, 2, 3].map(k => ({ id: `00000000-0000-4000-8000-00000000000${k}`, collection: 'MOTIPY', identifiant: `MTP-00${k}`, type: 'fiche_pedagogique', niveau: 'GS', version: '1', provenance: 'archive', octets: 1000, sha256: String(k).repeat(64), publication: 'brouillon', stockage_chemin: null, note: null, nom_original: `Fiche ${k}.pdf`, created_at: '2026-12-01T00:00:00Z', updated_at: '2026-12-01T00:00:00Z' }));
(async () => {
  const b = await chromium.launch();
  const essai = async (mode) => {
    const c = await b.newContext({ ...devices['iPhone 13'] });
    await c.addInitScript(([u, tk]) => { localStorage.setItem('bellaia_user', JSON.stringify(u)); localStorage.setItem('bellaia_token', tk); localStorage.setItem('bellaia_expiry', String(Math.floor(Date.now() / 1000) + 7000)); localStorage.setItem('bellaia_brief_vu', new Date().toISOString().slice(0, 10)); }, [{ id: F, role: 'fondatrice', prenom: 'Renée-Lise' }, jwt(F)]);
    const p = await c.newPage(); const err = []; p.on('pageerror', e => err.push(String(e)));
    await p.route(`${MOCK}/rest/v1/editions_ressources**`, r => {
      const u = r.request().url();
      if (mode === 'panne') return r.fulfill({ status: 500, json: { message: 'upstream timeout' } });
      if (/titre/.test(decodeURIComponent(u))) return r.fulfill({ status: 400, json: { code: '42703', message: 'column editions_ressources.titre does not exist' } });
      return r.fulfill({ json: BASE_LIGNES });
    });
    await p.goto(BASE + '/'); await p.waitForSelector('[data-test="coque-signature"]', { timeout: 90000 }); await p.waitForTimeout(1000);
    if (await p.locator('[data-test="brief-fermer"]').count()) await p.locator('[data-test="brief-fermer"]').first().click();
    await p.locator('[data-test="sig-espace-creation"]').click(); await p.locator('[data-test="sig-lien-atelier_pedago"]').first().click();
    await p.waitForSelector('[data-testid="atelier-pedagogique"]', { timeout: 30000 }); await p.waitForTimeout(1500);
    const texte = await p.locator('[data-testid="atelier-pedagogique"]').innerText();
    return { p, c, texte, err };
  };
  const a = await essai('0109');
  t('migration 0159 absente : plus de « Lecture impossible (column … does not exist) »', !/does not exist|Lecture impossible/.test(a.texte));
  t('mode lecture seule annoncé, avec le nombre réel de ressources existantes (3)', /lecture seule/.test(a.texte) && /3 ressource\(s\) existante\(s\)/.test(a.texte));
  await a.p.locator('[data-testid="onglet-bibliotheque"]').click(); await a.p.waitForTimeout(500);
  t('bibliothèque : les 3 ressources existantes sont listées', /MTP-001|Fiche 1/.test(await a.p.locator('[data-testid="atelier-pedagogique"]').innerText()));
  t('aucune erreur JavaScript', a.err.length === 0); await a.c.close();
  const z = await essai('panne');
  t('panne réelle : « indisponible », pas de compteurs à zéro ni de détail technique affiché', /indisponible/i.test(z.texte) && !/upstream timeout/.test(z.texte) && await z.p.locator('[data-testid="compteurs-statuts"]').count() === 0);
  await z.c.close(); await b.close();
  console.log(`atelier (schéma sans 0159, simulateur iPhone 13) : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
