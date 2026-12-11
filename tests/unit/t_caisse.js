// Bellaïa Caisse — règles pures. Usage : node tests/unit/t_caisse.js
const path = require('path'); const { charger } = require('./charger_ts');
const C = charger(path.join(__dirname, '../../src/modules/caisse/regles.ts'));
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; else console.log('ÉCHEC', nom); };
const bokit = { id: 'p1', nom: 'Bokit poulet', prix_centimes: 750, tva: 10, pole: 'FOOD' };
const jus = { id: 'p2', nom: 'Jus de prune de Cythère', prix_centimes: 350, tva: 5.5, pole: 'FOOD' };
const sansTva = { id: 'p3', nom: 'Carte cadeau', prix_centimes: 2000, tva: null, pole: 'FOOD' };
const d = new Date('2026-12-11T15:00:00Z');

// Saisie et affichage
t('saisie « 12,5 » = 1250', C.centimesDe('12,5') === 1250 && C.centimesDe('20 €') === 2000 && C.centimesDe('abc') === null && C.centimesDe('1,234') === null);
t('affichage « 7,50 € »', C.euros(750) === '7,50 €' && C.euros(-350) === '−3,50 €');

// Panier
let p = C.ajouter([], bokit); p = C.ajouter(p, bokit); p = C.ajouter(p, jus);
t('ajout et quantité', p.length === 2 && p[0].quantite === 2);
p = C.retirer(p, 'p2'); t('retrait : ligne supprimée à 0', p.length === 1);
p = C.ajouter(p, jus);
let T = C.totaux(p);
t('total TTC = 2 × 7,50 + 3,50', T.total_centimes === 1850 && T.articles === 3);
t('TVA par taux (5,5 % et 10 %)', T.tva.length === 2 && T.tva[0].taux === 5.5 && T.tva[1].taux === 10 && T.tva[1].base_ht_centimes === 1364 && T.tva[1].tva_centimes === 136);
const T2 = C.totaux([{ article: sansTva, quantite: 1 }]);
t('TVA absente : jamais inventée', T2.tva.length === 0 && T2.tva_non_renseignee_centimes === 2000);
const T3 = C.totaux([{ article: bokit, quantite: 2, remise_centimes: 200 }]);
t('remise par ligne', T3.total_centimes === 1300 && T3.remises_centimes === 200);
t('remise plafonnée au montant de la ligne', C.totaux([{ article: bokit, quantite: 1, remise_centimes: 5000 }]).total_centimes === 0);

// Espèces et rendu
let r = C.regler(1850, [{ mode: 'especes', montant_centimes: 1850, donne_centimes: 2000 }]);
t('espèces : rendu 1,50 €', r.valide && r.rendu_centimes === 150);
t('rendu en pièces : 1 € + 50 c', JSON.stringify(C.repartirRendu(150)) === JSON.stringify([{ valeur: 100, nombre: 1 }, { valeur: 50, nombre: 1 }]));
t('rendu 37,85 € : 20 + 10 + 5 + 2 + 0,50 + 0,20 + 0,10 + 0,05', C.repartirRendu(3785).map(x => x.valeur).join(',') === '2000,1000,500,200,50,20,10,5');
r = C.regler(1850, [{ mode: 'especes', montant_centimes: 1000, donne_centimes: 1000 }]);
t('espèces insuffisantes : reste à payer', !r.valide && r.reste_centimes === 850);
r = C.regler(1850, [{ mode: 'carte', montant_centimes: 1000 }, { mode: 'especes', montant_centimes: 850, donne_centimes: 1000 }]);
t('paiement mixte carte + espèces, rendu 1,50 €', r.valide && r.rendu_centimes === 150);
r = C.regler(1850, [{ mode: 'carte', montant_centimes: 2000 }]);
t('carte supérieure au total : refusée', !r.valide && /ne peut pas dépasser/.test(r.erreur));
t('montant négatif : refusé', !C.regler(1850, [{ mode: 'especes', montant_centimes: -5 }]).valide);

// Vente, numérotation, ticket
t('numéro chronologique', C.numeroVente(d, 7) === 'C-20261211-0007');
const v = C.creerVente(p, [{ mode: 'especes', montant_centimes: 1850, donne_centimes: 2000 }], 'FOOD', 'v1', C.numeroVente(d, 1), d);
t('vente créée', v.id === 'v1' && v.total_centimes === 1850 && v.rendu_centimes === 150 && v.lignes.length === 2);
t('panier vide : refus', C.creerVente([], [], 'FOOD', 'x', 'x', d).erreur === 'Panier vide');
t('vente non réglée : refus', /Reste à payer/.test(C.creerVente(p, [{ mode: 'especes', montant_centimes: 100 }], 'FOOD', 'x', 'x', d).erreur));
const tk = C.ticketTexte(v, "Bella'Food", "appliquee");
t('ticket : total, TVA, rendu, mention « non certifié »', /TOTAL TTC  18,50 €/.test(tk) && /dont TVA 10 %/.test(tk) && /Rendu : 1,50 €/.test(tk) && /non certifié/.test(tk) && /Ne vaut pas facture/.test(tk));

// Annulation (jamais de suppression)
const a = C.annuler(v, 'v2', C.numeroVente(d, 2), d, new Set());
t('annulation = vente inverse liée', a.total_centimes === -1850 && a.annule_vente_id === 'v1' && a.lignes[0].quantite === -2);
t('annulation : remboursement espèces NET (18,50 €)', a.paiements.length === 1 && a.paiements[0].mode === 'especes' && a.paiements[0].montant_centimes === -1850);
t('double annulation refusée', /déjà annulée/.test(C.annuler(v, 'v3', 'x', d, new Set(['v1'])).erreur));
t("une annulation ne s'annule pas", /ne s'annule pas/.test(C.annuler(a, 'v4', 'x', d, new Set()).erreur));
const tkDef = C.ticketTexte(v, "Bella'Food");
t('ticket par défaut : régime de TVA « à confirmer », aucun montant de TVA imprimé', /Régime de TVA à confirmer/.test(tkDef) && !/dont TVA/.test(tkDef) && /TOTAL  18,50 €/.test(tkDef));
const tk294 = C.ticketTexte(v, "Bella'Food", "non_applicable_294");
t('ticket « TVA non applicable — art. 294 » si confirmé', /TVA non applicable — art\. 294 du CGI/.test(tk294) && !/dont TVA/.test(tk294) && /non certifié/.test(tk294));
t('ticket d\'annulation marqué', /^.*\nANNULATION — Ticket/.test(C.ticketTexte(a, "Bella'Food")));

// Clôture
const v2 = C.creerVente([{ article: bokit, quantite: 1 }], [{ mode: 'carte', montant_centimes: 750 }], 'FOOD', 'v5', 'x', d);
let z = C.cloturer(10000, [v, v2], 11850);
t('clôture : espèces attendues = fond 100 € + 18,50 € net', z.especes_attendues_centimes === 11850 && z.ecart_centimes === 0 && z.statut === 'juste');
t('clôture : chiffre d\'affaires et modes', z.chiffre_affaires_centimes === 2600 && z.par_mode.find(m => m.mode === 'carte').montant_centimes === 750);
z = C.cloturer(10000, [v, v2], 11800);
t('clôture : manquant de 0,50 €', z.ecart_centimes === -50 && z.statut === 'manquant');
z = C.cloturer(10000, [v, v2, a], 10000);
t('clôture avec annulation : espèces revenues au fond', z.especes_attendues_centimes === 10000 && z.ventes === 2 && z.annulations === 1 && z.chiffre_affaires_centimes === 750);

console.log(`RÉSULTAT : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
