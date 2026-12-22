// Budget IA : la réservation est un MAJORANT du coût réel (aucun dépassement du plafond par sous-estimation).
const path = require("path"); const { charger } = require("./charger_ts");
const U = charger(path.join(__dirname, "../../src/lib/iaUsage.ts"));
let ok = 0, ko = 0; const t = (n, c) => { c ? ok++ : (ko++, console.log("❌ " + n)); };
const lim = { appels_jour: 200, budget_mensuel_eur: 20, alerte_pct: 80, prix_entree_mtok: 3, prix_sortie_mtok: 15, suspendu: false };
t("1 majorant : au moins un jeton par caractère + marge", U.majorantJetons(60000) === 61000 && U.majorantJetons(0) === 1000 && U.majorantJetons(-5) === 1000);
// pire cas réaliste : 1 jeton par caractère, sortie au maximum autorisé
for (const car of [10, 5000, 59999]) {
  const reserve = U.coutEstime(lim, U.majorantJetons(car), 1024), reelMax = U.coutEstime(lim, car + 1000, 1024);
  t(`2 réservation ≥ coût réel maximal (${car} caractères)`, reserve >= reelMax);
}
t("3 l'ancienne estimation (caractères / 3,5) sous-estimait le pire cas", U.coutEstime(lim, 60000 / 3.5, 1024) < U.coutEstime(lim, 60000, 1024));
t("4 coût d'une réservation de conversation pleine bornée (< 0,25 €)", U.coutEstime(lim, U.majorantJetons(60000), 1024) < 0.25);
console.log(`t_budget_ia : ${ok}/${ok + ko}`); process.exit(ko ? 1 : 0);
