// Base simulée de l'atelier pédagogique (MOCK_ATELIER=1) : reproduit les règles de la migration 0159 vérifiées sur
// bellaia-test (18/18) — lecture des idées par leur autrice ou la fondatrice, circuit 10 statuts (règles pures réelles),
// publication forcée à « brouillon » pour l'assistante, collections BSH/adultes refusées, dossier privé par personne.
// Données de DÉMONSTRATION uniquement (aucun contenu réel).
const { charger } = require('../unit/charger_ts');
const R = charger(__dirname + '/../../src/modules/editions/atelier/regles.ts');
const crypto = require('crypto');
const UID = { fondatrice: '00000000-0000-0000-0000-0000000000f0', assistante: '00000000-0000-0000-0000-0000000000e0', cliente: '00000000-0000-0000-0000-0000000000a0', collaborateur: '00000000-0000-0000-0000-0000000000c0' };
const PERMS_ED = ['editions.fiches.creer:EDITIONS', 'editions.brouillons.modifier:EDITIONS', 'editions.ressources.consulter:EDITIONS', 'editions.projets.collectifs:EDITIONS', 'editions.voix.dicter:EDITIONS'];
const estF = s => s === UID.fondatrice; const estAE = s => s === UID.assistante;
const interdite = c => /(bsh|secret|adulte|after.?dark)/i.test(c || '');
const jour = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
const now = () => new Date().toISOString();
const res = (o) => ({ id: crypto.randomUUID(), created_at: now(), updated_at: now(), publication: 'brouillon', preuve: 'fichier_joint', type: 'fiche_pedagogique', classement: { a_valider: false, raisons: [] }, ...o });
const RESS = [
  ...[1, 2, 3, 4, 5].map(i => res({ collection: 'demo-maths-gs', identifiant: `DEMO-MATHS-GS-0${i}`, titre: `Compter jusqu'à ${i * 2} (démo)`, niveau: 'GS', cycle: '1', matiere: 'mathematiques', competence: 'Dénombrer une quantité', type_support: 'fiche', statut_production: 'valide', sha256: 'demo' + i, octets: 120000, depose_par: UID.fondatrice })),
  res({ collection: 'demo-maths-gs', identifiant: 'DEMO-MATHS-GS-07', titre: 'Compter jusqu\'à 14 (démo)', niveau: 'GS', cycle: '1', matiere: 'mathematiques', competence: 'Dénombrer', type_support: 'fiche', statut_production: 'en_cours', sha256: 'demo7', octets: 90000, depose_par: UID.assistante }),
  res({ collection: 'demo-maths-gs', identifiant: 'DEMO-COPIE', titre: 'Copie exacte (démo)', niveau: 'GS', matiere: 'mathematiques', type_support: 'fiche', statut_production: 'idee', sha256: 'demo1', octets: 120000, depose_par: UID.fondatrice }),
  res({ collection: 'demo-graphisme', identifiant: 'DEMO-GRAPH-01', titre: 'Boucles et ponts (démo)', niveau: 'MS', cycle: '1', matiere: 'graphisme_ecriture', competence: '', type_support: 'fiche', statut_production: 'a_corriger', sha256: 'demo9', octets: 80000, depose_par: UID.assistante, note: 'Correction demandée : agrandir le lignage et passer la consigne en capitales.' }),
  res({ collection: 'demo-guyane', identifiant: 'DEMO-GUY-01', titre: 'Les animaux de la forêt guyanaise (démo)', niveau: null, matiere: 'guyane', type_support: 'affiche', statut_production: 'a_valider', sha256: 'demo10', octets: 200000, depose_par: UID.assistante, classement: { a_valider: true, raisons: ['matière « Guyane : patrimoine et biodiversité » d\'après les mots-clés'] } }),
  res({ collection: 'bsh-edit', identifiant: 'NE-DOIT-PAS-APPARAITRE', titre: 'Contenu BSH (démo)', statut_production: 'en_cours', sha256: 'bsh1', octets: 1, depose_par: UID.fondatrice }),
];
const IDEES = [
  { id: crypto.randomUUID(), auteur: UID.assistante, titre: 'Loto des fruits de Guyane (démo)', contenu: 'Cartes avec mangue, ramboutan, cupuaçu.', source: 'texte', liens: ['https://www.pinterest.fr/pin/exemple'], fichiers: [], niveau: 'MS', matiere: 'guyane', type_support: 'jeu', priorite: 'haute', echeance: jour(1), statut: 'a_etudier', historique: [], created_at: now(), updated_at: now() },
  { id: crypto.randomUUID(), auteur: UID.fondatrice, titre: 'Affiche des sons complexes (démo)', contenu: '', source: 'demande', liens: [], fichiers: [], niveau: 'CP', matiere: 'lecture', type_support: 'affiche', priorite: 'normale', echeance: jour(-2), statut: 'a_produire', historique: [], created_at: now(), updated_at: now() },
];
const MISSIONS = [];
const FICHIERS = {};
const ETAT = { RESS, IDEES, MISSIONS, FICHIERS };
const parFiltres = (liste, u) => liste.filter(x => {
  for (const [k, v] of u.searchParams.entries()) {
    if (['select', 'order', 'limit'].includes(k)) continue;
    if (v === 'not.is.null' && (x[k] === null || x[k] === undefined)) return false;
    if (v.startsWith('eq.') && String(x[k]) !== v.slice(3)) return false;
    if (v.startsWith('in.(') && !v.slice(4, -1).split(',').includes(String(x[k]))) return false;
  }
  return true;
});
const erreur = (status, message) => ({ status, body: { message } });

