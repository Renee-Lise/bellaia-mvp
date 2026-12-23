// BSH Secret Games : tirages de partie (route /api/bsh/parties/tirer) sur une base simulée en mémoire.
// Aucune carte réelle : contenus fictifs neutres. Vérifie refus, filtres, enregistrement, tours, répartition.
const Module = require('module'); const path = require('path');
let SB = null;
const MOCKS = {
  'next/server': { NextResponse: { json: (body, init) => ({ body, status: (init && init.status) || 200 }) } },
  '@/lib/bshParties': { getSbService: () => SB },
};
const chargeOrig = Module._load;
Module._load = function (req, ...r) { return MOCKS[req] || chargeOrig.call(this, req, ...r); };
const { charger } = require('./charger_ts');
const { POST } = charger(path.join(__dirname, '../../src/app/api/bsh/parties/tirer/route.ts'));

function base(t) {
  const tables = JSON.parse(JSON.stringify(t)); const journal = { insertions: [], echecInsertion: false };
  const q = (nom) => { let filtres = []; let maj = null;
    const lignes = () => (tables[nom] || []).filter(l => filtres.every(([c, v]) => l[c] === v));
    const o = {
      select() { return o; }, eq(c, v) { filtres.push([c, v]); if (maj) { lignes().forEach(l => Object.assign(l, maj)); return Promise.resolve({ error: null }); } return o; },
      maybeSingle() { return Promise.resolve({ data: lignes()[0] || null, error: null }); },
      then(ok, ko) { return Promise.resolve({ data: lignes(), error: null }).then(ok, ko); },
      insert(l) { if (journal.echecInsertion) return Promise.resolve({ error: { message: 'insertion refusée' } }); (tables[nom] = tables[nom] || []).push(l); journal.insertions.push([nom, l]); return Promise.resolve({ error: null }); },
      update(m) { maj = m; return o; },
    }; return o; };
  return { from: q, tables, journal };
}
const req = (corps) => ({ json: async () => { if (corps === 'casse') throw new Error('json'); return corps; } });
const DONNEES = {
  bsh_parties: [{ id: 'p1', code: 'ABCD23', jeu_id: 'j1', statut: 'en_cours', tour_actuel: 0 }, { id: 'p2', code: 'FINI99', jeu_id: 'j1', statut: 'terminee', tour_actuel: 4 }, { id: 'p3', code: 'VIDE22', jeu_id: 'j9', statut: 'en_cours', tour_actuel: 0 }],
  bsh_parties_participants: [{ id: 'u1', partie_id: 'p1' }, { id: 'u2', partie_id: 'p2' }, { id: 'u3', partie_id: 'p3' }],
  bsh_jeux_cartes: [
    { id: 'c1', jeu_id: 'j1', statut: 'active', nom: 'Vérité', emoji: '·', question: 'carte fictive 1' },
    { id: 'c2', jeu_id: 'j1', statut: 'active', nom: 'Action', emoji: '·', question: 'carte fictive 2' },
    { id: 'c3', jeu_id: 'j1', statut: 'active', nom: 'Vérité', emoji: '·', question: 'carte fictive 3' },
    { id: 'c4', jeu_id: 'j1', statut: 'archivee', nom: 'Vérité', emoji: '·', question: 'carte inactive' },
    { id: 'c5', jeu_id: 'j2', statut: 'active', nom: 'Vérité', emoji: '·', question: 'autre jeu' },
  ],
  bsh_parties_tirages: [],
};
let n = 0, ok = 0; const t = (nom, v) => { n++; if (v) ok++; console.log(`${v ? '✅' : '❌'} ${nom}`); };
(async () => {
  SB = base(DONNEES);
  t('corps illisible → 400', (await POST(req('casse'))).status === 400);
  t('code ou participant manquant → 400', (await POST(req({ code: 'ABCD23' }))).status === 400 && (await POST(req({ participantId: 'u1' }))).status === 400);
  t('partie introuvable → 404', (await POST(req({ code: 'ZZZZ22', participantId: 'u1' }))).status === 404);
  t('partie terminée → 410, aucun tirage', (await POST(req({ code: 'FINI99', participantId: 'u2' }))).status === 410 && SB.journal.insertions.length === 0);
  t('personne extérieure à la partie → 403', (await POST(req({ code: 'ABCD23', participantId: 'u2' }))).status === 403 && SB.journal.insertions.length === 0);
  t('jeu sans carte active → 404', (await POST(req({ code: 'VIDE22', participantId: 'u3' }))).status === 404);
  let r = await POST(req({ code: '  abcd23 ', participantId: 'u1' }));
  t('code saisi en minuscules avec espaces accepté', r.status === 200 && r.body.ok === true);
  t('premier tirage : tour 1, enregistré avec la personne qui tire', r.body.tour === 1 && SB.journal.insertions[0][1].tour === 1 && SB.journal.insertions[0][1].tire_par_participant_id === 'u1' && SB.journal.insertions[0][1].partie_id === 'p1');
  t('tour de la partie mis à jour', SB.tables.bsh_parties[0].tour_actuel === 1);
  const vus = new Set(); let horsJeu = 0, tours = [];
  for (let i = 0; i < 300; i++) { const x = await POST(req({ code: 'ABCD23', participantId: 'u1' })); vus.add(x.body.carte.id); if (!['c1', 'c2', 'c3'].includes(x.body.carte.id)) horsJeu++; tours.push(x.body.tour); }
  t('jamais de carte inactive ni d’un autre jeu (300 tirages)', horsJeu === 0);
  t('toutes les cartes actives du jeu sortent', vus.size === 3);
  t('tours successifs sans saut ni doublon (2 → 301)', tours.every((v, i) => v === i + 2) && SB.tables.bsh_parties[0].tour_actuel === 301);
  let mauvaiseCat = 0; for (let i = 0; i < 200; i++) { const x = await POST(req({ code: 'ABCD23', participantId: 'u1', categorie: ' Vérité ' })); if (x.body.carte.nom !== 'Vérité') mauvaiseCat++; }
  t('catégorie choisie respectée (200 tirages « Vérité »)', mauvaiseCat === 0);
  t('catégorie sans carte → 404', (await POST(req({ code: 'ABCD23', participantId: 'u1', categorie: 'Inexistante' }))).status === 404);
  SB = base(DONNEES); const compte = { c1: 0, c2: 0, c3: 0 };
  for (let i = 0; i < 3000; i++) compte[(await POST(req({ code: 'ABCD23', participantId: 'u1' }))).body.carte.id]++;
  t(`répartition équilibrée sur 3000 tirages (${Object.values(compte).join(' / ')})`, Object.values(compte).every(v => v > 850 && v < 1150));
  SB = base(DONNEES); SB.journal.echecInsertion = true;
  r = await POST(req({ code: 'ABCD23', participantId: 'u1' }));
  t('échec d’enregistrement → 500 et tour inchangé', r.status === 500 && SB.tables.bsh_parties[0].tour_actuel === 0);
  console.log(`RÉSULTAT : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
})();
