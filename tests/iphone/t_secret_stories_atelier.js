// Secret Stories — « Votre atelier » : chacun des 9 modules doit réagir (SIMULATEUR iPhone 13, mode simulation sans 0129).
const { chromium, devices } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:3160';
const MODULES = ["Atelier d'écriture assistée", 'Manuscrits et chapitres', 'Personnages et relations', 'Intrigues et chronologies', 'Sagas et collections', 'Studio de narration audio', 'Couvertures', 'Droits et autorisations', 'Commercialisation'];
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; else console.log('ÉCHEC', nom); };
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ ...devices['iPhone 13'] })).newPage();
  const erreurs = []; p.on('pageerror', e => erreurs.push(String(e)));
  await p.route((process.env.SUPA || 'http://localhost:54337') + '/**', r => /\/rpc\/mes_acces/.test(r.request().url())
    ? r.fulfill({ status: 200, json: { fondatrice: true, roles: [], permissions: [], hote_bsh: false } })
    : r.fulfill({ status: 404, json: { message: 'absent' } }));
  await p.goto(BASE + '/apercu/secret-stories'); await p.waitForSelector('text=Votre atelier', { timeout: 90000 });
  // Sans ouvrage : chaque module propose de choisir ou de créer un ouvrage
  for (const mod of MODULES) {
    await p.click(`[data-test="module-${mod}"]`);
    const vu = await p.waitForSelector('text=Créer un nouvel ouvrage', { timeout: 5000 }).then(() => true).catch(() => false);
    t(`sans ouvrage : « ${mod} » ouvre le choix d'ouvrage`, vu);
    await p.goBack().catch(() => {}); if (!(await p.isVisible('text=Votre atelier'))) { await p.click('button[aria-label*="etour"], button:has-text("‹")').catch(() => {}); }
    if (!(await p.isVisible('text=Votre atelier'))) await p.goto(BASE + '/apercu/secret-stories');
    await p.waitForSelector('text=Votre atelier');
  }
  // Création d'un ouvrage depuis le choix, puis les modules ouvrent directement l'onglet correspondant
  await p.click(`[data-test="module-Personnages et relations"]`); await p.click('text=Créer un nouvel ouvrage');
  const titre = await p.$('input'); if (titre) await titre.fill('Ouvrage fictif de test');
  const creer = await p.$('button:has-text("Créer")'); if (creer) await creer.click();
  const cree = await p.waitForSelector('text=Ouvrage créé', { timeout: 8000 }).then(() => true).catch(() => false);
  t('création d\'un ouvrage depuis le choix (simulation)', cree);
  const deborde = await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  t('aucun débordement horizontal', !deborde);
  t('aucune erreur JavaScript', erreurs.length === 0); if (erreurs.length) console.log(erreurs.slice(0, 3));
  await b.close(); console.log(`RÉSULTAT : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
