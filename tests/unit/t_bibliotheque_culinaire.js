// Bibliothèque culinaire : rattachement sans écrasement, variantes, adaptations, import global, univers, boissons,
// filtres, fiche technique (emballage, production, assistance). Données INVENTÉES (aucune source privée).
const path = require("path");
const { charger } = require("./charger_ts");
const L = charger(path.join(__dirname, "../../src/modules/food/lotsRecettes.ts"));
const B = charger(path.join(__dirname, "../../src/modules/food/bibliothequeCulinaire.ts"));
const F = charger(path.join(__dirname, "../../src/modules/food/filtresAtelier.ts"));
const I = charger(path.join(__dirname, "../../src/modules/food/ideesVeille.ts"));
let ok = 0, ko = 0;
const t = (nom, cond) => { if (cond) ok++; else { ko++; console.log("ÉCHEC :", nom); } };
const mk = (ref, titre, ings, x = {}) => ({ ref_import: ref, titre, rendement: 4, composants: [{ nom: "Base", ingredients: ings.map(n => typeof n === "string" ? { nom: n, quantite: 1, unite: "g" } : n) }], ...x });

// 1. Rattachement : même titre, la source complète la fiche (quantités, ingrédient en plus) → rattacher, jamais écraser
const exist = [{ id: "e-1", nom: "Sauce test classique", statut: "actif", tags: ["maison"], notes: "Note d'origine.", ingredients: [{ nom: " Jaune d'œuf" }, { nom: " Jus de citron" }, { nom: "Gousses d'ail hachées" }] }];
const src = mk("S-1", "Sauce test classique", [{ nom: "Jaune d’œuf", quantite: 1, unite: "pièce" }, { nom: "Jus de citron", quantite: 1, unite: "c. à soupe" }, { nom: "Ail haché", quantite: 2, unite: "gousse" }, { nom: "Huile", quantite: null, unite: null }], { rendement: null });
const c = L.comparerFiches(src, exist[0]);
t("comparaison : 3 communs (ail haché ≈ gousses d'ail hachées, apostrophes)", c.communs.length === 3);
t("comparaison : la source ajoute l'huile", c.seulementSource.join() === "Huile" && c.seulementExistante.length === 0 && c.compatible);
t("comparaison : quantités source 3, fiche 0", c.quantitesSource === 3 && c.quantitesExistante === 0);
const pr = L.planImport([{ lot: "T1", recettes: [src] }], exist);
t("plan : rattacher (cible e-1)", pr[0].action === "rattacher" && pr[0].cible === "e-1" && /sans écrasement/.test(pr[0].motif));
const patch = L.patchRattachement(src, "T1", exist[0], c, "2026-12-25");
t("patch : seulement tags et notes", Object.keys(patch).sort().join() === "notes,tags");
t("patch : tags existants conservés + import:S-1", patch.tags.includes("maison") && patch.tags.includes("import:S-1") && patch.tags.includes("source_rattachee"));
t("patch : note d'origine conservée en tête", patch.notes.startsWith("Note d'origine.") && /\[RATTACHEMENT 2026-12-25\]/.test(patch.notes));
t("patch : quantités source en note, non appliquées, inconnue signalée", /non appliquées/.test(patch.notes) && /\? \(inconnue\) Huile/.test(patch.notes) && /Rendement source : inconnu/.test(patch.notes));
const exist2 = [{ ...exist[0], tags: patch.tags, notes: patch.notes }];
t("second passage après rattachement : déjà importée", L.planImport([{ lot: "T1", recettes: [src] }], exist2)[0].action === "deja_importee");
const diff = L.planImport([{ lot: "T1", recettes: [mk("S-2", "Sauce test classique", ["Miel"])] }], exist);
t("même titre mais composition contradictoire → à arbitrer", diff[0].action === "a_arbitrer" && /composition différente/.test(diff[0].motif));

