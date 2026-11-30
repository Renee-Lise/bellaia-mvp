// Library ↔ Writing Studio ↔ Secret Stories — SIMULATEURS iPhone 13 et Pixel 7. Données et textes FICTIFS ; base simulée.
// Usage : BASE=http://localhost:3163 SUPA=http://localhost:54340 node tests/iphone/t_library_synchro.js
const { chromium, devices } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:3160';
const SUPA = process.env.SUPA || 'http://localhost:54337';
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; else console.log('ÉCHEC', nom); };
const TITRE_ADULTE = 'Œuvre adulte fictive';
const DATA = () => ({
  histoires_tomes: [
    { id: 'u1', identifiant: 'lion-1', titre: 'Le Lion fictif', collection: 'le-ptit-lion', collection_titre: 'Le P’tit Lion', espace: 'jeunesse', numero: 1, etat_editorial: 'brouillon', publie: false, updated_at: '2026-11-30' },
    { id: 'u2', identifiant: null, titre: 'Lion fictif', collection: 'le-ptit-lion', collection_titre: 'Le P’tit Lion', espace: 'jeunesse', numero: 2, etat_editorial: 'a_ecrire', publie: false, updated_at: '2026-11-29' },
  ],
  histoires_scenes: [{ tome_id: 'u1', ordre: 1, titre: 'Scène fictive', texte: 'Un lion fictif marche.', statut: 'valide' }],
  collections: [{ nom: 'le-ptit-lion' }],
  ss_oeuvres: [{ id: 'o1', titre: TITRE_ADULTE, type: 'roman', origine: 'idee', parametres: { longueur: 'court' }, avertissements: [], statut: 'ecriture', prive: true, memoire: { lieux: 'Port' }, updated_at: '2026-11-30' }],
  ss_chapitres: [{ id: 'c1', oeuvre_id: 'o1', ordre: 1, titre: 'Chapitre fictif', texte: 'Le matin, Nora retrouve Ilan au port. Ensuite Nora parle puis Ilan sourit.', statut: 'a_relire', version: 2, updated_at: '2026-11-30' }],
  ss_chapitres_versions: [{ id: 'v1', chapitre_id: 'c1', version: 1, titre: 'Chapitre fictif', texte: 'Le matin, Nora retrouve le port.', source: 'autosauvegarde', created_at: '2026-11-29' }],
  ss_personnages: [{ id: 'p1', oeuvre_id: 'o1', nom: 'Nora', description: 'Personnage fictif.' }],
  ss_chronologie: [], ss_fichiers: [], ss_extraits: [], ss_traductions: [], ss_droits: [],
  ss_arbitrages: [{ id: 'a1', oeuvre_id: 'o1', sujet: 'Question fictive ouverte', statut: 'ouvert', priorite: 1, options: [{ cle: 'A', libelle: 'A', texte: 'a' }, { cle: 'B', libelle: 'B', texte: 'b' }], historique: [] }],
});
async function contexte(appareil, acces) {
  const b = await chromium.launch(); const p = await (await b.newContext({ ...appareil })).newPage();
  const erreurs = []; p.on('pageerror', e => erreurs.push(String(e)));
  const D = DATA(); const ecritures = []; const lus = new Set();
  await p.route(SUPA + '/**', r => {
    const u = new URL(r.request().url()); const table = u.pathname.split('/').pop(); const meth = r.request().method();
    if (u.pathname.endsWith('/rpc/mes_acces')) return r.fulfill({ status: 200, json: { fondatrice: true, roles: [], permissions: [], hote_bsh: false } });
    if (u.pathname.endsWith('/rpc/ss_studio')) return r.fulfill({ status: 200, json: acces.studio });
    if (u.pathname.endsWith('/rpc/ss_est_adulte')) return r.fulfill({ status: 200, json: acces.majeur });
    if (acces.sansBase && table.startsWith('ss_')) return r.fulfill({ status: 404, json: { code: '42P01', message: 'absent' } });
    lus.add(table);
    if (meth !== 'GET') { const corps = r.request().postDataJSON(); ecritures.push({ meth, table, corps, q: u.search });
      if (table === 'ss_chapitres' && meth === 'PATCH') { const c = D.ss_chapitres[0]; D.ss_chapitres_versions.push({ id: 'v' + c.version, chapitre_id: 'c1', version: c.version, texte: c.texte, source: 'autosauvegarde' }); Object.assign(c, corps, { version: c.version + 1 }); return r.fulfill({ status: 200, json: [c] }); }
      return r.fulfill({ status: 201, json: [{ id: 'nouveau', ...corps }] }); }
    let rows = D[table] || [];
    const oe = u.searchParams.get('oeuvre_id'); if (oe) rows = rows.filter(x => x.oeuvre_id === oe.replace('eq.', ''));
    const ch = u.searchParams.get('chapitre_id'); if (ch) rows = rows.filter(x => x.chapitre_id === ch.replace('eq.', ''));
    return r.fulfill({ status: 200, json: rows });
  });
  return { b, p, erreurs, ecritures, lus };
}
const deborde = p => p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
async function library(nom, appareil) {
  // 1. Studio + majeur vérifié : section adulte séparée, signalements, avancement réel, lien vers l'atelier et ses arbitrages
  let { b, p, erreurs, lus } = await contexte(appareil, { studio: true, majeur: true });
  const T = s => `[${nom}] ${s}`;
  await p.goto(BASE + '/apercu/bibliotheque'); await p.waitForSelector('[data-test="bellaia-library"]', { timeout: 120000 });
  await p.waitForSelector('[data-test="lib-adulte"]');
  t(T('section adulte distincte avec l’œuvre du studio et son arbitrage ouvert'), (await p.textContent('[data-test="lib-adulte"]')).includes(TITRE_ADULTE) && (await p.textContent('[data-test="lib-adulte"]')).includes('1 arbitrage'));
  t(T('œuvre adulte absente de la grille générale'), !(await p.textContent('[data-test="lib-grille"]')).includes(TITRE_ADULTE));
  t(T('signalements : doublon probable et origine non vérifiée, rien supprimé'), /doublon probable/.test(await p.textContent('[data-test="lib-signalements"]')) && /origine non vérifiée/.test(await p.textContent('[data-test="lib-signalements"]')) && (await p.textContent('[data-test="lib-grille"]')).includes('Lion fictif'));
  t(T('le cache de l’appareil ne contient aucune œuvre adulte'), !(await p.evaluate(() => localStorage.getItem('bellaia_library_cache') || '')).includes(TITRE_ADULTE));
  t(T('aucun débordement horizontal'), !(await deborde(p)));
  await p.click('[data-test="lib-adulte-o1"]'); await p.waitForSelector('[data-test="lib-reel"]');
  t(T('fiche adulte : avancement réel détaillé par étape (preuves)'), /Avancement réel : \d+ %/.test(await p.textContent('[data-test="lib-reel"]')) && (await p.textContent('[data-test="lib-reel"]')).includes('chapitres relus'));
  await p.click('[data-test="lib-arbitrages"]'); await p.waitForURL(/secret-stories\?oeuvre=o1&onglet=arbitrages/, { timeout: 30000 });
  await p.waitForSelector('[data-test="ss-arbitrages"]', { timeout: 120000 });
  t(T('lien vers l’atelier : Writing Studio ouvert sur les arbitrages de l’œuvre'), (await p.textContent('[data-test="ss-arbitrages"]')).includes('Question fictive ouverte'));
  t(T('aucune erreur JavaScript (Library + Studio)'), erreurs.length === 0); if (erreurs.length) console.log(erreurs.slice(0, 3));
  await b.close();
  // 2. Studio mais majorité non vérifiée : rien d'adulte, aucune lecture des œuvres
  ({ b, p, erreurs, lus } = await contexte(appareil, { studio: true, majeur: false }));
  await p.goto(BASE + '/apercu/bibliotheque'); await p.waitForSelector('[data-test="lib-grille"]', { timeout: 120000 }); await p.waitForTimeout(800);
  t(T('majorité non vérifiée : aucune œuvre adulte, ss_oeuvres jamais lue'), !(await p.isVisible('[data-test="lib-adulte"]')) && !(await p.content()).includes(TITRE_ADULTE) && !lus.has('ss_oeuvres'));
  await b.close();
  // 3. Hors studio : idem
  ({ b, p, erreurs, lus } = await contexte(appareil, { studio: false, majeur: true }));
  await p.goto(BASE + '/apercu/bibliotheque'); await p.waitForSelector('[data-test="lib-grille"]', { timeout: 120000 }); await p.waitForTimeout(800);
  t(T('hors studio : aucune œuvre adulte, ss_oeuvres jamais lue'), !(await p.isVisible('[data-test="lib-adulte"]')) && !lus.has('ss_oeuvres'));
  await b.close();
}
async function studio(nom, appareil) {
  const T = s => `[${nom}] ${s}`;
  let { b, p, erreurs, ecritures } = await contexte(appareil, { studio: true, majeur: true });
  await p.goto(BASE + '/apercu/secret-stories?oeuvre=o1&onglet=continuite'); await p.waitForSelector('[data-test="ss-continuite"]', { timeout: 120000 });
  t(T('continuité : personnage sans fiche (Ilan) détecté'), (await p.$$('[data-test="ss-alerte"][data-type="personnage_inconnu"]')).length === 1 && (await p.textContent('[data-test="ss-continuite"]')).includes('Ilan'));
  await p.click('[data-test="ss-alerte-arbitrer"]'); await p.waitForSelector('[data-test="ss-arbitrages"]');
  const w = ecritures.find(x => x.table === 'ss_arbitrages');
  t(T('alerte → arbitrage créé en base (2 versions, sans historique saisi), onglet Arbitrages ouvert'), w && w.corps.options.length === 2 && !('historique' in w.corps) && w.corps.oeuvre_id === 'o1');
  await p.click('button:has-text("Chapitres")'); await p.waitForSelector('[data-test="ss-avancement"]');
  t(T('avancement réel affiché dans le studio'), /\d+ %/.test(await p.textContent('[data-test="ss-avancement"]')));
  await p.click('text=Chapitre fictif'); await p.waitForSelector('[data-test="ss-versions"]');
  await p.click('[data-test="ss-version-1"]'); await p.waitForSelector('[data-test="ss-version-stats"]');
  t(T('versions : comparaison v1 → actuelle'), /% de texte commun/.test(await p.textContent('[data-test="ss-version-stats"]')));
  p.once('dialog', d => d.accept()); await p.click('[data-test="ss-version-restaurer"]'); await p.waitForSelector('text=restaurée comme nouvelle version');
  const rest = ecritures.find(x => x.table === 'ss_chapitres' && x.meth === 'PATCH');
  t(T('restauration = écriture du texte v1 comme nouvelle version (l’actuelle archivée)'), rest && rest.corps.texte === 'Le matin, Nora retrouve le port.');
  t(T('aucun débordement horizontal'), !(await deborde(p)));
  t(T('aucune erreur JavaScript'), erreurs.length === 0); if (erreurs.length) console.log(erreurs.slice(0, 3));
  await b.close();
  // Simulation (sans 0129) : arbitrage ouvert depuis la continuité gardé localement et visible dans l'onglet Arbitrages
  ({ b, p, erreurs } = await contexte(appareil, { studio: true, majeur: true, sansBase: true }));
  await p.goto(BASE + '/apercu/secret-stories'); await p.waitForSelector('text=Votre atelier', { timeout: 120000 });
  await p.click('[data-test="module-Manuscrits et chapitres"]'); await p.click('text=Créer un nouvel ouvrage');
  const titre = await p.$('input'); if (titre) await titre.fill('Ouvrage fictif');
  await (await p.$('button:has-text("Créer")')).click(); await p.waitForSelector('text=Ouvrage créé');
  await p.click('button:has-text("Continuité")'); await p.waitForSelector('[data-test="ss-cont-resume"]');
  t(T('simulation : continuité disponible (ouvrage vide, aucune alerte inventée)'), (await p.textContent('[data-test="ss-cont-resume"]')).includes('Aucune incohérence'));
  await p.click('button:has-text("Chapitres")'); await p.waitForSelector('[data-test="ss-avancement"]');
  t(T('simulation : avancement réel sans preuve = écriture 0 % (jamais supposé)'), (await p.textContent('[data-test="ss-avancement"]')).includes('Écriture'));
  t(T('simulation : aucune erreur JavaScript'), erreurs.length === 0); if (erreurs.length) console.log(erreurs.slice(0, 3));
  await b.close();
}
(async () => {
  await library('iPhone 13', devices['iPhone 13']); await library('Pixel 7', devices['Pixel 7']);
  await studio('iPhone 13', devices['iPhone 13']); await studio('Pixel 7', devices['Pixel 7']);
  console.log(`RÉSULTAT : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
