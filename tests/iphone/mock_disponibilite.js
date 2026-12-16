// Simulation (données fictives, mémoire du processus) : disponibilité (0177) et bibliothèque d'illustrations (0176).
// Activée par MOCK_DISPO_FICHIER. Reproduit les contrôles serveur essentiels des migrations : fondatrice seule pour la
// configuration, version incrémentée et vérifiée, journal en ajout seul, profils calculés par la « base ».
const fs = require('fs');
const UID = {
  fondatrice: '00000000-0000-0000-0000-0000000000f0', assistante: '00000000-0000-0000-0000-0000000000e0',
  cliente: '00000000-0000-0000-0000-0000000000a0', collaborateur: '00000000-0000-0000-0000-0000000000c0',
  partenaire: '00000000-0000-0000-0000-0000000000b0', multi: '00000000-0000-0000-0000-0000000000d0',
};
const PROFILS = { [UID.fondatrice]: ['fondatrice'], [UID.assistante]: ['assistante'], [UID.cliente]: ['cliente'], [UID.collaborateur]: ['collaborateur'], [UID.partenaire]: ['partenaire'], [UID.multi]: ['cliente', 'prestataire'] };
const MEM = { ill: [], ver: [], us: [], jr: [], fichiers: new Set(), journalDispo: [] };
const F = () => process.env.MOCK_DISPO_FICHIER;
const lireConf = () => JSON.parse(fs.readFileSync(F(), 'utf8'));

async function gerer(t, q, u, sub, corps) {
  const rpc = u.pathname.includes('/rpc/') ? t : null; const qs = decodeURIComponent(u.search);
  const json = (o, s = 200) => ({ status: s, body: o });
  const estF = sub === UID.fondatrice;
  if (rpc === 'disponibilite_publique') { try { const c = lireConf(); return json({ ...c, autorises: [] }); } catch { return json({ message: 'indisponible' }, 503); } }
  if (rpc === 'disponibilite_mes_profils') {
    if (!sub) return json({ message: 'JWT invalide' }, 401);
    if (!PROFILS[sub]) return json({ message: 'JWT invalide' }, 401);
    return json({ profils: PROFILS[sub], compte: sub });
  }
  if (rpc === 'disponibilite_compte_autorise') { try { return json((lireConf().autorises || []).includes(sub)); } catch { return json(false); } }
  if (t === 'bellaia_disponibilite') {
    if (!estF) return json([]);
    const c = lireConf();
    if (q.method === 'GET') return json([{ config: c, version: c.version || 0 }]);
    if (q.method === 'PATCH') {
      const v = Number((qs.match(/version=eq\.(\d+)/) || [])[1]);
      if (v !== (c.version || 0)) return json([]);
      const b = await corps(q); const n = { ...b.config }; const resume = n.resume || 'modification'; delete n.resume;
      if (n.profils && n.profils.fondatrice) return json({ message: 'Le profil fondatrice ne peut pas être fermé.' }, 400);
      n.version = v + 1; fs.writeFileSync(F(), JSON.stringify(n));
      MEM.journalDispo.unshift({ le: new Date().toISOString(), resume, version: n.version });
      return json([{ config: n, version: n.version }]);
    }
  }
  if (t === 'bellaia_disponibilite_journal') return json(estF ? MEM.journalDispo.slice(0, 30) : []);
  // ── Bibliothèque d'illustrations
  const peutLire = estF || sub === UID.assistante;
  if (t === 'bellaia_illustrations') {
    if (q.method === 'GET') return json(peutLire ? MEM.ill.filter(i => estF || i.public_cible !== 'adulte') : []);
    if (q.method === 'POST') {
      if (!peutLire) return json({ message: 'refusé' }, 403);
      const b = await corps(q); const rows = Array.isArray(b) ? b : [b];
      for (const r of rows) { if (MEM.ill.some(i => i.id === r.id)) { if ((q.headers.prefer || '').includes('ignore-duplicates')) continue; return json({ message: 'doublon' }, 409); }
        if (MEM.ill.some(i => i.categorie === r.categorie && i.nom.trim().toLowerCase() === r.nom.trim().toLowerCase())) return json({ message: 'fiche en double' }, 409);
        MEM.ill.push({ mots_cles: [], statut: 'brouillon', public_cible: 'jeunesse', version_active: null, cree_le: new Date().toISOString(), ...r }); }
      return json([], 201);
    }
    if (q.method === 'PATCH') {
      const id = (qs.match(/id=eq\.([^&]+)/) || [])[1]; const b = await corps(q); const i = MEM.ill.find(x => x.id === id);
      if (b.statut === 'validee') { if (!estF) return json({ message: 'Seule la fondatrice valide une illustration.' }, 400);
        const v = MEM.ver.find(x => x.illustration_id === id && x.n === b.version_active);
        if (!v || !['creation_interne', 'licence_commerciale_explicite', 'domaine_public', 'outil_generatif_usage_commercial_sous_reserve'].includes(v.droits)) return json({ message: 'Droits commerciaux non établis : validation impossible.' }, 400); }
      Object.assign(i, b); MEM.jr.push({ illustration_id: id, action: `fiche : → ${b.statut}`, le: new Date().toISOString() }); return json([], 204);
    }
  }
  if (t === 'bellaia_illustration_versions') {
    if (q.method === 'GET') return json(peutLire ? MEM.ver : []);
    if (q.method === 'POST') { const b = await corps(q); if (MEM.ver.some(v => v.sha256 === b.sha256)) return json({ message: 'doublon' }, 409);
      if (b.droits === 'outil_generatif_usage_commercial_sous_reserve' && !(b.outil && b.cree_le_origine && b.consigne && /^https:\/\//.test(b.licence_url || ''))) return json({ message: 'métadonnées manquantes' }, 400);
      MEM.ver.push({ ...b, ajoutee_le: new Date().toISOString() }); return json([], 201); }
    if (q.method === 'PATCH') { const id = (qs.match(/illustration_id=eq\.([^&]+)/) || [])[1]; const n = Number((qs.match(/n=eq\.(\d+)/) || [])[1]); const b = await corps(q);
      if (b.statut === 'validee' && !estF) return json({ message: 'Seule la fondatrice valide une illustration.' }, 400);
      const v = MEM.ver.find(x => x.illustration_id === id && x.n === n); Object.assign(v, b); return json([], 204); }
  }
  if (t === 'bellaia_illustration_usages') {
    if (q.method === 'GET') return json(peutLire ? MEM.us : []);
    if (q.method === 'POST') { const b = await corps(q); for (const r of (Array.isArray(b) ? b : [b])) if (!MEM.us.some(x => x.support_id === r.support_id && x.illustration_id === r.illustration_id)) MEM.us.push(r); return json([], 201); }
  }
  if (t === 'bellaia_illustration_journal') return json(estF ? MEM.jr : []);
  if (u.pathname.startsWith('/storage/v1/object/illustrations/') && q.method === 'POST') {
    if (!peutLire) return json({ message: 'Unauthorized' }, 403);
    await new Promise(ok => { q.on('data', () => {}); q.on('end', ok); }); MEM.fichiers.add(u.pathname); return json({ Key: u.pathname }, 200);
  }
  return null;
}
module.exports = { gerer, UID, MEM };
