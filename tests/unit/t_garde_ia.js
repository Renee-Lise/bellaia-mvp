// Garde commune des routes IA : fermé par défaut, quota/budget respectés, solde unique, taille des entrées.
// Aucun appel réseau ni appel payant : client de base simulé.
const path = require('path'); const fs = require('fs'); const { charger } = require('./charger_ts');
const G = charger(path.join(__dirname, '../../src/lib/gardeIA.ts'));
let ok = 0, ko = 0; const t = (n, c) => { if (c) ok++; else { ko++; console.log('ÉCHEC : ' + n); } };

function fauxAdmin({ erreur = null, limites = {} } = {}) {
  const appels = [];
  return {
    appels,
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { espace: 'GENERAL', ...limites } }) }) }) }),
    rpc: async (nom, args) => { appels.push([nom, args]); if (nom === 'ia_reserver') return erreur ? { data: null, error: { message: erreur } } : { data: 'resa-1', error: null }; return { data: null, error: null }; },
  };
}

(async () => {
  // Taille des entrées
  t('taille : chaînes et messages {content}', G.tailleTexte(['abc', { content: 'de' }, { contenu: 'f' }, { role: 'user', content: [{ type: 'text', text: 'gh' }] }]) === 8);
  t('taille : valeurs inattendues ignorées sans erreur', G.tailleTexte([null, 42, undefined, {}]) === 0);
  t('texte trop long au-delà de 60 000 caractères', G.texteTropLong(['x'.repeat(60001)]) && !G.texteTropLong(['x'.repeat(60000)]));
  t('limite personnalisée respectée', G.texteTropLong(['x'.repeat(21)], 20) && !G.texteTropLong(['x'.repeat(20)], 20));

  // Fermé par défaut : sans client serveur, l'appel payant n'est pas lancé
  const sauv = { u: process.env.NEXT_PUBLIC_SUPABASE_URL, k: process.env.SUPABASE_SERVICE_ROLE_KEY };
  delete process.env.NEXT_PUBLIC_SUPABASE_URL; delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  const ferme = await G.ouvrirGardeIA({ route: 'ia/chat', userId: 'u1', entreeMax: 1000, sortieMax: 1000 });
  t('sans clé serveur : refus 503, aucun appel', ferme.ok === false && ferme.statut === 503 && /non lancé/.test(ferme.message));
  if (sauv.u) process.env.NEXT_PUBLIC_SUPABASE_URL = sauv.u; if (sauv.k) process.env.SUPABASE_SERVICE_ROLE_KEY = sauv.k;

  // Réservation acceptée, coût maximal calculé AVANT l'appel
  const a = fauxAdmin();
  const g = await G.ouvrirGardeIA({ route: 'ia/chat', userId: 'u1', entreeMax: 1_000_000, sortieMax: 1_000_000, admin: a });
  t('réservation acceptée', g.ok === true && !!g.garde);
  t('coût maximal réservé = prix entrée + sortie (3 + 15 = 18 € pour 1M/1M)', a.appels[0][0] === 'ia_reserver' && a.appels[0][1].p_cout_max === 18 && a.appels[0][1].p_route === 'ia/chat' && a.appels[0][1].p_user === 'u1');
  await g.garde.solder({ entree: 1000, sortie: 500, modele: 'claude-sonnet-5-5', ok: true });
  const s = a.appels.find(x => x[0] === 'ia_solder');
  t('solde au coût réel des jetons', s && s[1].p_id === 'resa-1' && s[1].p_cout === Math.round(((1000 * 3 + 500 * 15) / 1e6) * 10000) / 10000 && s[1].p_ok === true);
  await g.garde.solder({ entree: 9e9, sortie: 9e9, modele: 'x', ok: true });
  t('solde une seule fois (pas de double comptage)', a.appels.filter(x => x[0] === 'ia_solder').length === 1);

  // Échec de l'appel : coût soldé à 0
  const a2 = fauxAdmin(); const g2 = await G.ouvrirGardeIA({ route: 'r', userId: 'u', entreeMax: 10, sortieMax: 10, admin: a2 });
  await g2.garde.solder({ entree: 0, sortie: 0, modele: 'm', ok: false });
  t('appel en échec : coût soldé à 0, marqué ok=false', a2.appels.find(x => x[0] === 'ia_solder')[1].p_cout === 0 && a2.appels.find(x => x[0] === 'ia_solder')[1].p_ok === false);

  // Coût fixe (image) : réservé et soldé tel quel
  const a3 = fauxAdmin(); const g3 = await G.ouvrirGardeIA({ route: 'img', userId: 'u', entreeMax: 0, sortieMax: 0, coutFixeEur: 0.25, admin: a3 });
  await g3.garde.solder({ entree: 0, sortie: 0, modele: 'image', ok: true });
  t('image : coût fixe réservé puis soldé', a3.appels[0][1].p_cout_max === 0.25 && a3.appels.find(x => x[0] === 'ia_solder')[1].p_cout === 0.25);

  // Refus de la base : quota, budget, suspension, indisponibilité
  for (const [code, attendu] of [['IA_QUOTA_JOUR', /quotidienne/], ['IA_BUDGET', /Budget/], ['IA_SUSPENDUE', /suspendu/], ['autre erreur', /indisponible/]]) {
    const r = await G.ouvrirGardeIA({ route: 'r', userId: 'u', entreeMax: 1, sortieMax: 1, admin: fauxAdmin({ erreur: code }) });
    t(`refus « ${code} » : 429 et message clair`, r.ok === false && r.statut === 429 && attendu.test(r.message));
  }

  // Les 7 routes IA de l'application passent toutes par un plafond (garde commune ou réservation existante)
  const routes = ['chat', 'ia/chat', 'bsh/jeux/generer-cartes', 'food/import/traiter', 'ia/decoration-menu', 'ia/generer-visuel-decoration', 'ia/importer-recette-photo'];
  for (const r of routes) {
    const src = fs.readFileSync(path.join(__dirname, '../../src/app/api', r, 'route.ts'), 'utf8');
    const avant = src.indexOf('ouvrirGardeIA(') >= 0 ? src.indexOf('ouvrirGardeIA(') : src.indexOf('reserverIA(');
    const appel = Math.max(src.indexOf('await appelIA('), src.indexOf('appelerOpenAI(MODELE_PRINCIPAL)'), src.indexOf('fetch("https://api.anthropic.com') > src.indexOf('export async function') ? src.indexOf('fetch("https://api.anthropic.com') : -1);
    t(`${r} : authentification, autorisation, plafond réservé AVANT l'appel payant`, /getUser\(/.test(src) && /permisUtilisateur|fondatrice/.test(src) && avant > 0 && appel > avant);
  }
  console.log(`t_garde_ia : ${ok}/${ok + ko}`); if (ko) process.exit(1);
})();
