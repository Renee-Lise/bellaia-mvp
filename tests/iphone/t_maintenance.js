// Mode maintenance (Bellaïa One) — SERVEUR + SIMULATEURS. Base simulée, aucune donnée réelle.
// Le contrôle serveur n'est actif que dans ce test : application lancée avec BELLAIA_DISPONIBILITE_ACTIVE=1,
// MOCK_DISPO_FICHIER=<fichier> (mockapp SANS MOCK_ATELIER, qui remplace mes_acces), BELLAIA_DISPONIBILITE_CACHE_MS=0 (mockapp lit la configuration dans ce fichier).
// Usage : DISPO=<fichier> node tests/iphone/t_maintenance.js [dossier_captures]
const { chromium, devices } = require('playwright'); const fs = require('fs'); const path = require('path');
const BASE = 'http://localhost:3160'; const F = process.env.DISPO; const OUT = process.argv[2];
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; else console.log('ÉCHEC', nom); };
const UID = { fondatrice: '00000000-0000-0000-0000-0000000000f0', cliente: '00000000-0000-0000-0000-0000000000a0', assistante: '00000000-0000-0000-0000-0000000000e0', partenaire: '00000000-0000-0000-0000-0000000000b0', multi: '00000000-0000-0000-0000-0000000000d0', inconnu: '00000000-0000-0000-0000-000000000999' };
const jwt = sub => { const b = o => Buffer.from(JSON.stringify(o)).toString('base64url'); return `${b({ alg: 'HS256' })}.${b({ role: 'authenticated', sub, exp: Math.floor(Date.now() / 1000) + 7200 })}.x`; };
const ecrire = c => fs.writeFileSync(F, JSON.stringify({ version: 1, general: null, autorises: [], profils: {}, poles: {}, fonctions: {}, signature: "Bella'Studio — L'excellence se construit.", ...c }));
const req = async (chemin, o = {}) => { const r = await fetch(BASE + chemin, { redirect: 'manual', ...o }); return { s: r.status, h: r.headers.get('x-bellaia-disponibilite'), txt: await r.text() }; };
(async () => {
  // ── Serveur ──
  ecrire({});
  let r = await req('/'); t('S01 ouvert : accueil 200', r.s === 200 && !r.h);
  ecrire({ general: { mode: 'ferme' } });
  r = await req('/'); t('S02 maintenance générale : visiteur → 503 + message officiel', r.s === 503 && r.txt.includes('Nous préparons quelque chose de meilleur.') && r.h === 'maintenance_generale');
  t('S03 page servie sans information interne', !/supabase|localhost:54337|apikey|stack/i.test(r.txt));
  r = await req('/apercu/one'); t('S04 accès par URL directe bloqué (503)', r.s === 503);
  r = await req('/api/version'); t('S05 essentiel (version) jamais coupé', r.s === 200);
  r = await req('/api/payments/sumup/webhook', { method: 'POST', body: '{}', headers: { 'Content-Type': 'application/json' } }); t('S06 confirmation de paiement (webhook) non bloquée par la maintenance', r.h === null && r.s !== 503);
  r = await req('/api/bsh/commandes/create', { method: 'POST', body: '{}', headers: { 'Content-Type': 'application/json' } }); t('S07 API : opération refusée côté serveur en 503 JSON', r.s === 503 && JSON.parse(r.txt).erreur);
  r = await req('/', { headers: { Cookie: 'bellaia_acces=' + encodeURIComponent(jwt(UID.fondatrice)) } }); t('S08 fondatrice (vérifiée par le serveur) : accès conservé', r.s === 200 && !r.h);
  r = await req('/', { headers: { Cookie: 'bellaia_acces=' + encodeURIComponent(jwt(UID.cliente)) } }); t('S09 cliente connectée : bloquée', r.s === 503);
  r = await req('/', { headers: { Cookie: 'bellaia_acces=jeton-invente' } }); t('S10 jeton forgé : traité comme visiteur (bloqué)', r.s === 503);
  r = await req('/maintenance/connexion'); t('S11b connexion de secours servie pendant la maintenance (200)', r.s === 200 && !r.h);
  r = await req('/maintenance.html'); t('S11 page de secours statique servie (200)', r.s === 200 && r.txt.includes('Nous préparons'));
  ecrire({ profils: { cliente: { mode: 'ferme' } } });
  r = await req('/', { headers: { Cookie: 'bellaia_acces=' + encodeURIComponent(jwt(UID.cliente)) } }); const r2 = await req('/', { headers: { Cookie: 'bellaia_acces=' + encodeURIComponent(jwt(UID.assistante)) } });
  t('S12 par profil : cliente bloquée, assistante non concernée', r.s === 503 && r2.s === 200);
  ecrire({ poles: { BSH: { mode: 'ferme' } } });
  r = await req('/api/bsh/parties/create', { method: 'POST', body: '{}' }); const r3 = await req('/api/food/commandes/create', { method: 'POST', body: '{}' });
  t('S13 par pôle : BSH fermé, Food non concerné', r.s === 503 && r3.h === null);
  ecrire({ fonctions: { paiements: { mode: 'ferme' } } });
  r = await req('/api/payments/sumup/create-checkout', { method: 'POST', body: '{}' }); t('S14 fonction paiements fermée : « les autres services restent accessibles »', r.s === 503 && /autres services restent accessibles/.test(r.txt));
  ecrire({ poles: { BSH: { mode: 'lecture_seule' } } });
  r = await req('/api/bsh/parties/etat'); const r4 = await req('/api/bsh/parties/create', { method: 'POST', body: '{}' });
  t('S15 lecture seule : consultation permise, écriture refusée', r.h === null && r4.s === 503);
  ecrire({ general: { mode: 'ferme', debut: new Date(Date.now() + 3600e3).toISOString() } });
  r = await req('/'); t('S16 maintenance programmée (future) : encore ouvert', r.s === 200);
  ecrire({ general: { mode: 'ferme', debut: new Date(Date.now() - 60e3).toISOString(), fin: new Date(Date.now() + 7200e3).toISOString() } });
  r = await req('/'); t('S17 maintenance programmée en cours : fermé, réouverture annoncée car définie', r.s === 503 && /Réouverture prévue/.test(r.txt));
  ecrire({});
  r = await req('/'); t('S18 réouverture : accueil 200', r.s === 200);
  fs.unlinkSync(F);
  r = await req('/'); t('S19 configuration illisible : jamais de fermeture (dernière connue = ouverte)', r.s === 200);
  // ── GO du 16/12 : partenaires, comptes à plusieurs rôles, identification fiable, message validé, tâches essentielles
  const ck = uid => ({ headers: { Cookie: 'bellaia_acces=' + encodeURIComponent(jwt(uid)) } });
  ecrire({ profils: { partenaire: { mode: 'ferme' } } });
  let ra = await req('/', ck(UID.partenaire)), rb = await req('/', ck(UID.cliente));
  t('S20 partenaire reconnue par la base : fermer « partenaire » la bloque, la cliente passe', ra.s === 503 && rb.s === 200);
  ecrire({ profils: { cliente: { mode: 'ferme' } } });
  ra = await req('/', ck(UID.multi)); rb = await req('/', ck(UID.cliente));
  t('S21 compte cliente ET prestataire : fermer « cliente » ne le coupe pas ; cliente seule bloquée', ra.s === 200 && rb.s === 503);
  ra = await req('/', ck(UID.partenaire)); t('S22 partenaire non concernée par la fermeture des clientes', ra.s === 200);
  ecrire({ general: { mode: 'ferme' } });
  ra = await req('/', ck(UID.multi)); rb = await req('/', ck(UID.fondatrice));
  t('S23 maintenance générale : compte à plusieurs rôles bloqué, fondatrice ouverte', ra.s === 503 && rb.s === 200);
  ra = await req('/', ck(UID.inconnu)); t('S24 jeton bien formé mais refusé par la base : traité comme visiteur', ra.s === 503);
  t('S25 message validé : « temporairement en maintenance », aucune annonce de reprise', ra.txt.includes('temporairement en maintenance') && !ra.txt.includes('Nos services seront'));
  ra = await req('/api/payments/sumup/verify-status', { method: 'POST', body: '{}', headers: { 'Content-Type': 'application/json' } });
  t('S26 paiement en cours : la vérification de statut n\'est pas coupée par la maintenance (sa propre protection s\'applique)', ra.h === null && ra.s !== 503);
  ra = await req('/api/cron/brief'); t('S27 tâche planifiée : non coupée par la maintenance, mais refusée sans son secret', ra.h === null && (ra.s === 401 || ra.s === 403));
  ra = await req('/api/disponibilite/etat', ck(UID.fondatrice)); const et = JSON.parse(ra.txt);
  t('S28 état du contrôle serveur : deux booléens, aucune configuration', ra.s === 200 && Object.keys(et).sort().join() === 'actif,force' && et.actif === true);
  ecrire({});
  // ── Écrans (iPhone 13) ──
  const b = await chromium.launch();
  for (const [nom, schema] of [['sombre', 'dark'], ['clair', 'light']]) {
    ecrire({ general: { mode: 'ferme' } });
    const ctx = await b.newContext({ ...devices['iPhone 13'], colorScheme: schema }); const p = await ctx.newPage();
    const rp = await p.goto(BASE + '/'); t(`E01 ${nom} : page de maintenance sur iPhone (503)`, rp.status() === 503 && await p.isVisible('text=Nous préparons quelque chose de meilleur.'));
    t(`E02 ${nom} : aucun débordement horizontal`, !(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)));
    const h = await p.evaluate(() => document.getElementById('acces').getBoundingClientRect().height); t(`E03 ${nom} : lien fondatrice tactile ≥ 44 px`, h >= 44);
    if (OUT) await p.screenshot({ path: path.join(OUT, `maintenance_iphone_${nom}.png`) });
    if (nom === 'sombre') {
      // Session absente ou expirée : le lien mène à la connexion de secours, toujours ouverte (chemin essentiel).
      await p.click('#acces'); await p.waitForSelector('[data-testid="maint-connexion"]', { timeout: 60000 });
      t('E17 session expirée : « Espace fondatrice » → connexion de secours servie malgré la maintenance', p.url().endsWith('/maintenance/connexion') && await p.isVisible('[data-testid="maint-email"]'));
      t('E18 connexion de secours sans débordement (carte comprise)', await p.evaluate(() => { const f = document.querySelector('form').getBoundingClientRect(); return document.documentElement.scrollWidth <= innerWidth + 1 && f.left >= 0 && f.right <= innerWidth; }));
      await p.fill('[data-testid="maint-email"]', 'essai@exemple.invalid'); await p.fill('[data-testid="maint-mdp"]', 'faux-mot-de-passe'); await p.click('[data-testid="maint-valider"]');
      await p.waitForSelector('[data-testid="maint-erreur"]', { timeout: 30000 });
      t('E19 identifiants refusés : message clair, pas d\'accès, mot de passe effacé', p.url().endsWith('/maintenance/connexion') && (await p.inputValue('[data-testid="maint-mdp"]')) === '' && /refusé/.test(await p.textContent('[data-testid="maint-erreur"]')));
      if (OUT) await p.screenshot({ path: path.join(OUT, 'connexion_secours_iphone.png') });
    }
    await ctx.close();
  }
  ecrire({});
  const ctx = await b.newContext({ ...devices['iPhone 13'] }); const p = await ctx.newPage(); const err = []; p.on('pageerror', e => err.push(String(e)));
  await p.route('http://localhost:54337/**', async rt => { const u = new URL(rt.request().url()); if (u.pathname.endsWith('/rpc/mes_acces')) return rt.fulfill({ json: { fondatrice: true, roles: [], permissions: [], hote_bsh: false } }); return rt.continue(); });
  await p.addInitScript(tok => localStorage.setItem('bellaia_token', tok), jwt(UID.fondatrice));
  p.on('dialog', d => d.accept());
  await p.goto(BASE + '/apercu/disponibilite'); await p.waitForSelector('[data-testid="dispo-panneau"]', { timeout: 90000 });
  t('E04b panneau : aucun débordement horizontal sur iPhone', await p.evaluate(() => document.documentElement.scrollWidth <= 390 && innerWidth === 390));
  t('E04 panneau : avertissement « aucune activation réelle »', /aucune activation réelle/.test(await p.textContent('[data-testid="dispo-avertissement"]')));
  await p.click('[data-testid="dispo-pole-BSH"]');
  t('E05 panneau : fermer le pôle BSH (confirmé) → état « pôles : BSH »', /pôles : BSH/.test(await p.textContent('[data-testid="dispo-etat"]')));
  await p.selectOption('[data-testid="dispo-apercu-profil"]', 'cliente'); await p.selectOption('[aria-label="Pôle"]', 'BSH');
  t('E06 aperçu par profil : page de maintenance rendue pour une cliente sur BSH', await p.isVisible('[data-testid="dispo-apercu-page"]'));
  await p.fill('[data-testid="dispo-phrase"]', 'désactive les paiements'); await p.click('[data-testid="dispo-preparer"]');
  t('E07 voix : changement préparé, pas appliqué', /paiements/.test(await p.textContent('[data-testid="dispo-attente"]')) && !/fonctions/.test(await p.textContent('[data-testid="dispo-etat"]')));
  await p.click('[data-testid="dispo-confirmer"]');
  t('E08 voix : appliqué après confirmation, journal tracé', /fonctions : paiements/.test(await p.textContent('[data-testid="dispo-etat"]')) && (await p.$$('[data-testid="dispo-journal-ligne"]')).length === 2);
  await p.locator('[data-testid="dispo-simuler"]').scrollIntoViewIfNeeded(); await p.click('[data-testid="dispo-simuler"]');
  t('E09 Guardian : proposition affichée, rien fermé automatiquement', /Proposition/.test(await p.textContent('[data-testid="dispo-guardian"]')) && !/maintenance générale/.test(await p.textContent('[data-testid="dispo-etat"]')));
  if (OUT) await p.screenshot({ path: path.join(OUT, 'panneau_disponibilite.png'), fullPage: true });
  await p.click('[data-testid="dispo-rouvrir"]');
  t('E10 réouverture rapide', (await p.textContent('[data-testid="dispo-etat"]')).trim() === 'Application ouverte');
  t('E11 panneau sans débordement ni erreur', (await p.evaluate(() => innerWidth === 390 && document.documentElement.scrollWidth <= 391)) && err.length === 0);
  // Bibliothèque d'illustrations
  await p.goto(BASE + '/apercu/illustrations'); await p.waitForSelector('[data-testid="ill-bib"]', { timeout: 90000 });
  t('E12 bibliothèque : 26 sujets, aucun validé', (await p.$$('[data-testid="ill-liste"] li button')).length === 26 && /Validées\s*0/.test(await p.textContent('[data-testid="ill-synthese"]')));
  await p.selectOption('[data-testid="ill-filtre-statut"]', 'pilote');
  t('E13 filtre « pilote » : 6', (await p.$$('[data-testid="ill-liste"] li button')).length === 6);
  await p.click('[data-testid="ill-ILL-FRU-0001"]');
  t('E14 détail : v1 refusée conservée + v2 pilote ; cadre de 21 mm signalé trop petit', await p.isVisible('[data-testid="ill-version-1"]') && await p.isVisible('[data-testid="ill-version-2"]') && /cadre trop petit/.test(await p.textContent('[data-testid="ill-usage-GSCP-001"]')));
  const png = (w, h) => { const { PNG } = (() => { try { return require('pngjs'); } catch { return {}; } })(); return null; };
  const fichier = async (nom, cote) => { const buf = await p.evaluate(async c => { const cv = document.createElement('canvas'); cv.width = c; cv.height = c; const x = cv.getContext('2d'); x.fillStyle = '#e9c6cb'; x.fillRect(0, 0, c, c); x.fillStyle = '#0e1229'; x.fillRect(c / 4, c / 4, c / 2, c / 2); return Array.from(new Uint8Array(await (await new Promise(r => cv.toBlob(r, 'image/png'))).arrayBuffer())); }, cote); return { name: nom, mimeType: 'image/png', buffer: Buffer.from(buf) }; };
  await p.fill('[data-testid="ill-import-source"]', 'Essai simulateur');
  await p.setInputFiles('[data-testid="ill-import-fichiers"]', [await fichier('miniature.png', 200), await fichier('grande_image.png', 1600)]);
  await p.waitForSelector('[data-testid="ill-import-rapport"]');
  const rap = await p.textContent('[data-testid="ill-import-rapport"]');
  t('E15 import par lot : 1 ajoutée, la miniature 200 px refusée (jamais agrandie)', /1 ajoutée/.test(rap) && /1 refusée/.test(rap) && /miniature/.test(rap));
  if (OUT) await p.screenshot({ path: path.join(OUT, 'bibliotheque_illustrations.png'), fullPage: true });
  t('E16 bibliothèque sans débordement ni erreur', (await p.evaluate(() => innerWidth === 390 && document.documentElement.scrollWidth <= 391)) && err.length === 0);
  // ── Panneau branché sur la « base » : action rapide → configuration enregistrée → serveur ; conflit ; réouverture
  ecrire({});
  { const ctx2 = await b.newContext({ ...devices['iPhone 13'] }); const p2 = await ctx2.newPage(); const dial = []; p2.on('dialog', d => { dial.push(d.message()); d.accept(); });
    await ctx2.addCookies([{ name: 'bellaia_acces', value: encodeURIComponent(jwt(UID.fondatrice)), url: BASE }]);
    await p2.route('http://localhost:54337/**', rt => rt.continue());
    await p2.addInitScript(tok => localStorage.setItem('bellaia_token', tok), jwt(UID.fondatrice));
    await p2.goto(BASE + '/apercu/disponibilite?base=1'); await p2.waitForSelector('[data-testid="dispo-rapides"]', { timeout: 90000 });
    await p2.waitForFunction(() => /ACTIF|désactivé/.test(document.querySelector('[data-testid="dispo-avertissement"]').textContent));
    t('E20 panneau (base) : état réel du contrôle serveur affiché', /ACTIF/.test(await p2.textContent('[data-testid="dispo-avertissement"]')));
    const v0 = JSON.parse(fs.readFileSync(F, 'utf8')).version || 0;
    await p2.click('[data-testid="dispo-rapide-fermer_public"]'); await p2.waitForFunction(() => /profils/.test(document.querySelector('[data-testid="dispo-etat"]').textContent));
    const enreg = JSON.parse(fs.readFileSync(F, 'utf8'));
    t('E21 « Fermer les accès publics » confirmé : configuration enregistrée (version +1, visiteurs et clientes)', enreg.version === v0 + 1 && !!enreg.profils.visiteur && !!enreg.profils.cliente && dial.some(m => /ACTIF/.test(m)));
    let rv = await req('/'); let rp = await req('/', ck(UID.partenaire));
    t('E22 effet serveur : visiteur bloqué, partenaire ouverte', rv.s === 503 && rp.s === 200);
    await p2.reload(); await p2.waitForSelector('[data-testid="dispo-rapides"]', { timeout: 60000 });
    t('E23 la fondatrice recharge la page pendant la fermeture : toujours servie (session transmise)', await p2.isVisible('[data-testid="dispo-etat"]'));
    fs.writeFileSync(F, JSON.stringify({ ...enreg, version: 5 }));
    await p2.click('[data-testid="dispo-rapide-rouvrir"]'); await p2.waitForTimeout(800);
    t('E24 modification concurrente : rien n\'est écrasé, avertissement affiché', JSON.parse(fs.readFileSync(F, 'utf8')).version === 5 && dial.some(m => /modifiée ailleurs/.test(m)));
    await p2.click('[data-testid="dispo-rapide-rouvrir"]'); await p2.waitForFunction(() => /ouverte/.test(document.querySelector('[data-testid="dispo-etat"]').textContent));
    rv = await req('/'); t('E25 « Rouvrir » : configuration ouverte, visiteur servi (200)', rv.s === 200 && JSON.parse(fs.readFileSync(F, 'utf8')).version === 6);
    t('E26 historique affiché', (await p2.$$('[data-testid="dispo-journal-ligne"]')).length >= 2);
    if (OUT) await p2.screenshot({ path: path.join(OUT, 'panneau_base_iphone.png'), fullPage: true });
    // Bibliothèque (base) : registre de départ, import ChatGPT complet, validation par la fondatrice
    await p2.goto(BASE + '/apercu/illustrations?base=1'); await p2.waitForSelector('[data-testid="ill-init"]', { timeout: 60000 });
    await p2.click('[data-testid="ill-init"] button'); await p2.waitForFunction(() => document.querySelectorAll('[data-testid="ill-liste"] li button').length === 26, null, { timeout: 30000 });
    t('E27 registre de départ : 26 sujets, aucun validé', /Validées\s*0/.test(await p2.textContent('[data-testid="ill-synthese"]')));
    await p2.selectOption('[data-testid="ill-import-droits"]', 'outil_generatif_usage_commercial_sous_reserve');
    t('E28 droits ChatGPT : champs d\'origine demandés, mention « sous réserve », jamais « libre de droits »', await p2.isVisible('[data-testid="ill-import-generatif"]') && /sous réserve/.test(await p2.textContent('[data-testid="ill-import-generatif"]')) && !/libre de droits\./.test(await p2.content()));
    await p2.fill('[aria-label="Nom (import individuel)"]', 'Iguane vert'); await p2.selectOption('[aria-label="Catégorie d\'import"]', 'animaux');
    await p2.fill('[data-testid="ill-import-source"]', 'ChatGPT, essai simulateur'); await p2.fill('[data-testid="ill-import-date"]', '2026-12-16'); await p2.fill('[data-testid="ill-import-consigne"]', 'Iguane vert réaliste, fond blanc');
    const png = await p2.evaluate(async () => { const c = document.createElement('canvas'); c.width = 1200; c.height = 1200; const x = c.getContext('2d'); x.fillStyle = '#3a7'; x.fillRect(0, 0, 1200, 1200); x.fillStyle = '#fff'; x.fillRect(100, 100, 300, 300); return c.toDataURL('image/png').split(',')[1]; });
    await p2.setInputFiles('[data-testid="ill-import-fichiers"]', { name: 'iguane.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') });
    await p2.waitForFunction(() => /Enregistré|interrompu/.test(document.querySelector('[data-testid="ill-import-rapport"]')?.textContent || ''), null, { timeout: 30000 });
    const rap29 = await p2.textContent('[data-testid="ill-import-rapport"]'); const idIg = (rap29.match(/Enregistré : (ILL-ANI-\d{4}) v1/) || [])[1];
    t('E29 import ChatGPT : « Iguane vert » existe déjà → nouvelle version de la même fiche (aucun doublon), original déposé en privé', !!idIg && /0 ajoutée\(s\), 1 nouvelle\(s\) version/.test(rap29) && (await p2.$$('[data-testid="ill-liste"] li button')).length === 26);
    await p2.click(`[data-testid="ill-${idIg}"]`); await p2.click('[data-testid="ill-valider-1"]');
    await p2.waitForFunction(() => /validée/.test(document.querySelector('[data-testid="ill-import-rapport"]')?.textContent || ''), null, { timeout: 15000 });
    const ok30 = await p2.waitForFunction(() => /Validées\s*1/.test(document.querySelector('[data-testid="ill-synthese"]').textContent), null, { timeout: 10000 }).then(() => true, () => false);
    t('E30 validation graphique par la fondatrice (confirmée) ; synthèse : 1 validée', ok30);
    t('E31 bibliothèque (base) sans débordement (390 px)', await p2.evaluate(() => innerWidth === 390 && document.documentElement.scrollWidth <= 391));
    if (OUT) await p2.screenshot({ path: path.join(OUT, 'bibliotheque_base_iphone.png') });
    await ctx2.close(); }
  await b.close();
  console.log(`t_maintenance : ${ok}/${n}`); if (ok !== n) process.exit(1);
})();
