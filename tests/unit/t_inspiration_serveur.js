// Synchronisation idées / veille (0183) : conversions sans perte, fusion appareil + serveur sans écrasement. Données inventées.
const path = require("path");
const { charger } = require("./charger_ts");
process.env.NEXT_PUBLIC_SUPABASE_URL = "http://x"; // avant le chargement (constante lue au chargement)
global.localStorage = { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = String(v); } };
const S = charger(path.join(__dirname, "../../src/modules/food/inspirationServeur.ts"));
let ok = 0, ko = 0; const t = (n, c) => { if (c) ok++; else { ko++; console.log("ÉCHEC :", n); } };
const idee = { ref: "ADA-T-1", lot: "T", titre: "Riz test au bœuf épicé", famille: "autre", categorie: "Plat", poles: ["bellafood"], composantsCites: ["riz", "bœuf"], note: "n", sources: ["s"], eligibilite: "a_verifier", motifs: ["dosage non testé"],
  origine: { type: "adaptation", ref: "T-1", titreSource: "Riz au chorizo", substitutions: [{ produit: "Chorizo", par: "bœuf épicé" }] } };
const l = S.versLigneIdee(idee, "ecartee");
t("idée → ligne : colonnes de 0183 seulement", Object.keys(l).sort().join() === "categorie,composants_cites,eligibilite,etat,famille,lot,motifs,note,poles,ref,sources,titre");
const r = S.depuisLigneIdee(JSON.parse(JSON.stringify(l)));
t("aller-retour sans perte (origine et substitutions comprises)", JSON.stringify(r.idee) === JSON.stringify(idee) && r.etat === "ecartee");
const v = { ref: "V-1", lot: "T", titre: "Forfait tiers", famille: "menu_evenementiel", categorie: "", poles: [], prixEur: null, prixSource: 6590, uniteSource: "frs", deviseIso: null, conditionnement: null, date: "2021-12-25", historique: true, source: "x", eligibilite: "a_etudier", motifs: [], forfait: true };
const lv = S.versLigneVeille(v);
t("veille « frs » : aucun prix converti, devise inconnue, jamais publiable", lv.prix_eur === null && lv.prix_source === 6590 && lv.unite_source === "frs" && lv.devise_iso === null && lv.publication_autorisee === false);
t("veille : aller-retour sans perte", JSON.stringify(S.depuisLigneVeille(JSON.parse(JSON.stringify(lv)))) === JSON.stringify(v));
t("date non ISO → null (jamais inventée)", S.versLigneVeille({ ...v, date: "Noël 2021" }).date_tarif === null);
// Fusion
const local = { idees: [idee, { ...idee, ref: "I-LOC", origine: undefined }], veille: [v, { ...v, ref: "V-LOC" }], etats: { "ADA-T-1": "fiche_creee", "I-LOC": "ecartee" } };
const serveur = { idees: [{ idee: { ...idee, titre: "Titre serveur" }, etat: "a_developper" }, { idee: { ...idee, ref: "I-SRV" }, etat: "ecartee" }], veille: [v] };
const p = S.planSynchro(local, serveur);
t("seules les idées absentes du serveur sont envoyées", p.envoyerIdees.map(i => i.ref).join() === "I-LOC" && p.envoyerVeille.map(x => x.ref).join() === "V-LOC");
t("conflit : la ligne serveur est gardée (titre)", p.memoire.idees.find(i => i.ref === "ADA-T-1").titre === "Titre serveur");
t("état plus avancé de l'appareil reporté (fiche créée)", p.etatsAReporter.length === 1 && p.etatsAReporter[0].etat === "fiche_creee" && p.memoire.etats["ADA-T-1"] === "fiche_creee");
t("état serveur gardé si l'appareil n'a rien de plus avancé", p.memoire.etats["I-SRV"] === "ecartee");
t("vue fusionnée sans perte : 3 idées, 2 veilles", p.memoire.idees.length === 3 && p.memoire.veille.length === 2 && p.memoire.etats["I-LOC"] === "ecartee");
const p2 = S.planSynchro(p.memoire, { idees: p.memoire.idees.map(i => ({ idee: i, etat: p.memoire.etats[i.ref] })), veille: p.memoire.veille });
t("second passage : rien à envoyer", !p2.envoyerIdees.length && !p2.envoyerVeille.length && !p2.etatsAReporter.length);
const p3 = S.planSynchro({ idees: [], veille: [], etats: {} }, serveur);
t("nouvel appareil : reçoit tout le serveur", p3.memoire.idees.length === 2 && !p3.envoyerIdees.length);
// Synchronisation réseau simulée
(async () => {
  let posts = [], patchs = [];
  const S2 = S;
  localStorage.setItem("bellaia.food.inspiration.v1", JSON.stringify(local));
  global.fetch = async (url, init = {}) => { const m = init.method || "GET";
    if (m === "GET") return { ok: true, status: 200, text: async () => JSON.stringify(/food_idees/.test(url) ? [S.versLigneIdee({ ...idee, titre: "Titre serveur" }, "a_developper")] : [lv]) };
    if (m === "POST") { posts.push({ url, body: JSON.parse(init.body), prefer: init.headers.Prefer }); return { ok: true, status: 201, text: async () => "" }; }
    if (m === "PATCH") { patchs.push({ url, body: JSON.parse(init.body) }); return { ok: true, status: 204, text: async () => "" }; } };
  const r1 = await S2.synchroniser();
  t("synchro : envoi sans écrasement (on_conflict=ref, ignore-duplicates)", posts.length === 2 && posts.every(p => /on_conflict=ref/.test(p.url) && /ignore-duplicates/.test(p.prefer)));
  t("synchro : état avancé reporté par PATCH", patchs.length === 1 && patchs[0].body.etat === "fiche_creee");
  t("synchro : mode serveur, copie locale conservée et complète", r1.etat.mode === "serveur" && JSON.parse(localStorage.getItem("bellaia.food.inspiration.v1")).idees.length === 2);
  global.fetch = async () => { throw new Error("hors ligne"); };
  const avant = localStorage.getItem("bellaia.food.inspiration.v1");
  const r2 = await S2.synchroniser();
  t("hors ligne : copie locale intacte, jamais « 0 », raison donnée", r2.etat.mode === "local" && /injoignable/.test(r2.etat.raison) && localStorage.getItem("bellaia.food.inspiration.v1") === avant && r2.memoire.idees.length === 2);
  global.fetch = async () => ({ ok: false, status: 404, text: async () => '{"code":"PGRST205"}' });
  t("table absente : copie de l'appareil", (await S2.synchroniser()).etat.mode === "local");
  console.log(`${ok}/${ok + ko}`); process.exit(ko ? 1 : 0);
})();
