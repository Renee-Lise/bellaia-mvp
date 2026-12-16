// Bibliothèque centralisée d'illustrations : métadonnées, import, versions, validation, remplacement contrôlé, qualité.
const path = require('path'); const { charger } = require('./charger_ts');
const B = charger(path.join(__dirname, '../../src/modules/illustrations/bibliotheque.ts'));
const R = charger(path.join(__dirname, '../../src/modules/illustrations/registreInitial.ts'));
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; else console.log('ÉCHEC', nom); };
const sha = c => c.repeat(64);
const meta = o => ({ nom: 'Ananas', categorie: 'fruits', mots_cles: ['alphabet'], fichier: 'ananas.png', sha256: sha('a'), largeur_px: 3000, hauteur_px: 3000, source: 'ChatGPT (compte fondatrice), 16/12/2026', droits: 'outil_generatif_conditions_a_verifier', ...o });

t('01 17 catégories demandées, identifiants uniques', B.CATEGORIES.length === 17 && new Set(B.CATEGORIES.map(c => c.id)).size === 17);
t('02 registre initial : 26 sujets, ids uniques, aucun validé', R.ILLUSTRATIONS_INITIALES.length === 26 && new Set(R.ILLUSTRATIONS_INITIALES.map(i => i.id)).size === 26 && R.ILLUSTRATIONS_INITIALES.every(i => i.statut !== 'validee'));
t('03 registre initial : v1 pictogramme refusé conservé partout ; 6 pilotes v2', R.ILLUSTRATIONS_INITIALES.every(i => i.versions[0].statut === 'refusee') && R.ILLUSTRATIONS_INITIALES.filter(i => i.statut === 'pilote').length === 6);
t('04 dpi effectif : 2048 px dans 35 mm = 1486 dpi ; 200 px dans 35 mm = 145 dpi', B.dpiEffectif({ largeur_px: 2048, hauteur_px: 2048 }, { l: 35, h: 35 }) === 1486 && B.dpiEffectif({ largeur_px: 200, hauteur_px: 200 }, { l: 35, h: 35 }) === 145);
t('05 px nécessaires à 300 dpi : 35 mm → 414 px', B.pxNecessaires(35) === 414);
t('06 contrôle : cadre actuel des fiches (21 mm) signalé trop petit', !B.controleImpression({ largeur_px: 2048, hauteur_px: 2048 }, { support_type: 'fiche', cadre_mm: { l: 21, h: 21 } }).ok);
t('07 contrôle : 2048 px dans un cadre de 40 mm = OK', B.controleImpression({ largeur_px: 2048, hauteur_px: 2048 }, { support_type: 'fiche', cadre_mm: { l: 40, h: 40 } }).ok);
t('08 import : miniature 200 px refusée (jamais agrandie)', B.verifierImport(meta({ largeur_px: 200, hauteur_px: 200 })).some(m => /miniature/.test(m)));
t('09 import : image déclarée agrandie refusée', B.verifierImport(meta({ agrandie: true })).some(m => /agrandie/.test(m)));
t('10 import : source, droits, catégorie et sha obligatoires', (() => { const e = B.verifierImport(meta({ source: '', droits: '', categorie: 'xx', sha256: 'z' })); return e.length >= 4; })());
const lot = B.importerLot([], [meta({}), meta({ nom: 'Iguane vert', categorie: 'animaux', sha256: sha('b'), largeur_px: 2496, hauteur_px: 1664 }), meta({ nom: 'Miniature', sha256: sha('c'), largeur_px: 150, hauteur_px: 150 })], 'fondatrice', '2026-12-16');
t('11 lot : 2 ajoutées, 1 refusée sans bloquer les autres', lot.ajoutees.length === 2 && lot.refusees.length === 1 && lot.refusees[0].motifs.some(m => /miniature/.test(m)));
t('12 identifiants par catégorie : ILL-FRU-0001, ILL-ANI-0001', lot.ajoutees.join() === 'ILL-FRU-0001,ILL-ANI-0001');
t('13 doublon (même sha256) refusé', B.verifierImport(meta({ nom: 'Autre' }), lot.bibliotheque).some(m => /doublon/.test(m)));
const lot2 = B.importerLot(lot.bibliotheque, [meta({ sha256: sha('d'), largeur_px: 4000, hauteur_px: 4000 })], 'fondatrice', '2026-12-17');
const ana = lot2.bibliotheque.find(i => i.id === 'ILL-FRU-0001');
t('14 même nom = nouvelle version (v2), v1 conservée, rien écrasé', lot2.versions[0] === 'ILL-FRU-0001' && ana.versions.length === 2 && ana.versions[0].sha256 === sha('a'));
t('15 validation : refusée sans droits commerciaux établis', B.valider(ana, 2, { id: 'f', fondatrice: true }, 'x').ok === false);
t('16 validation : refusée pour une assistante', B.valider(ana, 2, { id: 'a', fondatrice: false }, 'x').ok === false);
const ana2 = { ...ana, versions: ana.versions.map(v => ({ ...v, droits: 'licence_commerciale_explicite' })) };
const val = B.valider(ana2, 2, { id: 'f', fondatrice: true }, '2026-12-17');
t('17 validation fondatrice : version active = 2, historique tracé', val.ok && val.illustration.version_active === 2 && /validée/.test(val.illustration.historique.at(-1).action));
const usages = [
  { support_type: 'fiche', support_id: 'GSCP-001', etat_support: 'brouillon', illustration_id: 'ILL-FRU-0001', version: null, cadre_mm: { l: 40, h: 40 } },
  { support_type: 'livre', support_id: 'LIVRE-ABC', etat_support: 'publie', illustration_id: 'ILL-FRU-0001', version: 1, cadre_mm: { l: 60, h: 60 } },
  { support_type: 'fiche', support_id: 'GSCP-099', etat_support: 'brouillon', illustration_id: 'ILL-FRU-0001', version: null, cadre_mm: { l: 21, h: 21 } }];
