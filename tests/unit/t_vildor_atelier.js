// Atelier Vil'Dor : stocks, coûts, exclusions, besoins d'achat, clients, planning. Usage : node tests/unit/t_vildor_atelier.js
const path = require('path'); const { charger } = require('./charger_ts');
const R = charger(path.join(__dirname, '../../src/modules/vildor/regles.ts'));
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; else console.log('ÉCHEC', nom); };

// Unités
t('kg → g, l → ml, cl → ml', R.versBase(1.5, 'kg').quantite === 1500 && R.versBase(2, 'l').unite === 'ml' && R.versBase(25, 'cl').quantite === 250);
t('affichage : 1500 g → « 1,5 kg », null → « — »', R.afficherQuantite(1500, 'g') === '1,5 kg' && R.afficherQuantite(null, 'g') === '—');

// Exclusions
const refus = s => R.estRefuse(s);
t('porc refusé (lardons, jambon, saindoux)', ['Lardons fumés', 'Jambon blanc', 'Saindoux'].every(refus));
t('jambon de dinde accepté', !refus('Jambon de dinde'));
t('alcool refusé (rhum, kirsch, Grand Marnier, bière)', ['Rhum ambré', 'Kirsch', 'Grand Marnier', 'Bière blonde'].every(refus));
t('pas de faux positif : vinaigre de vin, vinaigre de cidre, gingembre, sirop sans alcool', !['Vinaigre de vin', 'Vinaigre de cidre', 'Gingembre frais', 'Sirop de grenadine sans alcool', 'Vin...aigrette'.replace('...', '')].some(refus));
t('canard et foie gras refusés', refus('Magret de canard') && refus('Foie gras mi-cuit') && R.controlerExclusions('Foie gras')[0].motif === 'foie gras');
t('cas douteux signalés « à vérifier » (non bloquant) : gélatine, arôme rhum, extrait de vanille',
  ['Gélatine en feuilles', 'Arôme rhum', 'Extrait de vanille'].every(s => { const e = R.controlerExclusions(s); return e.length === 1 && !e[0].bloquant; }));
t('gélatine bovine ou agar-agar : rien à signaler', R.controlerExclusions('Gélatine bovine').length === 0 && R.controlerExclusions('Agar-agar').length === 0);

// Mouvements
t('entrée : 0 + 1000 = 1000', R.appliquerMouvement(0, { type: 'entree', quantite: 1000 }).stock === 1000);
const sortie = R.appliquerMouvement(300, { type: 'sortie', quantite: 500 });
t('sortie > stock refusée, jamais de stock négatif silencieux', sortie.ok === false && sortie.code === 'STOCK_INSUFFISANT');
t('perte sans motif refusée', R.appliquerMouvement(300, { type: 'perte', quantite: 10 }).code === 'MOTIF_REQUIS');
const inv = R.appliquerMouvement(300, { type: 'inventaire', quantite: 280 });
t('inventaire : stock compté + écart (−20)', inv.ok && inv.stock === 280 && inv.ecart === -20);
t('quantité nulle ou négative refusée', R.appliquerMouvement(10, { type: 'entree', quantite: 0 }).code === 'QUANTITE_INVALIDE' && R.appliquerMouvement(10, { type: 'sortie', quantite: -1 }).code === 'QUANTITE_INVALIDE');
const journal = [
  { ingredient_id: 'farine', type: 'entree', quantite: 1000, le: '2026-11-01T08:00:00Z' },
  { ingredient_id: 'farine', type: 'sortie', quantite: 400, le: '2026-11-02T08:00:00Z' },
  { ingredient_id: 'farine', type: 'inventaire', quantite: 550, le: '2026-11-03T08:00:00Z' },
  { ingredient_id: 'farine', type: 'perte', quantite: 50, le: '2026-11-04T08:00:00Z', motif: 'humidité' },
  { ingredient_id: 'beurre', type: 'sortie', quantite: 100, le: '2026-11-01T09:00:00Z' },
];
const etats = R.stocksCourants(journal);
t('journal rejoué dans l\'ordre (inventaire puis perte) : farine 500 g', etats.get('farine').stock === 500 && etats.get('farine').dernier_inventaire === '2026-11-03T08:00:00Z');
t('écart négatif hérité : signalé, jamais masqué', etats.get('beurre').stock === -100 && etats.get('beurre').anomalies.length === 1);

