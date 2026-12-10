// Bellaïa POS — moteur de caisse (règles pures). Usage : node tests/unit/t_pos_caisse.js
const path = require('path'); const { charger } = require('./charger_ts');
const P = charger(path.join(__dirname, '../../src/lib/pos/caisse.ts'));
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; else console.log('ÉCHEC', nom); };
const lance = f => { try { f(); return null; } catch (e) { return e.message; } };
const lanceA = async f => { try { await f(); return null; } catch (e) { return e.message; } };
(async () => {
  // Ventes et remises
  const v = P.totalVente([{ libelle: 'Gâteau', quantite: 2, prixUnitaire: 1250 }, { libelle: 'Jus', quantite: 1, prixUnitaire: 350, remise: 50 }], 100);
  t('total : 2×12,50 + (3,50 − 0,50) − 1,00 = 27,00 €', v.total === 2700 && v.brut === 2850 && v.remises === 150);
  t('remise globale plafonnée au total (jamais négatif)', P.totalVente([{ libelle: 'x', quantite: 1, prixUnitaire: 500 }], 9999).total === 0);
  t('vente vide refusée', /vide/.test(lance(() => P.totalVente([]))));
  t('montant non entier (centimes) refusé', /centimes/.test(lance(() => P.totalVente([{ libelle: 'x', quantite: 1, prixUnitaire: 12.5 }]))));
  t('quantité nulle refusée', /quantité/.test(lance(() => P.totalVente([{ libelle: 'x', quantite: 0, prixUnitaire: 100 }]))));
  // Règlements
  let r = P.regler(2750, [{ moyen: 'especes', montant: 2750, recu: 5000 }]);
  t('espèces : monnaie à rendre 22,50 €, vente soldée', r.rendu === 2250 && r.statut === 'soldee');
  r = P.regler(2750, [{ moyen: 'especes', montant: 1000, recu: 1000 }, { moyen: 'carte', montant: 1750 }]);
  t('paiement mixte espèces + carte : soldée, rien à rendre', r.statut === 'soldee' && r.rendu === 0);
  r = P.regler(2750, [{ moyen: 'virement', montant: 1000 }]);
  t('acompte : partielle, reste 17,50 €', r.statut === 'partielle' && r.reste === 1750);
  t('trop-perçu par carte refusé', P.regler(1000, [{ moyen: 'carte', montant: 1200 }]).statut === 'refuse');
  t('espèces reçues insuffisantes refusées', P.regler(1000, [{ moyen: 'especes', montant: 1000, recu: 500 }]).statut === 'refuse');
  t('plafond légal espèces 1 000 € appliqué', P.regler(150000, [{ moyen: 'especes', montant: 150000, recu: 150000 }]).erreurs.some(e => /plafond/.test(e)));
  t('moyens sans prestataire = espèces, virement, chèque, bon, avoir (carte jamais annoncée active)', !P.MOYENS_SANS_PRESTATAIRE.includes('carte') && P.MOYENS_SANS_PRESTATAIRE.includes('especes'));
  // Comptage
  t('comptage : 2×50 € + 3×2 € + 4×0,10 € = 106,40 €', P.compter({ 5000: 2, 200: 3, 10: 4 }) === 10640);
  t('coupure inconnue refusée', /inconnue/.test(lance(() => P.compter({ 300: 1 }))));
  // Journal inaltérable
  const base = { le: '2026-12-10T10:00:00Z', caisse: 'BF-1', operateur: 'fondatrice', ca: 0, especes: 0 };
  t('vente impossible caisse fermée', /fermée/.test(await lanceA(() => P.ajouter([], { ...base, type: 'vente', ca: 1000, especes: 1000 }))));
  let j = await P.ajouter([], { ...base, type: 'ouverture', especes: 10000, motif: 'fond de caisse' });
  j = await P.ajouter(j, { ...base, type: 'vente', ca: 2750, especes: 2750, categorie: 'marchandise', reference: 'T-1' });
  j = await P.ajouter(j, { ...base, type: 'vente', ca: 4000, especes: 0, categorie: 'prestation', reference: 'T-2' });
  t('double ouverture refusée', /déjà ouverte/.test(await lanceA(() => P.ajouter(j, { ...base, type: 'ouverture', especes: 0 }))));
  t('remise en banque comptée comme CA refusée', /chiffre d'affaires/.test(await lanceA(() => P.ajouter(j, { ...base, type: 'remise_banque', especes: -5000, ca: -5000, motif: 'dépôt' }))));
  t('sortie d\'espèces sans motif refusée', /motif/.test(await lanceA(() => P.ajouter(j, { ...base, type: 'depense', especes: -500 }))));
  j = await P.ajouter(j, { ...base, type: 'remise_banque', especes: -5000, motif: 'Dépôt bordereau n° 12' });
  t('contre-opération sans motif refusée', /motif/.test(await lanceA(() => P.ajouter(j, { ...base, type: 'contre_vente', ca: -2750, especes: -2750, annule: 2 }))));
  t('contre-opération d\'un autre montant refusée', /montant différent/.test(await lanceA(() => P.ajouter(j, { ...base, type: 'contre_vente', ca: -100, especes: -100, annule: 2, motif: 'erreur' }))));
  j = await P.ajouter(j, { ...base, type: 'contre_vente', ca: -2750, especes: -2750, annule: 2, motif: 'Erreur d\'article, client remboursé' });
  t('double annulation refusée', /déjà annulée/.test(await lanceA(() => P.ajouter(j, { ...base, type: 'contre_vente', ca: -2750, especes: -2750, annule: 2, motif: 'x' }))));
  const s = P.situation(j);
  t('CA = 40,00 € (vente annulée neutralisée, dépôt bancaire exclu)', s.ca === 4000 && s.caParCategorie.prestation === 4000 && s.caParCategorie.marchandise === 0);
  t('tiroir théorique : 100 + 27,50 − 50 − 27,50 = 50,00 €', s.especesTheoriques === 5000 && s.remisesBanque === 5000);
  t('journal intègre', (await P.verifierJournal(j)).ok);
  const modifie = j.map(o => o.numero === 2 ? { ...o, ca: 1 } : o);
  t('modification silencieuse détectée (opération n° 2)', (await P.verifierJournal(modifie)).rupture === 2);
  const supprime = j.filter(o => o.numero !== 3);
  t('suppression détectée', !(await P.verifierJournal(supprime)).ok);
  t('clôture avec écart sans justification refusée', !!P.preparerCloture(j, 4800).refusee);
  t('clôture exacte acceptée', P.preparerCloture(j, 5000).refusee === null && P.preparerCloture(j, 5000).ecart === 0);
  t('écart justifié accepté et conservé', P.preparerCloture(j, 4800, 'Pièce de 2 € introuvable').ecart === -200);
  j = await P.ajouter(j, { ...base, type: 'cloture', especes: 0, motif: 'Clôture journalière' });
  t('après clôture : vente refusée, réouverture possible', /fermée/.test(await lanceA(() => P.ajouter(j, { ...base, type: 'vente', ca: 100, especes: 100 }))) && (await P.ajouter(j, { ...base, type: 'ouverture', especes: 5000 })).length === j.length + 1);
  console.log(`RÉSULTAT : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
})();