async function gerer(t, q, u, sub, corps) {
  const p = u.pathname;
  if (t === 'mes_acces') return { status: 200, body: { fondatrice: estF(sub), roles: [], permissions: estAE(sub) ? PERMS_ED : [], hote_bsh: false } };
  if (t === '__atelier') return { status: 200, body: { ressources: RESS.length, idees: IDEES, missions: MISSIONS, fichiers: Object.keys(FICHIERS), ress: RESS.map(({ id, collection, identifiant, statut_production, publication, depose_par, original_id, page, apercu_chemin, version, niveau, classement, note }) => ({ id, collection, identifiant, statut_production, publication, depose_par, original_id, page, apercu_chemin, version, niveau, classement, note })) } };
  // Équipe vue par la fondatrice (aperçu « Voir comme ») : permissions actives ET une permission expirée (missions.gerer)
  if (t === 'fondatrice_equipe') return { status: 200, body: estF(sub) ? [{ id: UID.assistante, nom: 'Assistante Test', email: 'assistante@exemple.invalid', role_profil: 'assistante', roles: [{ role: 'assistante', statut: 'actif' }],
    permissions: [{ permission: 'editions.fiches.creer', univers: 'EDITIONS' }, { permission: 'food.consulter', univers: 'FOOD' }, { permission: 'missions.gerer', univers: '*', expire_le: '2026-01-01T00:00:00Z' }] }] : [] };
  if (p === '/rest/v1/bellaia_missions' && q.method === 'GET' && estF(sub) && (u.search || '').includes('assigne_a=eq.' + UID.assistante)) return null;   // traité par la base générique (missions de démonstration)
  if (p === '/rest/v1/profiles' && (u.search || '').includes('role=in.')) return { status: 200, body: estF(sub) ? [{ id: UID.assistante, prenom: 'Assistante', nom: '(test)' }] : [] };
  // ── Idées
  if (p === '/rest/v1/editions_idees') {
    if (q.method === 'GET') return { status: 200, body: parFiltres(IDEES.filter(x => estF(sub) || x.auteur === sub), u) };
    if (q.method === 'POST') {
      const b = await corps(q); if (!estF(sub) && !estAE(sub)) return erreur(403, 'new row violates row-level security policy for table "editions_idees"');
      if ((b.statut || 'idee') !== 'idee' && !estF(sub)) return erreur(400, 'Une idée commence au statut « Idée ».');
      const row = { id: crypto.randomUUID(), auteur: sub, statut: 'idee', liens: [], fichiers: [], historique: [], priorite: 'normale', source: 'texte', created_at: now(), updated_at: now(), ...b }; IDEES.unshift(row); return { status: 201, body: [row] };
    }
    if (q.method === 'PATCH') {
      const b = await corps(q); const x = parFiltres(IDEES, u)[0];
      if (!x || !(estF(sub) || (estAE(sub) && x.auteur === sub))) return { status: 200, body: [] };
      if (b.statut && b.statut !== x.statut) { const v = R.transitionPermise(x.statut, b.statut, estF(sub)); if (!v.ok) return erreur(400, `Passage de statut non autorisé (${x.statut} → ${b.statut}).`); x.historique = [...x.historique, { le: now(), de: x.statut, vers: b.statut, par: sub }]; }
      Object.assign(x, b, { updated_at: now() }); return { status: 200, body: [x] };
    }
  }
  // ── Ressources
  if (p === '/rest/v1/editions_ressources') {
    const visibles = RESS.filter(x => estF(sub) || (estAE(sub) && !interdite(x.collection)));
    if (q.method === 'GET') return { status: 200, body: parFiltres(visibles, u) };
    if (q.method === 'POST') {
      const b = await corps(q);
      if (!estF(sub) && !(estAE(sub) && !interdite(b.collection))) return erreur(403, 'new row violates row-level security policy for table "editions_ressources"');
      if (!estF(sub) && !['idee', 'a_etudier', 'en_cours', 'a_valider'].includes(b.statut_production || 'a_etudier')) return erreur(400, 'Statut réservé à la fondatrice.');
      if (RESS.some(x => x.collection === b.collection && x.identifiant === b.identifiant)) return erreur(409, 'duplicate key value violates unique constraint "editions_ressources_collection_identifiant_key"');
      const row = res({ ...b, ...(estF(sub) ? {} : { depose_par: sub, publication: 'brouillon' }) }); if (estF(sub) && !row.depose_par) row.depose_par = sub; RESS.push(row); return { status: 201, body: [row] };
    }
    if (q.method === 'PATCH') {
      const b = await corps(q); const x = parFiltres(visibles, u)[0];
      if (!x || !(estF(sub) || (estAE(sub) && x.depose_par === sub))) return { status: 200, body: [] };
      if (!estF(sub) && b.publication !== undefined && b.publication !== x.publication) return erreur(400, 'La publication est réservée à la fondatrice.');
      if (b.statut_production && b.statut_production !== x.statut_production) { const v = R.transitionPermise(x.statut_production, b.statut_production, estF(sub)); if (!v.ok) return erreur(400, `Passage de statut non autorisé (${x.statut_production} → ${b.statut_production}).`); }
      Object.assign(x, b, { updated_at: now() }); return { status: 200, body: [x] };
    }
  }
  // ── Missions créées depuis l'atelier
  if (p === '/rest/v1/bellaia_missions' && q.method === 'POST') {
    const b = await corps(q); if (!estF(sub)) return erreur(403, 'new row violates row-level security policy for table "bellaia_missions"');
    const row = { id: crypto.randomUUID(), statut: 'a_faire', created_at: now(), updated_at: now(), cree_par: sub, ...b }; MISSIONS.push(row); return { status: 201, body: [row] };
  }
  if (p === '/rest/v1/bellaia_missions' && q.method === 'GET' && MISSIONS.length) {
    const m = u.searchParams.get('assigne_a'); const l = MISSIONS.filter(x => estF(sub) || (m && x.assigne_a === sub));
    if (l.length) return { status: 200, body: l };
  }
  // ── Compartiment privé editions-pedago : dossier <uid>/… de chaque personne
  if (p.startsWith('/storage/v1/object/') && p.includes('/editions-pedago/')) {
    const signe = p.startsWith('/storage/v1/object/sign/');
    const chemin = decodeURIComponent(p.replace(/^\/storage\/v1\/object\/(sign\/)?editions-pedago\//, ''));
    const dossier = chemin.split('/')[0];
    if (q.method === 'POST' && !signe) {
      if (!(estF(sub) || estAE(sub)) || dossier !== sub) return erreur(403, 'new row violates row-level security policy');
      if (FICHIERS[chemin]) return erreur(409, 'The resource already exists (Duplicate)');
      const parts = []; for await (const c of q) parts.push(c); FICHIERS[chemin] = { octets: Buffer.concat(parts), type: q.headers['content-type'] };
      return { status: 200, body: { Key: 'editions-pedago/' + chemin } };
    }
    if (q.method === 'POST' && signe) { await corps(q); if (!FICHIERS[chemin] || !(estF(sub) || dossier === sub)) return erreur(400, 'Object not found'); return { status: 200, body: { signedURL: '/object/sign/editions-pedago/' + encodeURI(chemin) + '?token=essai-' + Date.now() } }; }
    if (q.method === 'GET' && signe) { if (!u.searchParams.get('token') || !FICHIERS[chemin]) return erreur(400, 'invalid token'); return { status: 200, brut: FICHIERS[chemin] }; }
    return erreur(400, 'bucket is private');
  }
  return null;
}
module.exports = { gerer, ETAT, UID };
