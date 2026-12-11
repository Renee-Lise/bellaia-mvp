// BSH Edit : accès depuis l'accueil fondatrice BSH, 17 rubriques, ouvrage ouvert, lecture, export DOCX.
// Variante PRODUCTION (navigation de la production 661ef1f + paquet BSH Edit). SIMULATEUR Chromium iPhone 13 (pas un iPhone réel), base SIMULÉE (MOCK_SS=1 node tests/iphone/mockapp.js) avec un
// ouvrage de démonstration neutre. Usage : node tests/iphone/t_bsh_edit.js [dossier_captures]
const { chromium, devices } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:3160'; const D = process.argv[2] || null;
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; console.log(v ? '✅' : '❌', nom); };
const F = '00000000-0000-0000-0000-0000000000f0', C = '00000000-0000-0000-0000-0000000000a0';
const jwt = sub => { const b = o => Buffer.from(JSON.stringify(o)).toString('base64url'); return `${b({ alg: 'HS256' })}.${b({ role: 'authenticated', sub, iss: 'http://localhost:54337/auth/v1', exp: Math.floor(Date.now() / 1000) + 7200 })}.x`; };
const ctxDe = async (b, u) => { const c = await b.newContext({ ...devices['iPhone 13'], acceptDownloads: true }); await c.addInitScript(([u, tk]) => { localStorage.setItem('bellaia_user', JSON.stringify(u)); localStorage.setItem('bellaia_token', tk); localStorage.setItem('bellaia_brief_vu', new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10)); localStorage.setItem('bellaia_expiry', String(Math.floor(Date.now() / 1000) + 7000)); localStorage.removeItem('bellaia-nav'); }, [u, jwt(u.id)]); return c; };
const cap = (p, nom) => D ? p.screenshot({ path: `${D}/${nom}.png` }) : null;
(async () => {
  const b = await chromium.launch();
  const ctx = await ctxDe(b, { id: F, role: 'fondatrice', prenom: 'Fondatrice' }); const p = await ctx.newPage();
  await p.goto(BASE + '/'); await p.waitForSelector("text=Pôles Bella'Studio", { timeout: 180000 });
  // Production : Fondatrice → Pôles Bella'Studio → BSH (back-office Bella'Secret Home)
  await p.getByText("Pôles Bella'Studio").scrollIntoViewIfNeeded(); await p.locator('div,button').filter({ hasText: /^✦\s*BSH\s*›$/ }).last().tap(); await p.waitForTimeout(3000);
  t('accueil BSH : carte « BSH Edit » visible', (await p.getByTestId('bsh-accueil-edit').count()) === 1);
  await cap(p, '00_accueil_bsh_carte_bsh_edit');
  await p.getByTestId('bsh-accueil-edit').tap(); await p.waitForSelector('[data-testid="bsh-edit"]', { timeout: 30000 }); await p.waitForTimeout(1500);
  t('BSH Edit ouvert depuis l\'accueil BSH', (await p.getByTestId('bsh-edit').count()) === 1);
  const rubs = await p.locator('[data-testid^="bsh-edit-rub-"]').count();
  t('17 rubriques', rubs === 17);
  t('tableau de bord : 1 ouvrage, 3 chapitres (données de la base)', /Ouvrages\s*1/.test(await p.getByTestId('bsh-edit').innerText()) && /Chapitres et épisodes\s*3/.test(await p.getByTestId('bsh-edit').innerText()));
  const ids = ['tableau', 'ouvrages', 'writing', 'voice', 'audio', 'cinema', 'design', 'personnages', 'scenarios', 'miseenpage', 'corrections', 'publication', 'ventes', 'mediatheque', 'missions', 'droits', 'parametres'];
  let vides = 0; let i = 1;
  for (const id of ids) {
    await p.getByTestId('bsh-edit-rub-' + id).tap(); await p.waitForTimeout(400);
    const txt = await p.getByTestId('bsh-edit').innerText();
    if (txt.length < 200) vides++;
    await cap(p, `${String(i++).padStart(2, '0')}_bsh_edit_${id}`);
  }
  t('chaque rubrique affiche un contenu réel ou son état (aucune page vide)', vides === 0);
  // Boutons : aucun bouton désactivé sans explication dans BSH Edit
  const desactives = await p.locator('[data-testid="bsh-edit"] button[disabled]').count();
  t('aucun bouton inactif', desactives === 0);
  // Mes ouvrages → Lire
  await p.getByTestId('bsh-edit-rub-ouvrages').tap(); await p.getByRole('button', { name: 'Lire' }).first().tap(); await p.waitForTimeout(600);
  t('lecture continue de l\'ouvrage', (await p.getByTestId('bsh-edit-lecture').count()) === 1 && /Épisode 3/.test(await p.getByTestId('bsh-edit-lecture').innerText()));
  await cap(p, '20_lecture'); await p.getByRole('button', { name: '‹ Mes ouvrages' }).tap(); await p.waitForTimeout(300);
  // Écrire et modifier → studio commun, ouvrage ouvert directement
  await p.getByTestId('bsh-edit-rub-ouvrages').tap(); await p.getByRole('button', { name: 'Écrire et modifier' }).first().tap(); await p.waitForTimeout(1500);
  t('écriture : le studio commun s\'ouvre sur l\'ouvrage', (await p.getByTestId('bsh-edit-studio').count()) === 1 && /Épisode 1/.test(await p.getByTestId('bsh-edit-studio').innerText()));
  await cap(p, '21_ecrire_modifier');
  await p.locator('button', { hasText: '‹ BSH Edit' }).first().tap(); await p.waitForTimeout(400);
  // Publication → DOCX réel
  await p.getByTestId('bsh-edit-rub-publication').tap(); await p.waitForTimeout(300);
  // Le nom demandé est lu sur le lien (Chromium sans interface renvoie toujours « download » pour un fichier blob).
  await (p.evaluate("(() => { const c = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { window.__nomDl = this.download; return c.call(this); }; })()"));
  const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 15000 }), p.getByTestId('bsh-edit-ouvrage').first().tap()]);
  const chemin = await dl.path(); const octets = require('fs').readFileSync(chemin); const nom = await p.evaluate('window.__nomDl');
  t('export DOCX réel (archive Word valide, nom .docx)', octets.slice(0, 2).toString() === 'PK' && octets.includes(Buffer.from('word/document.xml')) && octets.length > 1000 && /\.docx$/.test(nom || ''));
  await ctx.close();
  // Cliente : aucun accès
  const ctx2 = await ctxDe(b, { id: C, role: 'cliente', prenom: 'Cliente' }); const p2 = await ctx2.newPage(); await p2.goto(BASE + '/'); await p2.waitForTimeout(6000);
  t('cliente : BSH Edit absent', (await p2.getByTestId('bsh-edit').count()) === 0 && (await p2.getByTestId('bsh-accueil-edit').count()) === 0);
  await b.close(); console.log(`RÉSULTAT : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