const plan = B.planRemplacement(val.illustration, usages);
t('18 plan : brouillon remplacé, publié inchangé (à republier), cadre trop petit refusé', plan.map(l => l.action).join() === 'remplacer,a_republier_manuellement,refus_qualite');
const ap = B.appliquerPlan(usages, 'ILL-FRU-0001', plan);
t('19 application : seul le brouillon conforme change ; le publié reste en v1', ap.usages[0].version === 2 && ap.usages[1].version === 1 && ap.usages[2].version === null && ap.journal.length === 1);
t('20 annulation exacte (réversible)', JSON.stringify(B.annulerPlan(ap.usages, 'ILL-FRU-0001', ap.journal)) === JSON.stringify(usages));
t('21 plan refusé tant que l\'illustration n\'est pas validée', B.planRemplacement(ana, usages).every(l => l.action === 'refus_qualite'));
t('22 recherche par mot-clé, catégorie et statut', B.chercher(R.ILLUSTRATIONS_INITIALES, 'lettre z').length === 1 && B.chercher(R.ILLUSTRATIONS_INITIALES, '', 'fruits').length === 7 && B.chercher(R.ILLUSTRATIONS_INITIALES, '', '', 'pilote').length === 6);
t('23 usages initiaux : 26 fiches brouillons au cadre de 21 mm (à agrandir)', R.USAGES_INITIAUX.length === 26 && R.USAGES_INITIAUX.every(u => u.etat_support === 'brouillon' && u.cadre_mm.l === 21));
// ── GO du 16/12 : droits ChatGPT, métadonnées d'origine, cadres GS-CP 35–45 mm
const H = 'e'.repeat(64);
const gen = { nom: 'Iguane', categorie: 'animaux', fichier: 'iguane.png', sha256: H, largeur_px: 2048, hauteur_px: 2048, source: 'ChatGPT', droits: 'outil_generatif_usage_commercial_sous_reserve' };
t('24 image ChatGPT sans outil, date, consigne ni conditions : refusée (4 motifs)', B.verifierImport(gen, []).filter(m => /image générée/.test(m)).length === 4);
const genOk = { ...gen, outil: 'ChatGPT (OpenAI)', cree_le_origine: '2026-12-16', consigne: 'Iguane vert réaliste', licence_url: B.CONDITIONS_OPENAI, restrictions: 'Non exclusive' };
const lotG = B.importerLot([], [genOk], 'fondatrice', '2026-12-16');
t('25 image ChatGPT complète : importée avec ses métadonnées', lotG.ajoutees.length === 1 && lotG.bibliotheque[0].versions[0].consigne === 'Iguane vert réaliste' && lotG.bibliotheque[0].versions[0].outil === 'ChatGPT (OpenAI)');
t('26 image ChatGPT : validable par la fondatrice (usage commercial sous réserve)', B.valider(lotG.bibliotheque[0], 1, { id: 'f', fondatrice: true }, 'x').ok === true);
t('27 libellé : jamais « libre de droits », toujours « sous réserve » et « non exclusive »', /sous réserve/.test(B.LIBELLE_DROITS.outil_generatif_usage_commercial_sous_reserve) && /non exclusive/.test(B.LIBELLE_DROITS.outil_generatif_usage_commercial_sous_reserve) && !Object.values(B.LIBELLE_DROITS).some(l => /libre de droits/i.test(l)));
t('28 « conditions à vérifier » reste non validable', B.valider(B.importerLot([], [{ ...gen, sha256: 'f'.repeat(64), droits: 'outil_generatif_conditions_a_verifier' }], 'f', 'x').bibliotheque[0], 1, { id: 'f', fondatrice: true }, 'x').ok === false);
t('29 public par défaut : jeunesse', lotG.bibliotheque[0].public_cible === 'jeunesse');
const c1 = B.cadreGSCP({ images: 1 }), c4 = B.cadreGSCP({ images: 4 }), c8 = B.cadreGSCP({ images: 8, colonnes: 4, reponse_mm: 20 });
t('30 GS-CP : une image seule → 45 mm (plafond)', c1.cote_mm === 45 && c1.tient);
t('31 GS-CP : 4 images en ligne → entre 35 et 45 mm', c4.cote_mm >= 35 && c4.cote_mm <= 45 && c4.tient);
t('32 GS-CP : 8 images avec réponses → au moins 35 mm, 2 rangées', c8.cote_mm >= 35 && c8.rangees === 2);
t('33 GS-CP : 300 dpi effectifs → au moins 414 px pour 35 mm, 532 px pour 45 mm', B.pxNecessaires(35) === 414 && c1.px_min === 532);
t('34 GS-CP : trop d\'images pour la page → signalé (jamais réduit sous 35 mm)', (() => { const c = B.cadreGSCP({ images: 24, colonnes: 4, reponse_mm: 20 }); return c.cote_mm === 35 && c.tient === false; })());
console.log(`t_illustrations : ${ok}/${n}`); if (ok !== n) process.exit(1);
