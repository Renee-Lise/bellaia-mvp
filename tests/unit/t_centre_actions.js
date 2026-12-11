// Centre des actions en cinq catégories (demande du 10/12/2026). Usage : node tests/unit/t_centre_actions.js
const path = require('path'); const { charger } = require('./charger_ts');
const L = charger(path.join(__dirname, '../../src/lib/actionsRequises.ts'));
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; else console.log('ÉCHEC', nom); };
const a = (cle, statut = 'a_faire', extra = {}) => ({ id: cle, cle, statut, priorite: 2, titre: cle, ...extra });
t('action fermée → Terminées et vérifiées', L.centreDe(a('go_p0', 'fait')) === 'terminees');
t('ligne technique du registre → Claude, jamais comptée', L.centreDe(a('suivi_exigences', 'en_cours')) === 'claude' && !L.estPersonnelle(a('suivi_exigences', 'en_cours')));
t('aperçu remplacé par Signature → Claude', L.centreDe(a('apercu_boutiques')) === 'claude' && !L.estPersonnelle(a('apercu_boutiques')));
t('Canva : décision technique déléguée → Claude', L.centreDe(a('canva_connexion', 'en_cours')) === 'claude');
t('0129 appliquée → Claude (clôture avec preuve), plus une décision', L.classer(a('migration_0129_secret_stories')).type === 'a_cloturer' && !L.estPersonnelle(a('migration_0129_secret_stories')));
t('partenaire Vil\'Dor → En attente d\'un tiers', L.centreDe(a('vdp_cumul_patisserie')) === 'tiers');
t('comptable → En attente d\'un tiers', L.centreDe(a('facturation_electronique')) === 'tiers' && L.centreDe(a('regime_fiscal')) === 'tiers');
t('décision réelle → Mes décisions, comptée', L.centreDe(a('bsh_anniversaire')) === 'mes_decisions' && L.estPersonnelle(a('bsh_anniversaire')));
t('information à fournir → Mes décisions, comptée', L.estPersonnelle(a('atelier_mesures')));
t('bloquée par une dépendance → Mes décisions, NON comptée', L.centreDe(a('sumup_test')) === 'mes_decisions' && !L.estPersonnelle(a('sumup_test')));
t('reportée → non comptée', !L.estPersonnelle(a('test_import_reel', 'reporte')));
t('CNIL : décidée, en cours, mais transmission personnelle → comptée', L.estPersonnelle(a('rgpd_incident_1811', 'en_cours')));
t('autre action « en cours » décidée → non comptée', !L.estPersonnelle(a('allergenes_recettes', 'en_cours')));
t('action inconnue → Mes décisions par prudence (jamais masquée)', L.centreDe(a('nouvelle_cle_inconnue')) === 'mes_decisions' && L.estPersonnelle(a('nouvelle_cle_inconnue')));
const V = L.vuesCentre([a('go_p0', 'fait'), a('bsh_anniversaire'), a('apercu_boutiques'), a('vdp_contrat'), a('sumup_test')]);
t('vues : chaque action dans une seule catégorie', V.terminees.length === 1 && V.mes_decisions.length === 2 && V.claude.length === 1 && V.tiers.length === 1 && V.bellaia.length === 0);
t('libellés des cinq catégories', Object.keys(L.LIBELLES_CENTRE).join() === 'mes_decisions,bellaia,claude,tiers,terminees');
// Revue du 12/12/2026
t('A2-11 et usage commercial Vercel → Mes décisions, comptées', L.estPersonnelle(a('a2_11_droits_dangereux')) && L.estPersonnelle(a('vercel_usage_commercial')));
t('confirmation SumUp BSH → information à fournir, comptée', L.classer(a('bsh_carte_sumup')).type === 'a_fournir' && L.estPersonnelle(a('bsh_carte_sumup')));
t('TypeScript : plan exécuté avec preuve → Terminées et vérifiées, jamais compté', L.centreDe(a('typescript_lots')) === 'terminees' && !L.estPersonnelle(a('typescript_lots')) && /a75185c/.test(L.classer(a('typescript_lots')).preuve));
t('régime fiscal : réponse du comptable attendue, courrier prêt indiqué', L.centreDe(a('regime_fiscal')) === 'tiers' && /Courrier fiscal/.test(L.classer(a('regime_fiscal')).motif));
t('test SumUp : bloqué aussi par la confirmation BSH', L.classer(a('sumup_test')).dependances.includes('bsh_carte_sumup') && !L.estPersonnelle(a('sumup_test')));
console.log(`RÉSULTAT : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
