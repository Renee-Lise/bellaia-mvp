// Intelligence centrale ↔ Bellaïa Life : compréhension, réponse, exécution contrôlée (après confirmation seulement).
const path = require("path"); const { charger } = require("./charger_ts");
const L = charger(path.join(__dirname, "../../src/modules/assistant/lifeIntentions.ts"));
let ok = 0, ko = 0; const t = (n, c) => { if (c) ok++; else { ko++; console.log("ÉCHEC", n); } };
const J = "2026-12-23";
// Compréhension
let i = L.comprendreLife("Ajoute du riz à la liste de courses", J);
t("courses riz", i && i.type === "life_ajout" && i.espace === "courses" && i.titre === "riz");
i = L.comprendreLife("Bellaïa, mets des œufs sur ma liste de courses", J);
t("courses œufs (accents conservés)", i && i.titre === "œufs");
i = L.comprendreLife("Note une démarche renouveler le passeport avant le 10 mars", J);
t("démarche + date année suivante", i && i.espace === "demarches" && i.titre === "renouveler le passeport" && i.echeance === "2027-03-10");
i = L.comprendreLife("note une démarche assurance habitation", J);
t("démarche sans date", i && i.echeance === null && i.titre === "assurance habitation");
t("journée perso", L.comprendreLife("Ma journée perso", J)?.type === "life_jour");
t("phrase pro non captée", L.comprendreLife("Quelles sont les commandes du jour ?", J) === null);
t("brief pro non capté", L.comprendreLife("qu'est-ce que j'ai aujourd'hui", J) === null);
t("31 février refusé", L.echeanceDe(31, 1, 2027, J) === null);
// Réponse : proposition à confirmer, jamais d'écriture directe
let r = L.repondreLife({ type: "life_ajout", espace: "courses", titre: "riz", echeance: null }, [], J);
t("confirmation demandée", !!r.confirmer && r.confirmer.action.element.espace === "courses" && r.confirmer.action.element.titre === "Riz");
r = L.repondreLife({ type: "life_ajout", espace: "courses", titre: "riz", echeance: null }, [{ id: "1", espace: "courses", titre: "Riz", donnees: {}, echeance: null, statut: "actif" }], J);
t("doublon : rien proposé", !r.confirmer && /déjà/.test(r.texte));
r = L.repondreLife({ type: "life_jour" }, null, J);
t("lecture impossible ≠ vide", /n'arrive pas/.test(r.texte));
r = L.repondreLife({ type: "life_jour" }, [], J);
t("journée vide lisible", typeof r.texte === "string" && r.texte.length > 5);
// Exécution
const mem = () => { const m = {}; return { getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = v; }, removeItem: k => { delete m[k]; }, m }; };
const act = { type: "life_ajout", element: { espace: "courses", titre: "Riz", donnees: { rayon: "Autre" }, echeance: null, statut: "actif" } };
(async () => {
  let ins = [];
  const compte = { select: async () => [], insert: async (tb, row) => { ins.push([tb, row]); return [{ id: "x", ...row }]; }, update: async () => [], remove: async () => null };
  let e = await L.executerLife(compte, mem(), act);
  t("compte : inséré dans life_elements", e.ok && ins.length === 1 && ins[0][0] === "life_elements" && /compte/.test(e.texte));
  t("aucun propriétaire transmis (défaut serveur auth.uid())", !("proprietaire" in ins[0][1]));
  const absente = { ...compte, select: async () => { throw new Error('relation "life_elements" does not exist'); } };
  const st = mem(); e = await L.executerLife(absente, st, act);
  t("appareil si table absente", e.ok && /appareil/.test(e.texte) && JSON.parse(st.m.bellaia_life_v1).length === 1);
  const hors = { ...compte, select: async () => { throw new Error("Failed to fetch"); } };
  ins = []; e = await L.executerLife(hors, mem(), act);
  t("hors ligne : rien écrit, dit vrai", !e.ok && ins.length === 0 && /hors ligne/.test(e.texte));
  const plein = { ...compte, select: async () => [{ id: "1", espace: "courses", titre: "riz", statut: "actif" }] };
  ins = []; e = await L.executerLife(plein, mem(), act);
  t("doublon revérifié à l'exécution", !e.ok && ins.length === 0);
  e = await L.executerLife(compte, mem(), { type: "life_ajout", element: { ...act.element, titre: "" } });
  t("validation avant écriture", !e.ok && /rien enregistré/.test(e.texte));
  const panne = { ...compte, insert: async () => { throw new Error("permission denied"); } };
  e = await L.executerLife(panne, mem(), act);
  t("échec d'insertion jamais présenté comme fait", !e.ok && /rien enregistré/.test(e.texte));
  console.log(`assistant ↔ Life : ${ok}/${ok + ko}`); process.exit(ko ? 1 : 0);
})();
