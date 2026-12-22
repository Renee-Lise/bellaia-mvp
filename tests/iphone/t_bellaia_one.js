// Bellaïa One — aperçu privé /apercu/one — SIMULATEURS (iPhone 13, Pixel 7, 320 px). Base simulée, données fictives.
// Usage : node tests/iphone/t_bellaia_one.js   (application sur :3160)  CAPTURES=1 pour enregistrer les captures.
const { chromium, devices } = require('playwright');
const path = require('path');
const BASE = process.env.BASE || 'http://localhost:3160';
const DOSSIER = path.join(__dirname, '../../docs/bellaia-one/captures');
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; else console.log('ÉCHEC', nom); };
const auj = new Date().toISOString().slice(0, 10);
const DATA = {
  calendar_events: [{ titre: 'Rendez-vous fictif', date_debut: auj + 'T14:00:00Z', lieu: 'Cayenne', pole: 'ODYSSEE', statut: 'confirme' }],
  bellaia_actions: [{ cle: 'a1', titre: 'Décision fictive', univers: 'FOOD', priorite: 1, statut: 'a_faire' }],
};
async function scenario(nom, ctxOpts, opts = {}) {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...ctxOpts, colorScheme: opts.clair ? 'light' : 'dark' }); const p = await ctx.newPage();
  const erreurs = []; p.on('pageerror', e => erreurs.push(String(e)));
  let coupe = !!opts.horsLigne;
  await p.route('http://localhost:54337/**', r => {
    const u = new URL(r.request().url());
    if (u.pathname.endsWith('/rpc/mes_acces')) return r.fulfill({ status: 200, json: { fondatrice: true, roles: [], permissions: [], hote_bsh: false } });
    if (coupe) return r.abort('internetdisconnected');
    return r.fulfill({ status: 200, json: DATA[u.pathname.split('/').pop()] || [] });
  });
  await p.addInitScript(({ hl, nav }) => {
    localStorage.setItem('bellaia_token', 'jeton-simule');
    if (nav) localStorage.setItem('bellaia-nav', JSON.stringify({ 'f:fondatrice': { v: nav, t: Date.now() } }));
    if (hl) localStorage.setItem('bellaia-one-brief', JSON.stringify({ resume: '1 rendez-vous, 0 commande(s) en cours, 0 retard(s), 1 décision(s) à prendre.', le: '2026-12-15T12:00:00Z' }));
  }, { hl: !!opts.horsLigne, nav: opts.nav || null });
  const T = s => `[${nom}] ${s}`;
  const deborde = () => p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  await p.goto(BASE + '/apercu/one'); await p.waitForSelector('[data-testid="one-accueil"]', { timeout: 90000 });
  await p.waitForFunction(() => document.querySelector('[data-testid="one-brief"]')?.getAttribute('data-etat') !== 'chargement', null, { timeout: 20000 });
  const etat = await p.getAttribute('[data-testid="one-brief"]', 'data-etat');
  if (opts.horsLigne) {
    t(T('hors ligne : dernière donnée connue, datée (jamais « 0 »)'), etat === 'ancien' && /Dernières données connues/.test(await p.textContent('[data-testid="one-brief-ancien"]')));
  } else {
    t(T('briefing lu depuis les données (1 rendez-vous)'), etat === 'ok' && /1 rendez-vous/.test(await p.textContent('[data-testid="one-brief-texte"]')));
  }
  t(T('badge « Aperçu privé · non déployé »'), /Aperçu privé/.test(await p.textContent('[data-testid="one-badge-apercu"]')));
  t(T('salutation avec prénom'), /Renée-Lise/.test(await p.textContent('[data-testid="one-salutation"]')));
  t(T('thème suit l\'appareil'), (await p.getAttribute('[data-testid="one-accueil"]', 'data-theme')) === (opts.clair ? 'clair' : 'sombre'));
  t(T('quatre entrées'), (await p.$$('[data-testid^="one-entree-"]')).length === 4);
  t(T('aucun émoji dans l\'accueil (icônes vectorielles)'), !/\p{Extended_Pictographic}/u.test(await p.textContent('[data-testid="one-accueil"]')));
  t(T('aucun débordement horizontal'), !(await deborde()));
  if (opts.captures) await p.screenshot({ path: path.join(DOSSIER, `${opts.captures}_01_accueil.png`) });
  // Reprendre
  if (opts.nav) t(T('Reprendre : dernier écran proposé'), /Mo Ti-Péyi/.test(await p.textContent('[data-testid="one-reprendre"]')));
  else t(T('Reprendre absent sans écran mémorisé'), !(await p.$('[data-testid="one-reprendre"]')));
  // Entrée + modes
  await p.click('[data-testid="one-entree-gerer"]'); await p.waitForSelector('[data-testid="one-raccourcis"]');
  const nEss = (await p.$$('[data-testid^="one-lien-"]')).length;
  await p.click('[data-testid="one-mode-expert"]');
  const nExp = (await p.$$('[data-testid^="one-lien-"]')).length;
  t(T('mode Expert : plus de raccourcis qu\'Essentiel (4 → 15+)'), nEss === 4 && nExp > nEss);
  t(T('mode mémorisé (préférence d\'affichage)'), await p.evaluate(() => localStorage.getItem('bellaia-one-mode')) === 'expert');
  t(T('note : le mode ne change pas les droits'), /vos droits d'accès ne changent pas/.test(await p.textContent('[data-testid="one-mode-note"]')));
  const hMin = await p.evaluate(() => Math.min(...[...document.querySelectorAll('[data-testid^="one-lien-"],[data-testid^="one-mode-"],[data-testid^="one-entree-"]')].filter(e => e.tagName === 'BUTTON').map(e => e.getBoundingClientRect().height)));
  t(T('cibles tactiles ≥ 44 px'), hMin >= 44);
  if (opts.captures) { await p.click('[data-testid="one-mode-essentiel"]'); await p.screenshot({ path: path.join(DOSSIER, `${opts.captures}_02_gerer_essentiel.png`), fullPage: true }); await p.click('[data-testid="one-mode-expert"]'); }
  // Micro flottant ne masque aucune commande
  await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await p.waitForTimeout(200);
  const chevauche = await p.evaluate(() => {
    const m = document.querySelector('[data-testid="one-micro"]').getBoundingClientRect();
    return [...document.querySelectorAll('[data-testid="one-accueil"] button:not([data-testid="one-micro"])')].some(b => { const r = b.getBoundingClientRect(); return r.bottom > m.top && r.top < m.bottom && r.right > m.left && r.left < m.right; });
  });
  t(T('micro flottant : ne recouvre aucune commande en bas de page'), !chevauche);
  // Recherche universelle
  await p.fill('[data-testid="one-demande"]', 'factu');
  await p.waitForSelector('[data-testid="one-suggestions"]');
  t(T('recherche : « factu » propose Documents & factures'), !!(await p.$('[data-testid="one-sugg-administratif"]')));
  if (opts.captures) await p.screenshot({ path: path.join(DOSSIER, `${opts.captures}_03_recherche.png`) });
  // Demande écrite
  await p.fill('[data-testid="one-demande"]', 'ouvre le calendrier'); await p.click('[data-testid="one-envoyer"]');
  await p.waitForSelector('[data-testid="one-reponse"]');
  t(T('demande : propose d\'ouvrir, rien d\'exécuté'), /J'ouvre/.test(await p.textContent('[data-testid="one-reponse"]')) && !!(await p.$('[data-testid="one-reponse-ouvrir"]')));
  await p.fill('[data-testid="one-demande"]', 'xqzw'); await p.click('[data-testid="one-envoyer"]');
  t(T('demande inconnue : « Rien n\'a été exécuté »'), /Rien n'a été exécuté/.test(await p.textContent('[data-testid="one-reponse"]')));
  // Thème
  await p.click('[data-testid="one-theme"]');
  t(T('bascule clair/sombre mémorisée'), (await p.getAttribute('[data-testid="one-accueil"]', 'data-theme')) === (opts.clair ? 'sombre' : 'clair') && !!(await p.evaluate(() => localStorage.getItem('bellaia-one-theme'))));
  if (opts.captures) { await p.evaluate(() => window.scrollTo(0, 0)); await p.screenshot({ path: path.join(DOSSIER, `${opts.captures}_04_theme_inverse.png`) }); }
  await p.click('[data-testid="one-theme"]');
  // Ouvrir un écran : retourne dans l'application à l'écran choisi
  await p.fill('[data-testid="one-demande"]', ''); await p.click('[data-testid="one-entree-creer"]');
  // Phase 2 : neuf espaces, Academy signalé « à créer », aucun débordement horizontal
  t(T('neuf espaces affichés'), (await p.$$('[data-testid^="one-espace-"]')).length === 9);
  t(T('Academy : désactivé et marqué « À créer » (aucun écran simulé)'), await p.$eval('[data-testid="one-espace-academy"]', el => el.disabled && /À créer/.test(el.innerText)));
  t(T('espaces : pas de débordement horizontal'), await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
  await p.click('[data-testid="one-lien-motipy"]'); await p.waitForURL(u => new URL(u).pathname === '/', { timeout: 20000 });
  const nav = await p.evaluate(() => JSON.parse(localStorage.getItem('bellaia-nav') || '{}')['f:fondatrice']?.v);
  t(T('ouvrir Mo Ti-Péyi : écran mémorisé puis retour à l\'application'), nav === 'motipy');
  t(T('aucune erreur JavaScript'), erreurs.length === 0 || (console.log(erreurs), false));
  await b.close();
}
(async () => {
  const cap = process.env.CAPTURES === '1';
  await scenario('iPhone 13 sombre', { ...devices['iPhone 13'] }, { captures: cap ? 'iphone13_sombre' : null });
  await scenario('iPhone 13 clair + reprendre', { ...devices['iPhone 13'] }, { clair: true, nav: 'motipy', captures: cap ? 'iphone13_clair' : null });
  await scenario('Pixel 7 hors ligne', { ...devices['Pixel 7'] }, { horsLigne: true, captures: cap ? 'pixel7_horsligne' : null });
  await scenario('320 px', { viewport: { width: 320, height: 640 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  console.log(`t_bellaia_one (simulateur) : ${ok}/${n}`); if (ok !== n) process.exit(1);
})();
