// Partage des documents (P0 du 09/12/2026) — SIMULATEUR Chromium iPhone 13 (pas un iPhone réel), base simulée (mockapp).
// La feuille de partage native n'existe pas en Chromium : navigator.canShare/share sont remplacés par un CAPTEUR qui
// enregistre exactement ce que Bellaïa transmet (fichier, nom, type, octets). Le comportement réel de WhatsApp reste
// à vérifier sur l'iPhone de la fondatrice.
// Usage : node tests/iphone/mockapp.js & ; next start -p 3160 ; node tests/iphone/t_partage_documents.js [captures]
const { chromium, devices } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:3160'; const MOCK = 'http://localhost:54337'; const D = process.argv[2] || null;
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; console.log(v ? '✅' : '❌', nom); };
const F = '00000000-0000-0000-0000-0000000000f0';
const jwt = sub => { const b = o => Buffer.from(JSON.stringify(o)).toString('base64url'); return `${b({ alg: 'HS256' })}.${b({ role: 'authenticated', sub, iss: MOCK + '/auth/v1', exp: Math.floor(Date.now() / 1000) + 7200 })}.x`; };
const cap = (p, nom) => D ? p.screenshot({ path: `${D}/${nom}.png` }) : null;
const contexte = async (b, mode) => {
  const c = await b.newContext({ ...devices['iPhone 13'], acceptDownloads: true, permissions: ['clipboard-read', 'clipboard-write'] });
  await c.addInitScript(([u, tk, mode]) => {
    localStorage.setItem('bellaia_user', JSON.stringify(u)); localStorage.setItem('bellaia_token', tk); localStorage.setItem('bellaia_brief_vu', new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10)); localStorage.setItem('bellaia_expiry', String(Math.floor(Date.now() / 1000) + 7000));
    localStorage.setItem('bellaia-nav', JSON.stringify({ 'f:fondatrice': { v: 'administratif', t: Date.now() } }));
    window.__partages = [];
    if (mode === 'iphone' || mode === 'annule') {
      Object.defineProperty(navigator, 'canShare', { configurable: true, value: d => !!(d && Array.isArray(d.files) && d.files.length && d.files.every(f => f instanceof File)) });
      Object.defineProperty(navigator, 'share', { configurable: true, value: async d => {
        if (mode === 'annule') { const e = new Error('Share canceled'); e.name = 'AbortError'; throw e; }
        const f = d.files[0]; const tete = new TextDecoder().decode(new Uint8Array(await f.slice(0, 5).arrayBuffer()));
        window.__partages.push({ nom: f.name, type: f.type, taille: f.size, tete, estFile: f instanceof File, cles: Object.keys(d) });
      } });
    } else { Object.defineProperty(navigator, 'canShare', { configurable: true, value: undefined }); Object.defineProperty(navigator, 'share', { configurable: true, value: undefined }); }
  }, [{ id: F, role: 'fondatrice', prenom: 'Fondatrice' }, jwt(F), mode]);
  return c;
};
const ouvrirDocument = async p => {
  await p.goto(BASE + '/');
  // Branche : écran mémorisé « administratif » ; production : Gestion → Documents & factures
  const vu = await p.waitForSelector('text=+ Nouveau document', { timeout: 60000 }).catch(() => null);
  if (!vu) { await p.getByText('Gestion', { exact: true }).last().tap().catch(() => {}); await p.getByText('Documents & factures').first().tap().catch(() => {}); await p.waitForSelector('text=+ Nouveau document', { timeout: 60000 }); }
  await p.getByText('+ Nouveau document').tap(); await p.waitForSelector('text=Quel document ?');
  await p.locator('button').filter({ hasText: /^\S*\s*Devis$/ }).first().click();
  await p.waitForSelector('[data-testid="doc-partager"]', { timeout: 30000 });
};
(async () => {
  const b = await chromium.launch();
  // 1. iPhone (feuille de partage avec fichiers)
  let c = await contexte(b, 'iphone'); let p = await c.newPage(); await ouvrirDocument(p); await cap(p, '01_actions_document');
  const corps = await p.locator('body').innerText();
  t('3 actions distinctes : Partager le document, Copier le message, Télécharger le PDF', /Partager le document \(PDF\)/.test(corps) && /Copier le message/.test(corps) && /Télécharger le PDF/.test(corps));
  t('plus aucun « PDF en pièce jointe » ni « Partager directement »', !/pièce jointe\)|Partager directement/.test(corps));
  t('e-mail : libellé honnête (PDF à joindre)', /Préparer un e-mail \(PDF à joindre\)/.test(corps));
  await p.getByTestId('doc-partager').tap(); await p.waitForTimeout(4000);
  const parts = await p.evaluate(() => window.__partages);
  t('share() appelé une fois avec un fichier', parts.length === 1);
  const f = parts[0] || {};
  t('véritable objet File transmis', f.estFile === true);
  t('type MIME application/pdf', f.type === 'application/pdf');
  t('nom de fichier .pdf, sans espace ni accent', /^[A-Za-z0-9-]+\.pdf$/.test(f.nom || ''));
  t('contenu réel : signature %PDF-', f.tete === '%PDF-');
  t('fichier non vide (> 1 Ko)', f.taille > 1000);
  t('aucun texte joint au fichier (files + title seulement)', JSON.stringify(f.cles) === JSON.stringify(['files', 'title']));
  const msg = await p.locator('body').innerText();
  t('message honnête : « Menu de partage terminé… vérifiez »', /Menu de partage terminé/.test(msg) && /Vérifiez dans WhatsApp/.test(msg));
  t('jamais « document envoyé » / « envoyé ✓ »', !/(document|devis|PDF) envoyé|Devis envoyé|✅ Partagé$/m.test(msg));
  t('bouton « Marquer comme envoyé » proposé (confirmation explicite)', (await p.getByTestId('doc-confirmer-envoi').count()) === 1);
  const pieces = await (await p.request.get(MOCK + '/rest/v1/bellaia_pieces?select=*')).json();
  t('statut en base resté « brouillon » après le partage', pieces.length >= 1 && pieces.every(x => x.statut === 'brouillon'));
  await cap(p, '02_apres_partage');
  await p.getByTestId('doc-copier').tap(); await p.waitForTimeout(600);
  const copie = await p.evaluate(() => navigator.clipboard.readText()).catch(() => '');
  t('message copié = message affiché (devis, sans prétendre joindre de fichier)', /devis/.test(copie) && !/ci-joint|pièce jointe/i.test(copie) && copie.trim() === (await p.getByTestId('doc-message').innerText()).trim());
  p.once('dialog', d => d.accept()); await p.getByTestId('doc-confirmer-envoi').tap(); await p.waitForTimeout(1500);
  const apres = await (await p.request.get(MOCK + '/rest/v1/bellaia_pieces?select=*')).json();
  t('confirmation explicite : statut « envoyé » seulement maintenant', apres.some(x => x.statut === 'envoye'));
  await c.close();
  // 2. Annulation du menu de partage
  c = await contexte(b, 'annule'); p = await c.newPage(); await ouvrirDocument(p);
  await p.getByTestId('doc-partager').tap(); await p.waitForTimeout(3000);
  t('annulation : « Partage annulé : rien n\'a été transmis »', /Partage annulé : rien n'a été transmis/.test(await p.locator('body').innerText()));
  t('annulation : pas de bouton « Marquer comme envoyé »', (await p.getByTestId('doc-confirmer-envoi').count()) === 0);
  await c.close();
  // 3. Ordinateur sans partage de fichiers : téléchargement réel du PDF
  c = await contexte(b, 'ordinateur'); p = await c.newPage(); await ouvrirDocument(p);
  const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 20000 }).catch(() => null), p.getByTestId('doc-partager').tap()]);
  t('sans partage de fichiers : PDF téléchargé', !!dl && /\.pdf$/.test(dl.suggestedFilename()));
  if (dl) { const chemin = await dl.path(); const tete = require('fs').readFileSync(chemin).subarray(0, 5).toString(); t('fichier téléchargé = vrai PDF', tete === '%PDF-'); }
  t('message : « ne permet pas de partager un fichier : le PDF a été téléchargé »', /ne permet pas de partager un fichier : le PDF a été téléchargé/.test(await p.locator('body').innerText()));
  await cap(p, '03_ordinateur');
  await b.close(); console.log(`RÉSULTAT : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
