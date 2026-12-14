// Bellaïa Autopilot — brief du jour. SIMULATEUR Chromium iPhone 13 (pas un iPhone réel). Données FICTIVES servies par page.route.
// Ouverture automatique le matin (horloge fixée à 08:30 Cayenne), 11 rubriques, table illisible signalée, pas de seconde ouverture le même jour.
const { chromium, devices } = require('playwright'); const path = require('path');
const BASE = process.env.BASE || 'http://localhost:3160'; const MOCK = 'http://localhost:54337';
const CAP = path.join(__dirname, '../../docs/autopilot/captures'); require('fs').mkdirSync(CAP, { recursive: true });
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; console.log(v ? '✅' : '❌', nom); };
const F = '00000000-0000-0000-0000-0000000000f0';
const jwt = sub => { const b = o => Buffer.from(JSON.stringify(o)).toString('base64url'); return `${b({ alg: 'HS256' })}.${b({ role: 'authenticated', sub, iss: MOCK + '/auth/v1', exp: Math.floor(Date.now() / 1000) + 7200 })}.x`; };
const DONNEES = {
  reservations: [{ prestation: 'Soin visage (fictif)', client_nom: 'Cliente A', date_rdv: '2026-12-11T14:00:00Z', statut: 'confirme' }],
  calendar_events: [{ titre: 'Marché de Noël (fictif)', date_debut: '2026-12-11T20:00:00Z', lieu: 'Cayenne' }],
  bellaia_commandes: [{ reference: 'CMD-FICTIVE-1', client_nom: 'Léa', statut: 'EN_COURS', total: 60, solde: 30, acompte: 30, acompte_paye: true, date_livraison: '2026-12-09' }],
  bellaia_missions: [{ titre: 'Photos BSH (fictif)', pole: 'BSH', echeance: '2026-12-08', statut: 'a_faire', assigne_a: 'x' }, { titre: 'Menu du jour (fictif)', pole: 'FOOD', date_prevue: '2026-12-11', statut: 'a_faire', assigne_a: 'x' }],
  bellaia_actions: [{ titre: 'Valider le tarif (fictif)', univers: 'FOOD', bloque: true, date_limite: '2026-12-10', statut: 'ouvert' }],
  bellaia_pieces: [{ type: 'devis', numero: 'D-FICTIF', statut: 'brouillon', total_ttc: 250, date_echeance: '2026-12-15' }],
};
async function lancer(b, { stocksEnPanne = false, heure = '2026-12-11T11:30:00Z', ctx = null } = {}) {
  const c = ctx || await b.newContext({ ...devices['iPhone 13'] });
  if (!ctx) {
    await c.addInitScript(([u, tk]) => { localStorage.setItem('bellaia_user', JSON.stringify(u)); localStorage.setItem('bellaia_token', tk); localStorage.setItem('bellaia_expiry', String(Math.floor(Date.now() / 1000) + 7000)); }, [{ id: F, role: 'fondatrice', prenom: 'Renée-Lise' }, jwt(F)]);
    await c.route(/\/rest\/v1\/(reservations|calendar_events|bellaia_commandes|bellaia_missions|bellaia_actions|bellaia_pieces|stocks)\?/, r => {
      const table = new URL(r.request().url()).pathname.split('/').pop();
      if (table === 'stocks' && c._panne) return r.fulfill({ status: 503, body: '{}' });
      if (table === 'stocks') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([{ nom: 'Bougie (fictif)', univers: 'BSH', quantite: 0, seuil_alerte: 2, prix_vente: 20, statut: 'actif' }]) });
      return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(DONNEES[table] || []) });
    });
  }
  c._panne = stocksEnPanne;
  const p = await c.newPage(); const err = []; p.on('pageerror', e => err.push(String(e)));
  await p.clock.setFixedTime(new Date(heure));
  await p.goto(BASE + '/'); await p.waitForSelector('[data-test="coque-signature"]', { timeout: 90000 }); await p.waitForTimeout(1500);
  return { c, p, err };
}
(async () => {
  const b = await chromium.launch(); const T = (p, s) => p.locator(`[data-test="${s}"]`);
  let { c, p, err } = await lancer(b);
  t('le matin, le brief s\'ouvre de lui-même', await T(p, 'brief').count() === 1);
  await p.waitForSelector('[data-test="brief-resume"]'); await p.waitForTimeout(500);
  t('12 rubriques (dont « Nouveautés à traiter » et « Ce que Claude prend en charge »)', await p.locator('section[data-test^="brief-"]:not([data-test="brief-reglages"]):not([data-test="brief-historique"])').count() === 12 && await p.locator('section[data-test="brief-claude"]').count() === 1);
  t('résumé chiffré (rendez-vous, commandes, retards, décisions)', /2 rendez-vous, 1 commande\(s\) en cours, 2 retard\(s\), 2 décision\(s\)/.test(await T(p, 'brief-resume').innerText()));
  t('rendez-vous du jour à l\'heure de Cayenne', /11:00 — Soin visage/.test(await T(p, 'brief-rendez_vous').innerText()));
  t('stock épuisé signalé', /Bougie \(fictif\).*épuisé/.test(await T(p, 'brief-stocks').innerText()));
  t('Bellaïa prépare sans envoyer', /après votre validation/.test(await T(p, 'brief-bellaia').innerText()));
  t('opportunité : devis en brouillon 250 €', /250,00 €/.test(await T(p, 'brief-opportunites').innerText()));
  t('pas de défilement horizontal (390 px)', await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
  await p.screenshot({ path: path.join(CAP, 'brief_du_jour.png') });
  await T(p, 'brief-retards').locator('button').first().click(); await p.waitForTimeout(800);
  t('un élément ouvre l\'écran concerné', await T(p, 'brief').count() === 0);
  t('aucune erreur JavaScript', err.length === 0); if (err.length) console.log(err);
  await p.close();
  // Même jour : pas de seconde ouverture automatique
  ({ p, err } = await lancer(b, { ctx: c, heure: '2026-12-11T12:30:00Z' }));
  t('même jour : l\'accueil reste affiché', await T(p, 'brief').count() === 0);
  await p.close(); await c.close();
  // Après-midi d'un autre jour : pas d'ouverture automatique ; stocks illisibles signalés
  ({ c, p, err } = await lancer(b, { heure: '2026-12-12T19:00:00Z', stocksEnPanne: true }));
  t('l\'après-midi : pas d\'ouverture automatique', await T(p, 'brief').count() === 0);
  await p.locator('[data-test="sig-espace-pilotage"]').click(); await p.locator('[data-test="sig-lien-brief"]').first().click();
  await p.waitForSelector('[data-test="brief-resume"]'); await p.waitForTimeout(400);
  t('stocks illisibles : « illisible », jamais 0', /illisible/.test(await T(p, 'brief-stocks').innerText()) && /stocks/.test(await T(p, 'brief-anomalies').innerText()));
  t('aucune erreur JavaScript (panne)', err.length === 0); if (err.length) console.log(err);
  await b.close(); console.log(`RÉSULTAT : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
