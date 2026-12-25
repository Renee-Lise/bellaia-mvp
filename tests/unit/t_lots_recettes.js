// Atelier recettes : import structuré, contrôles, doublons, calculs avec inconnues. Données inventées (aucune source privée).
const path = require("path");
const { charger } = require("./charger_ts");
const L = charger(path.join(__dirname, "../../src/modules/food/lotsRecettes.ts"));
let ok = 0, ko = 0;
const t = (nom, cond) => { if (cond) ok++; else { ko++; console.log("ÉCHEC :", nom); } };

const lot = { lot: "T1", recettes: [
  { ref_import: "T-001", titre: "Gâteau test coco", pole_suggere: "Vil’Dor Pâtisse", source: "SRC", rendement: 8,
    composants: [{ nom: "Pâte", ingredients: [{ nom: "Farine", quantite: 200, unite: "g" }, { nom: "Œufs", quantite: 3, unite: "pièce" }, { nom: "Extrait de vanille", quantite: 1, unite: "c. à café" }, { nom: "Lait", quantite: 25, unite: "cL" }] }],
    etapes_source_reformulees: ["Mélanger.", "Cuire."], allergenes_identifies_candidats: ["gluten", "oeufs", "lait"] },
  { ref_import: "T-002", titre: "Sauce test", pole_suggere: "Bella’Food", rendement: null,
    composants: [{ nom: "Sauce", ingredients: [{ nom: "Huile", quantite: null, unite: null, note: "absente de la source" }, { nom: "Vinaigre de cidre", quantite: 1, unite: "c. à soupe" }] }] },
  { ref_import: "T-003", titre: "Crêpes test à la bière", composants: [{ nom: "Pâte", ingredients: [{ nom: "Bière blonde", quantite: 250, unite: "mL" }] }], eligibilite: "reference_privee_non_eligible" },
  { ref_import: "T-004", titre: "Bouchées jambon", composants: [{ nom: "Garniture", ingredients: [{ nom: "Jambon", quantite: 100, unite: "g" }] }] },
  { ref_import: "T-005", titre: "Saucisson sucré test", rendement: 10, composants: [{ nom: "Base", ingredients: [{ nom: "Chocolat noir", quantite: 200, unite: "g" }, { nom: "Mini chamallows", quantite: 50, unite: "g" }] }] },
  { ref_import: "T-001", titre: "Gâteau test coco (répété)", composants: [] },
] };

// Lecture
t("lireLot valide", L.lireLot(JSON.stringify(lot)).recettes.length === 6);
let err = ""; try { L.lireLot('{"a":1}'); } catch (e) { err = e.message; } t("lireLot refuse un fichier inconnu", /non reconnu/.test(err));
err = ""; try { L.lireLot('{"lot":"x","recettes":[{"titre":"a"}]}'); } catch (e) { err = e.message; } t("lireLot exige ref_import", /ref_import/.test(err));

// Unités
t("unité g", L.unite("g").base === "g");
t("unité cL → ml ×10", L.unite("cL").facteur === 10 && L.unite("cL").base === "ml");
t("unité c. à café", L.unite("c. à café").unite === "cuillere_cafe");
t("unité c. à soupe", L.unite("c. à soupe").unite === "cuillere_soupe");
t("unité pièce", L.unite("pièce").unite === "piece");
t("unité inconnue → null", L.unite("poignée") === null && L.unite(null) === null);

// Contrôles
const c1 = L.controler(lot.recettes[0]);
t("vanille à vérifier", c1.some(c => c.niveau === "a_verifier" && /Vanille/.test(c.message)));
t("aucun exclu sur T-001", !c1.some(c => c.niveau === "exclu"));
const c2 = L.controler(lot.recettes[1]);
t("vinaigre de cidre : à vérifier, pas exclu", c2.some(c => /Vinaigre/.test(c.message)) && !c2.some(c => c.niveau === "exclu"));
t("quantité inconnue signalée", c2.some(c => c.niveau === "lacune" && /quantité/.test(c.message)));
t("rendement inconnu signalé", c2.some(c => /Rendement/.test(c.message)));
t("non éligible exclu", L.controler(lot.recettes[2]).some(c => c.niveau === "exclu"));
t("jambon exclu", L.controler(lot.recettes[3]).some(c => c.niveau === "exclu" && /jambon/i.test(c.message)));
const c5 = L.controler(lot.recettes[4]);
t("saucisson sucré : pas exclu, renommage demandé", !c5.some(c => c.niveau === "exclu") && c5.some(c => /renommer/.test(c.message)));
t("chamallows : gélatine à vérifier", c5.some(c => /Gélatine/.test(c.message)));
for (const mot of ["rhum", "canard", "foie gras", "lardons", "vin blanc", "kirsch", "Baileys", "porc"]) t(`exclu : ${mot}`, L.EXCLUS.test(mot));
for (const mot of ["vinaigre", "gaufrettes", "caramel", "crème de marrons", "vinaigrette", "levure"]) t(`non exclu : ${mot}`, !L.EXCLUS.test(mot));