// 2. Variante : mêmes ingrédients dans l'envoi → idée de variante, jamais une 2e fiche
const env = { lot: "T2", recettes: [mk("C-1", "Caramel test classique", ["Sucre", "Beurre salé", "Crème", "Vanille"]), mk("C-2", "Caramel test vanille", ["Vanille", "Crème", "Sucre", "Beurre salé"])] };
const pv = L.planImport([env], []);
t("variante détectée", pv[1].action === "idee_variante" && pv[1].variante_de === "C-1");
const iv = B.ideeVariante(env.recettes[1], "T2", { ref: "C-1", titre: "Caramel test classique" });
t("idée de variante : origine, composants sans dosage", iv.ref === "VAR-C-2" && iv.origine.type === "variante" && iv.origine.ref === "C-1" && iv.composantsCites.length === 4 && /Aucun dosage/.test(iv.note));
t("idée de variante : univers Vil'Dor (caramel)", iv.poles.includes("vildor"));

// 3. Adaptations originales des refusées (sources intactes)
const refus = [mk("R-1", "Riz frit test classique", ["Riz cuit", "Jambon", "Petits pois"]), mk("R-2", "Riz frit au canard test", ["Riz", "Canard rôti"]),
  mk("R-3", "Riz au chorizo test", ["Riz", "Chorizo", "Paprika"]), mk("R-4", "Crêpes test à la bière blonde — référence alcoolisée", ["Farine", "Bière blonde", "Lait"]),
  mk("R-5", "Crème café test type liqueur irlandaise — source alcoolisée", ["Crème", "Whisky", "Extrait de vanille"]), mk("R-6", "Salade test au jambon et fromage — référence à écarter en l’état", ["Salade", "Jambon", "Emmental"])];
