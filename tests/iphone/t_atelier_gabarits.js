// Atelier pédagogique, onglet « Gabarits et contrôle » : SIMULATEUR Chromium iPhone 13 et Pixel 7 (pas un appareil réel).
// Usage : MOCK_ATELIER=1 node tests/iphone/mockapp.js & ; next start -p 3160 ; node tests/iphone/t_atelier_gabarits.js [dossier_captures]
const { chromium, devices } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:3160'; const MOCK = 'http://localhost:54337'; const D = process.argv[2] || null;
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; console.log(v ? '✅' : '❌', nom); };
const UID = '00000000-0000-0000-0000-0000000000f0';
const jwt = sub => { const b = o => Buffer.from(JSON.stringify(o)).toString('base64url'); return `${b({ alg: 'HS256' })}.${b({ role: 'authenticated', sub, iss: MOCK + '/auth/v1', exp: Math.floor(Date.now() / 1000) + 7200 })}.x`; };
const attendre = ms => new Promise(r => setTimeout(r, ms));

async function parcours(b, appareil) {
  const c = await b.newContext({ ...devices[appareil] });
  await c.addInitScript(([u, tk]) => {
    localStorage.setItem('bellaia_user', JSON.stringify(u)); localStorage.setItem('bellaia_token', tk); localStorage.setItem('bellaia_expiry', String(Math.floor(Date.now() / 1000) + 7000));
    localStorage.setItem('bellaia_brief_vu', new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10));
    localStorage.setItem('bellaia-nav', JSON.stringify({ 'f:fondatrice': { v: 'atelier_pedago', t: Date.now() } }));
  }, [{ id: UID, role: 'fondatrice', prenom: 'Fondatrice' }, jwt(UID)]);
  const p = await c.newPage(); const erreurs = []; p.on('pageerror', e => erreurs.push(String(e)));
  const ecritures = []; p.on('request', r => { if (r.url().startsWith(MOCK + '/rest/') && r.method() !== 'GET' && r.method() !== 'HEAD') ecritures.push(r.method() + ' ' + r.url()); });
  await p.goto(BASE + '/');
  const vu = await p.waitForSelector('[data-testid="atelier-pedagogique"]', { timeout: 90000 }).catch(() => null);
  t(`${appareil} : atelier ouvert`, !!vu);
  await attendre(1500); const auChargement = ecritures.splice(0); // écritures de l'application au démarrage (hors onglet)
  await p.locator('[data-testid="onglet-gabarits"]').click(); await attendre(400);
  t(`${appareil} : onglet « Gabarits et contrôle » affiché`, await p.locator('[data-testid="onglet-gabarits-contenu"]').isVisible());
  let corps = await p.locator('body').innerText();
  t(`${appareil} : 32 gabarits annoncés, aucune reprise tierce`, /32 gabarits/.test(corps) && /aucune page, image ni texte tiers repris/.test(corps));
  t(`${appareil} : chapitres GS-CP (Mathématiques › Calcul, Écriture › Lettres cursives)`, corps.includes('Mathématiques › Calcul') && corps.includes('Écriture › Lettres cursives'));
  await p.locator('[data-testid="gabarit-m_additions_bornees"]').click(); await attendre(300);
  const ap1 = await p.locator('[data-testid="gabarit-apercu"]').innerText();
  t(`${appareil} : additions générées (12 calculs)`, ap1.split('\n').length === 12);
  t(`${appareil} : additions : contrôle sans blocage`, !/Bloquée/.test(await p.locator('[data-testid="qc-verdict"]').innerText()));
  await p.locator('[data-testid="gabarit-variante"]').click(); await attendre(200);
  t(`${appareil} : nouvelle variante différente`, (await p.locator('[data-testid="gabarit-apercu"]').innerText()) !== ap1);
  if (D) await p.screenshot({ path: `${D}/gabarits_${appareil.replace(/\s/g, '_')}.png` });
  await p.locator('[data-testid="col-langues"]').click(); await p.locator('[data-testid="gabarit-l_imagier"]').click(); await attendre(300);
  t(`${appareil} : imagier créole marqué « à vérifier » + vérification créolophone`, /à vérifier/.test(await p.locator('[data-testid="gabarit-apercu"]').innerText()) && /créolophone/.test(await p.locator('[data-testid="qc-resultat"]').innerText()));
  await p.locator('[data-testid="col-passerelle"]').click(); await p.locator('[data-testid="gabarit-m_fractions"]').click(); await attendre(300);
  t(`${appareil} : fractions en passerelle, parts égales`, /parts égales/.test(await p.locator('[data-testid="gabarit-apercu"]').innerText()));
  await p.fill('[data-testid="qc-texte"]', 'Repasse sur le modèle puis recopie : Things that are grenge, le jambon.');
  await attendre(300); const qc = await p.locator('[data-testid="qc-texte"] ~ [data-testid="qc-resultat"]').innerText();
  t(`${appareil} : texte contrôlé : bloqué (consignes, green, produit exclu)`, /Bloquée/.test(qc) && /Suis le tracé/.test(qc) && /green/.test(qc) && /Produit exclu/.test(qc));
  const largeur = await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
  t(`${appareil} : aucun débordement horizontal`, largeur);
  if (ecritures.length) console.log('   écritures :', ecritures.join(' | '));
  t(`${appareil} : aucune écriture en base depuis l'onglet`, ecritures.length === 0);
  t(`${appareil} : aucune erreur JavaScript`, erreurs.length === 0);
  if (erreurs.length) console.log(erreurs.slice(0, 3));
  await c.close();
}

(async () => {
  const b = await chromium.launch();
  await parcours(b, 'iPhone 13'); await parcours(b, 'Pixel 7');
  await b.close(); console.log(`${ok}/${n}`); process.exit(ok === n ? 0 : 1);
})();