// Conversion en fiche brouillon
const f1 = L.versRecette(lot.recettes[0], "T1");
t("statut brouillon", f1.statut === "brouillon");
t("tag import idempotent", f1.tags.includes("import:T-001") && f1.tags.includes("a_valider") && f1.tags.includes("pole:vildor"));
t("rendement repris", f1.nbParts === 8 && !f1.tags.includes("rendement_inconnu"));
t("ingrédient cL converti en unité de base", f1.ingredients.find(i => i.nom === "Lait").unite === "cl");
t("allergènes candidats repris + à confirmer", f1.allergenes.includes("gluten") && f1.tags.includes("allergenes_a_confirmer"));
t("aucun prix ni conservation inventés", f1.prixConseille === undefined && f1.prixRevient === undefined && f1.conservation === undefined);
t("source en attribution", /attribution, non revendiquée/.test(f1.source));
const f2 = L.versRecette(lot.recettes[1], "T1");
t("quantité inconnue marquée, jamais un vrai 0", /INCONNUE/.test(f2.ingredients[0].notes) && f2.tags.includes("quantites_incompletes") && f2.tags.includes("rendement_inconnu"));
t("pôle Bella'Food", f2.tags.includes("pole:bellafood") && f2.categorie === "sauce");

// Plan idempotent
const p1 = L.planImport([lot], []);
const act = r => p1.find(d => d.ref === r).action;
t("T-001 créé", act("T-001") === "creer");
t("T-003 non éligible refusé", act("T-003") === "refusee");
t("T-004 jambon refusé", act("T-004") === "refusee");
t("T-005 créé (à vérifier)", act("T-005") === "creer");
t("référence répétée détectée", p1.filter(d => d.ref === "T-001").length === 2 && p1[5].action === "deja_importee");
const exist = p1.filter(d => d.action === "creer").map(d => { const r = lot.recettes.find(x => x.ref_import === d.ref); const f = L.versRecette(r, "T1"); return { id: d.ref, nom: f.nom, tags: f.tags, ingredients: f.ingredients, statut: "brouillon" }; });
const p2 = L.planImport([lot], exist);
t("second passage : aucune création", !p2.some(d => d.action === "creer"));
exist[0].statut = "validee";
t("fiche validée jamais écrasée", /jamais écrasée/.test(L.planImport([lot], exist).find(d => d.ref === "T-001").motif));
const p3 = L.planImport([{ lot: "T2", recettes: [{ ref_import: "Z-1", titre: "gateau TEST coco", composants: [] }] }], exist);
t("même titre normalisé → à arbitrer", p3[0].action === "a_arbitrer");
const p4 = L.planImport([{ lot: "T2", recettes: [{ ref_import: "Z-2", titre: "Autre nom", composants: [{ nom: "x", ingredients: [{ nom: "farine" }, { nom: "oeufs" }, { nom: "extrait vanille" }, { nom: "lait" }] }] }] }], exist);
t("mêmes ingrédients → à arbitrer", p4[0].action === "a_arbitrer");

// Calculs
const e8 = L.mettreAEchelle(f1, 16);
t("échelle ×2", e8.calculable && e8.lignes.find(l => l.nom === "Farine").quantite === 400);
t("échelle refusée si rendement inconnu", L.mettreAEchelle(f2, 10).calculable === false);
const prix = { farine: { centimes: 120, pour: 1, unite: "kg" }, oeufs: { centimes: 30, pour: 1, unite: "piece" }, "extrait vanille": { centimes: 50, pour: 1, unite: "cuillere_cafe" }, lait: { centimes: 110, pour: 1, unite: "L" } };
const cr = L.coutRevient(L.lignesDe(f1), prix);
t("coût de revient calculé avec conversions", cr.centimes === Math.round(24 + 90 + 50 + 27.5) && cr.manquants.length === 0);
const cr2 = L.coutRevient(L.lignesDe(f1), { farine: prix.farine });
t("prix manquant → coût inconnu (pas 0)", cr2.centimes === null && cr2.manquants.length === 3);
t("quantité inconnue → coût inconnu", L.coutRevient(L.lignesDe(f2), {}).centimes === null);
const m = L.marge(1000, 600);
t("marge et taux", m.margeCentimes === 400 && m.tauxPct === 40);
t("marge inconnue si coût inconnu", L.marge(1000, null).margeCentimes === null);
const lc = L.listeCourses([{ recette: f1, portions: 8 }, { recette: f1, portions: 8 }, { recette: f2, portions: 4 }], { farine: { quantite: 0.1, unite: "kg" } });
const far = lc.lignes.find(l => l.nom === "Farine");
t("liste de courses agrégée en unité de base", far.besoin === 400 && far.unite === "g" && far.stock === 100 && far.aAcheter === 300);
t("lait converti en ml", lc.lignes.find(l => l.nom === "Lait").besoin === 500);
t("recette sans rendement signalée incalculable", lc.incalculables.some(x => /Sauce test/.test(x)));