// Ingrédients et coûts
const ING = [
  { id: 'farine', nom: 'Farine T55', unite: 'g', allergenes: ['gluten'], fournisseur_id: 'f1', prix_centimes: 150, prix_pour_quantite: 1000, prix_source: 'facture', seuil_alerte: 600 },
  { id: 'beurre', nom: 'Beurre doux', unite: 'g', allergenes: ['lait'], fournisseur_id: 'f1', prix_centimes: 900, prix_pour_quantite: 1000, prix_source: 'ticket' },
  { id: 'oeuf', nom: 'Œufs', unite: 'piece', allergenes: ['oeufs'], fournisseur_id: null, prix_centimes: null, prix_pour_quantite: null },
  { id: 'sucre', nom: 'Sucre', unite: 'g', allergenes: [], fournisseur_id: 'f2', prix_centimes: 200, prix_pour_quantite: 1000, prix_source: null },
];
t('prix sans source : coût inconnu (jamais inventé)', R.coutUnitaire(ING[3]) === null && R.coutUnitaire(ING[0]) === 0.15);
const sable = { id: 'r1', nom: 'Sablés', produit: 'Sablés coco', rendement: 20, delai_jours: 1, lignes: [{ ingredient_id: 'farine', quantite: 500 }, { ingredient_id: 'beurre', quantite: 250 }] };
const c1 = R.coutRecette(sable, ING);
t('coût recette connu : 75 + 225 = 300 c, 15 c l\'unité', c1.total_centimes === 300 && c1.par_unite_centimes === 15);
t('allergènes portés par les ingrédients', c1.allergenes.join() === 'gluten,lait');
const brioche = { id: 'r2', nom: 'Brioche', rendement: 1, delai_jours: 2, lignes: [{ ingredient_id: 'farine', quantite: 500 }, { ingredient_id: 'oeuf', quantite: 3 }, { ingredient_id: 'sucre', quantite: 60 }] };
const c2 = R.coutRecette(brioche, ING);
t('coût recette avec ingrédient sans prix : « — » (null) et manquants listés', c2.total_centimes === null && c2.par_unite_centimes === null && c2.manquants.join() === 'Œufs,Sucre');
t('recette au produit alcoolisé : exclusion signalée', R.coutRecette({ id: 'x', nom: 'Baba', produit: 'Baba au rhum', rendement: 6, lignes: [] }, ING).exclusions.some(e => e.motif === 'alcool' && e.bloquant));
t('alertes : farine sous le seuil (500 ≤ 600), beurre en anomalie, œufs jamais inventoriés',
  (() => { const a = R.alertesStock(ING.slice(0, 3), etats); return a.find(x => x.ingredient_id === 'farine').niveau === 'bas' && a.find(x => x.ingredient_id === 'beurre').niveau === 'anomalie' && a.find(x => x.ingredient_id === 'oeuf').niveau === 'inconnu'; })());

