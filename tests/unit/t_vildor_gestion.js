// Vil'Dor : coûts complets, marges, traçabilité, encaissements (données FICTIVES). Usage : node tests/unit/t_vildor_gestion.js
const path = require('path'); const { charger } = require('./charger_ts');
const G = charger(path.join(__dirname, '../../src/modules/vildor/gestion.ts'));
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; else console.log('ÉCHEC', nom); };
const ING = [
  { id: 'farine', nom: 'Farine T55', unite: 'g', prix_centimes: 120, prix_pour_quantite: 1000, prix_source: 'facture' },
  { id: 'beurre', nom: 'Beurre doux', unite: 'g', prix_centimes: 900, prix_pour_quantite: 1000, prix_source: 'facture', allergenes: ['lait'] },
  { id: 'vanille', nom: 'Gousse de vanille', unite: 'piece', prix_centimes: null, prix_pour_quantite: null, prix_source: null },
];
const P = { taux_horaire_centimes: 1800 };
const R = { id: 'r1', nom: 'Sablés', produit: 'Sablés', rendement: 20, lignes: [{ ingredient_id: 'farine', quantite: 500 }, { ingredient_id: 'beurre', quantite: 250 }],
  temps_minutes: 60, emballage_centimes_par_unite: 10, energie_centimes_par_fournee: 50, prix_vente_centimes: 80, prix_vente_valide: true };
