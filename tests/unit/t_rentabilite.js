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

{
// ── 29/12 : paramètres prévisionnels, répartition, marges cibles, simulations, alertes ──
const P = { ...M.PARAMETRES_VIDES, ...M.PARAMETRES_PREVISIONNELS_2026_12_29 };
t('paramètres prévisionnels 20/300/250/60', P.coutHoraire === 20 && P.chargesFixesMensuelles === 300 && P.volumeMensuelPortions === 250 && P.margeCiblePct === 60 && P.tvaVentePct === null && P.statut === 'previsionnel');
t('quote-part par portion 300/250 = 1,20', proche(M.quotePartCharges(P, null).valeur, 1.2));
const cp = M.chargesParPortion(P);
t('charges par portion à 100/250/500/1000', cp.map(x => x.valeur).join('|') === '3|1.2|0.6|0.3');
t('charges inconnues → null', M.quotePartCharges(M.PARAMETRES_VIDES, null).valeur === null);
const Pp = { ...P, repartition: { ...M.REPARTITION_DEFAUT, partPrestationsPct: 40, prestationsMensuelles: 4 } };
t('part prestations 40 % : 180 € sur les portions', M.chargesReparties(Pp).produits === 180 && M.chargesReparties(Pp).prestations === 120);
t('quote-part par prestation 120/4 = 30', M.quotePartPrestation(Pp) === 30);
t('quote-part portion après part prestations 180/250', proche(M.quotePartCharges(Pp, null).valeur, 0.72));
const Pt = { ...P, repartition: { ...M.REPARTITION_DEFAUT, cle: 'temps', heuresProductionMensuelles: 60 } };
t('répartition au temps : 300/60 h × 6 min = 0,50', proche(M.quotePartCharges(Pt, 6).valeur, 0.5));
t('répartition au temps sans temps → null + manque', M.quotePartCharges(Pt, null).valeur === null && M.quotePartCharges(Pt, null).manques.some(m => /temps/.test(m)));
t('marge 60 % = majoration 150 % = ×2,5', JSON.stringify(M.equivalencesMarge(60)) === JSON.stringify({ margePct: 60, majorationPct: 150, coefficient: 2.5 }));
const Pm = { ...P, margesCibles: { univers: { vildor: 70, bellafood: 55 }, categorie: { boisson: 75 }, produit: { 'p1': 50 } } };
t('cible produit prioritaire', M.margeCibleEffective(Pm, { produitId: 'p1', categorie: 'boisson', univers: ['vildor'] }).pct === 50);
t('cible catégorie', M.margeCibleEffective(Pm, { produitId: 'p2', categorie: 'boisson', univers: ['vildor'] }).source === 'categorie');
t('cible univers (la plus exigeante)', M.margeCibleEffective(Pm, { univers: ['bellafood', 'vildor'] }).pct === 70);
t('cible générale par défaut', M.margeCibleEffective(Pm, { categorie: 'crepe' }).pct === 60);
t('aucune cible', M.margeCibleEffective(M.PARAMETRES_VIDES, {}).source === 'aucune');
// Recette synthétique complète : 10 portions, 1 kg farine à 1,20 €/kg, 30 min, sans emballage
const mat = [{ id: 'f', nom: 'Farine', categorie: 'ingredient', unite: 'kg', prixRef: 1.2 }];
const rec = { id: 'r', nom: 'Test', ingredients: [{ nom: 'Farine', quantite: 1, unite: 'kg' }] };
const fic = { ...M.FICHE_VIDE, portions: 10, tempsActifMin: 30, sansEmballage: true, liens: { farine: { stockItemId: 'f' } } };
const c = M.coutRecette(rec, fic, mat, P);
t('coût variable = 0,12 + 0 + 1,00', proche(c.coutVariable, 1.12));
t('revient à 250 portions = 1,12 + 1,20', proche(c.coutRevient, 2.32));
const v = M.analyseVente(c, 5, P, M.margeCibleEffective(P, {}));
t('marge nette 2,68 (53,6 % du prix)', proche(v.margeNette, 2.68) && v.tauxMargeNette === 53.6);
t('majoration 115,5 % et coefficient 2,16', v.tauxMajoration === 115.5 && v.coefficient === 2.16);
t('prix conseillé 60 % = 5,80', v.prixConseille === 5.8);
const sim = M.simulerVolumes(c, 5, P, 60);
t('simulation 4 volumes', sim.length === 4 && sim.map(x => x.volume).join() === '100,250,500,1000');
t('simulation 100 portions : revient 4,12, conseillé 10,30', proche(sim[0].coutRevient, 4.12) && sim[0].prixConseille === 10.3 && proche(sim[0].resultatMensuel, 88));
t('simulation 1000 portions : revient 1,42, résultat 3580', proche(sim[3].coutRevient, 1.42) && proche(sim[3].resultatMensuel, 3580));
const cInc = M.coutRecette(rec, { ...fic, tempsActifMin: null }, mat, P);
t('simulation coût inconnu → à calculer', M.simulerVolumes(cInc, 5, P, 60).every(x => x.coutRevient === null && x.prixConseille === null && x.resultatMensuel === null));
t('alerte : coût inconnu', M.alerteTarif(null, 5, 60).statut === 'a_calculer');
t('alerte : ne couvre pas', M.alerteTarif(2.32, 2, 60).statut === 'ne_couvre_pas');
t('alerte : sous la marge cible + prix cible', (() => { const a = M.alerteTarif(2.32, 5, 60); return a.statut === 'sous_marge_cible' && a.prixCible === 5.8 && a.ecartPrix === 0.8; })());
t('alerte : ok', M.alerteTarif(2.32, 6, 60).statut === 'ok');
t('alerte : tarif absent', M.alerteTarif(2.32, null, 60).statut === 'prix_absent');
t('univers depuis étiquettes', M.universDeTags(['pole:vildor', 'x']).join() === 'vildor');
}


