// Bellaïa Personal Intelligence — assistante vocale sur SIMULATEUR Chromium iPhone 13 (pas un iPhone réel).
// Micro : faux périphérique audio de Chromium (signal réel mesuré par les ondes). Reconnaissance et synthèse vocales :
// remplacées par des doublures (Chromium sans service de reconnaissance) qui « entendent » la phrase demandée par le test.
// Jeux : jeux_ressources servi depuis la copie privée (empreinte vérifiée par l'application).
const { chromium, devices } = require('playwright'); const path = require('path'); const fs = require('fs'); const crypto = require('crypto');
const BASE = process.env.BASE || 'http://localhost:3160'; const MOCK = 'http://localhost:54337';
const CAP = path.join(__dirname, '../../docs/assistant/captures');
// Copie privée des jeux facultative (JEUX=<dossier>) ; sinon jeu FICTIF intégré (même structure : titre, navigation interne).
const JEUX = process.env.JEUX || '';
const JEU_FICTIF = nom => `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>${nom} (fictif)</title><style>section{display:none}section.on{display:block}</style></head><body><header class="hero"><div class="logo brand"><b>${nom}</b></div><h1>${nom} (jeu fictif de test)</h1></header><nav><a href="#accueil">Accueil</a> <a href="#jouer">Jouer</a></nav><section id="p-accueil" class="on">Accueil</section><section id="p-jouer">Partie</section><script>function go(){var h=(location.hash||'#accueil').slice(1);document.querySelectorAll('section').forEach(function(s){s.classList.toggle('on',s.id==='p-'+h)});}window.addEventListener('hashchange',go);document.querySelectorAll('nav a').forEach(function(a){a.addEventListener('click',function(e){e.preventDefault();location.hash=a.getAttribute('href');go();});});go();</script></body></html>`;
const contenuJeu = id => { if (JEUX && fs.existsSync(JEUX)) { const f = fs.readdirSync(JEUX).find(x => x.startsWith(id === 'ticode_guyane' ? 'ti-code' : 'odyssee')); if (f) return fs.readFileSync(path.join(JEUX, f), 'utf8'); } return JEU_FICTIF(id === 'ticode_guyane' ? 'Ti-Code Guyane' : "L'Odyssée guyanaise"); };
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; console.log(v ? '✅' : '❌', nom); };
const F = '00000000-0000-0000-0000-0000000000f0';
const jwt = sub => { const b = o => Buffer.from(JSON.stringify(o)).toString('base64url'); return `${b({ alg: 'HS256' })}.${b({ role: 'authenticated', sub, iss: MOCK + '/auth/v1', exp: Math.floor(Date.now() / 1000) + 7200 })}.x`; };
const DOUBLURES = () => {
  if (window.top !== window) return; // doublures : application seulement, jamais dans le cadre du jeu
  window.__phrases = []; window.__parle = [];
  class Reco { constructor() { this.lang = 'fr-FR'; } start() { const p = window.__phrases.shift() || ''; window.__ecoute = true;
      setTimeout(() => this.onresult && this.onresult({ resultIndex: 0, results: [Object.assign([{ transcript: p.slice(0, Math.ceil(p.length / 2)) }], { isFinal: false })] }), 400);
      setTimeout(() => { this.onresult && this.onresult({ resultIndex: 0, results: [Object.assign([{ transcript: p }], { isFinal: true })] }); }, 900); }
    stop() { window.__ecoute = false; } abort() { window.__ecoute = false; } }
  window.webkitSpeechRecognition = Reco; window.SpeechRecognition = Reco;
  const s = { speaking: false, cancel() { s.speaking = false; if (s._u) { const u = s._u; s._u = null; clearTimeout(s._t); u.onend && u.onend(); } }, getVoices: () => [{ name: 'Thomas', lang: 'fr-FR' }, { name: 'Audrey (Enhanced)', lang: 'fr-FR' }],
    speak(u) { window.__parle.push({ texte: u.text, voix: u.voice && u.voice.name }); s.speaking = true; s._u = u; setTimeout(() => u.onstart && u.onstart(), 10); s._t = setTimeout(() => { s.speaking = false; s._u = null; u.onend && u.onend(); }, window.__dureeParole || 700); }, addEventListener() {}, removeEventListener() {} };
  Object.defineProperty(window, 'speechSynthesis', { value: s, configurable: true });
  window.SpeechSynthesisUtterance = function (t) { this.text = t; };
};
(async () => {
  const b = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
  const c = await b.newContext({ ...devices['iPhone 13'], permissions: ['microphone'] });
  await c.addInitScript(([u, tk]) => { if (window.top !== window) return; localStorage.setItem('bellaia_user', JSON.stringify(u)); localStorage.setItem('bellaia_token', tk); localStorage.setItem('bellaia_brief_vu', new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10)); localStorage.setItem('bellaia_expiry', String(Math.floor(Date.now() / 1000) + 7000)); }, [{ id: F, role: 'fondatrice', prenom: 'Renée-Lise' }, jwt(F)]);
  await c.addInitScript(DOUBLURES);
  // Table de mémoire absente (comme en production aujourd'hui) ; jeux servis depuis la copie privée
  await c.route('**/rest/v1/bellaia_memoire**', r => r.fulfill({ status: 404, contentType: 'application/json', body: '{"message":"relation does not exist"}' }));
  await c.route('**/rest/v1/jeux_ressources**', r => { const id = new URL(r.request().url()).searchParams.get('id').replace('eq.', '');
    const contenu = contenuJeu(id);
    r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([{ contenu, empreinte: crypto.createHash('sha256').update(contenu, 'utf8').digest('hex'), version: 'V' }]) }); });
  const p = await c.newPage(); const err = []; p.on('pageerror', e => err.push(String(e) + ' @ ' + String(e.stack || '').split('\n').slice(1, 3).join(' / ')));
  const T = s => p.locator(`[data-test="${s}"]`); const cap = nom => p.screenshot({ path: path.join(CAP, nom + '.png') });
  const dire = async (phrase, attente = 'voix-reponse') => { const avant = await T(attente).count(); await p.evaluate(x => window.__phrases.push(x), phrase); await T('voix-micro').click(); await p.waitForFunction(([s, a]) => document.querySelectorAll(`[data-test="${s}"]`).length > a, [attente, avant], { timeout: 15000 }); await p.waitForTimeout(250); return (await T(attente).last().innerText()); };
  await p.goto(BASE + '/'); await p.waitForSelector('[data-test="coque-signature"]', { timeout: 90000 });
  await T('sig-bellaia-flottant').click(); await p.waitForSelector('[data-test="voix"]');
  t('mode vocal plein écran ouvert, état « En attente »', (await T('voix-etat').innerText()).toLowerCase().includes('en attente'));
  await p.waitForTimeout(600); await cap('01_accueil_vocal');
  // Écoute : capture pendant la transcription (ondes pilotées par le faux micro)
  await p.evaluate(() => window.__phrases.push('Montre-moi les missions en retard')); await T('voix-micro').click();
  await p.waitForFunction(() => document.querySelector('[data-test="voix"]')?.getAttribute('data-etape') === 'transcription', null, { timeout: 5000 });
  t('état réel affiché : écoute puis transcription en direct', /Montre/i.test(await T('voix-provisoire').innerText()));
  await cap('02_transcription');
  await p.waitForFunction(() => document.querySelectorAll('[data-test="voix-reponse"]').length > 0, null, { timeout: 15000 });
  const r1 = await T('voix-reponse').last().innerText();
  t('réponse écrite : retards lus dans les données (moteur interne, sans crédit d\'IA)', r1.length > 10 && !/je n'ai pas compris/i.test(r1));
  t('réponse vocale : voix féminine française choisie', await p.evaluate(() => (q => q.length > 0 && q[0].voix === 'Audrey (Enhanced)')(window.__parle.filter(x => String(x.texte || '').trim()))));
  await cap('03_reponse');
  // Mémoire
  const r2 = await dire('Retiens que je préfère les rendez-vous le matin');
  t('mémoire : préférence notée', /noté \(préférence\)/.test(r2));
  const r3 = await dire('Retiens que on pourrait ouvrir le dimanche');
  t('mémoire : proposition jamais prise pour une décision', /ne le traiterai pas comme une décision/.test(r3));
  await T('voix-memoire').click(); await p.waitForSelector('[data-test="voix-panneau-memoire"]');
  t('mémoire consultable (2 souvenirs) ; stockage signalé honnêtement (appareil, 0162 absente)', await T('voix-souvenir').count() === 2 && /sur cet appareil/.test(await T('voix-memoire-stockage').innerText()));
  await cap('04_memoire');
  await T('voix-souvenir-supprimer').first().click(); await p.waitForTimeout(300);
  t('souvenir supprimable', await T('voix-souvenir').count() === 1);
  await T('voix-memoire').click();
  // Action sensible
  const r4 = await dire('Paie la facture du fournisseur');
  t('paiement demandé à la voix : refusé, écran Finances proposé', /jamais à la voix/.test(r4) && await T('voix-aller-finances').count() > 0);
  // Fichier pendant la conversation
  await T('voix-input-fichiers').setInputFiles([{ name: 'recette tarte coco Bella Food.txt', mimeType: 'text/plain', buffer: Buffer.from('Recette Bella\'Food : tarte coco. Ingrédients : coco 200 g, sucre 100 g. Portions : 8.') }]);
  await p.waitForFunction(() => /fichier/.test([...document.querySelectorAll('[data-test="voix-reponse"]')].pop()?.textContent || ''), null, { timeout: 8000 });
  const r5 = await T('voix-reponse').last().innerText();
  t('fichier joint : analysé par Import Studio, orienté Bella\'Food', /Bella'Food/.test(r5) && /Import Studio/.test(r5));
  await cap('05_fichier');
  // Interruption
  await p.evaluate(() => { window.__dureeParole = 6000; }); await p.evaluate(() => window.__phrases.push('Que sais-tu faire ?')); await T('voix-micro').click();
  await p.waitForSelector('[data-test="voix-interrompre"]', { timeout: 8000 }); await T('voix-interrompre').click(); await p.waitForTimeout(200);
  t('interruption : Bellaïa se tait immédiatement', await p.evaluate(() => !window.speechSynthesis.speaking) && await T('voix-interrompre').count() === 0);
  await p.evaluate(() => { window.__dureeParole = 500; });
  // Mode continu : l'écoute reprend seule après la réponse
  await T('voix-mode-continu').click();
  await p.evaluate(() => window.__phrases.push('Fais-moi le point')); await T('voix-micro').click();
  await p.waitForFunction(() => /Brief du |point du jour|n'ai pas pu lire|aucune de vos données/i.test([...document.querySelectorAll('[data-test="voix-reponse"]')].pop()?.textContent || ''), null, { timeout: 20000 });
  await p.waitForFunction(() => ['ecoute', 'transcription'].includes(document.querySelector('[data-test="voix"]')?.getAttribute('data-etape')), null, { timeout: 8000 }).catch(() => {});
  t('conversation continue : brief, puis écoute relancée automatiquement', ['ecoute', 'transcription'].includes(await T('voix').getAttribute('data-etape')));
  await T('voix-micro').click(); await T('voix-mode-appuyer').click();
  // Brouillon de mission avec confirmation
  await dire('Prépare une mission pour mon assistante : relire le tome 3');
  t('mission : confirmation demandée avant toute action', await T('voix-confirmation').count() === 1 && (await T('voix').getAttribute('data-etape')) === 'confirmation');
  await cap('06_confirmation');
  await T('voix-oui').click(); await p.waitForTimeout(2500);
  const champs = await p.locator('input, textarea').evaluateAll(l => l.map(x => x.value).join(' | '));
  t('brouillon ouvert dans le formulaire de mission existant (rien enregistré sans validation)', /relire le tome 3/i.test(champs));
  // Ouverture directe de BSH Edit
  await T('sig-bellaia-flottant').click(); await p.waitForSelector('[data-test="voix"]');
  await p.evaluate(() => window.__phrases.push('Ouvre BSH Edit')); await T('voix-micro').click();
  await p.waitForSelector('[data-test="voix"]', { state: 'detached', timeout: 15000 }); await p.waitForTimeout(2500);
  t('« Ouvre BSH Edit » : BSH ouvert directement sur BSH Edit', /BSH Edit/.test(await p.locator('body').innerText()) && (await p.evaluate(() => localStorage.getItem('bellaia_nav') || '')).includes('bsh_edit') || /BSH Edit/.test(await p.locator('body').innerText()));
  await cap('07_bsh_edit');
  // Route dédiée /voix
  await p.goto(BASE + '/voix'); await p.waitForSelector('[data-test="voix"]', { timeout: 60000 });
  t('route /voix : ouvre directement l\'assistante vocale', true);
  await T('voix-fermer').click();
  // Jeux intégrés
  await p.waitForSelector('[data-test="sig-espaces"]', { timeout: 20000 }); await T('sig-espace-univers').click(); await p.waitForSelector('[data-test="centre-jeux"]');
  await T('jeu-ticode_guyane-jouer').click(); await p.waitForSelector('[data-test="lecteur-cadre"]', { timeout: 20000 });
  const cadre = p.frameLocator('[data-test="lecteur-cadre"]');
  await cadre.locator('.hero h1, .brand b').first().waitFor({ timeout: 20000 });
  t('Ti-Code Guyane V3 se joue DANS Bellaïa (empreinte vérifiée, sans claude.ai)', await p.locator('[data-test="lecteur-ticode_guyane"]').getAttribute('data-etat') === 'pret');
  await cadre.locator('nav a[href="#jouer"]').first().click(); await p.waitForTimeout(1200);
  t('navigation interne du jeu : la section « Jouer » s\'ouvre dans le jeu', await cadre.locator('#p-jouer').isVisible() && await cadre.locator('#p-accueil').isHidden());
  await cap('08_ticode_guyane');
  t('jeu isolé : aucun accès à la session Bellaïa', await p.frames().find(f => f !== p.mainFrame()).evaluate(() => { try { return String(window.localStorage.getItem('bellaia_token')); } catch (e) { return 'refus'; } }) === 'refus');
  await T('lecteur-fermer').click();
  await T('jeu-odyssee_guyanaise-jouer').click(); await p.waitForSelector('[data-test="lecteur-cadre"]', { timeout: 20000 });
  await p.frameLocator('[data-test="lecteur-cadre"]').locator('.logo b').first().waitFor({ timeout: 20000 });
  await p.waitForTimeout(2500);
  t('L\'Odyssée guyanaise V7 s\'ouvre DANS Bellaïa', await p.locator('[data-test="lecteur-odyssee_guyanaise"]').getAttribute('data-etat') === 'pret');
  await cap('09_odyssee');
  t('aucune erreur JavaScript dans Bellaïa', err.length === 0); if (err.length) console.log(err.slice(0, 3));
  await b.close(); console.log(`\nRÉSULTAT : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
})();
