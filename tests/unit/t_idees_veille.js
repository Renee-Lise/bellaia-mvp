// Idées à développer et veille commerciale : séparation, contrôles, fiche technique depuis une idée. Données inventées.
const path = require("path");
const { charger } = require("./charger_ts");
const V = charger(path.join(__dirname, "../../src/modules/food/ideesVeille.ts"));
let ok = 0, ko = 0;
const t = (nom, cond) => { if (cond) ok++; else { ko++; console.log("ÉCHEC :", nom); } };
const leve = (f) => { try { f(); return false; } catch { return true; } };

const idees = JSON.stringify({ lot: "TI", idees: [
  { ref_idee: "I-1", titre: "Briochette — Test vanille", pole_suggere: "Vil’Dor Pâtisse", categorie: "Boulangerie > Briochettes", sources: [{ source: "S1", numero_source: 2 }], composants_cites_dans_intitule: ["Vanille"], ingredients: null, quantites: null, methode: null },
  { ref_idee: "I-2", titre: "Salade de fruits — Test mangue", pole_suggere: "Bella’Food", categorie: "Desserts > Salades de fruits" },
  { ref_idee: "I-3", titre: "Génoise roulable — Test", pole_suggere: "Vil’Dor Pâtisse", categorie: "Pâtisserie > Bases de biscuits roulés" },
  { ref_idee: "I-4", titre: "Briochette — Façon Nutella test", pole_suggere: "Vil’Dor Pâtisse", categorie: "Boulangerie > Briochettes" },
] });
const i = V.lireInspiration(idees);
t("idées lues", i.type === "idees" && i.idees.length === 4 && i.veille.length === 0);
t("familles", i.idees.map(x => x.famille).join() === "briochette,salade_fruits,genoise,briochette");
t("univers Vil'Dor", i.idees[0].poles.includes("vildor"));
t("source tracée", i.idees[0].sources[0] === "S1#2");
t("marque tierce → à vérifier", i.idees[3].eligibilite === "a_verifier" && i.idees[3].motifs.length === 1);
t("idée avec formule refusée", leve(() => V.lireInspiration(JSON.stringify({ lot: "X", idees: [{ ref_idee: "I-9", titre: "Test", ingredients: [{ nom: "Farine" }] }] }))));
t("lot de recettes refusé ici", leve(() => V.lireInspiration(JSON.stringify({ lot: "X", recettes: [] }))));
t("fichier inconnu refusé", leve(() => V.lireInspiration(JSON.stringify({ lot: "X" }))));

const veille = JSON.stringify({ lot: "TV", type: "veille_tarifaire", observations: [
  { ref_veille: "W-1", titre: "Cake test", categorie: "Cakes", pole_suggere: "Vil’Dor Pâtisse", prix_observe_eur: 12, conditionnement_source: "8 parts" },
  { ref_veille: "W-2", titre: "Foie gras test", prix_observe_eur: 30 },
  { ref_veille: "W-3", titre: "Sélection de charcuteries test", prix_observe_eur: null },
  { ref_veille: "W-4", titre: "Tartare de thon cru test", prix_observe_eur: null },
] });
const w = V.lireInspiration(veille);
t("veille lue", w.type === "veille" && w.veille.length === 4);
t("prix en euros conservé tel quel", w.veille[0].prixEur === 12 && w.veille[0].deviseIso === "EUR");
t("foie gras non éligible", w.veille[1].eligibilite === "non_eligible");
t("charcuterie non éligible", w.veille[2].eligibilite === "non_eligible");
t("poisson cru à vérifier", w.veille[3].eligibilite === "a_verifier");
const hist = V.lireInspiration(JSON.stringify({ lot: "TH", type: "veille_menu_historique_privee", date_menu: "2021-12-25", source: { titre: "Brunch test" },
  observations: [{ ref_veille: "H-1", categorie: "Garnitures", titre: "Riz test", prix_observe_eur: null }],
  observation_prix: [{ ref_veille: "H-T1", titre: "Forfait test", prix_source: 6590, unite_monetaire_source: "frs", devise_iso: null, prix_observe_eur: null }] }));
t("menu historique → menus événementiels + Events", hist.veille.every(v => v.famille === "menu_evenementiel" && v.historique && v.poles.includes("bellaevents")));
const f = hist.veille[1];
t("forfait : devise inconnue jamais convertie", f.forfait && f.prixEur === null && f.prixSource === 6590 && f.motifs.some(m => /aucune conversion/.test(m)));
t("lecture : non comparable", /non comparable/.test(V.comparerVeille(f, 1000).lecture) && V.comparerVeille(f, 1000).ecartPct === null);
t("comparaison lecture seule", V.comparerVeille(w.veille[0], 1500).ecartPct === 25);
t("historique jamais comparé", V.comparerVeille({ ...w.veille[0], historique: true }, 1500).ecartPct === null);

