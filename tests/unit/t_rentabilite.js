// Tests synthétiques du moteur de rentabilité Food (aucun prix réel, aucune donnée privée).
const M = require('./charger_ts').charger(require('path').join(__dirname, '../../src/modules/food/rentabilite.ts'));
let ok = 0, ko = 0; const t = (n, c) => { if (c) ok++; else { ko++; console.log('ÉCHEC', n); } };
const proche = (a, b, e = 0.001) => a != null && Math.abs(a - b) < e;

// Unités et conditionnements
t('g → kg', M.versUniteRef('g').facteur === 0.001 && M.versUniteRef('G').ref === 'kg');
t('cl → L', M.versUniteRef('cl').facteur === 0.01);
t('pièce → unité', M.versUniteRef('pièces').ref === 'unité');
t('cuillère = conversion à renseigner', M.versUniteRef('c. à soupe') === null);
t('cond. 1KG', JSON.stringify(M.lireConditionnement('FARINE T45 1KG')) === JSON.stringify({ qte: 1, unite: 'kg' }));
t('cond. 6X1L', M.lireConditionnement('LAIT DEMI ECR 6X1L').qte === 6);
t('cond. 250G', M.lireConditionnement('BEURRE DOUX 250G').qte === 0.25);
t('cond. X12', M.lireConditionnement('OEUFS PLEIN AIR X12').qte === 12);
t('cond. absent', M.lireConditionnement('PATE A TARTINER') === null);
t('prix de référence', M.prixReference(2, { qte: 0.25, unite: 'kg' }).prix === 8);
t('pas de prix sans conditionnement', M.prixReference(2, null) === null);
t('clé ingrédient sans accent ni pluriel', M.cleIngredient('Œufs') === M.cleIngredient('oeuf'));

// Lecture de ticket (texte synthétique)
const ticket = `SUPERMARCHE TEST\nFARINE T45 1KG 1,20 B\n2 x 0,90\nLAIT 1L 1,80\nBEURRE DOUX 250G 2,00\nTOTAL 5,00\nCB 5,00\nTVA 5,5% 0,26`;
const a = M.analyserTicket(ticket);
t('3 lignes lues', a.lignes.length === 3);
t('quantité multiligne', a.lignes[1].quantite === 2 && a.lignes[1].prixUnitaire === 0.9);
t('total lu', a.totalLu === 5);
t('écart nul', a.ecart === 0);
t('TVA/CB ignorées', !a.lignes.some(l => /TVA|CB/.test(l.libelle)));
const b = M.analyserTicket('3 x 1,50 OEUFS X6 4,50\nCREME 20CL 1,10\nTOTAL 6,00');
t('quantité en tête', b.lignes[0].quantite === 3 && b.lignes[0].libelle === 'OEUFS X6');
t('écart signalé', b.ecart === 0.4);
t('texte vide', M.analyserTicket('').lignes.length === 0);

