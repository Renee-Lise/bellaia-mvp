// Guardian : veille de conformité des produits (règles pures).
const path = require('path');
const { charger } = require('./charger_ts');
const C = charger(path.join(__dirname, '../../src/lib/guardian/conformiteProduits.ts'));
const Q = charger(path.join(__dirname, '../../src/modules/printStudio/qualite.ts'));
const G = charger(path.join(__dirname, '../../src/modules/printStudio/collections/bshSignature.ts'));
const P = charger(path.join(__dirname, '../../src/lib/guardian/preuves.ts'));
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; else console.log('ÉCHEC', nom); };
const M = '2026-12-12T12:00:00Z';
const fiche = (o = {}) => ({ cle: 'x', reference: 'EAN1', nom: 'Produit test', marque: 'M', fabricant: 'F', fournisseur: 'Fo', lot: 'L1', composition: 'c', documents: ['fiche technique'], informationsReglementaires: 'ok', derniereVerification: '2026-12-01', sources: [], alertes: [], decision: null, ...o });

t('6 statuts proposés par la fondatrice', Object.keys(C.LIBELLE_CONFORMITE).length === 6);
t('absence de rappel ≠ conformité : fiche complète sans validation → À vérifier', C.statutConformite(fiche(), M) === 'a_verifier');
t('validation humaine + fiche complète → conforme documenté', C.statutConformite(fiche({ decision: { statut: 'conforme_documente', par: 'fondatrice', le: '2026-12-01', motif: 'docs' } }), M) === 'conforme_documente');
t('validation trop ancienne (> 12 mois) → À vérifier', C.statutConformite(fiche({ derniereVerification: '2025-10-01', decision: { statut: 'conforme_documente', par: 'f', le: '2025-10-01', motif: '' } }), M) === 'a_verifier');
t('champ manquant → informations manquantes (même validé)', C.statutConformite(fiche({ lot: null, decision: { statut: 'conforme_documente', par: 'f', le: 'x', motif: '' } }), M) === 'informations_manquantes');
t('source de rappel → produit rappelé (prioritaire sur la validation)', C.statutConformite(fiche({ sources: [{ autorite: 'X', pays: 'FR', url: 'u', nature: 'rappel' }], decision: { statut: 'conforme_documente', par: 'f', le: 'x', motif: '' } }), M) === 'produit_rappele');
t('alerte → alerte sanitaire', C.statutConformite(fiche({ alertes: [{ resume: 'r', source: 's' }] }), M) === 'alerte_sanitaire');
t('suspension manuelle → vente suspendue', C.statutConformite(fiche({ decision: { statut: 'vente_suspendue', par: 'f', le: 'x', motif: '' } }), M) === 'vente_suspendue');
t('vente autorisée seulement si conforme documenté', !C.venteAutorisee(fiche(), M));
t('jamais de réactivation automatique (suspendu → conforme sans humain)', !C.transitionAutorisee('vente_suspendue', 'conforme_documente', { humaine: false, nouvellePreuve: true }).ok);
t('levée humaine sans nouvelle preuve refusée', !C.transitionAutorisee('alerte_sanitaire', 'a_verifier', { humaine: true }).ok);
t('produit rappelé ne redevient jamais conforme', !C.transitionAutorisee('produit_rappele', 'conforme_documente', { humaine: true, nouvellePreuve: true }).ok);
t('levée humaine avec nouvelle preuve possible (vers À vérifier)', C.transitionAutorisee('vente_suspendue', 'a_verifier', { humaine: true, nouvellePreuve: true }).ok);
t('conformité automatique refusée', !C.transitionAutorisee('a_verifier', 'conforme_documente', { humaine: false }).ok);
// Surveillance
const s = C.syntheseConformite(C.SURVEILLANCE, M);
t('4 références sous surveillance, toutes bloquées', s.lignes.length === 4 && s.bloques === 4 && s.venteAutorisee === 0);
t('Black Horse et Rhino Choco : produits rappelés', ['black_horse_vital_honey', 'rhino_choco_vip_10x'].every(k => s.lignes.find(l => l.cle === k).statut === 'produit_rappele'));
t('Pink Pussycat : alerte sanitaire', s.lignes.find(l => l.cle === 'pink_pussycat').statut === 'alerte_sanitaire');
t('sources officielles conservées, marquées non relues depuis Bellaïa', C.SURVEILLANCE.flatMap(f => f.sources).length === 4 && C.SURVEILLANCE.flatMap(f => f.sources).every(x => x.relue === false && /^https:\/\/(rappel\.conso\.gouv\.fr|www\.fda\.gov)\//.test(x.url)));
t('aucune ancienne composition ni allégation enregistrée', C.SURVEILLANCE.every(f => f.composition === null));
t('détection insensible à la casse et aux accents', C.referencesSurveillees('Coffret avec PINK PUSSYCAT et miel Vital Honey').length === 2 && C.referencesSurveillees('black horse').length === 1);
// Correction du 14/12 : l'ancien test exigeait que « Black-Horse » NE soit PAS détecté (contournement par tiret). Il exige désormais le blocage.
const det = (x, cle) => C.referencesSurveillees(x).some(f => f.cle === cle);
t('contournements détectés (tiret, espaces, chiffres, invisibles, cyrillique, pleine chasse)', det('Black-Horse', 'black_horse_vital_honey') && det('B l a c k  H o r s e', 'black_horse_vital_honey') && det('B1ack H0rse', 'black_horse_vital_honey') && det('Pink\u200bPussy.cat', 'pink_pussycat') && det('Р\u0456nk Pussycat', 'pink_pussycat') && det('ＲＨＩＮＯ ＣＨＯＣＯ', 'rhino_choco_vip_10x') && det('Rh1no-Choco', 'rhino_choco_vip_10x') && det('Rhino chocolat VIP 10X', 'rhino_choco_vip_10x') && det('MIEL VITAL 250 g', 'miel_vital_honey') && det('VitalHoney', 'miel_vital_honey'));
t('aucun blocage arbitraire (Rhino seul, rhinocéros en chocolat, miel vitalité, cheval noir, chat rose)', ['Rhino en peluche', 'Rhinocéros en chocolat', 'Rhino chocolat', 'Miel vitalité des Antilles', 'Cheval noir', 'Coussin chat rose', 'Miel de Guyane', 'Black Friday', 'Horse ball', 'Peluche Rhino 10 x 20 cm', 'Bougie VIP'].every(x => C.referencesSurveillees(x).length === 0));
t('« Pussycat » + miel/chocolat détecté même sans « Pink » (facture BSH)', det('Miel Pussycat', 'pink_pussycat') && det('Chocolat Pussycat', 'pink_pussycat') && det('Pussy Cat honey', 'pink_pussycat'));
t('« Pussycat » seul (sans miel ni chocolat) et « Miel VIP » : pas de blocage arbitraire', C.referencesSurveillees('Peluche Pussycat').length === 0 && C.referencesSurveillees('Miel VIP').length === 0);
t('proposition de commercialisation bloquée', !C.controlerProposition(['Rhino Choco VIP 10X'], M).autorisee);
t('proposition sans référence surveillée non bloquée par la veille', C.controlerProposition(['Bougie parfumée'], M).autorisee);
// Print Studio
const cof = G.COFFRETS[0];
const supp = G.supportsCoffret(G.avecComposition(cof, { produits: [{ nom: 'Black Horse Vital Honey' }] }));
t('coffret composé d\'une référence surveillée : tous ses supports bloqués', supp.every(x => Q.controler(x).some(a => a.gravite === 'bloquant' && /Guardian/.test(a.message))));
const libre = G.supportsCoffret(cof);
t('modèle graphique du coffret conservé sans composition (pas de blocage Guardian)', libre.every(x => !Q.controler(x).some(a => /Guardian/.test(a.message))));
t('composition indépendante du visuel (dessin identique)', supp[0].dessin === libre[0].dessin);
t('champs remplaçables : produits, description, photo, prix, partenaire', ['produits', 'description', 'photo_coffret', 'prix', 'partenaire'].every(k => libre[0].champs.some(c => c.cle === k)));
t('aucun prix publié automatiquement', libre.every(x => (x.champs.find(c => c.cle === 'prix') || {}).valeur == null));
t('7 coffrets conservés (dont Duo et Couple provisoires)', G.COFFRETS.length === 7);
// Preuves
t('preuve A2-11 : autorisation, exécution, contrôle et deux sauvegardes', P.PREUVES_SECURITE.find(p => p.cle === 'a2_11').liens.length === 2);
// Catalogue : blocage à l'enregistrement
const CA = charger(path.join(__dirname, '../../src/modules/food/catalogueApi.ts'));
t('catalogue : création refusée pour une référence surveillée', /Guardian/.test(CA.blocageGuardian({ nom: 'Coffret Rhino Choco' }) || ''));
t('catalogue : produit ordinaire non bloqué par la veille', CA.blocageGuardian({ nom: 'Jus de pitaya 33 cl' }) === null);
console.log(`conformité produits : ${ok}/${n}`);
process.exit(ok === n ? 0 : 1);