// Commandes, besoins, achats
const CMD = [
  { id: 'c1', reference: 'VD-1', statut: 'confirmee', date_retrait: '2026-12-05', lignes: [{ nom: 'Sablés coco', quantite: 40 }, { nom: 'Brioche', quantite: 2 }], client: { nom: 'Cliente A', telephone: '0600000001', allergies: 'fruits à coque' }, total_centimes: 4800 },
  { id: 'c2', reference: 'VD-2', statut: 'envoyee', date_retrait: '2026-12-05', lignes: [{ nom: 'Sablés coco', quantite: 100 }] },
  { id: 'c3', reference: 'VD-3', statut: 'confirmee', simulation: true, date_retrait: '2026-12-05', lignes: [{ nom: 'Brioche', quantite: 10 }] },
  { id: 'c4', reference: 'VD-4', statut: 'confirmee', date_retrait: '2026-12-06', lignes: [{ nom: 'Tarte inconnue', quantite: 1 }], client: { nom: 'cliente a', telephone: '06 00 00 00 01'.replace(/ /g, '') }, total_centimes: null },
];
const b = R.besoinsAchat(CMD, [sable, brioche], ING, etats);
const bf = b.lignes.find(x => x.ingredient_id === 'farine');
t('besoins : seules les commandes confirmées réelles (ni « envoyée » ni simulation)', bf.necessaire === 2000 /* 40/20×500 + 2×500 */);
t('besoins − stock : farine 2000 − 500 = 1500 à acheter', bf.en_stock === 500 && bf.a_acheter === 1500);
t('stock négatif compté 0, jamais un stock fictif : beurre 500 à acheter', b.lignes.find(x => x.ingredient_id === 'beurre').a_acheter === 500);
t('ingrédient jamais inventorié : stock inconnu signalé', b.lignes.find(x => x.ingredient_id === 'oeuf').stock_inconnu === true);
t('ligne sans recette : listée, jamais devinée', b.non_rapprochees.length === 1 && /Tarte inconnue/.test(b.non_rapprochees[0]));
const la = R.listeAchats(b.lignes, ING, [{ id: 'f1', nom: 'Grossiste fictif' }, { id: 'f2', nom: 'Épicerie fictive' }]);
const g1 = la.find(g => g.fournisseur_id === 'f1');
t('achats groupés par fournisseur : farine + beurre chez f1, estimation 225 + 450 = 675 c', g1.lignes.length === 2 && g1.total_estime_centimes === 675);
t('fournisseur sans prix sourcé : total « — » (null)', la.find(g => g.fournisseur_id === 'f2').total_estime_centimes === null);
t('ingrédient sans fournisseur : groupe « Fournisseur à choisir », en dernier', la[la.length - 1].fournisseur === 'Fournisseur à choisir');

// Clients
const fc = R.fichesClients(CMD);
t('fiche client : 2 commandes regroupées par téléphone (casse du nom ignorée)', fc.length === 1 && fc[0].commandes === 2);
t('total inconnu dès qu\'une commande n\'a pas de montant (jamais 0 inventé)', fc[0].total_centimes === null);
t('allergies déclarées et produits préférés', fc[0].allergies.join() === 'fruits à coque' && fc[0].produits[0][0] === 'Sablés coco' && fc[0].derniere === '2026-12-06');

// Planning
const pl = R.planningAtelier(CMD, [sable, brioche], '2026-12-04');
t('planning du 04/12 : sablés (délai 1 j) à faire, brioche (délai 2 j) en retard', pl.aujourdhui.length === 2 && pl.aujourdhui.find(p => p.produit === 'Brioche').en_retard === true && pl.aujourdhui.find(p => p.produit === 'Sablés coco').en_retard === false);
t('à venir : tarte du 06/12 (délai par défaut 1 j) ; sans recette signalée', pl.a_venir.length === 1 && pl.a_venir[0].a_faire_le === '2026-12-05' && pl.sans_recette.length === 1);
t('commande « envoyée » et simulation absentes du planning', ![...pl.aujourdhui, ...pl.a_venir].some(p => ['VD-2', 'VD-3'].includes(p.commande)));
t('retrait passé : plus dans la liste du jour', R.planningAtelier(CMD, [sable, brioche], '2026-12-07').aujourdhui.length === 0);
t('euros : null → « — »', R.euros(null) === '—' && /12,34/.test(R.euros(1234)));
console.log(`RÉSULTAT : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
