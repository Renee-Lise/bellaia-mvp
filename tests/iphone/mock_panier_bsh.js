// Base simulée du parcours panier BSH (MOCK_PANIER_BSH=1). Données FICTIVES. Reproduit les règles réelles :
// panier_items / favoris / bellaia_commandes : chacune ne voit que ses lignes ; `stocks` est FERMÉ aux clientes
// (comme en production, l'embarquement stocks(...) revient vide) ; le catalogue public n'a jamais de quantité.
const CLIENTE = '00000000-0000-0000-0000-0000000000a0';
const ID = { dispo: '11111111-0000-4000-8000-000000000001', epuise: '11111111-0000-4000-8000-000000000002', preco: '11111111-0000-4000-8000-000000000003', retire: '11111111-0000-4000-8000-000000000004' };
const CATALOGUE = [
  { id: ID.dispo, nom: 'Nuisette satin (fictif)', categorie: 'Lingerie', univers: 'BSH', statut: 'actif', prix_vente: 49, statut_commercial: 'disponible', tailles: 'S, M, L', image_url: null },
  { id: ID.epuise, nom: 'Coffret bougies (fictif)', categorie: 'Coffrets', univers: 'BSH', statut: 'actif', prix_vente: 35, statut_commercial: 'epuise', tailles: null, image_url: null },
  { id: ID.preco, nom: 'Kimono soie (fictif)', categorie: 'Lingerie', univers: 'BSH', statut: 'actif', prix_vente: 89, statut_commercial: 'precommande', tailles: 'Taille unique', image_url: null },
];
const ETAT = {
  panier: [
    { id: 'p1', user_id: CLIENTE, stock_id: ID.dispo, quantite: 2, created_at: '2026-12-12T10:00:04Z' },
    { id: 'p2', user_id: CLIENTE, stock_id: ID.epuise, quantite: 1, created_at: '2026-12-12T10:00:03Z' },
    { id: 'p3', user_id: CLIENTE, stock_id: ID.preco, quantite: 1, created_at: '2026-12-12T10:00:02Z' },
    { id: 'p4', user_id: CLIENTE, stock_id: ID.retire, quantite: 1, created_at: '2026-12-12T10:00:01Z' },
    { id: 'pX', user_id: '99999999-0000-0000-0000-00000000000b', stock_id: ID.dispo, quantite: 7, created_at: '2026-12-12T09:00:00Z' },
  ],
  commandes: [], paiements: [], ecrituresStocks: 0,
};
const ids = v => (v || '').replace(/^in\.\(/, '').replace(/\)$/, '').split(',').map(x => x.replace(/"/g, '').trim()).filter(Boolean);
const val = (u, k) => (u.searchParams.get(k) || '').replace(/^eq\./, '');

async function gerer(t, q, u, sub, corps) {
  const service = !sub; // clé de service simulée (route serveur) : pas de jeton utilisateur
  const objet = (q.headers.accept || '').includes('pgrst.object');
  const rep = (body, status = 200) => ({ status, body: objet && Array.isArray(body) ? (body[0] || null) : body });
  if (t === 'etat_test_panier') return { status: 200, body: { panier: ETAT.panier, commandes: ETAT.commandes, ecrituresStocks: ETAT.ecrituresStocks } };
  if (t === 'stocks') { if (q.method !== 'GET') ETAT.ecrituresStocks++; return rep([]); } // fermé aux clientes ; jamais écrit par ce parcours
  if (t === 'v_catalogue_public' || t === 'catalogue_public_stocks') {
    const l = u.searchParams.get('id') ? CATALOGUE.filter(p => ids(u.searchParams.get('id')).includes(p.id)) : CATALOGUE;
    return rep(l.map(({ statut, ...p }) => (t === 'v_catalogue_public' ? { ...p, statut } : p)));
  }
  if (t === 'favoris') return rep([]);
  if (t === 'stripe_payment_intents') return rep([]);
  if (t === 'profiles' && val(u, 'id') === CLIENTE) return rep([{ id: CLIENTE, prenom: 'Cliente', nom: 'Fictive', telephone: null, membership_status: 'customer' }]);
  if (t === 'panier_items') {
    const proprietaire = service ? val(u, 'user_id') : sub;
    const visibles = () => ETAT.panier.filter(l => l.user_id === proprietaire);
    if (q.method === 'GET') { let l = visibles(); const s = val(u, 'stock_id'); if (s) l = l.filter(x => x.stock_id === s); return rep([...l].sort((a, b) => b.created_at.localeCompare(a.created_at)).map(({ user_id, ...x }) => x)); }
    if (q.method === 'POST') { const b = await corps(q); if (b.user_id && b.user_id !== sub) return { status: 403, body: { message: 'new row violates row-level security policy for table "panier_items"' } };
      const n = { id: 'p' + Date.now(), user_id: sub, quantite: 1, created_at: new Date().toISOString(), ...b }; ETAT.panier.push(n); return rep([n], 201); }
    if (q.method === 'PATCH') { const b = await corps(q); const l = visibles().filter(x => x.id === val(u, 'id')); l.forEach(x => Object.assign(x, b)); return rep(l); }
    if (q.method === 'DELETE') { const parId = val(u, 'id'); const parStock = u.searchParams.get('stock_id') ? ids(u.searchParams.get('stock_id')) : null;
      const cible = x => x.user_id === proprietaire && (parId ? x.id === parId : true) && (parStock ? parStock.includes(x.stock_id) : true);
      const sup = ETAT.panier.filter(cible); ETAT.panier = ETAT.panier.filter(x => !cible(x)); return rep(sup); }
  }
  if (t === 'bellaia_commandes') {
    if (q.method === 'POST') { const b = await corps(q); if (ETAT.commandes.some(c => c.idempotency_key && c.idempotency_key === b.idempotency_key)) return { status: 409, body: { code: '23505', message: 'duplicate key' } };
      const c = { id: 'cmd-' + (ETAT.commandes.length + 1), created_at: new Date().toISOString(), total_verifie: service ? true : false, ...b }; ETAT.commandes.push(c); return rep([c], 201); }
    let l = ETAT.commandes.filter(c => service || c.created_by === sub);
    for (const k of ['idempotency_key', 'reference', 'bu', 'created_by']) { const v = val(u, k); if (v) l = l.filter(c => String(c[k]) === v); }
    return rep(l);
  }
  if (t === 'etat_test_paiement') { const b = await corps(q); ETAT.paiements.push({ created_at: new Date().toISOString(), ...b }); return { status: 201, body: b }; }
  if (t === 'payments') { // lecture serveur seulement (clé de service) ; jamais lisible par une cliente
    if (!service) return rep([]);
    let l = ETAT.paiements; const cid = u.searchParams.get('commande_id');
    if (cid) l = cid.startsWith('in.') ? l.filter(x => ids(cid).includes(x.commande_id)) : l.filter(x => x.commande_id === val(u, 'commande_id'));
    const st = val(u, 'statut'); if (st) l = l.filter(x => x.statut === st);
    if (q.method === 'POST') return rep([{ id: 'pmt-x' }], 201);
    return rep(l); }
  if (t === 'prochaine_reference') { const b = await corps(q); ETAT.ref = (ETAT.ref || 0) + 1; return { status: 200, body: `${b?.p_prefixe || 'X'}-2026-${String(ETAT.ref).padStart(4, '0')}` }; }
  return null;
}
module.exports = { gerer, ETAT, ID, CLIENTE };