// Saisies libres
const csv = "Titre;Composant;Ingrédient;Quantité;Unité\nFlan test;Appareil;Lait;50;cL\nFlan test;Appareil;Sucre;80;g\nFlan test;Caramel;Sucre;;\nTarte test;;Pommes;4;pièce\n";
const lc1 = L.depuisCSV(csv, "XL");
t("CSV : 2 recettes", lc1.recettes.length === 2);
t("CSV : composants regroupés", lc1.recettes[0].composants.length === 2);
t("CSV : quantité vide → inconnue", lc1.recettes[0].composants[1].ingredients[0].quantite === null);
t("CSV : virgule décimale", L.depuisCSV("titre,ingredient,quantite\nA,b,\"1\"\n").recettes.length === 1);
err = ""; try { L.depuisCSV("nom;x\na;b"); } catch (e) { err = e.message; } t("CSV : colonnes obligatoires", /obligatoires/.test(err));
const dic = L.depuisTexte("Galettes test\nPour 6 parts\n200 g de farine\n3 œufs\n1/2 c. à café de sel\n1 1/2 cuillère à soupe d'huile\nun peu de sucre\nÉtapes :\n1. Mélanger\n2. Cuire");
t("dictée : titre", dic.titre === "Galettes test");
t("dictée : rendement", dic.rendement === 6);
const di = dic.composants[0].ingredients;
t("dictée : 200 g de farine", di[0].nom === "farine" && di[0].quantite === 200 && di[0].unite === "g");
t("dictée : 3 œufs en pièces", di[1].quantite === 3 && di[1].unite === "pièce");
t("dictée : fraction 1/2", di[2].quantite === 0.5 && L.unite(di[2].unite).unite === "cuillere_cafe");
t("dictée : 1 1/2", di[3].quantite === 1.5);
t("dictée : quantité non dictée → inconnue", di[4].quantite === null);
t("dictée : étapes", dic.etapes_source_reformulees.length === 2 && dic.etapes_source_reformulees[0] === "Mélanger");

// Validation
t("validation bloquée : vanille à vérifier + allergènes", L.peutValider(f1).ok === false && L.peutValider(f1).motifs.some(x => /vérifier/.test(x)));
t("validation bloquée : quantités inconnues", L.peutValider(f2).motifs.includes("Quantités inconnues à compléter"));
t("validation possible quand tout est levé", L.peutValider({ ingredients: [{ nom: "Farine", quantite: 1, unite: "kg" }], tags: [], notes: "" }).ok === true);
t("validation refusée si ingrédient exclu", L.peutValider({ ingredients: [{ nom: "Rhum ambré", quantite: 1, unite: "cl" }], tags: [], notes: "" }).ok === false);

