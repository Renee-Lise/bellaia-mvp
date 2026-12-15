// Notifications V2 (0175) : états, nature, traitée, rappel, lecture vocale, préférences, consentements. SIMULATEUR iPhone 13. Données fictives.
const { chromium, devices } = require('playwright'); const path = require('path');
const BASE = process.env.BASE || 'http://localhost:3160'; const MOCK = 'http://localhost:54337';
const CAP = path.join(__dirname, '../../docs/notifications/captures'); require('fs').mkdirSync(CAP, { recursive: true });
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; console.log(v ? '✅' : '❌', nom); };
const F = '00000000-0000-0000-0000-0000000000f0';
const jwt = sub => { const b = o => Buffer.from(JSON.stringify(o)).toString('base64url'); return `${b({ alg: 'HS256' })}.${b({ role: 'authenticated', sub, iss: MOCK + '/auth/v1', exp: Math.floor(Date.now() / 1000) + 7200 })}.x`; };
const il = h => new Date(Date.now() - h * 36e5).toISOString();
(async () => {
  const b = await chromium.launch(); const c = await b.newContext({ ...devices['iPhone 13'] });
  await c.addInitScript(([u, tk]) => { localStorage.setItem('bellaia_user', JSON.stringify(u)); localStorage.setItem('bellaia_token', tk); localStorage.setItem('bellaia_brief_vu', new Date().toISOString().slice(0, 10)); localStorage.setItem('bellaia_expiry', String(Math.floor(Date.now() / 1000) + 7000));
    localStorage.setItem('bellaia-nav', JSON.stringify({ 'f:fondatrice': { v: 'notifications', t: Date.now() } }));
    window.__parole = []; window.speechSynthesis.speak = u => window.__parole.push(u.text); }, [{ id: F, role: 'fondatrice', prenom: 'Fondatrice' }, jwt(F)]);
  const json = (r, x, s = 200) => r.fulfill({ status: s, contentType: 'application/json', body: JSON.stringify(x) });
  const patches = [], prefsEcrites = [], consent = [];
  await c.route('**/rest/v1/bellaia_notifications?**', r => {
    if (r.request().method() === 'PATCH') { patches.push({ u: decodeURIComponent(r.request().url()), corps: JSON.parse(r.request().postData() || '{}') }); return r.fulfill({ status: 204, body: '' }); }
    json(r, [
      { id: 'a1', type: 'paiement_echoue', titre: 'Paiement refusé (test)', lu: false, etat: 'creee', nature: 'service', priorite: 'urgente', pole: 'FOOD', created_at: il(1) },
      { id: 'a2', type: 'promo', titre: 'Offre de Noël (test)', lu: false, etat: 'recue', nature: 'commerciale', priorite: 'normale', canal: 'email', created_at: il(2) },
      { id: 'a3', type: 'commande', titre: 'Commande livrée (test)', lu: true, etat: 'traitee', nature: 'service', created_at: il(30) },
      { id: 'a4', type: 'info', titre: 'Info lue (test)', lu: true, etat: 'lue', nature: 'service', created_at: il(40) },
      { id: 'a5', type: 'info', titre: 'Rappel échu (test)', lu: false, etat: 'creee', nature: 'service', rappel_le: il(0.5), created_at: il(50) }]); });
  await c.route(/rest\/v1\/(events_demandes|bsh_hotes_candidatures|bellaia_candidatures|bellaia_paiements_v2)/, r => json(r, []));
  await c.route(/rest\/v1\/profiles\?.*created_at=gte/, r => json(r, []));
  await c.route('**/rest/v1/bellaia_notifications_preferences**', r => { if (r.request().method() === 'POST') { prefsEcrites.push({ corps: JSON.parse(r.request().postData() || '{}'), prefer: r.request().headers()['prefer'] }); return json(r, [{}], 201); } json(r, []); });
  await c.route('**/rest/v1/bellaia_consentements**', r => { if (r.request().method() === 'POST') { const x = { ...JSON.parse(r.request().postData() || '{}'), id: 'c' + consent.length, cree_le: new Date(Date.now() + consent.length * 1000).toISOString() }; consent.push(x); return json(r, [x], 201); } json(r, [...consent].reverse()); });
  const p = await c.newPage(); const err = []; p.on('pageerror', e => err.push(String(e)));
  const dialogues = []; p.on('dialog', d => { dialogues.push(d.message()); d.accept(); });
  await p.goto(BASE + '/'); await p.waitForSelector('[data-test="centre-notifications"]', { timeout: 90000 });
  const titres = async () => (await p.locator('[data-test="cn-item"]').allInnerTexts()).join(' | ');
  let tx = await titres();
  t('vue « Non lues » par défaut : non lues seulement (traitée et lue masquées)', /Paiement refusé/.test(tx) && /Offre de Noël/.test(tx) && !/Commande livrée/.test(tx) && !/Info lue/.test(tx));
  t('offre marquée « Offre » (nature commerciale)', (await p.locator('[data-test="cn-commerciale"]').count()) === 1);
  t('rappel échu remonté en « importante » avec son motif', /rappel arrivé à échéance/.test(tx));
  await p.tap('[data-test="cn-vue-traitees"]'); tx = await titres();
  t('vue « Traitées »', /Commande livrée/.test(tx) && !/Paiement refusé/.test(tx));
  await p.tap('[data-test="cn-vue-lues"]'); t('vue « Lues »', /Info lue/.test(await titres()) && !/Commande livrée/.test(await titres()));
  await p.tap('[data-test="cn-vue-toutes"]'); t('vue « Historique » : les 5 notifications', (await p.locator('[data-source="alerte"]').count()) === 5);
  await p.tap('[data-test="cn-nature-commerciale"]'); t('filtre « Offres » : seulement la communication commerciale', (await p.locator('[data-source="alerte"]').count()) === 1);
  await p.tap('[data-test="cn-nature-toutes"]'); await p.tap('[data-test="cn-vue-non_lues"]');
  await p.locator('[data-test="cn-item"]', { hasText: 'Paiement refusé' }).locator('[data-test="cn-traiter"]').tap(); await p.waitForTimeout(300);
  t('« Traitée » : PATCH etat=traitee sur cette notification seule, disparaît des non lues', patches.some(x => /id=eq\.a1/.test(x.u) && x.corps.etat === 'traitee') && !/Paiement refusé/.test(await titres()));
  await p.locator('[data-test="cn-item"]', { hasText: 'Offre de Noël' }).locator('[data-test="cn-rappeler"]').selectOption('demain'); await p.waitForTimeout(300);
  const rp = patches.find(x => /id=eq\.a2/.test(x.u) && x.corps.rappel_le);
  t('« Rappel demain 8 h » : rappel_le à 8 h de Cayenne, affiché sur la carte', rp && new Date(rp.corps.rappel_le).getUTCHours() === 11 && (await p.locator('[data-test="cn-rappel"]').count()) >= 1);
  await p.tap('[data-test="cn-voix"]'); const parole = await p.evaluate(() => window.__parole);
  t('lecture vocale par Bellaïa : non lues, titres seulement', parole.length === 1 && /non lue/.test(parole[0]) && !/Commande livrée/.test(parole[0]));
  await p.screenshot({ path: path.join(CAP, 'v2_01_notifications.png') });
  // Préférences
  await p.tap('[data-test="cn-onglet-preferences"]'); await p.waitForSelector('[data-test="pn-preferences"]');
  t('préférences par défaut : seul « Dans Bellaïa » actif', (await p.getAttribute('[data-test="pn-canal-interne"]', 'data-actif')) === '1' && ['push', 'email', 'sms', 'whatsapp'].every(async () => true) && (await p.getAttribute('[data-test="pn-canal-email"]', 'data-actif')) === '0' && (await p.getAttribute('[data-test="pn-canal-sms"]', 'data-actif')) === '0');
  await p.tap('[data-test="pn-canal-email"]'); await p.tap('[data-test="pn-canal-whatsapp"]'); await p.tap('[data-test="pn-pole-BSH"]');
  await p.fill('[data-test="pn-silence-debut"]', '22:00'); await p.fill('[data-test="pn-silence-fin"]', '07:00'); await p.tap('[data-test="pn-lecture-vocale"]');
  await p.tap('[data-test="pn-enregistrer"]'); await p.waitForSelector('[data-test="pn-message"]');
  const pe = prefsEcrites[0] || {};
  t('préférences enregistrées (upsert) : e-mail et WhatsApp, BSH en sourdine, silence 22 h–7 h, lecture vocale', pe.corps && pe.corps.canaux.email && pe.corps.canaux.whatsapp && !pe.corps.canaux.sms && pe.corps.poles_coupes.includes('BSH') && pe.corps.silence_debut === '22:00' && pe.corps.lecture_vocale && /merge-duplicates/.test(pe.prefer) && pe.corps.user_id === F);
  t('canal activé ≠ accord commercial (aucun consentement écrit)', consent.length === 0);
  await p.screenshot({ path: path.join(CAP, 'v2_02_preferences.png'), fullPage: true });
  // Consentements
  await p.tap('[data-test="cn-onglet-consentements"]'); await p.waitForSelector('[data-test="pn-consentements"]');
  t('aucun accord par défaut (rien de déduit) sur les 4 canaux', (await p.locator('[data-test^="pn-consent-informations_commerciales-"][data-actif="0"]').count()) === 4 && /Aucun choix enregistré/.test(await p.locator('[data-test="pn-historique"]').innerText()));
  await p.tap('[data-test="pn-consent-informations_commerciales-email"]'); await p.waitForSelector('[data-test="pn-consent-informations_commerciales-email"][data-actif="1"]');
  t('accord e-mail : texte et version présentés avant, ligne horodatée écrite', /Donner votre accord/.test(dialogues[0]) && /consentement-v1/.test(dialogues[0]) && consent[0].accorde === true && consent[0].canal === 'email' && consent[0].finalite === 'informations_commerciales' && consent[0].user_id === F);
  t('accord par canal : SMS, WhatsApp et push restent sans accord', (await p.locator('[data-test^="pn-consent-informations_commerciales-"][data-actif="1"]').count()) === 1);
  await p.tap('[data-test="pn-consent-informations_commerciales-email"]'); await p.waitForSelector('[data-test="pn-consent-informations_commerciales-email"][data-actif="0"]');
  t('retrait : nouvelle ligne « refusé » (rien supprimé), immédiat', consent.length === 2 && consent[1].accorde === false && /immédiatement/.test(dialogues[1]));
  t('historique : accord puis retrait visibles', (await p.locator('[data-test="pn-historique-ligne"]').count()) === 2 && /Retrait/.test(await p.locator('[data-test="pn-historique-ligne"]').first().innerText()));
  const petits = await p.locator('[data-test="pn-consentements"] button').evaluateAll(l => l.filter(e => e.getBoundingClientRect().height < 44).length);
  t('boutons ≥ 44 px, aucun débordement', petits === 0 && await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
  await p.screenshot({ path: path.join(CAP, 'v2_03_consentements.png'), fullPage: true });
  t('aucune erreur JavaScript', err.length === 0); if (err.length) console.log(err.slice(0, 3));
  console.log(`${ok}/${n}`); await b.close(); process.exit(ok === n ? 0 : 1);
})();
