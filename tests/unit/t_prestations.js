// Atelier prestations : quantités, courses, rentabilité, planning, stockage sans duplication, devis brouillon, cartes. Données inventées.
const path = require("path");
const { charger } = require("./charger_ts");
const P = charger(path.join(__dirname, "../../src/modules/food/prestations.ts"));
let ok = 0, ko = 0; const t = (n, c) => { if (c) ok++; else { ko++; console.log("ÉCHEC :", n); } };
const R = [
  { id: "r1", nom: "Colombo test", categorie: "poulet", nbParts: 10, tempsPrepa: 30, tempsCuisson: 60, difficulte: 2, etapes: [], statut: "brouillon", coutMatiere: 20, conservation: "48 h au froid",
    allergenes: ["celeri"], ingredients: [{ id: "a", nom: "Poulet", quantite: 2, unite: "kg" }, { id: "b", nom: "Oignon", quantite: 3, unite: "piece" }, { id: "c", nom: "Sel", quantite: 0, unite: "pincee" }] },
  { id: "r2", nom: "Riz test", categorie: "riz", nbParts: 8, tempsPrepa: 5, tempsCuisson: 20, difficulte: 1, etapes: [], statut: "brouillon", prixRevient: 0.5,
    ingredients: [{ id: "d", nom: "Riz", quantite: 800, unite: "g" }, { id: "e", nom: "oignon", quantite: 1, unite: "unite" }] },
  { id: "r3", nom: "Génoise test", categorie: "patisserie", nbParts: 0, tempsPrepa: 0, tempsCuisson: 0, difficulte: 2, etapes: [], statut: "brouillon", ingredients: [], tags: ["attente_validation_fondatrice"] },
];
const p = { ...P.nouvellePrestation("buffet", ["bellaevents", "bellafood"]), nom: "Buffet test", convives: 40, date: "2027-01-16",
  lignes: [{ recetteId: "r1", recetteNom: "Colombo test", role: "plat", parConvive: 1, parCoffret: null }, { recetteId: "r2", recetteNom: "Riz test", role: "accompagnement", parConvive: 1, parCoffret: null }] };