// Lots 02/06 : dénominations « sans alcool », crustacés, sauces composées, optionnel exclu, doublons internes, univers
{
  const mk = (ref, titre, ings, extra = {}) => ({ ref_import: ref, titre, rendement: null, composants: [{ nom: "Liste", ingredients: ings.map(n => typeof n === "string" ? { nom: n, quantite: null, unite: null } : n) }], ...extra });
  const virgin = L.controler(mk("V-1", "Mojito test sans alcool", ["Menthe", "Citron vert", "Eau pétillante"]));
  t("titre « sans alcool » non exclu", !virgin.some(c => c.niveau === "exclu"));
  t("« sans alcool » signalé à vérifier", virgin.some(c => /Dénomination « sans alcool »/.test(c.message)));
  t("nom de cocktail signalé", virgin.some(c => /cocktail alcoolisé/.test(c.message)));
  t("ingrédient désalcoolisé toujours exclu", L.controler(mk("V-2", "Boisson test sans alcool", ["Vin sans alcool"])).some(c => c.niveau === "exclu"));
  t("« Virgin » non exclu mais marque signalée", (() => { const c = L.controler(mk("V-3", "Cocktail test (Virgin Berry Sprite)", ["Sprite"])); return !c.some(x => x.niveau === "exclu") && c.some(x => /Marque tierce/.test(x.message)); })());
  t("crustacés à confirmer", L.controler(mk("V-4", "Riz test", ["Crevettes", "Riz"])).some(c => /Crustacés/.test(c.message)));
  t("sauce d'huître à confirmer", L.controler(mk("V-5", "Bœuf test", ["Sauce d'huître"])).some(c => /Crustacés ou mollusques/.test(c.message)));
  t("sauce poisson contrôlée", L.controler(mk("V-6", "Curry test", ["Sauce poisson"])).some(c => /sauce poisson/.test(c.message)));
  t("teriyaki signalée", L.controler(mk("V-7", "Riz test teriyaki", ["Sauce teriyaki"])).some(c => /teriyaki/.test(c.message)));
  t("riz : validation sanitaire", L.controler(mk("V-8", "Riz test", ["Riz"])).some(c => /Validation sanitaire/.test(c.message)));
  t("huile à l'ail : validation sanitaire", L.controler(mk("V-9", "Huile pimentée à l’ail", ["Huile", "Ail"])).some(c => /Validation sanitaire/.test(c.message)));
  const opt = mk("V-10", "Dessert test forêt", ["Cerises", { nom: "Kirsch (optionnel dans la source)", quantite: null, unite: null }]);
  t("alcool optionnel : pas exclu", !L.controler(opt).some(c => c.niveau === "exclu"));
  t("alcool optionnel : signalé retiré", L.controler(opt).some(c => /optionnel/.test(c.message)));
  t("alcool optionnel retiré du brouillon", !L.versRecette(opt, "T").ingredients.some(i => /Kirsch/.test(i.nom)));
  t("alcool non optionnel reste exclu", L.controler(mk("V-11", "Dessert test", ["Cerises", "Kirsch"])).some(c => c.niveau === "exclu"));
  t("jambon d'espèce non précisée refusé", L.controler(mk("V-12", "Salade test", ["Jambon"])).some(c => c.niveau === "exclu"));
  t("fragment d'ingrédient signalé", L.controler(mk("V-13", "Boisson test", ["Jus", " la légende dit autre chose"])).some(c => /ambiguë/.test(c.message)));
  t("univers Vil'Dor pour macarons + Events", (() => { const p = L.polesDe({ titre: "Macarons test", pole_suggere: "Vil’Dor Pâtisse" }); return p.includes("vildor") && p.includes("bellaevents"); })());
  t("univers Events pour boissons", L.polesDe({ titre: "Mocktail test", categorie: "Boissons > Cocktails sans alcool", pole_suggere: "Bella’Food" }).join() === "bellafood,bellaevents");
  t("univers simple pour un plat", L.polesDe({ titre: "Bœuf test", pole_suggere: "Bella’Food" }).join() === "bellafood");
  t("tags univers multiples", L.versRecette(mk("V-14", "Mocktail test", ["Menthe"], { categorie: "Boissons" }), "T").tags.includes("pole:bellaevents"));
  t("contrainte source reprise en note", /\[CONTRAINTE SOURCE\] test/.test(L.versRecette(mk("V-15", "Plat test", ["Riz"], { contraintes_alimentaires: ["test"] }), "T").notes));
  t("catégorie mocktail", L.categorieDe({ titre: "Mocktail test", categorie: "Boissons" }) === "mocktail");
  t("catégorie salade", L.categorieDe({ titre: "Salade test", categorie: "Cuisine > Salades" }) === "salade");
  t("catégorie macaron", L.categorieDe({ titre: "Macarons test" }) === "macaron");
  const env = { lot: "T6", recettes: [mk("D-1", "Caramel test A", ["Sucre", "Beurre salé", "Crème"]), mk("D-2", "Caramel test B", ["Crème", "Sucre", "Beurre salé"]), mk("D-3", "Caramel test A", ["Miel"])],
    rapprochements: [{ ref: "D-3", rapprocher_de: "D-1", raison: "test", decision: "a_valider_sans_ecrasement" }] };
  const pd = L.planImport([env], []);
  t("doublon interne par ingrédients → idée de variante (pas de 2e fiche)", pd[1].action === "idee_variante" && pd[1].variante_de === "D-1" && /formule distincte/.test(pd[1].motif));
  t("doublon interne par titre → à arbitrer", pd[2].action === "a_arbitrer" && /Même titre que D-1/.test(pd[2].motif));
  t("rapprochement du lot affiché", pd[2].constats.some(c => /Rapprochement proposé avec D-1/.test(c.message)));
  t("première occurrence créée", pd[0].action === "creer");
  t("rapprochement repris en note à l'import", /Rapprochement proposé/.test(L.versRecette(env.recettes[2], "T6", pd[2].constats).notes));
}

console.log(`${ok}/${ok + ko}`);
process.exit(ko ? 1 : 0);
