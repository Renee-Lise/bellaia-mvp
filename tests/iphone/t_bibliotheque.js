// Bellaïa Library — SIMULATEURS iPhone 13 et Pixel 7. Base simulée (structure réelle de histoires_tomes, textes fictifs).
const { chromium, devices } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:3160';
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; else console.log('ÉCHEC', nom); };
const tome = (id, identifiant, titre, collection, collection_titre, numero, etat, espace = 'jeunesse', extra = {}) => ({ id, identifiant, titre, collection, collection_titre, serie: 'Mo Ti-Péyi', espace, numero, volume: 1, synopsis: null, etat_editorial: etat, publie: false, couverture_chemin: null, couverture_etat: null, audio_chemin: null, audio_etat: null, video_chemin: null, video_etat: null, updated_at: '2026-11-20T10:00:00Z', ...extra });
const DATA = {
  histoires_tomes: [
    tome('u1', 'lion-1', 'Le P’tit Lion et la nuit des étoiles', 'le-ptit-lion', 'Le P’tit Lion', 1, 'texte_fourni'),
    tome('u2', 'lion-5', 'Le P’tit Lion et le premier sourire', 'le-ptit-lion', 'Le P’tit Lion', 5, 'a_ecrire'),
    tome('u3', 'tic-1', 'Ti-Colibri découvre le village', 'ti-colibri', 'Ti-Colibri', 1, 'a_ecrire'),
    tome('u4', 'fl-1', 'Titre à retrouver', 'family-legacy', 'Family Legacy', 1, 'a_ecrire', 'editions'),
    tome('u5', 'adulte-1', 'Ouvrage adulte fictif', 'after-dark', 'After Dark', 1, 'brouillon', 'after_dark'),
  ],
  histoires_scenes: [{ tome_id: 'u1', ordre: 1, titre: 'Scène fictive 1', texte: 'Il était une fois un lion fictif.' }, { tome_id: 'u1', ordre: 2, titre: 'Scène fictive 2', texte: 'La suite fictive.' }],
  collections: [{ nom: 'Mon Grand Voyage à Travers la Bible', pole: 'STRUCTURE', public_cible: 'Enfants', actif: true }],
};
async function scenario(nom, appareil) {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...appareil }); const p = await ctx.newPage();
  const erreurs = []; p.on('pageerror', e => erreurs.push(String(e)));
  let coupe = false;
  await p.route((process.env.SUPA || 'http://localhost:54337') + '/**', r => {
    const u = new URL(r.request().url()); const table = u.pathname.split('/').pop();
    if (u.pathname.endsWith('/rpc/mes_acces')) return r.fulfill({ status: 200, json: { fondatrice: true, roles: [], permissions: [], hote_bsh: false } });
    if (coupe) return r.abort('internetdisconnected');
    let rows = DATA[table] || [];
    const tid = u.searchParams.get('tome_id'); if (tid) rows = rows.filter(x => 'eq.' + x.tome_id === tid);
    return r.fulfill({ status: 200, json: rows });
  });
  const T = s => `[${nom}] ${s}`;
  await p.goto(BASE + '/apercu/bibliotheque'); await p.waitForSelector('[data-test="bellaia-library"]', { timeout: 120000 });
  t(T('tableau de bord : 4 ouvrages visibles (l\'ouvrage adulte exclu sans majorité vérifiée)'), (await p.textContent('[data-test="lib-tableau"]')).includes('4') && !(await p.textContent('body')).includes('Ouvrage adulte fictif'));
  t(T('affichage en couvertures'), await p.isVisible('[data-test="lib-grille"]'));
  await p.click('[data-test="lib-aff-liste"]'); t(T('affichage en liste avec avancement'), await p.isVisible('[data-test="lib-liste"]') && /\d+ %/.test(await p.textContent('[data-test="lib-liste"]')));
  await p.fill('[data-test="lib-recherche"]', 'etoiles'); t(T('recherche sans accents'), (await p.textContent('[data-test="lib-nb"]')).startsWith('1'));
  await p.fill('[data-test="lib-recherche"]', '');
  await p.click('[data-test="lib-coll-ti-colibri"]'); t(T('filtre par collection'), (await p.textContent('[data-test="lib-nb"]')).startsWith('1'));
  await p.click('text=Toutes');
  await p.selectOption('[data-test="lib-statut"]', 'a_commencer'); t(T('filtre par statut (à commencer)'), (await p.textContent('[data-test="lib-nb"]')).startsWith('3'));
  await p.selectOption('[data-test="lib-statut"]', '');
  await p.click('[data-test="lib-bloques"]'); t(T('accès direct aux ouvrages bloqués'), (await p.textContent('[data-test="lib-nb"]')).startsWith('1'));
  await p.click('[data-test="lib-bloques"]'); await p.click('[data-test="lib-aff-couvertures"]');
  await p.click('[data-test="lib-ouvrage-lion-1"]'); await p.waitForSelector('[data-test="lib-fiche"]');
  t(T('fiche ouvrage : statut, avancement, mots, prochaine action'), /En correction/.test(await p.textContent('[data-test="lib-fiche"]')) && /Prochaine action/.test(await p.textContent('[data-test="lib-fiche"]')));
  await p.click('[data-test="lib-favori"]');
  await p.waitForSelector('[data-test="lib-lire"]:not([disabled])'); await p.click('[data-test="lib-lire"]'); await p.waitForSelector('[data-test="lib-lecture"]');
  t(T('mode lecture depuis la fiche'), (await p.textContent('[data-test="lib-lecture"]')).includes('Il était une fois un lion fictif'));
  await p.click('[data-test="lib-suivante"]'); t(T('lecture : scène suivante'), (await p.textContent('[data-test="lib-lecture"]')).includes('scène 2 / 2'));
  await p.reload(); await p.waitForSelector('[data-test="bellaia-library"]');
  t(T('reprise de lecture, favoris et consultés récemment persistés'), await p.isVisible('[data-test="lib-reprendre"]') && await p.isVisible('[data-test="lib-favoris"]') && await p.isVisible('[data-test="lib-recents"]'));
  t(T('aucun débordement horizontal'), !(await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)));
  coupe = true; await p.reload(); await p.waitForSelector('[data-test="bellaia-library"]', { timeout: 60000 });
  t(T('coupure réseau : dernières données affichées avec avertissement'), await p.isVisible('[data-test="lib-hors-ligne"]') && (await p.textContent('[data-test="lib-tableau"]')).includes('4'));
  coupe = false; await p.reload(); await p.waitForSelector('[data-test="bellaia-library"]');
  t(T('reconnexion : données actualisées, plus d\'avertissement'), !(await p.isVisible('[data-test="lib-hors-ligne"]')));
  t(T('aucune erreur JavaScript'), erreurs.length === 0); if (erreurs.length) console.log(erreurs.slice(0, 3));
  await b.close();
}
(async () => { await scenario('iPhone 13', devices['iPhone 13']); await scenario('Pixel 7', devices['Pixel 7']); console.log(`RÉSULTAT : ${ok}/${n}`); process.exit(ok === n ? 0 : 1); })().catch(e => { console.error(e); process.exit(1); });