// Coût de recette
const mat = [
  { id: 'm1', nom: 'Farine', categorie: 'ingredient', unite: 'kg', prixRef: 1 },
  { id: 'm2', nom: 'Lait', categorie: 'ingredient', unite: 'L', prixRef: 1 },
  { id: 'm3', nom: 'Oeufs', categorie: 'ingredient', unite: 'unité', prixRef: 0.25 },
  { id: 'm4', nom: 'Pâte à tartiner', categorie: 'ingredient', unite: 'kg', prixRef: null },
  { id: 'e1', nom: 'Sachet', categorie: 'emballage', unite: 'unité', prixRef: 0.05 },
];
const P = { ...M.PARAMETRES_VIDES, alias: { farine: { stockItemId: 'm1' }, lait: { stockItemId: 'm2' }, oeuf: { stockItemId: 'm3' } } };
const rec = { id: 'r1', nom: 'Crêpe test', ingredients: [{ nom: 'farine', quantite: 250, unite: 'g' }, { nom: 'lait', quantite: 50, unite: 'cl' }, { nom: 'œufs', quantite: 3, unite: '' }] };
const fiche = { ...M.FICHE_VIDE, portions: 10, emballages: [{ stockItemId: 'e1', qte: 1 }] };
let c = M.coutRecette(rec, fiche, mat, P);
t('œufs sans unité → conversion manquante (pas de supposition)', c.lignes[2].statut === 'conversion_manquante');
t('coût incomplet = null', c.coutMatiere === null && c.complet === false);
const rec2 = { ...rec, ingredients: [...rec.ingredients.slice(0, 2), { nom: 'œufs', quantite: 3, unite: 'pièce' }] };
c = M.coutRecette(rec2, fiche, mat, P);
t('matière fournée = 0,25 + 0,5 + 0,75', proche(c.coutMatiereFournee, 1.5));
t('matière par portion', proche(c.coutMatiere, 0.15));
t('emballage', proche(c.coutEmballage, 0.05));
t('MO absente sans coût horaire', c.coutMainOeuvre === null && c.manques.includes('coût horaire de production'));
t('revient absent tant que tout manque', c.coutRevient === null);
const P2 = { ...P, coutHoraire: 12, chargesFixesMensuelles: 300, volumeMensuelPortions: 600, margeCiblePct: 60, tvaVentePct: null };
const fiche2 = { ...fiche, tempsActifMin: 30, poidsFourneeG: 1000 };
c = M.coutRecette(rec2, fiche2, mat, P2);
t('MO = 30 min × 12 €/h ÷ 10', proche(c.coutMainOeuvre, 0.6));
t('quote-part = 300 ÷ 600', proche(c.quotePart, 0.5));
t('revient = 0,15 + 0,05 + 0,6 + 0,5', proche(c.coutRevient, 1.3));
t('coût au kg', proche(c.coutParKg, 1.5));
const cPerte = M.coutRecette(rec2, { ...fiche2, perteInvendusPct: 10 }, mat, P2);
t('perte invendus majore le revient', proche(cPerte.coutRevient, 1.3 / 0.9));
const pLien = { ...P2, alias: { ...P2.alias, farine: { stockItemId: 'm1', pertePct: 20 } } };
t('perte matière', proche(M.coutRecette(rec2, fiche2, mat, pLien).lignes[0].cout, 0.3125));
const pConv = { ...P2, alias: { ...P2.alias, oeuf: { stockItemId: 'm3', conversions: { '': 1 } } } };
t('conversion explicite', M.coutRecette(rec, fiche2, mat, pConv).lignes[2].statut === 'ok');
const recTart = { ...rec2, ingredients: [...rec2.ingredients, { nom: 'pâte à tartiner', quantite: 30, unite: 'g' }] };
const cT = M.coutRecette(recTart, fiche2, mat, { ...P2, alias: { ...P2.alias, 'pate a tartiner': { stockItemId: 'm4' } } });
t('prix manquant signalé', cT.lignes[3].statut === 'prix_manquant' && cT.coutRevient === null);
t('lien manquant signalé', M.coutRecette(recTart, fiche2, mat, P2).lignes[3].statut === 'lien_manquant');
t('quantité manquante', M.coutRecette({ ...rec, ingredients: [{ nom: 'farine', quantite: null }] }, fiche2, mat, P2).lignes[0].statut === 'quantite_manquante');
t('liens de fiche prioritaires', M.coutRecette(rec2, { ...fiche2, liens: { farine: { stockItemId: 'm2' } } }, mat, P2).lignes[0].statut === 'conversion_manquante');

// Sous-recette
t('emballage non déclaré → manque (pas de 0 supposé)', M.coutRecette(rec2, { ...fiche2, emballages: [] }, mat, P2).coutEmballage === null);
t('aucun emballage déclaré → 0', M.coutRecette(rec2, { ...fiche2, emballages: [], sansEmballage: true }, mat, P2).coutEmballage === 0);
const sous = { id: 's1', nom: 'Crème test', ingredients: [{ nom: 'lait', quantite: 1, unite: 'l' }] };
const parent = { id: 'p1', nom: 'Chou test', ingredients: [{ nom: 'crème test', quantite: 100, unite: 'g' }] };
const toutes = [{ recette: sous, fiche: { ...M.FICHE_VIDE, portions: 1, poidsFourneeG: 1000, sansEmballage: true } }];
const cs = M.coutRecette(parent, { ...fiche2, emballages: [] }, mat, P2, toutes);
t('sous-recette au kg', cs.lignes[0].statut === 'ok' && proche(cs.lignes[0].cout, 0.1));
const toutesSansPoids = [{ recette: sous, fiche: { ...M.FICHE_VIDE, portions: 1 } }];
t('sous-recette sans poids → incomplète', M.coutRecette(parent, fiche2, mat, P2, toutesSansPoids).lignes[0].statut === 'sous_recette_incomplete');