let c = G.coutComplet(R, ING, P);
// ingrédients 60 + 225 = 285 ; emballage 200 ; main-d'œuvre 1800 ; énergie 50 → 2335 ; /20 = 117 (arrondi)
t('coût complet : ingrédients + emballage + main-d\'œuvre + énergie', c.ingredients_centimes === 285 && c.emballage_centimes === 200 && c.main_oeuvre_centimes === 1800 && c.energie_centimes === 50 && c.total_fournee_centimes === 2335 && c.par_unite_centimes === 117 && c.manquants.length === 0);
c = G.coutComplet({ ...R, lignes: [...R.lignes, { ingredient_id: 'vanille', quantite: 1 }] }, ING, P);
t('prix d\'ingrédient non sourcé : total inconnu, manque listé', c.total_fournee_centimes === null && c.par_unite_centimes === null && c.manquants.includes('prix de Gousse de vanille'));
c = G.coutComplet({ ...R, temps_minutes: null }, ING, P);
t('temps de travail inconnu : total inconnu (jamais 0)', c.total_fournee_centimes === null && c.manquants.includes('temps de travail'));
c = G.coutComplet(R, ING, { taux_horaire_centimes: null });
t('taux horaire non saisi : total inconnu', c.total_fournee_centimes === null && c.manquants.includes('taux horaire'));
c = G.coutComplet({ ...R, temps_minutes: 0, emballage_centimes_par_unite: 0, energie_centimes_par_fournee: 0 }, ING, { taux_horaire_centimes: null });
t('zéro saisi explicitement : vrai 0, total connu', c.total_fournee_centimes === 285 && c.manquants.length === 0);
t('emballage ou énergie non saisis : listés', G.coutComplet({ ...R, emballage_centimes_par_unite: null, energie_centimes_par_fournee: undefined }, ING, P).manquants.join() === 'emballage,énergie');
let m = G.margeProduit(R, ING, P);
t('marge produit : 80 − 117 = −37 (perte visible), taux −46,2 %, prix validé', m.marge_centimes === -37 && m.taux === -46.2 && m.prix_statut === 'valide');
m = G.margeProduit({ ...R, prix_vente_centimes: 200, prix_vente_valide: false }, ING, P);
t('prix non validé : « proposition », marge calculée', m.prix_statut === 'proposition' && m.marge_centimes === 83);
t('sans prix de vente : marge inconnue', G.margeProduit({ ...R, prix_vente_centimes: null }, ING, P).marge_centimes === null);
m = G.margeProduit({ ...R, nom: 'Baba', produit: 'Baba au rhum' }, ING, P);
t('produit exclu (alcool) : refusé, aucune marge', m.refuse && m.marge_centimes === null);
const mc = G.margeCommande([{ produit: 'Sablés', quantite: 40, prix_unitaire_centimes: 150, recette_id: 'r1' }], [R], ING, P);
t('marge commande : CA 6000, coût 4680, marge 1320 (22 %)', mc.ca_centimes === 6000 && mc.cout_centimes === 4680 && mc.marge_centimes === 1320 && mc.taux === 22);
const mc2 = G.margeCommande([{ produit: 'Sablés', quantite: 1, prix_unitaire_centimes: 150, recette_id: 'r1' }, { produit: 'Gâteau inconnu', quantite: 1, prix_unitaire_centimes: null }], [R], ING, P);
t('commande avec ligne sans prix ni recette : CA et coût inconnus, manques listés', mc2.ca_centimes === null && mc2.cout_centimes === null && mc2.manquants.length === 2);
// Encaissements
const CMD = [{ id: 'c1', reference: 'VD-1', total_centimes: 10000, client_nom: 'Cliente fictive' }, { id: 'c2', reference: 'VD-2', total_centimes: 5000 }];
const OPS = [
  { id: 'o1', commande_id: 'c1', type: 'acompte', montant_centimes: 3000, statut: 'paye', verifie_serveur: true },
  { id: 'o1', commande_id: 'c1', type: 'acompte', montant_centimes: 3000, statut: 'paye', verifie_serveur: true }, // doublon (notification rejouée)
  { id: 'o2', commande_id: 'c1', type: 'solde', montant_centimes: 7000, statut: 'paye', verifie_serveur: false },   // non vérifiée
  { id: 'o3', commande_id: 'c2', type: 'total', montant_centimes: 5000, statut: 'paye', verifie_serveur: true, montant_rembourse_centimes: 1000 },
];
const e = G.encaissementsEtMarges(CMD, OPS, new Map([['c1', 6000], ['c2', 2000]]));
t('encaissé : opération dédoublonnée, non vérifiée exclue (3000)', e.lignes[0].encaisse_centimes === 3000 && e.lignes[0].reste_centimes === 7000 && e.lignes[0].statut === 'acompte_recu');
t('remboursement partiel déduit (5000 − 1000 = 4000)', e.lignes[1].encaisse_centimes === 4000 && e.lignes[1].statut === 'partiellement_rembourse');
t('totaux sans double comptage : commandé 15000, encaissé 7000, marge sur encaissé −1000', e.total.commande_centimes === 15000 && e.total.encaisse_centimes === 7000 && e.total.marge_sur_encaisse_centimes === -1000);
t('coût inconnu d\'une commande : marge totale inconnue', G.encaissementsEtMarges(CMD, OPS, new Map([['c1', 6000]])).total.marge_sur_encaisse_centimes === null);
// Traçabilité
const J = '2026-11-30';
t('DLC dépassée / proche / ok ; DDM dépassée ; inconnue', G.etatDate({ dlc: '2026-11-29' }, J) === 'depassee' && G.etatDate({ dlc: '2026-12-02' }, J) === 'proche' && G.etatDate({ dlc: '2026-12-20' }, J) === 'ok' && G.etatDate({ ddm: '2026-11-01' }, J) === 'ddm_depassee' && G.etatDate({}, J) === 'inconnue');
const LOTS = [{ id: 'l1', ingredient_id: 'beurre', numero_lot: 'B-77', dlc: '2026-11-29', date_reception: '2026-11-20' }, { id: 'l2', ingredient_id: 'farine', numero_lot: 'F-12', ddm: '2027-05-01', date_reception: '2026-11-20' }, { id: 'l3', ingredient_id: 'beurre', numero_lot: 'B-78', dlc: '2026-12-01', date_reception: '2026-11-28' }];
const al = G.alertesLots(LOTS, J);
t('alertes de lots triées (dépassée avant proche), lot conforme absent', al.length === 2 && al[0].lot.id === 'l1' && al[1].etat === 'proche');
t('température conforme', G.controleTemperature({ enceinte: 'Frigo 1', valeur: 3, seuil_min: 0, seuil_max: 4 }).conforme);
t('hors seuil sans action corrective : refusé', G.controleTemperature({ enceinte: 'Frigo 1', valeur: 7, seuil_min: 0, seuil_max: 4 }).ok === false);
t('hors seuil avec action corrective : accepté, non conforme', (() => { const r = G.controleTemperature({ enceinte: 'Frigo 1', valeur: 7, seuil_min: 0, seuil_max: 4, action_corrective: 'Produits déplacés, technicien appelé' }); return r.ok && !r.conforme; })());
const PROD = [{ id: 'p1', numero: 'VD-20261128-01', produit: 'Sablés', fabrique_le: '2026-11-28' }, { id: 'p2', numero: 'VD-20261129-01', produit: 'Tarte', fabrique_le: '2026-11-29' }];
const LIENS = [{ lot_production_id: 'p1', lot_ingredient_id: 'l1' }, { lot_production_id: 'p2', lot_ingredient_id: 'l2' }];
const LIGNES = [{ id: 'x1', paiement_commande_id: 'c1', lot_production_id: 'p1', produit: 'Sablés', quantite: 40 }, { id: 'x2', paiement_commande_id: 'c2', lot_production_id: 'p2', produit: 'Tarte', quantite: 1 }];
const rp = G.rappelLot({ lot_ingredient_id: 'l1' }, LIENS, PROD, LIGNES, CMD);
t('rappel du lot de beurre B-77 : lot fabriqué p1, commande VD-1 et sa cliente seulement', rp.lots_production.map(x => x.id).join() === 'p1' && rp.commandes.length === 1 && rp.commandes[0].reference === 'VD-1' && rp.commandes[0].client === 'Cliente fictive');
t('rappel d\'un lot de production direct', G.rappelLot({ lot_production_id: 'p2' }, LIENS, PROD, LIGNES, CMD).commandes[0].reference === 'VD-2');
t('numéro de lot de production unique', G.numeroLotProduction('VD', '2026-11-28', ['VD-20261128-01']) === 'VD-20261128-02');
const ach = { id: 'a1', lignes: [{ ingredient_id: 'farine', quantite_base: 5000, lot: 'F-13', dlc: null }, { ingredient: 'Sucre', quantite: '2 kg' }, { ingredient_id: 'beurre', quantite_base: 0 }] };
let r = G.entreesReception(ach, []);
t('réception : entrée créée pour la ligne structurée, lignes incomplètes signalées', r.entrees.length === 1 && r.entrees[0].quantite === 5000 && r.entrees[0].lot === 'F-13' && r.ignorees.length === 2);
r = G.entreesReception(ach, [{ achat_id: 'a1', ingredient_id: 'farine', type: 'entree' }]);
t('réception rejouée : aucune entrée en double (idempotence)', r.entrees.length === 0);
console.log(`RÉSULTAT : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
