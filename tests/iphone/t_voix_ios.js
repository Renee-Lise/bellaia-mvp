// P0 du 21/12 : « Bellaïa ne répond pas quand je lui parle sur mon iPhone ».
// Simulateur Chromium iPhone 13 (PAS un iPhone réel). Les doublures reproduisent trois comportements connus d'iOS :
//  1. reconnaissance : résultats PROVISOIRES seulement (aucun « définitif » avant l'arrêt) ;
//  2. synthèse : refusée (« not-allowed ») tant qu'un premier énoncé n'a pas été lancé PENDANT un geste ;
//  3. micro : capter l'audio (getUserMedia) en même temps que la reconnaissance la coupe.
// Chaîne vérifiée : micro → reconnaissance → transcription → compréhension → réponse écrite → voix, puis enchaînements,
// interruption, reprise et erreur explicite.
const { chromium, devices } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:3160'; const MOCK = 'http://localhost:54337';
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; console.log(v ? '✅' : '❌', nom); };
const F = '00000000-0000-0000-0000-0000000000f0';
const jwt = sub => { const b = o => Buffer.from(JSON.stringify(o)).toString('base64url'); return `${b({ alg: 'HS256' })}.${b({ role: 'authenticated', sub, iss: MOCK + '/auth/v1', exp: Math.floor(Date.now() / 1000) + 7200 })}.x`; };
const DOUBLURES_IOS = () => {
  if (window.top !== window) return;
  window.__phrases = []; window.__parle = []; window.__refus = 0; window.__micros = 0; window.__erreurReco = null; window.__starts = 0;
  class Reco { constructor() { this.lang = 'fr-FR'; }
    start() { window.__starts++; const p = window.__phrases.shift() || ''; const e = window.__erreurReco; window.__erreurReco = null;
      if (e) { setTimeout(() => this.onerror && this.onerror({ error: e }), 200); setTimeout(() => this.onend && this.onend(), 260); return; }
      setTimeout(() => this.onresult && this.onresult({ resultIndex: 0, results: [Object.assign([{ transcript: p.slice(0, Math.ceil(p.length / 2)) }], { isFinal: false })] }), 300);
      // Safari iOS : plusieurs segments, tous PROVISOIRES (le premier n'est jamais confirmé)
      const k = p.indexOf(' ', Math.ceil(p.length / 2)); const a = k > 0 ? p.slice(0, k) : p, b2 = k > 0 ? p.slice(k) : '';
      setTimeout(() => this.onresult && this.onresult({ resultIndex: 1, results: [Object.assign([{ transcript: a }], { isFinal: false }), Object.assign([{ transcript: b2 }], { isFinal: false })] }), 700); }
    stop() {} abort() {} }
  window.webkitSpeechRecognition = Reco; window.SpeechRecognition = Reco;
  const md = navigator.mediaDevices; if (md) { const g = md.getUserMedia?.bind(md); md.getUserMedia = c => { window.__micros++; return g ? g(c) : Promise.reject(new Error('absent')); }; }
  const s = { speaking: false, debloque: false,
    cancel() { s.speaking = false; if (s._u) { const u = s._u; s._u = null; clearTimeout(s._t); u.onerror && u.onerror({ error: 'interrupted' }); } },
    getVoices: () => [{ name: 'Thomas', lang: 'fr-FR' }, { name: 'Amélie', lang: 'fr-FR' }],
    speak(u) {
      if (!s.debloque) { if (navigator.userActivation && navigator.userActivation.isActive) s.debloque = true; else { window.__refus++; setTimeout(() => u.onerror && u.onerror({ error: 'not-allowed' }), 5); return; } }
      if (!String(u.text || '').trim()) return; // énoncé muet de déblocage
      window.__parle.push({ texte: u.text, voix: u.voice && u.voice.name }); s.speaking = true; s._u = u; setTimeout(() => u.onstart && u.onstart(), 10);
      s._t = setTimeout(() => { s.speaking = false; s._u = null; u.onend && u.onend(); }, window.__dureeParole || 600); },
    addEventListener() {}, removeEventListener() {} };
  Object.defineProperty(window, 'speechSynthesis', { value: s, configurable: true });
  window.SpeechSynthesisUtterance = function (x) { this.text = x; };
};
(async () => {
  const b = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
  const c = await b.newContext({ ...devices['iPhone 13'], permissions: ['microphone'] });
  await c.addInitScript(([u, tk]) => { if (window.top !== window) return; localStorage.setItem('bellaia_user', JSON.stringify(u)); localStorage.setItem('bellaia_token', tk); localStorage.setItem('bellaia_brief_vu', new Date().toISOString().slice(0, 10)); localStorage.setItem('bellaia_expiry', String(Math.floor(Date.now() / 1000) + 7000)); }, [{ id: F, role: 'fondatrice', prenom: 'Renée-Lise' }, jwt(F)]);
  await c.addInitScript(DOUBLURES_IOS);
  await c.route('**/rest/v1/bellaia_memoire**', r => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  const p = await c.newPage(); const err = []; p.on('pageerror', e => err.push(String(e)));
  const T = s => p.locator(`[data-test="${s}"]`);
  const etats = []; await p.exposeFunction('__etat', x => etats.push(x));
  await p.goto(BASE + '/'); await p.waitForSelector('[data-test="coque-signature"]', { timeout: 90000 });
  await T('sig-bellaia-flottant').click(); await p.waitForSelector('[data-test="voix"]');
  await p.evaluate(() => { const el = document.querySelector('[data-test="voix-etat"]'); new MutationObserver(() => window.__etat(el.innerText)).observe(el, { childList: true, subtree: true, characterData: true }); });
  const parler = async (phrase) => {
    const avant = await T('voix-reponse').count();
    await p.evaluate(x => window.__phrases.push(x), phrase); await T('voix-micro').click();
    await p.waitForFunction(a => document.querySelectorAll('[data-test="voix-reponse"]').length > a, avant, { timeout: 15000 }).catch(() => {});
    return { n: await T('voix-reponse').count() - avant, moi: await T('voix-moi').last().innerText().catch(() => ''), texte: await T('voix-reponse').last().innerText().catch(() => '') };
  };
  // 1. Première phrase : résultats provisoires seulement
  const r1 = await parler('Bonjour Bellaïa');
  t('1 phrase entendue (provisoire seulement) transmise à Bellaïa', r1.n === 1 && /Bonjour/i.test(r1.moi));
  t('1 réponse écrite affichée', r1.texte.length > 3);
  await p.waitForFunction(() => window.__parle.length >= 1, null, { timeout: 5000 }).catch(() => {});
  t('1 réponse lue à voix haute avec la voix de Bellaïa (Amélie), sans refus de l\'iPhone', await p.evaluate(() => window.__parle.length >= 1 && window.__parle[0].voix === 'Amélie' && window.__refus === 0));
  t('états visibles : À l\'écoute → Compréhension → Réflexion/Réponse', etats.some(x => /écoute/i.test(x)) && etats.some(x => /compréhension/i.test(x)) && etats.some(x => /réflexion|réponse/i.test(x)));
  // 2. Conversations successives
  await p.waitForFunction(() => !window.speechSynthesis.speaking, null, { timeout: 5000 });
  if (await p.evaluate(() => document.querySelector('[data-test="voix"]')?.getAttribute('data-etape')) === 'ecoute') await T('voix-micro').click();
  const r2 = await parler('Montre-moi les missions en retard');
  t('2 deuxième demande comprise et traitée', r2.n === 1 && r2.texte.length > 10);
  await p.waitForFunction(() => window.__parle.length >= 2, null, { timeout: 5000 }).catch(() => {});
  t('2 deuxième réponse lue', await p.evaluate(() => window.__parle.length >= 2));
  // 3. Interruption pendant la parole, puis reprise
  await p.evaluate(() => { window.__dureeParole = 6000; });
  if (await p.evaluate(() => document.querySelector('[data-test="voix"]')?.getAttribute('data-etape')) === 'ecoute') await T('voix-micro').click();
  const nParle = await p.evaluate(() => window.__parle.length);
  await parler('Quel est le programme de la journée');
  await p.waitForFunction(k => window.__parle.length > k && window.speechSynthesis.speaking, nParle, { timeout: 8000 }).catch(() => {});
  const s0 = await p.evaluate(() => window.__starts); await T('voix-sphere').click(); await p.waitForTimeout(1200); const s1 = await p.evaluate(() => window.__starts);
  t('3 interruption : Bellaïa se tait immédiatement', await p.evaluate(() => !window.speechSynthesis.speaking));
  await p.evaluate(() => { window.__dureeParole = 600; });
  if (await p.evaluate(() => document.querySelector('[data-test="voix"]')?.getAttribute('data-etape')) === 'ecoute') await T('voix-micro').click();
  const r4 = await parler('Merci');
  t('3 reprise après interruption : nouvelle demande traitée', r4.n === 1);
  // 3 bis. Interruption : une seule reprise d'écoute (pas de double démarrage)
  t('3 interruption : au plus une reprise d\'écoute', s1 - s0 <= 1);
  // 3 ter. Transcription complète et contexte
  if (await p.evaluate(() => document.querySelector('[data-test="voix"]')?.getAttribute('data-etape')) === 'ecoute') await T('voix-micro').click();
  await p.waitForFunction(() => !window.speechSynthesis.speaking, null, { timeout: 5000 }).catch(() => {});
  const r5 = await parler("Quels sont mes rendez-vous aujourd'hui ?");
  t('7 transcription complète en plusieurs segments provisoires (début conservé)', /^Quels sont mes rendez-vous aujourd/i.test(r5.moi) && r5.n === 1);
  t('7 consultation libre comprise (pas de « je n\'ai pas compris »)', !/pas compris/i.test(r5.texte));
  await p.waitForFunction(() => !window.speechSynthesis.speaking, null, { timeout: 5000 }).catch(() => {});
  if (await p.evaluate(() => document.querySelector('[data-test="voix"]')?.getAttribute('data-etape')) === 'ecoute') await T('voix-micro').click();
  const r6 = await parler('Et demain ?');
  t('8 relance « Et demain ? » comprise dans le contexte', r6.n === 1 && /demain/i.test(r6.texte) && !/pas compris/i.test(r6.texte));
  await p.waitForFunction(() => !window.speechSynthesis.speaking, null, { timeout: 5000 }).catch(() => {});
  if (await p.evaluate(() => document.querySelector('[data-test="voix"]')?.getAttribute('data-etape')) === 'ecoute') await T('voix-micro').click();
  const r7 = await parler("Tu peux répéter s'il te plaît ?");
  t('9 « Tu peux répéter s\'il te plaît ? » répète la réponse précédente', r7.n === 1 && r7.texte.replace(/\s+/g, ' ').includes(r6.texte.replace(/\s+/g, ' ').slice(0, 25)));
  // 4. Micro : aucune capture parallèle sur iPhone
  t('4 aucune capture du micro en parallèle de la reconnaissance (iPhone)', await p.evaluate(() => window.__micros === 0));
  // 5. Erreur explicite
  await p.waitForFunction(() => !window.speechSynthesis.speaking, null, { timeout: 5000 }).catch(() => {});
  if (await p.evaluate(() => document.querySelector('[data-test="voix"]')?.getAttribute('data-etape')) === 'ecoute') await T('voix-micro').click();
  await p.evaluate(() => { window.__erreurReco = 'not-allowed'; }); await T('voix-micro').click(); await p.waitForTimeout(800);
  const etat = await T('voix-etat').innerText(); const info = await p.locator('[role="status"]').allInnerTexts();
  t('5 micro refusé : état « Erreur » et message explicite', /erreur/i.test(etat) && info.some(x => /micro est refusé/i.test(x)));
  // 6. Saisie écrite : réponse lue aussi
  const k = await p.evaluate(() => window.__parle.length);
  await T('voix-saisie').fill('Bonjour'); await T('voix-envoyer').click();
  await p.waitForFunction(x => window.__parle.length > x, k, { timeout: 8000 }).catch(() => {});
  t('6 saisie écrite : réponse affichée et lue', await p.evaluate(x => window.__parle.length > x, k));
  t('aucune erreur JavaScript', err.length === 0); if (err.length) console.log(err.slice(0, 3));
  await b.close(); console.log(`\nRÉSULTAT : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
})();
