// Relecture sans IA de la bibliothèque culinaire : règles de décision (aucune suppression, aucun doublon, aucune retouche écrasée).
const path = require("path");
const { charger } = require("./charger_ts");
const R = charger(path.join(__dirname, "../../src/modules/food/relectureBiblio.ts"));
let ok = 0, ko = 0; const t = (n, c) => { if (c) ok++; else { ko++; console.log("ÉCHEC :", n); } };
const T = "x".repeat(200);
t("IA nécessaire : relisible", R.relecturePossible({ etat: "suspendu", texte_extrait: T }));
t("faux doublon non relié : relisible", R.relecturePossible({ etat: "doublon", recette_id: null, texte_extrait: T }));
t("doublon déjà relié : non", !R.relecturePossible({ etat: "doublon", recette_id: "r1", texte_extrait: T }));
t("à valider avec recette : relisible", R.relecturePossible({ etat: "a_valider", recette_id: "r1", texte_extrait: T }));
t("à valider sans recette (Bella'Food) : non", !R.relecturePossible({ etat: "a_valider", recette_id: null, texte_extrait: T, espace: "BELLAFOOD" }));
t("erreur : jamais par relecture", !R.relecturePossible({ etat: "erreur", texte_extrait: T }));
t("validée : jamais", !R.relecturePossible({ etat: "valide", recette_id: "r1", texte_extrait: T }));
t("texte trop court : non", !R.relecturePossible({ etat: "suspendu", texte_extrait: "court" }));

t("nom d'en-tête remplacé", R.nomCorrige("PÂTISSERIE · FICHES RECETTES1", "Caramel d'essai") === "Caramel d'essai");
t("« …Fiche recette » remplacé", R.nomCorrige("Génoise d'essaiFiche recette", "Génoise d'essai") === "Génoise d'essai");
t("titre coupé complété", R.nomCorrige("Tarte d'essai pomme,", "Tarte d'essai pomme, coulis rouge") === "Tarte d'essai pomme, coulis rouge");
t("nom correct gardé", R.nomCorrige("Opéra", "Opéra") === null && R.nomCorrige("Opéra", "Autre chose") === null);
t("jamais un en-tête comme nouveau nom", R.nomCorrige("PÂTISSERIE · FICHES RECETTES", "Fiche recette") === null);

const base = { id: "r1", nom: "PÂTISSERIE · FICHES RECETTES", statut: "a_valider", created_at: "2026-12-26T12:00:00Z", updated_at: "2026-12-26T12:00:00Z", ingredients: [1], etapes: ["a"] };
const lu = { nom: "Fondant d'essai", ingredients: [1, 2, 3], etapes: ["a", "b"] };
let d = R.decisionRelecture(base, lu, false);
t("intacte + meilleure lecture : nom et contenu", d.nom === "Fondant d'essai" && d.contenu === true);
d = R.decisionRelecture({ ...base, updated_at: "2026-12-27T08:00:00Z" }, lu, false);
t("retouchée : nom seul, contenu conservé", d.nom === "Fondant d'essai" && d.contenu === false);
d = R.decisionRelecture({ ...base, statut: "actif" }, lu, false);
t("validée : rien", d.nom === null && d.contenu === false);
d = R.decisionRelecture({ ...base, nom: "Fondant d'essai", ingredients: [1, 2, 3, 4], etapes: ["a"] }, lu, false);
t("lecture qui perdrait un ingrédient : contenu conservé", d.contenu === false);
d = R.decisionRelecture(base, lu, true);
t("nom déjà pris ailleurs : suffixe, pas de doublon de nom", d.nom === "Fondant d'essai — fiche Massena");
console.log(`${ok}/${ok + ko}`); if (ko) process.exit(1);
