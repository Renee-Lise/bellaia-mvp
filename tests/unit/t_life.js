// Bellaïa Life : règles pures et stockage (compte / appareil / hors ligne).
const path = require("path"); const { charger } = require("./charger_ts");
const R = charger(path.join(__dirname, "../../src/modules/life/regles.ts"));
const S = charger(path.join(__dirname, "../../src/modules/life/stockage.ts"));
let ok = 0, ko = 0; const t = (n, c) => { c ? ok++ : (ko++, console.log("❌ " + n)); };
const E = (espace, titre, donnees = {}, echeance = null, statut = "actif", id = Math.random().toString(36).slice(2)) => ({ id, espace, titre, donnees, echeance, statut });
const J = "2026-12-23"; // mercredi
t("1 jour Guyane (UTC−3)", R.jourGuyane(new Date("2026-12-23T02:00:00Z")) === "2026-12-22");
t("2 valider : titre requis", R.valider({ espace: "courses", titre: " ", donnees: {}, echeance: null }).length === 1);
t("3 valider : budget sans sens ni mois refusé", R.valider({ espace: "budget", titre: "x", donnees: { montant: 5 }, echeance: null }).length === 2);
t("4 valider : montant négatif refusé", R.valider({ espace: "budget", titre: "x", donnees: { sens: "depense", montant: -1, mois: "2026-12" }, echeance: null }).some(e => /Montant/.test(e)));
t("5 valider : routine sans jour refusée", R.valider({ espace: "routines", titre: "Bain", donnees: { jours: [] }, echeance: null }).length === 1);
t("6 valider : date invalide refusée", R.valider({ espace: "demarches", titre: "CAF", donnees: {}, echeance: "2026-13-40" }).length === 1);
t("7 samedi jamais ajouté d'office", JSON.stringify(R.joursRoutine([1, 6])) === "[1]" && JSON.stringify(R.joursRoutine(undefined)) === "[1,2,3,4,5]" && JSON.stringify(R.joursRoutine([6], true)) === "[6]");
const els = [
  E("budget", "Salaire", { sens: "revenu", montant: 1800, recurrent: true }),
  E("budget", "Courses", { sens: "depense", montant: 420.5, categorie: "Courses", mois: "2026-12" }),
  E("budget", "Cantine", { sens: "depense", montant: 90, categorie: "École", mois: "2026-12" }),
  E("budget", "Plafond courses", { sens: "plafond", montant: 400, categorie: "Courses" }),
  E("budget", "Vieux", { sens: "depense", montant: 999, categorie: "Courses", mois: "2026-11" }),
  E("courses", "Riz", { rayon: "Épicerie" }), E("courses", "Bananes", { rayon: "Fruits et légumes" }), E("courses", "Lait", { rayon: "Crèmerie" }, null, "fait"),
  E("routines", "Devoirs", { jours: [1, 2, 3, 4, 5], moment: "soir" }), E("routines", "Petit-déjeuner", { jours: [3], moment: "matin", faitLe: J }), E("routines", "Marché", { jours: [6], moment: "matin" }),
  E("demarches", "Renouvellement CAF", { organisme: "CAF" }, "2026-12-20"), E("demarches", "Inscription cantine", {}, "2026-12-28"), E("demarches", "Passeport", {}, "2027-03-01"), E("demarches", "Sans date", {}),
  E("famille", "Enfant A", { role: "enfant", rdv: [{ date: "2026-12-24", libelle: "Pédiatre" }, { date: "2027-02-01", libelle: "Loin" }] }),
];
const b = R.bilanBudget(els, "2026-12");
t("8 budget : revenus récurrents + dépenses du mois seulement", b.revenus === 1800 && b.depenses === 510.5 && b.reste === 1289.5);
t("9 budget : dépassement de plafond signalé", b.parCategorie.find(c => c.categorie === "Courses").depassement === 20.5 && b.alertes.length === 1);
t("10 budget : dépenses > revenus signalées en premier", R.bilanBudget([E("budget", "x", { sens: "depense", montant: 50, mois: "2026-12" })], "2026-12").alertes[0].startsWith("Dépenses supérieures"));
const g = R.groupesCourses(els);
t("11 courses : groupées par rayon dans l'ordre du magasin", g.map(x => x.rayon).join("|") === "Fruits et légumes|Crèmerie|Épicerie");
t("12 courses : doublon détecté (casse et accents ignorés)", !!R.doublonCourse(els, " riz ") && !R.doublonCourse(els, "Lait"));
const rj = R.routinesDuJour(els, J);
t("13 routines du jour (mercredi), ordre matin → soir, état fait", rj.map(r => r.titre).join("|") === "Petit-déjeuner|Devoirs" && rj[0].faite && !rj[1].faite);
t("14 routine du samedi uniquement si choisie", R.routinesDuJour(els, "2026-12-26").map(r => r.titre).join() === "Marché");
const d = R.demarchesTriees(els, J);
t("15 démarches : retard, semaine, plus tard, sans date", d.map(x => x.urgence).join() === "en_retard,cette_semaine,plus_tard,sans_date");
t("16 rendez-vous à venir dans l'horizon", JSON.stringify(R.prochainsRendezVous(els, J, 14).map(r => r.libelle)) === '["Pédiatre"]');
const s = R.syntheseJour(els, J); const ph = R.phraseJour(s);
t("17 synthèse du jour", s.routines.length === 2 && s.demarches.length === 2 && s.coursesRestantes === 2 && !s.sabbat);
t("18 phrase lue par la voix : routines, démarches, rdv, courses, budget, alerte", /1 routine aujourd'hui : Devoirs/.test(ph) && /1 démarche en retard/.test(ph) && /Pédiatre pour Enfant A, demain/.test(ph) && /2 articles/.test(ph) && /reste 1 289,50/.test(ph.replace(/\u202f|\u00a0/g, " ")) && /plafond dépassé/.test(ph));
t("19 sabbat annoncé, rien ajouté", /sabbat/.test(R.phraseJour(R.syntheseJour(els, "2026-12-26"))));
// ── stockage ──
const mem = () => { const m = new Map(); return { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), m }; };
const apiOk = (rows = []) => { const log = []; return { log, select: async () => rows, insert: async (tb, r) => { log.push(["insert", r]); return (Array.isArray(r) ? r : [r]).map((x, i) => ({ id: "srv" + i, ...x })); }, update: async (tb, id, p) => { log.push(["update", id, p]); return []; }, remove: async (tb, id) => { log.push(["remove", id]); } }; };
const apiAbsente = { select: async () => { throw new Error('relation "life_elements" does not exist (42P01)'); } };
const apiPanne = { select: async () => { throw new Error("Failed to fetch"); } };
(async () => {
  const L = mem();
  let c = await S.charger(apiAbsente, L);
  t("20 table absente → appareil seulement", c.mode === "appareil" && c.elements.length === 0);
  const a = await S.ajouter(apiAbsente, L, "appareil", { espace: "courses", titre: "Riz", donnees: {}, echeance: null, statut: "actif" });
  await S.modifier(apiAbsente, L, "appareil", a.id, { statut: "fait" });
  c = await S.charger(apiAbsente, L);
  t("21 appareil : ajout puis modification conservés", c.elements.length === 1 && c.elements[0].statut === "fait");
  const api = apiOk([{ id: "x1", espace: "courses", titre: "Riz", donnees: {}, echeance: null, statut: "fait" }]);
  c = await S.charger(api, L);
  t("22 compte : lecture + saisies locales à transférer signalées", c.mode === "compte" && c.elements.length === 1 && c.locauxATransferer === 1);
  await S.ajouter(apiAbsente, L, "appareil", { espace: "demarches", titre: "CAF", donnees: {}, echeance: "2026-12-30", statut: "actif" });
  const n = await S.transfererVersCompte(api, L, c.elements);
  t("23 transfert sans doublon puis effacement local", n === 1 && api.log.filter(x => x[0] === "insert").length === 1 && L.getItem(S.CLE_APPAREIL) === null);
  c = await S.charger(apiPanne, L);
  t("24 réseau en panne → dernières données connues, datées (jamais vide)", c.mode === "hors_ligne" && c.elements.length === 1 && !!c.depuis);
  let refus = false; try { await S.ajouter(apiPanne, L, "hors_ligne", { espace: "courses", titre: "x", donnees: {}, echeance: null, statut: "actif" }); } catch { refus = true; }
  t("25 hors ligne : écriture refusée explicitement (aucune perte silencieuse)", refus);
  await S.modifier(api, L, "compte", "x1", { statut: "actif", id: "pirate", espace: "budget" });
  const up = api.log.find(x => x[0] === "update");
  t("26 compte : seules les colonnes autorisées sont modifiées", up && !("id" in up[2]) && !("espace" in up[2]) && up[2].statut === "actif");
  console.log(`t_life : ${ok}/${ok + ko}`); process.exit(ko ? 1 : 0);
})();