const copie = JSON.stringify(refus);
const ad = refus.map(r => B.adaptationDe(r, "T3"));
t("6 adaptations proposées", ad.every(Boolean));
t("titres originaux sans produit exclu", ad.every(a => !L.EXCLUS.test(a.titre.replace(/sans alcool/gi, ""))) && ad.every(a => I.controlerTitre(a.titre).eligibilite !== "non_eligible"));
t("riz cantonais → à la dinde", ad[0].titre === "Riz frit test à la dinde" && ad[0].origine.substitutions[0].par.startsWith("blanc de dinde"));
t("canard → poulet rôti", /au poulet rôti/.test(ad[1].titre));
t("chorizo → bœuf épicé (aucun « chorizo » dans la proposition)", /au bœuf épicé/.test(ad[2].titre) && !/chorizo/i.test(ad[2].composantsCites.join()));
t("bière → eau pétillante", /à l'eau pétillante/.test(ad[3].titre) && !/—/.test(ad[3].titre));
t("liqueur → sans alcool + vanille sans alcool", /sans alcool/.test(ad[4].titre) && ad[4].origine.substitutions.some(s => /vanille en poudre/.test(s.par)));
t("salade jambon → dinde, suffixe de la source retiré", /à la dinde/.test(ad[5].titre) && !/écarter/.test(ad[5].titre));
t("adaptations : dosage non testé, à vérifier", ad.every(a => a.eligibilite === "a_verifier" && /non testé/.test(a.motifs[0]) && a.origine.type === "adaptation"));
t("sources jamais modifiées", JSON.stringify(refus) === copie);
t("refus sans produit adaptable → aucune adaptation automatique", B.adaptationDe(mk("R-9", "Gâteau test", ["Farine"], { eligibilite: "reference_privee_non_eligible" }), "T3") === null);

// 4. Import global : un fichier (paquet) ou plusieurs fichiers mélangés
const lotA = { lot: "TA", recettes: [mk("A-1", "Mocktail test fraise", ["Fraise", "Citron"], { categorie: "Boissons > Cocktails sans alcool", pole_suggere: "Bella’Food" }), mk("A-2", "Salade de Noël test", ["Pomme", "Noix"], { categorie: "Cuisine > Salades" }),
  mk("A-3", "Smoothie test", ["Mangue"], { categorie: "Boissons > Smoothies" }), mk("A-4", "Riz au chorizo test 2", ["Riz", "Chorizo"]), mk("A-5", "Sauce test classique", [{ nom: "Jaune d'œuf", quantite: 1, unite: "pièce" }, { nom: "Jus de citron", quantite: 1, unite: "c. à soupe" }, { nom: "Ail", quantite: 1, unite: "gousse" }]),
  mk("A-6", "Salade test aux crevettes", ["Crevettes", "Avocat"], { categorie: "Cuisine > Salades" }), mk("A-7", "Brioche test", ["Farine", "Beurre"], { pole_suggere: "Vil’Dor" })] };
const idees = { lot: "TI", idees: [{ ref_idee: "I-1", titre: "Briochette test chocolat", categorie: "Viennoiserie" }, { ref_idee: "I-2", titre: "Briochette test façon Nutella" }] };
const veille = { lot: "TV", type: "veille_tarifaire", observations: [{ ref_veille: "V-1", titre: "Briochette tierce", prix_observe_eur: 1.5 }, { ref_veille: "V-2", titre: "Briochette tierce 2", prix_observe_eur: 2.5 }, { ref_veille: "V-3", titre: "Briochette tierce 3", prix_observe_eur: 2 }] };
const paquet = { format: B.FORMAT_GLOBAL, version: 1, lots: [lotA], inspirations: [idees, veille] };
const P = B.lireFichier(JSON.stringify(paquet));
t("paquet global lu : 1 lot, 2 inspirations", P.lots.length === 1 && P.inspirations.length === 2);
t("fichiers séparés réunis = paquet", B.reunir([B.lireFichier(JSON.stringify(lotA)), B.lireFichier(JSON.stringify(idees)), B.lireFichier(JSON.stringify(veille)), B.lireFichier(JSON.stringify(lotA))]).lots.length === 1);
let refuse = false; try { B.lireFichier("{pas du json"); } catch (e) { refuse = /illisible/.test(e.message); } t("fichier illisible refusé", refuse);
refuse = false; try { B.lireFichier(JSON.stringify({ format: B.FORMAT_GLOBAL, lots: [] })); } catch (e) { refuse = /incomplet/.test(e.message); } t("paquet incomplet refusé", refuse);
const G = B.planGlobal(P, exist, { idees: [], veille: [] });
t("plan global : 7 sources, 5 à créer, 1 rattachée, 1 refusée", G.compteurs.sources === 7 && G.compteurs.creer === 5 && G.compteurs.rattacher === 1 && G.compteurs.refusee === 1);
t("plan global : 1 adaptation, 2 idées des fichiers, 3 idées nouvelles", G.compteurs.adaptations === 1 && G.compteurs.ideesFichiers === 2 && G.compteurs.ideesNouvelles === 3);
t("plan global : 3 observations de veille", G.compteurs.veilleNouvelle === 3 && G.veille.every(v => v.prixEur != null));
t("boissons : 2 (1 cocktail sans alcool, 1 smoothie)", G.boissons.total === 2 && G.boissons.parCategorie.mocktail === 1 && G.boissons.parCategorie.smoothie === 1 && G.boissons.parLot.TA === 2);
t("univers : 5 fiches distinctes, multi-univers comptées une fois par univers", G.univers.fiches === 5 && G.univers.plusieurs >= 2 && G.univers.parUnivers.bellafood + G.univers.parUnivers.vildor + G.univers.parUnivers.bellaevents === 5 + G.univers.plusieurs);
t("texte univers explicite (jamais dupliquée)", /jamais dupliquée/.test(B.texteUnivers(G.univers)));
const G2 = B.planGlobal(P, exist, { idees: G.idees, veille: G.veille });
t("second chargement : 0 idée et 0 veille nouvelles", G2.compteurs.ideesNouvelles === 0 && G2.compteurs.veilleNouvelle === 0 && G2.compteurs.ideesDeja === 3);
const crev = L.versRecette(lotA.recettes[5], "TA", G.decisions[5].constats);
t("crustacés : brouillon « en attente de validation fondatrice », source intacte", crev.statut === "brouillon" && crev.tags.includes(L.TAG_ATTENTE_FONDATRICE) && /EN ATTENTE DE VALIDATION FONDATRICE/.test(crev.notes) && crev.ingredients.some(i => /Crevettes/.test(i.nom)));
t("crustacés : validation bloquée", L.peutValider(crev).motifs.some(m => /validation fondatrice/.test(m)));
const noel = L.versRecette(lotA.recettes[1], "TA");
t("Noël repris du titre (fête associée), difficulté non inventée", noel.feteAssociee === "Noël" && noel.tags.includes("difficulte_a_renseigner"));

t("catégorie : le titre prime (smoothie dans « Smoothies et milkshakes »)", L.categorieDe({ titre: "Smoothie rose test", categorie: "Boissons > Smoothies et milkshakes" }) === "smoothie" && L.categorieDe({ titre: "Milkshake test", categorie: "Boissons > Smoothies et milkshakes" }) === "milkshake");

// 5. Filtres
const R = [
  { id: "1", nom: "Salade de Noël test", categorie: "salade", tags: ["pole:bellafood", "pole:bellaevents", "difficulte_a_renseigner"], statut: "brouillon", difficulte: 3, feteAssociee: "Noël", nbParts: 4 },
  { id: "2", nom: "Brioche test", categorie: "viennoiserie", tags: ["pole:vildor"], statut: "validee", difficulte: 2, prixConseille: 3, prixRevient: 0.8, nbParts: 8 },
  { id: "3", nom: "Mocktail test", categorie: "mocktail", tags: [], statut: "brouillon", difficulte: 5, prixConseille: 4, coutMatiere: 10, nbParts: 4 },
  { id: "4", nom: "Salade crevettes test", categorie: "salade", tags: [L.TAG_ATTENTE_FONDATRICE], statut: "brouillon", difficulte: 1, nbParts: 2 },
];
t("profil : univers multiples depuis tags", F.profil(R[0]).univers.join() === "bellafood,bellaevents");
t("profil : univers déduit sans tag (mocktail → Food + Events)", F.profil(R[2]).univers.includes("bellaevents"));
t("profil : occasion Noël", F.profil(R[0]).occasions.includes("noel"));
t("profil : saveurs", F.profil(R[1]).saveur === "sucre" && F.profil(R[2]).saveur === "boisson" && F.profil(R[0]).saveur === "sale");
t("profil : difficulté non renseignée (tag) / facile / difficile", F.profil(R[0]).difficulte === "non_renseignee" && F.profil(R[1]).difficulte === "facile" && F.profil(R[2]).difficulte === "difficile");
t("profil : rentabilité forte (73,3 %), faible (37,5 %), inconnue", F.profil(R[1]).rentabilite === "forte" && F.profil(R[1]).tauxMarge === 73.3 && F.profil(R[2]).rentabilite === "faible" && F.profil(R[0]).rentabilite === "inconnue");
t("profil : validation (attente fondatrice, validée, à valider)", F.profil(R[3]).validation === "attente_fondatrice" && F.profil(R[1]).validation === "validee" && F.profil(R[0]).validation === "a_valider");
t("filtre univers Events : salade de Noël + mocktail (sans duplication)", F.filtrerRecettes(R, { univers: "bellaevents" }).map(r => r.id).join() === "1,3");
t("filtres combinés : salé + à valider + Noël", F.filtrerRecettes(R, { saveur: "sale", validation: "a_valider", occasion: "noel" }).map(r => r.id).join() === "1");
t("filtre texte (accents ignorés)", F.filtrerRecettes(R, { texte: "noel" }).length === 1);
t("filtre rentabilité inconnue", F.filtrerRecettes(R, { rentabilite: "inconnue" }).map(r => r.id).join() === "1,4");
t("aucun filtre : tout", F.filtrerRecettes(R, {}).length === 4 && F.nbFiltresActifs({ univers: "vildor", texte: "" }) === 1);

// 6. Fiche technique : emballage, production, assistance
const saisie = { nom: "Briochette test au chocolat", rendement: 10, etapes: ["Pétrir", "Cuire"], allergenes: ["gluten"], allergenesVerifies: true, prixVenteCentimes: 250, poles: ["vildor"], conservation: "",
  lignes: [{ nom: "Farine de blé", quantite: 500, unite: "g", prix: { centimes: 120, pour: 1, unite: "kg" } }, { nom: "Beurre", quantite: 100, unite: "g", prix: { centimes: 900, pour: 1, unite: "kg" } }, { nom: "Œufs", quantite: 2, unite: "piece", prix: { centimes: 30, pour: 1, unite: "piece" } }] };
const e1 = I.evaluerFiche(saisie);
t("matières : 210 c total, 21 c / portion", e1.coutTotal === 210 && e1.coutMatierePortion === 21);
t("sans emballage ni production : coût partiel + avertissements, non bloquant", e1.partiel && e1.complete && e1.avertissements.some(a => /emballage/.test(a)) && e1.avertissements.some(a => /production/.test(a)) && e1.avertissements.some(a => /Conservation/.test(a)));
const s2 = { ...saisie, emballageCentimesParPortion: 15, productionMinutes: 60, tauxHoraireCentimes: 1500, autresCoutsCentimes: 100, conservation: "48 h au frais" };
const e2 = I.evaluerFiche(s2);
t("production : (60 min × 15 €/h + 1 €) / 10 = 160 c / portion", e2.coutProductionPortion === 160 && e2.coutEmballagePortion === 15);
t("coût de revient complet = 21 + 15 + 160 = 196 c", e2.coutPortion === 196 && !e2.partiel);
t("marge 54 c (21,6 %), coefficient 1,28", e2.margeCentimes === 54 && e2.tauxPct === 21.6 && e2.coefficient === 1.28);
t("prix sous le coût complet → bloquant", I.evaluerFiche({ ...s2, prixVenteCentimes: 190 }).motifs.some(m => /inférieur/.test(m)));
const V = G.veille;
const a1 = I.assister(s2, e2, V, "briochette", 20);
t("assistance : allergènes évoqués non cochés (« Œufs » avec ligature, lait du beurre)", a1.allergenesSuggeres.some(a => a.code === "oeufs") && a1.allergenesSuggeres.some(a => a.code === "lait") && !a1.allergenesSuggeres.some(a => a.code === "gluten"));
t("assistance : prix proposés par coefficient (×3 = 590 c, arrondi à 10 c)", a1.prixProposes.find(p => p.coefficient === 3).centimes === 590 && a1.prixProposes.length === 4);
t("assistance : positionnement tiers (3 réf., 150 / 200 / 250 c)", a1.positionnement && a1.positionnement.n === 3 && a1.positionnement.min === 150 && a1.positionnement.mediane === 200 && a1.positionnement.max === 250);
t("assistance : échelle 10 → 20 portions (1000 g de farine)", a1.echelle.lignes[0].quantite === 1000);
t("assistance : liste de courses en unités de base (1000 g, 200 g, 4 pièces)", a1.courses.map(c => `${c.quantite}${c.unite}`).join() === "1000g,200g,4piece");
t("assistance : médiane tiers sous le coût → remarque", I.assister({ ...s2 }, { ...e2, coutPortion: 300 }, V, "briochette").remarques.some(r => /médiane/.test(r)));
t("assistance : rendement absent → échelle refusée", I.assister({ ...s2, rendement: null }, e2, V, "briochette", 20).remarques.some(r => /rendement/.test(r)));
const f2 = I.ficheDepuisIdee({ ref: "I-1", titre: "Briochette test chocolat", categorie: "Viennoiserie", sources: [], motifs: [] }, s2);
t("fiche créée : emballage, production, procédé, conservation « à valider »", f2.ok && f2.recette.coutConsommables === 0.15 && f2.recette.tempsProduction === 60 && f2.recette.prixRevient === 1.96 && /à valider/.test(f2.recette.conservation));
t("fiche créée : brouillon, prix proposé non validé, recette NON testée", f2.recette.statut === "brouillon" && f2.recette.tags.includes("prix_propose_non_valide") && /NON testée/.test(f2.recette.notes) && !f2.recette.tags.includes("cout_revient_partiel"));
const f1 = I.ficheDepuisIdee({ ref: "I-1", titre: "x", categorie: "", sources: [], motifs: [], origine: { type: "adaptation", ref: "R-1", titreSource: "Riz" } }, saisie);
t("fiche partielle : tag coût partiel + origine en note", f1.ok && f1.recette.tags.includes("cout_revient_partiel") && /Adaptation de R-1/.test(f1.recette.notes));

const A = charger(path.join(__dirname, "../../src/lib/allergenes.ts"));
const sus = n => A.analyserRecette([{ nom: n }]).allergenes.filter(a => a.raisons.some(r => /évoque/.test(r))).map(a => a.code);
t("allergènes : lettres accentuées en début de mot (Œufs, 2 œufs, Écrevisses, épeautre)", sus("Œufs").includes("oeufs") && sus("2 œufs").includes("oeufs") && sus("Écrevisses").includes("crustaces") && sus("farine d'épeautre").includes("gluten"));
t("allergènes : « Bœuf » n'évoque pas l'œuf", !sus("Bœuf haché").includes("oeufs"));
console.log(`${ok}/${ok + ko}`);
process.exit(ko ? 1 : 0);
