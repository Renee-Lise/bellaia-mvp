// Base simulée du brief côté serveur (MOCK_BRIEF_SERVEUR=1). Données FICTIVES. Reproduit l'unicité (jour, type).
const ETAT = { reglages: { id: true, heure_matin: 8, soir_actif: false, heure_soir: 19, notification: true, jours_fermes: {}, objectif_ca_mensuel: null }, briefs: [], pannes: {} };
const D = {
  reservations: [], calendar_events: [], bellaia_missions: [], bellaia_pieces: [],
  bellaia_commandes: [{ reference: 'CMD-FICTIVE', client_nom: 'Léa', statut: 'EN_COURS', total: 60, solde: 30, date_livraison: '2026-12-01' }],
  bellaia_actions: [{ titre: 'Valider un tarif (fictif)', bloque: true, statut: 'ouvert' }],
  stocks: [{ nom: 'Bougie (fictif)', univers: 'BSH', quantite: 0, seuil_alerte: 2, prix_vente: 20, statut: 'actif' }],
  v_dashboard_finances: [{ encaisse_mois: 1200 }],
};
async function gerer(t, q, u, sub, corps) {
  const objet = (q.headers.accept || '').includes('pgrst.object');
  const rep = (b, s = 200) => ({ status: s, body: objet && Array.isArray(b) ? (b[0] || null) : b });
  if (t === 'etat_test_brief') { if (q.method === 'POST') { const b = await corps(q); Object.assign(ETAT.reglages, b.reglages || {}); ETAT.pannes = b.pannes || {}; if (b.vider) ETAT.briefs = []; } return { status: 200, body: ETAT }; }
  if (t === 'bellaia_brief_reglages') { if (q.method === 'PATCH') { Object.assign(ETAT.reglages, await corps(q)); return rep([ETAT.reglages]); } return rep([ETAT.reglages]); }
  if (t === 'bellaia_briefs') {
    if (q.method === 'POST') { const b = await corps(q); if (ETAT.briefs.some(x => x.jour === b.jour && x.type === b.type)) return { status: 409, body: { code: '23505', message: 'duplicate key value violates unique constraint' } };
      const n = { id: 'b' + (ETAT.briefs.length + 1), genere_le: new Date().toISOString(), notifie_le: null, ...b }; ETAT.briefs.push(n); return rep([n], 201); }
    if (q.method === 'PATCH') { const id = (u.searchParams.get('id') || '').replace('eq.', ''); const b = await corps(q); ETAT.briefs.filter(x => x.id === id).forEach(x => Object.assign(x, b)); return rep([]); }
    const jour = (u.searchParams.get('jour') || '').replace('eq.', ''); return rep(ETAT.briefs.filter(x => !jour || x.jour === jour));
  }
  if (sub === '' && D[t] !== undefined) { if (ETAT.pannes[t]) return { status: 503, body: { message: 'panne simulée' } }; return rep(D[t]); }
  return null;
}
module.exports = { gerer };