// Quantités
t("portions = convives × portions/convive", P.portionsLigne(p, p.lignes[0]) === 40);
t("marge de sécurité appliquée (10 %)", P.portionsLigne({ ...p, margeSecuritePct: 10 }, p.lignes[0]) === 44);
t("portions inconnues → null (jamais inventées)", P.portionsLigne(p, { ...p.lignes[0], parConvive: null }) === null);
const b = P.besoins(p, R);
t("fournées arrondies au supérieur", b[0].fournees === 4 && b[1].fournees === 5);
t("fiche sans rendement signalée", P.besoins({ ...p, lignes: [{ recetteId: "r3", recetteNom: "G", role: "dessert", parConvive: 1, parCoffret: null }] }, R)[0].probleme === "Rendement de la fiche inconnu");
t("fiche supprimée signalée", /introuvable/.test(P.besoins({ ...p, lignes: [{ recetteId: "zz", recetteNom: "X", role: "plat", parConvive: 1, parCoffret: null }] }, R)[0].probleme));
const cof = { ...P.nouvellePrestation("coffret", ["vildor"]), nom: "Coffret", convives: 12, lignes: [{ recetteId: "r2", recetteNom: "Riz test", role: "article", parConvive: null, parCoffret: 2 }] };
t("coffret : unités = coffrets × unités/coffret", P.portionsLigne(cof, cof.lignes[0]) === 24);
// Courses
const c = P.coursesConsolidees([p], R);
const ligne = n => c.lignes.find(l => l.nom.toLowerCase() === n);
t("courses : kg convertis en g et mis à l'échelle", ligne("poulet").quantite === 8000 && ligne("poulet").unite === "g");
t("courses : même ingrédient de 2 fiches regroupé (accents/casse)", ligne("oignon").quantite === Math.ceil(3 * 4 + 1 * 5) && ligne("oignon").recettes.length === 2);
t("courses : quantité inconnue mise à préciser, pas comptée", c.aPreciser.some(x => x.nom === "Sel") && !ligne("sel"));
const c2 = P.coursesConsolidees([p, { ...p, nom: "Autre", convives: 8 }], R);
t("courses consolidées sur plusieurs prestations", c2.lignes.find(l => l.nom === "Riz").quantite === 4000 + 800 && c2.lignes.find(l => l.nom === "Riz").prestations.length === 2);
t("affichage kg", P.affichageQuantite(8000, "g") === "8 kg");
// Rentabilité
const r0 = P.rentabilite(p, R);
t("matière : coût fiche ÷ rendement × portions + prix de revient/portion", r0.matiere === 200 * 40 + 50 * 40);
t("coût partiel tant qu'emballage et personnel manquent", r0.partiel && r0.manquants.length === 2);
t("prix de revient signalé (peut inclure main-d'œuvre)", r0.alertes.some(a => /Riz test/.test(a)));
const pf = { ...p, frais: { emballageParUniteCentimes: 50, personnelMinutes: 240, tauxHoraireCentimes: 1500, transportCentimes: 2000, locationCentimes: 0, autresCentimes: 0 }, prixVenteCentimes: 40000 };
const r1 = P.rentabilite(pf, R);
t("total complet = matière + emballage + personnel + transport", r1.total === 10000 + 2000 + 6000 + 2000 && !r1.partiel);
t("marge, taux et coefficient", r1.marge === 20000 && r1.tauxPct === 50 && r1.coefficient === 2 && r1.prixParUnite === 1000);
t("propositions ×2,5 à ×4 (non validées)", r1.propositions.length === 4 && r1.propositions[0].total === 50000);
t("prix sous le coût signalé", P.rentabilite({ ...pf, prixVenteCentimes: 1000 }, R).alertes.some(a => /inférieur/.test(a)));
// Planning
t("conservation lue : 48 h, 3 jours, rien", P.conservationHeures("48 h au froid") === 48 && P.conservationHeures("3 jours") === 72 && P.conservationHeures("au frais") === null);
const pl = P.planning(p, R);
const col = pl.find(x => x.recette === "Colombo test");
t("planning : plat conservable 48 h produit à J-1, durée × fournées", col.jour === -1 && col.date === "2027-01-15" && col.minutes === 90 * 4);
t("planning : conservation inconnue → jour J signalé", /conservation non renseignée/.test(pl.find(x => x.recette === "Riz test").remarque));
t("planning : courses avant la première production", pl[0].titre.startsWith("Courses") && pl[0].jour === -2);
t("planning : fiche crustacés signalée en attente", /attente de votre validation/.test(P.planning({ ...p, lignes: [{ recetteId: "r3", recetteNom: "G", role: "dessert", parConvive: 1, parCoffret: null }] }, R).find(x => x.recette === "Génoise test").remarque));
// Stockage sans duplication
const m = P.versMenu({ ...pf, noteLibre: "Salle des fêtes" });
t("menu : lignes = références (id, nom, portions), aucune recette recopiée", m.lignes.every(l => Object.keys(l).sort().join() === "nbPortions,recetteId,recetteNom,role") && m.lignes[0].nbPortions === 40);
t("menu : type buffet, statut brouillon", m.type === "buffet" && m.statut === "brouillon" && m.nbPersonnes === 40);
const back = P.depuisMenu({ id: "m1", nom: m.nom, type: m.type, nbPersonnes: m.nbPersonnes, lignes: m.lignes, notes: m.notes, statut: "brouillon", dateCreation: "" });
t("aller-retour sans perte (univers, frais, prix, rôles)", back.univers.join() === "bellaevents,bellafood" && back.frais.transportCentimes === 2000 && back.prixVenteCentimes === 40000 && back.lignes[1].role === "accompagnement" && back.noteLibre === "Salle des fêtes" && back.type === "buffet");
t("menu ancien (sans réglages) relu comme menu", P.depuisMenu({ id: "x", nom: "Ancien", type: "mariage", nbPersonnes: 10, lignes: [{ recetteId: "r1", recetteNom: "C", nbPortions: 20 }], statut: "valide", dateCreation: "" }).lignes[0].parConvive === 2);
t("contrôles : univers, convives, doublon", P.controles({ ...p, univers: [], convives: 0, lignes: [p.lignes[0], p.lignes[0]] }, R).length === 3);
// Devis
const d = P.versDevis(pf, R, "DEVF-2027-0001", "2026-12-25");
t("devis : brouillon, client vide, aucun envoi", d.statut === "brouillon" && d.client === "" && /avant tout envoi/.test(d.notes));
t("devis : prix proposé par convive, fiches sans prix séparé", d.lignes[0].prixUnitaire === 10 && d.lignes[0].total === 400 && d.lignes.slice(1).every(l => l.prixUnitaire === null));
t("devis sans prix : à fixer", P.versDevis(p, R, "R", "2026-12-25").lignes[0].prixUnitaire === null);
// Cartes
const h = P.carteMenuHtml(pf, R, { valide: false, afficherPrix: true, univers: "bellaevents" });
t("carte : filigrane brouillon tant que non validée", /BROUILLON/.test(h) && !/BROUILLON/.test(P.carteMenuHtml(pf, R, { valide: true, afficherPrix: false, univers: "bellaevents" })));
t("carte : allergènes ou mention à renseigner", /céleri/.test(h) && /à renseigner avant diffusion/.test(h));
t("carte : prix seulement si demandé", /10,00/.test(h) && !/10,00/.test(P.carteMenuHtml(pf, R, { valide: false, afficherPrix: false, univers: "bellafood" })));
t("carte : texte échappé", !/<script>/.test(P.carteMenuHtml({ ...pf, nom: "<script>x</script>" }, R, { valide: true, afficherPrix: false, univers: "vildor" })));
const f = P.ficheProduitHtml(R[0], { valide: false, afficherPrix: false, univers: "vildor" });
t("fiche produit : photo absente signalée, conservation reprise", /Photo à ajouter/.test(f) && /48 h au froid/.test(f) && /Vil&#39;Dor/.test(f));
console.log(`${ok}/${ok + ko}`); process.exit(ko ? 1 : 0);
