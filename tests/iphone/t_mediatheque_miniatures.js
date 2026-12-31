// Médiathèque : miniatures WebP, galerie par 20, repli sans téléchargements répétés, optimisation avec pause, suppression.
// iPhone 13 SIMULÉ (Chromium), base et stockage SIMULÉS (aucune donnée réelle). Prérequis : mockapp.js (:54337) + next dev -p 3160.
// Usage : node tests/iphone/t_mediatheque_miniatures.js <sorties>
const { chromium, devices } = require('playwright');
const F = '00000000-0000-0000-0000-0000000000f0';
const jwt = sub => { const b = o => Buffer.from(JSON.stringify(o)).toString('base64url'); return `${b({ alg: 'HS256' })}.${b({ role: 'authenticated', sub, exp: Math.floor(Date.now() / 1000) + 7200 })}.x`; };
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64');
const N = 45, SANS_MINI = 3; // 45 images lourdes ; l'image n°3 n'a pas de miniature sur le serveur (404)
(async () => {
  const out = process.argv[2] || '.'; const R = []; let n = 0; const ok = (m, v) => { n++; const l = `${String(n).padStart(2, '0')} ${m} : ${v ? 'OK' : 'ÉCHEC'}`; R.push(l); console.log(l); };
  const clic = loc => loc.evaluate(e => e.click());
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['iPhone 13'] });
  await ctx.addInitScript(([u, t]) => { localStorage.setItem('bellaia_user', JSON.stringify(u)); localStorage.setItem('bellaia_token', t); localStorage.setItem('bellaia_brief_vu', new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10)); localStorage.setItem('bellaia_expiry', String(Math.floor(Date.now() / 1000) + 7000)); localStorage.removeItem('bellaia-nav'); window.confirm = () => true; }, [{ id: F, role: 'fondatrice', prenom: 'Fondatrice' }, jwt(F)]);
  const p = await ctx.newPage(); const err = []; p.on('pageerror', e => err.push(e.message));
  const base = 'http://localhost:54337/storage/v1/object/public/events-medias/';
  let rows = Array.from({ length: N }, (_, i) => ({ id: 'm' + i, created_at: new Date(Date.now() - i * 1000).toISOString(), url: `${base}dos/img${i}.png`, chemin_storage: `dos/img${i}.png`, nom_fichier: `img${i}.png`, dossier: 'dos', type_mime: 'image/png', taille_octets: 400000, taille_stockee: 300000, largeur: 1200, hauteur: 1200, couleurs: [] }));
  const vus = { mini: [], mini404: [], orig: [], post: [], del: [] }; const minisCrees = new Set();
  await p.route(/\/rest\/v1\/events_medias/, r => {
    const q = r.request().method();
    if (q === 'DELETE') { const id = (r.request().url().match(/id=eq\.([^&]+)/) || [])[1]; rows = rows.filter(x => x.id !== id); return r.fulfill({ status: 204, body: '' }); }
    return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(rows) });
  });
  await p.route(/\/storage\/v1\/object\//, async r => {
    const m = r.request().method(), u = r.request().url();
    if (m === 'POST') { vus.post.push(u); minisCrees.add(decodeURIComponent(u.split('/events-medias/')[1])); return r.fulfill({ status: 200, contentType: 'application/json', body: '{"Key":"ok"}' }); }
    if (m === 'DELETE') { vus.del.push(decodeURIComponent(u.split('/events-medias/')[1])); return r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }); }
    const chemin = decodeURIComponent((u.split('/events-medias/')[1] || '').split('?')[0]);
    if (chemin.startsWith('_min/')) {
      if (m === 'GET') { if (new RegExp(`img${SANS_MINI}\\.webp$`).test(chemin)) { vus.mini404.push(chemin); return r.fulfill({ status: 404, body: '' }); } vus.mini.push(chemin); return r.fulfill({ status: 200, contentType: 'image/png', body: PNG }); }
      if (m === 'HEAD') { await new Promise(ok => setTimeout(ok, 120)); return r.fulfill({ status: minisCrees.has(chemin) ? 200 : 404, body: '' }); }
    }
    if (m === 'GET') { vus.orig.push(chemin); return r.fulfill({ status: 200, contentType: 'image/png', body: PNG }); }
    return r.fulfill({ status: 200, body: '' });
  });
  await p.route(/\/rest\/v1\/events_packs_registre/, r => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await p.goto('http://localhost:3160/', { waitUntil: 'networkidle', timeout: 180000 }); await p.addStyleTag({ content: 'nextjs-portal{display:none!important}' });
  await p.waitForSelector('text=Centre de direction', { timeout: 90000 });
  await p.locator('button', { hasText: "Even's" }).first().tap(); await p.waitForTimeout(1500);
  await p.getByRole('button', { name: /Médiathèque/ }).first().tap(); await p.waitForSelector('[data-testid=mediatheque-importer]', { timeout: 60000 });
  await p.waitForTimeout(1500);
  const nbImgs = () => p.locator('img[alt$=".png"]').count();
  ok('galerie : 20 visuels seulement affichés au départ (sur 45)', (await nbImgs()) === 20);
  ok('galerie : seules les miniatures sont téléchargées au départ (original lu seulement pour l’image sans miniature)', vus.orig.every(o => o === 'dos/img3.png') && vus.mini.length + vus.mini404.length <= 20);
  for (let i = 0; i < 4; i++) { await p.getByTestId('galerie-fin').evaluate(e => e.scrollIntoView()); await p.waitForTimeout(900); }
  const apres = await nbImgs();
  ok('défilement : le groupe suivant se charge par 20 (40 ou 45 visuels)', apres === 40 || apres === 45);
  ok('repli : la miniature absente (img3) n\'est réclamée qu\'une seule fois ; l\'original au plus 2 fois (remontage après défilement, sans en-tête de cache dans la simulation)', vus.mini404.length === 1 && vus.orig.filter(o => o === 'dos/img3.png').length <= 2);
  console.log('DIAG04 mini404='+vus.mini404.length+' orig3='+vus.orig.filter(o => o === 'dos/img3.png').length+' orig='+JSON.stringify(vus.orig));
  const avant404 = vus.mini404.length, avantOrig = vus.orig.length;
  await p.locator('select').first().selectOption({ index: 0 }); await p.waitForTimeout(800);
  await p.getByPlaceholder('Rechercher un fichier…').fill('img3'); await p.waitForTimeout(600); await p.getByPlaceholder('Rechercher un fichier…').fill(''); await p.waitForTimeout(800);
  ok('repli : refiltrer/réafficher ne relance aucune requête de miniature absente (pas de 404 répétés), aucun autre original', vus.mini404.length === avant404 && vus.orig.filter(o => o === 'dos/img3.png').length <= 3 && vus.orig.filter(o => o !== 'dos/img3.png').length === 0);
  // HD à la demande
  const o0 = vus.orig.length;
  await p.locator('img[alt="img0.png"]').first().tap(); await p.waitForTimeout(1000);
  ok('haute définition : l\'original n\'est chargé qu\'au clic (aperçu de modification)', vus.orig.length > o0);
  await p.keyboard.press('Escape');
  // Optimisation
  const panneau = p.getByTestId('optim-panneau');
  ok('optimisation : panneau avec barre de progression et compteurs', await panneau.isVisible() && await p.getByTestId('optim-barre').count() === 1 && /traités/.test(await panneau.innerText()) && /restants/.test(await panneau.innerText()));
  ok('optimisation : estimation du volume affichée (Mo)', /à télécharger/.test(await panneau.innerText()) && /Mo/.test(await panneau.innerText()));
  await clic(p.getByTestId('optim-lancer'));
  await p.waitForTimeout(600);
  await clic(p.getByTestId('optim-pause'));
  await p.waitForFunction(() => /En pause/.test(document.body.innerText), null, { timeout: 15000 });
  const apresPause = vus.post.length;
  ok('pause : l\'optimisation s\'arrête avant la fin du groupe de 20', apresPause < 20);
  await clic(p.getByTestId('optim-lancer')); // « Reprendre »
  await p.waitForFunction(() => /Groupe terminé|Tous les visuels/.test(document.body.innerText), null, { timeout: 60000 });
  const creees = [...minisCrees].filter(x => x.startsWith('_min/'));
  ok('reprise : 20 miniatures créées au total, sans doublon', creees.length === new Set(creees).size && creees.length === 20);
  ok('optimisation : le compteur « traités » avance', /20 traités|1\d traités|\b[1-9]\d? traités/.test(await panneau.innerText()));
  const postAvant = vus.post.length;
  await clic(p.getByTestId('optim-lancer')); await p.waitForFunction(() => /Groupe terminé|Tous les visuels/.test(document.body.innerText), null, { timeout: 60000 });
  const encore = [...minisCrees].filter(x => x.startsWith('_min/'));
  ok('contrôle : le 2e groupe ne retraite pas les visuels du 1er (aucune miniature en double)', encore.length === new Set(encore).size && vus.post.length - postAvant <= 20);
  ok('originaux jamais réécrits ni supprimés par l\'optimisation', ![...minisCrees].some(x => !x.startsWith('_min/')) && vus.del.length === 0);
  // Suppression
  await clic(p.getByTestId('media-supprimer').first()); await p.waitForTimeout(1200);
  ok('suppression : l\'original ET sa miniature sont supprimés du stockage', vus.del.some(x => /^dos\/img\d+\.png$/.test(x)) && vus.del.some(x => /^_min\/dos\/img\d+\.webp$/.test(x)));
  ok('aucune erreur JavaScript', err.length === 0);
  await p.screenshot({ path: `${out}/mediatheque_miniatures_iphone.png` });
  await b.close();
  console.log(`${R.filter(x => x.endsWith('OK')).length}/${R.length}`);
  process.exit(R.every(x => x.endsWith('OK')) ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