const a = V.fusionner([], i.idees), b = V.fusionner(a.liste, i.idees);
t("fusion idempotente", a.ajoutes === 4 && b.ajoutes === 0 && b.deja === 4 && b.liste.length === 4);

// Fiche technique depuis une idée
const base = { nom: "Briochette vanille", rendement: 10, etapes: ["Pétrir.", "Cuire."], allergenes: ["gluten", "oeufs", "lait"], allergenesVerifies: true, prixVenteCentimes: 250, poles: ["vildor", "bellaevents"],
  lignes: [{ nom: "Farine", quantite: 500, unite: "g", prix: { centimes: 120, pour: 1, unite: "kg" } }, { nom: "Œufs", quantite: 4, unite: "piece", prix: { centimes: 30, pour: 1, unite: "piece" } }] };
const e = V.evaluerFiche(base);
t("coût total exact", e.coutTotal === 180);              // 0,5 kg × 1,20 + 4 × 0,30
t("coût par portion", e.coutPortion === 18);
// Règle du 29/12 : coût partiel (emballage et production non renseignés) → marge « à calculer », jamais sur 0 €.
t("coût partiel : marge non calculée", e.partiel && e.margeCentimes === null && e.tauxPct === null && e.coefficient === null);
const eC = V.evaluerFiche({ ...base, emballageCentimesParPortion: 0, productionMinutes: 0, tauxHoraireCentimes: 2000 });
t("marge et taux", !eC.partiel && eC.margeCentimes === 232 && eC.tauxPct === 92.8);
t("coefficient", eC.coefficient === 13.89);
t("fiche complète", e.complete);
const manque = V.evaluerFiche({ ...base, rendement: null, allergenesVerifies: false, prixVenteCentimes: null, lignes: [{ nom: "Farine", quantite: null, unite: "g", prix: null }] });
t("rendement manquant", manque.motifs.includes("Rendement (nombre de portions) manquant"));
t("grammage manquant", manque.motifs.some(m => /Grammage manquant : Farine/.test(m)));
t("allergènes non vérifiés", manque.motifs.includes("Allergènes à vérifier et cocher"));
t("prix de vente manquant", manque.motifs.includes("Prix de vente proposé manquant"));
t("coût incalculable sans prix", V.evaluerFiche({ ...base, lignes: [{ nom: "Farine", quantite: 500, unite: "g", prix: null }] }).motifs.some(m => /Coût incalculable/.test(m)));
t("unités incompatibles signalées", V.evaluerFiche({ ...base, lignes: [{ nom: "Lait", quantite: 1, unite: "piece", prix: { centimes: 100, pour: 1, unite: "L" } }] }).motifs.some(m => /unités/.test(m)));
t("marque dans le nom refusée", V.evaluerFiche({ ...base, nom: "Briochette façon Nutella" }).motifs.some(m => /marque/.test(m)));
t("ingrédient exclu refusé", V.evaluerFiche({ ...base, lignes: [...base.lignes, { nom: "Rhum", quantite: 1, unite: "cl", prix: { centimes: 10, pour: 1, unite: "cl" } }] }).motifs.some(m => /Produit exclu : Rhum/.test(m)));
t("vente à perte signalée", V.evaluerFiche({ ...base, prixVenteCentimes: 10 }).motifs.includes("Prix de vente inférieur au coût de revient"));
t("allergène inconnu refusé", V.evaluerFiche({ ...base, allergenes: ["xyz"] }).motifs.some(m => /inconnu/.test(m)));

const r = V.ficheDepuisIdee(i.idees[0], base);
t("fiche créée", r.ok && r.recette.statut === "brouillon");
t("tags idée + à valider + prix proposé", ["idee:I-1", "fiche_technique", "a_valider", "prix_propose_non_valide", "pole:vildor", "pole:bellaevents"].every(x => r.recette.tags.includes(x)));
t("coûts en euros (marge non enregistrée sur coût partiel)", r.recette.coutMatiere === 1.8 && r.recette.prixRevient === 0.18 && r.recette.prixConseille === 2.5 && r.recette.margeEstimee === undefined);
const rC = V.ficheDepuisIdee(i.idees[0], { ...base, emballageCentimesParPortion: 0, productionMinutes: 0, tauxHoraireCentimes: 2000 });
t("marge enregistrée sur coût complet", rC.ok && rC.recette.margeEstimee === 92.8);
t("allergènes en libellés", r.recette.allergenes.includes("Œufs"));
t("prix marqué proposition", /PROPOSITION non validée/.test(r.recette.notes));
t("source non revendiquée", /non revendiquée/.test(r.recette.source));
t("rendement repris", r.recette.nbParts === 10);
t("fiche incomplète refusée", V.ficheDepuisIdee(i.idees[0], { ...base, rendement: null }).ok === false);
t("motifs de l'idée repris en note", /\[À VÉRIFIER\] Marque/.test(V.ficheDepuisIdee(i.idees[3], base).recette.notes));

console.log(`${ok}/${ok + ko}`);
process.exit(ko ? 1 : 0);