// Vente
const v = M.analyseVente(c, 2, P2);
t('TVA non confirmée signalée', !v.tvaConfirmee && v.manques.some(x => /TVA/.test(x)));
t('marge brute = 2 − 0,2', proche(v.margeBrute, 1.8));
t('marge nette = 2 − 1,3', proche(v.margeNette, 0.7));
t('taux marge nette', v.tauxMargeNette === 35);
t('seuil = 300 ÷ (2 − 0,8)', v.seuilRentabilite === 250);
t('prix conseillé = 1,3 ÷ 0,4', proche(v.prixConseille, 3.25));
const vT = M.analyseVente(c, 2.2, { ...P2, tvaVentePct: 10 });
t('prix HT avec TVA confirmée', proche(vT.prixHT, 2) && proche(vT.prixConseilleTTC, 3.58, 0.006));
t('pas de prix de vente', M.analyseVente(c, null, P2).margeBrute === null);

// Lots et promotions
const l = M.analyseLot(4, 5.5, 1.5, 1.3, 0, 60);
t('remise calculée', proche(l.remiseEuros, 0.5) && l.remisePct === 8.3);
t('marge du lot', proche(l.margeLot, 0.3));
t('marge perdue vs unité', proche(l.margePerdue, 0.5));
t('alerte sous marge cible', l.alerte === 'sous_marge_cible');
t('jamais validé automatiquement', l.statut === 'impact_calcule_a_valider');
t('vente à perte détectée', M.analyseLot(4, 4, 1.5, 1.3).alerte === 'vente_a_perte');
t('lot sans coût → données manquantes', M.analyseLot(4, 5.5, 1.5, null).statut === 'donnees_manquantes');

// Consolidation et checklist
const cons = M.ingredientsConsolides([rec, { ...rec2, nom: 'Crêpe test 2' }, { id: 'x', nom: 'Autre', ingredients: [{ nom: 'Farine', quantite: null, unite: 'c. à soupe' }] }]);
t('ingrédients regroupés', cons.find(x => x.cle === 'farine').recettes.length === 3);
t('quantité manquante comptée', cons.find(x => x.cle === 'farine').sansQuantite === 1);
t('conversion à renseigner', cons.find(x => x.cle === 'farine').conversionARenseigner === true);
t('sous-recettes exclues', !M.ingredientsConsolides([sous, parent]).some(x => x.cle === M.cleIngredient('crème test')));
const ac = M.aCompleter({ ...rec, allergenes: [], conservation: null }, M.FICHE_VIDE, M.coutRecette(rec, null, mat, P));
t('checklist : poids, portions, allergènes, conservation', ['poids', 'portions', 'allergènes', 'conservation'].every(k => ac.some(x => x.includes(k))));
t('checklist : conversion œufs', ac.some(x => /œufs/.test(x)));

// Persistance et utilitaires
const n = M.ecrireNotes('Titre', { coutHoraire: 12 });
t('notes relues', M.lireNotes(n, M.PARAMETRES_VIDES).coutHoraire === 12 && M.lireNotes(n, M.PARAMETRES_VIDES).alias !== undefined);
t('notes illisibles → défaut', M.lireNotes('texte libre', M.PARAMETRES_VIDES).coutHoraire === null);
t('notes corrompues → défaut', M.lireNotes('x\n⟦données⟧{oups', M.FICHE_VIDE).portions === null);
t('matière sans prix → à saisir', M.matiereDepuisStock({ id: 'a', nom: 'X', prix_achat: 0, unite: 'kg' }).prixRef === null);
t('type de matière', M.matiereDepuisStock({ id: 'a', nom: 'X', sous_categorie: 'emballage' }).categorie === 'emballage');
t('lot lu', JSON.stringify(M.lireLot('Lot de 4 crêpes Nutella')) === JSON.stringify({ n: 4, base: 'crepes nutella' }));
t('pas un lot', M.lireLot('Crêpe Nutella') === null);
const h = M.historiquePrix([{ date: '2026-01-01', fournisseur_nom: 'A', lignes: [{ stockItemId: 'm1', prixUnitaire: 1, quantite: 1 }] }, { date: '2026-02-01', lignes: [{ stockItemId: 'm1', prixUnitaire: 2, quantite: 1 }, { stockItemId: 'm2', prixUnitaire: 9 }] }], 'm1');
t('historique trié', h.length === 2 && h[0].prixUnitaire === 2);

console.log(`t_rentabilite : ${ok}/${ok + ko}`); if (ko) process.exit(1);
