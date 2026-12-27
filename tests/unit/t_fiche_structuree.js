// Lecteur SANS IA des fiches techniques : titres d'en-tête, rubriques collées,
// étapes en page 2, fiche de technique sans ingrédients. Fiches SYNTHÉTIQUES.
const path = require("path");
const { charger } = require("./charger_ts");
const M = charger(path.join(__dirname, "../../src/lib/ficheMassena.ts"));
let ok = 0, ko = 0;
const t = (nom, cond) => { if (cond) ok++; else { ko++; console.log("ÉCHEC :", nom); } };

// 1. Série « PÂTISSERIE · FICHES RECETTES » : le titre est la ligne après « FICHE RECETTE n »
const serieA = [
  "PÂTISSERIE · FICHES RECETTES1", "FICHE RECETTE 20", "BRIOCHE D'ESSAI",
  "Préparation poste de travail et matériel", "→Nettoyer le plan de travail",
  "→1 balance →1 bassine", "Matériel", "Ingrédients", "Pâte",
  "→250 g de farine →5 g de sel fin →150 g d’œuf entier →100 g de beurre",
  "", "PÂTISSERIE · FICHES RECETTES2",
  "→Pétrir la farine, le sel et les œufs.", "→Incorporer le beurre.", "→Cuire au four à 180 °C.",
  "Progression", "Durée de préparation", "→Préparation : 30 minutes", "→Cuisson : 18 minutes",
].join("\n");
const a = M.lireFicheStructuree(serieA, { titre: "PÂTISSERIE · FICHES RECETTES1" });
t("série A lue", !!a);
t("série A : titre réel, pas l'en-tête", a && a.recette.nom === "Brioche d'essai");
t("série A : code de fiche lu", a && a.recette.code === "FR20");
t("série A : étapes de la page 2", a && a.recette.etapes.length === 3 && a.recette.etapes[0].startsWith("Pétrir"));
t("série A : ingrédients séparés", a && a.recette.ingredients.length === 4 && a.recette.ingredients[0].quantite === 250);
t("série A : temps lus", a && a.recette.temps_prepa === 30 && a.recette.temps_cuisson === 18);
t("série A : rien inventé (rendement absent)", a && a.recette.rendement === null && a.manquant.includes("rendement / nombre de parts"));

// 2. Série « Fiche recette / Formation » : titre sur plusieurs lignes, « Fiche recette » collé, rubrique collée
const serieB = [
  "Tarte d'essai pomme,", "coulis rouge", "Fiche recette", "Formation Cuisine", "",
  "Préparation poste de travail et matériel", "Matériel", "1 moule", "Ingrédients", "200 g de farine", "100 g de beurre",
  "Durée de préparation", "Préparation 20 minutes Progression", "Mélanger la farine et le beurre.", "Étaler la pâte.",
].join("\n");
const b = M.lireFicheStructuree(serieB, {});
t("série B lue (Progression collée en fin de ligne)", !!b);
t("série B : titre sur deux lignes", b && b.recette.nom === "Tarte d'essai pomme, coulis rouge");
t("série B : 2 étapes", b && b.recette.etapes.length === 2);
t("titre collé « …Fiche recette »", M.titreDeFiche("Crème d'essaiFiche recette\nFormation Pâtisserie\nPréparation poste de travail").nom === "Crème d'essai");
t("titre après « Formation Cuisine »", M.titreDeFiche("Fiche recette\nFormation Cuisine\nFoisonner un essai\n\nPréparation poste").nom === "Foisonner un essai");

// 2 bis. Tableau de valorisation de l'organisme : jamais des ingrédients ni des prix
const avecValo = serieB + "\n\nMatières premièresValorisation\nIngrédientsU123TotalPUHTPTHT\nEconomatKg€€\nFarineg2000,2000,800,16\nCoût T.HT1,21";
const v = M.lireFicheStructuree(avecValo, {});
t("valorisation ignorée", v && v.recette.ingredients.length === 2 && !JSON.stringify(v).includes("Economat"));

// 2 ter. Titres : rendement jamais dans le nom, « é » collé à « à » séparé ; étapes après l'encadré « Astuce de chef »
t("rendement exclu du titre", M.titreDeFiche("Glaçage d'essai\n2 entremets d'environ 20 cm\nPréparation poste").nom === "Glaçage d'essai");
t("« Base pour » exclu", M.titreDeFiche("Appareil d'essai\nBase pour 8-10 portions\nPréparation poste").nom === "Appareil d'essai");
t("« aromatiséeà » séparé", M.titreDeFiche("FICHE RECETTE 3\nCRÈME AROMATISÉEÀ LA VANILLE\nPréparation poste").nom === "Crème aromatisée à la vanille");
const pageAstuce = ["FICHE RECETTE 7", "MOELLEUX D'ESSAI", "Matériel", "→1 fouet", "Ingrédients", "→100 g de beurre", "→90 g de sucre", "Durée de préparation", "→Préparation : 10 minutes", "",
  "PÂTISSERIE · FICHES RECETTES2", "Astuce de chef", "→Démouler tiède.", "Réaliser l'appareil.", "→Crémer le beurre et le sucre.", "→Mouler.", "Cuisson", "→Cuire à 160°.", "Progression"].join("\n");
const pa = M.lireFicheStructuree(pageAstuce, {});
t("étapes après l'encadré astuce", pa && pa.recette.etapes.length >= 3 && pa.recette.astuces.join(" ").includes("Démouler") && !pa.recette.etapes.join(" ").includes("Démouler"));

// 3. Fiche de technique sans ingrédients
const tech = ["Cornet d'essai", "Fiche recette", "Formation Pâtisserie", "Matériel", "1 paire de ciseaux", "Durée de préparation", "Préparation 15 minutes Progression", "Couper un triangle.", "Enrouler le papier."].join("\n");
const c = M.lireFicheStructuree(tech, {});
t("fiche de technique lue", !!c && c.recette.ingredients.length === 0 && c.manquant.some(m => /aucun sur la fiche/.test(m)));

// 4. Titres indésirables
for (const x of ["PÂTISSERIE · FICHES RECETTES", "PÂTISSERIE · FICHES RECETTES1", "Fiche recette", "Crème ChiboustFiche recette", "Réaliser une marmelade, une", "Tarte crumble pomme banane,", "", null])
  t("titre indésirable : " + x, M.titreIndesirable(x));
for (const x of ["Paris-Brest", "Crème Chantilly", "Opéra"]) t("titre correct : " + x, !M.titreIndesirable(x));
t("casse : majuscules → phrase", M.titreDeFiche("FICHE RECETTE 9\nPARIS-BREST\nPréparation poste").nom === "Paris-Brest");

// 5. Document non culinaire : jamais lu comme une recette
t("document non culinaire refusé", M.lireFicheStructuree("# Dossier technique\nCREATE OR REPLACE FUNCTION x()\nrien d'une recette ici, aucune rubrique.".repeat(5), {}) === null);

console.log(`${ok}/${ok + ko}`);
if (ko) process.exit(1);