// ── Familles de marge, répartition « auto », alertes distinctes, parcours de saisie (30/12) ──
{
const F = (o) => (M.familleDe(o) || {}).cle || null;
t('famille : « Supplément frites » (accompagnement) = suppléments', F({ categorie: 'accompagnement', nom: 'Supplément frites nature' }) === 'supplements');
t('famille : sauce = suppléments', F({ categorie: 'sauce', nom: 'Sauce maison' }) === 'supplements');
t('famille : accompagnement ordinaire = plats', F({ categorie: 'accompagnement', nom: 'Haricots rouges' }) === 'plats');
t('famille : crêpe, street food, burger = crêpes et snacks', ['crepe', 'street_food', 'burger', 'entree'].every(c => F({ categorie: c, nom: 'x' }) === 'crepes_snacks'));
t('famille : milkshake (catégorie boisson) = boissons maison', F({ categorie: 'boisson', nom: 'Milkshake vanille' }) === 'boissons_maison');
t('famille : boisson revendue « sans alcool » = boissons revendues', F({ categorie: 'boisson', nom: 'Pétillant sans alcool' }) === 'boissons_revendues');
t('famille : étiquette cake design', F({ categorie: 'cake', nom: 'Gâteau', tags: ['cake design'] }) === 'cake_design' && F({ categorie: 'cake', nom: 'Gâteau' }) === 'gateaux_classiques');
t('famille : quiches entières = quiches et tartes salées ; mini quiche et tartelette = snacks', F({ categorie: 'entree', nom: 'Quiches' }) === 'quiches_tartes' && F({ categorie: 'entree', nom: 'Mini quiche' }) === 'crepes_snacks' && F({ categorie: 'entree', nom: 'Tartelette' }) === 'crepes_snacks' && F({ categorie: 'entree', nom: 'Mini pizza' }) === 'crepes_snacks');
t('famille : gâteau personnalisé (nom ou étiquette)', F({ categorie: 'cake', nom: 'Gâteau personnalisé anniversaire' }) === 'gateaux_perso' && F({ categorie: 'cake', nom: 'Layer', tags: ['personnalisé'] }) === 'gateaux_perso');
t('décisions du 30/12 : 13 cibles', Object.keys(M.CIBLES_FAMILLES_2026_12_30).length === 13 && M.CIBLES_FAMILLES_2026_12_30.quiches_tartes === 50 && M.CIBLES_FAMILLES_2026_12_30.boissons_revendues === 60 && M.CIBLES_FAMILLES_2026_12_30.gateaux_classiques === 60 && M.CIBLES_FAMILLES_2026_12_30.cake_design === 65 && M.CIBLES_FAMILLES_2026_12_30.boissons_maison === 65 && M.FAMILLES_MARGE.every(f => typeof M.CIBLES_FAMILLES_2026_12_30[f.cle] === 'number'));
t('famille : prestations menu / buffet / coffret', F({ prestation: 'menu' }) === 'menus' && F({ prestation: 'buffet' }) === 'buffets' && F({ prestation: 'coffret' }) === 'coffrets');
t('10 propositions de la fondatrice (29/12)', Object.keys(M.PROPOSITIONS_FAMILLES_2026_12_29).length === 10);
const PF = { ...M.PARAMETRES_VIDES, margeCiblePct: 60, margesCibles: { univers: { vildor: 70 }, categorie: { crepe: 50 }, produit: { px: 30 }, famille: M.PROPOSITIONS_FAMILLES_2026_12_29 } };
const cb = (o) => M.margeCibleEffective(PF, o);
t('cible famille : supplément 40 %', cb({ categorie: 'sauce', nom: 'Supplément sauce' }).pct === 40 && cb({ categorie: 'sauce', nom: 'Supplément sauce' }).source === 'famille');
t('cible : catégorie explicite > famille', cb({ categorie: 'crepe', nom: 'Crêpe' }).pct === 50);
t('cible : produit > tout', cb({ produitId: 'px', categorie: 'crepe' }).pct === 30);
t('cible : famille > univers', cb({ categorie: 'dessert', univers: ['vildor'] }).pct === 60);
t('cible : sans famille → univers puis générale', cb({ categorie: 'soda', nom: 'X', univers: ['vildor'] }).pct === 70 && cb({ categorie: 'soda', nom: 'X' }).pct === 60);
t('cible prestation buffet 60 %, menu 55 %', cb({ prestation: 'buffet' }).pct === 60 && cb({ prestation: 'menu' }).pct === 55);
// Répartition auto : au temps si heures ET temps connus, sinon par portion (rien d'inventé)
const PA = { ...M.PARAMETRES_VIDES, coutHoraire: 20, chargesFixesMensuelles: 300, volumeMensuelPortions: 250, margeCiblePct: 60, repartition: { ...M.REPARTITION_DEFAUT, cle: 'auto' } };
const qa = M.quotePartCharges(PA, 6);
t('auto sans heures : par portion 1,20 et explication', qa.valeur === 1.2 && qa.mode === 'portions' && /heures de production/.test(qa.info) && !qa.manques.some(m => /heures/.test(m)));
const PA2 = { ...PA, repartition: { ...PA.repartition, heuresProductionMensuelles: 60 } };
t('auto avec heures et temps : au temps 0,50', M.quotePartCharges(PA2, 6).valeur === 0.5 && M.quotePartCharges(PA2, 6).mode === 'temps');
t('auto avec heures mais temps inconnu : par portion (temps jamais supposé)', M.quotePartCharges(PA2, null).valeur === 1.2 && /temps de production/.test(M.quotePartCharges(PA2, null).info));
const matA = [{ id: 'f', nom: 'Farine', categorie: 'ingredient', unite: 'kg', prixRef: 1.2 }];
const recA = { id: 'r', nom: 'Test', ingredients: [{ nom: 'Farine', quantite: 1, unite: 'kg' }] };
const ficA = { ...M.FICHE_VIDE, portions: 10, tempsActifMin: 30, sansEmballage: true, liens: { farine: { stockItemId: 'f' } } };
const cA = M.coutRecette(recA, ficA, matA, PA2);
t('auto appliqué au temps (3 min/portion) : charges 0,25, revient 1,37', cA.modeRepartition === 'temps' && proche(cA.quotePart, 0.25) && proche(cA.coutRevient, 1.37));
t('simulation au temps : quote-part identique à tous les volumes', M.simulerVolumes(cA, 5, PA2, 60).every(x => proche(x.quotePart, 0.25)));
// Alertes distinctes et perte certaine
const recB = { id: 'r2', nom: 'B', ingredients: [{ nom: 'Farine', quantite: 1, unite: 'kg' }, { nom: 'Vanille', quantite: 1, unite: 'g' }] };
const cB = M.coutRecette(recB, { ...ficA, portions: 1 }, matA, PA);
t('coût incomplet : plancher des seuls coûts connus', cB.coutRevient === null && proche(cB.coutMinimalConnu, 1.2 + 10 + 1.2));
t('perte certaine : coûts connus > tarif → vente à perte (partielle)', (() => { const a = M.alerteTarif(null, 5, 60, cB.coutMinimalConnu); return a.statut === 'ne_couvre_pas' && a.partiel === true && /perte certaine/.test(a.motif); })());
t('coûts connus < tarif → données manquantes', M.alerteTarif(null, 50, 60, cB.coutMinimalConnu).statut === 'a_calculer' && /Données manquantes/.test(M.alerteTarif(null, 50, 60, cB.coutMinimalConnu).motif));
t('libellés : vente à perte / marge insuffisante', /Vente à perte/.test(M.alerteTarif(2.32, 2, 60).motif) && /Marge insuffisante/.test(M.alerteTarif(2.32, 5, 60).motif));
// Parcours de saisie
const ps = M.parcoursSaisie([{ recette: recA, fiche: ficA, cout: cA }, { recette: recB, fiche: null, cout: M.coutRecette(recB, M.FICHE_VIDE, matA, PA2) }], matA, PA2);
t('parcours : 5 étapes (heures incluses en auto)', ps.map(e => e.cle).join() === 'achats,rendements,temps,emballages,heures');
t('parcours : rendement, temps, emballage manquants pour B', ['rendements', 'temps', 'emballages'].every(k => ps.find(e => e.cle === k).aFaire.join() === 'B'));
t('parcours : vanille sans prix listée', ps[0].aFaire.includes('Vanille'));
t('parcours : heures renseignées', ps[4].faits === 1);
t('parcours sans répartition au temps : 4 étapes', M.parcoursSaisie([], matA, PA).length === 5 && M.parcoursSaisie([], matA, { ...PA, repartition: M.REPARTITION_DEFAUT }).length === 4);
}

console.log(`t_rentabilite : ${ok}/${ok + ko}`); if (ko) process.exit(1);
