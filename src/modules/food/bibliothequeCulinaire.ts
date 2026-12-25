// ═══════════════════════════════════════════════════════════
// Bibliothèque culinaire centrale — import global en une seule confirmation.
//  • Un seul fichier (ou plusieurs, mélangés) : lots de recettes, idées, veille, ou paquet global.
//  • Plan unique : fiches à créer (brouillon privé), rattachements sans écrasement, idées de variantes,
//    adaptations ORIGINALES des fiches refusées (sources intactes), idées et veille (espace séparé).
//  • Univers : une fiche peut appartenir à plusieurs univers sans être dupliquée ; le bilan le dit.
// Règles pures, sans réseau ni IA. Aucune publication, aucun prix, aucun catalogue.
// ═══════════════════════════════════════════════════════════
import { planImport, lireLot, ingredientsDe, categorieDe, polesDe, EXCLUS, A_VERIFIER, POLES,
  type Lot, type RecetteSource, type Decision, type Existante, type Pole } from "./lotsRecettes";
import { lireInspiration, fusionner, controlerTitre, famille, type Idee, type Veille, type Inspiration } from "./ideesVeille";

// ── Fichiers acceptés ─────────────────────────────────────────
export const FORMAT_GLOBAL = "bellaia_import_global";
export type Paquet = { lots: Lot[]; inspirations: Inspiration[] };
export function lireFichier(texte: string): Paquet {
  let d: any;
  try { d = JSON.parse(texte); } catch { throw new Error("Fichier illisible (JSON attendu)."); }
  if (d && d.format === FORMAT_GLOBAL) {
    if (!Array.isArray(d.lots) || !Array.isArray(d.inspirations)) throw new Error("Paquet global incomplet : « lots » et « inspirations » attendus.");
    return { lots: d.lots.map((l: any) => lireLot(JSON.stringify(l))), inspirations: d.inspirations.map((i: any) => lireInspiration(JSON.stringify(i))) };
  }
  if (d && Array.isArray(d.recettes)) return { lots: [lireLot(texte)], inspirations: [] };
  return { lots: [], inspirations: [lireInspiration(texte)] };
}
// Plusieurs fichiers : un lot repris deux fois n'est compté qu'une fois (clé = nom du lot).
export function reunir(paquets: Paquet[]): Paquet {
  const lots = new Map<string, Lot>(); const insp: Inspiration[] = [];
  for (const p of paquets) { for (const l of p.lots) lots.set(l.lot, l); insp.push(...p.inspirations); }
  return { lots: Array.from(lots.values()), inspirations: insp };
}
export const sourceDe = (lots: Lot[], ref: string): { lot: string; r: RecetteSource } | null => {
  for (const l of lots) { const r = l.recettes.find(x => x.ref_import === ref); if (r) return { lot: l.lot, r }; }
  return null;
};

// ── Variante sans formule distincte → idée ────────────────────
export function ideeVariante(r: RecetteSource, lot: string, de: { ref: string; titre: string }): Idee {
  const c = controlerTitre(r.titre);
  return { ref: `VAR-${r.ref_import}`, lot, titre: `${r.titre} (variante de « ${de.titre} »)`, famille: famille(r.titre, r.categorie), categorie: r.categorie || "",
    poles: polesDe(r), composantsCites: Array.from(new Set(ingredientsDe(r).map(i => i.nom))),
    note: `Mêmes ingrédients que ${de.ref} dans la source : reste une idée de variante jusqu'à validation d'une formule distincte. Aucun dosage proposé.`,
    sources: [`${lot}:${r.ref_import} (source privée intacte)`], eligibilite: c.eligibilite === "non_eligible" ? "non_eligible" : "a_verifier",
    motifs: [...c.motifs, "Variante : formule distincte à établir et tester avant toute fiche"], origine: { type: "variante", ref: de.ref, titreSource: de.titre } };
}

// ── Adaptations originales des fiches refusées (source jamais modifiée) ──
// Chaque règle : produit exclu → remplacement compatible, et reformulation du titre. Dosages NON testés.
type Regle = { re: RegExp; par: string; titre: [RegExp, string][]; suffixe: string };
export const ADAPTATIONS: Regle[] = [
  { re: /jambon/i, par: "blanc de dinde cuit (sans porc, composition à vérifier)", titre: [[/au jambon/i, "à la dinde"], [/jambon/i, "dinde"]], suffixe: "à la dinde" },
  { re: /lardons?|\blard\b|bacon|pancetta/i, par: "dés de dinde fumée (sans porc, composition à vérifier)", titre: [[/aux lardons|au bacon|au lard/i, "à la dinde fumée"]], suffixe: "à la dinde fumée" },
  { re: /chorizo|saucisses?/i, par: "dés de bœuf épicés au paprika fumé", titre: [[/au chorizo|aux saucisses|à la saucisse/i, "au bœuf épicé"]], suffixe: "au bœuf épicé" },
  { re: /canard|magret/i, par: "poulet rôti", titre: [[/au canard|au magret/i, "au poulet rôti"]], suffixe: "au poulet rôti" },
  { re: /foie gras/i, par: "terrine de volaille", titre: [[/au foie gras/i, "à la terrine de volaille"]], suffixe: "à la terrine de volaille" },
  { re: /porc|cochon/i, par: "volaille ou bœuf", titre: [[/au porc|de porc/i, "à la volaille"]], suffixe: "à la volaille" },
  { re: /saindoux|rillettes/i, par: "beurre ou huile neutre", titre: [], suffixe: "" },
  { re: /bi[eè]res?/i, par: "eau gazeuse (légèreté de la pâte)", titre: [[/à la bière( blonde| brune| ambrée)?/i, "à l'eau pétillante"]], suffixe: "à l'eau pétillante" },
  { re: /\bvins?\b|champagne|cidre|porto|marsala/i, par: "jus de raisin ou jus de pomme pétillant selon l'usage", titre: [[/au vin( rouge| blanc)?|au champagne|au cidre|au porto/i, ""]], suffixe: "sans alcool" },
  { re: /rhum|whisky|vodka|cognac|calvados|armagnac|kirsch|liqueurs?|amaretto|baileys|grand marnier|cointreau|alcool/i, par: "arôme sans alcool (vanille en poudre, café, amande) ou sirop", titre: [[/type liqueur|façon liqueur/i, "façon"], [/\b(au |à la )?(rhum|whisky|liqueurs?|kirsch|cognac)\b/i, ""]], suffixe: "sans alcool" },
];
const PRECAUTIONS: [RegExp, string][] = [
  [/extrait de vanille|ar[oô]me vanille|vanille liquide/i, "vanille en poudre ou gousse (sans alcool)"],
  [/g[ée]latine/i, "agar-agar (dosage à établir par essai)"],
];
export function adaptationDe(r: RecetteSource, lot: string): Idee | null {
  const ings = ingredientsDe(r);
  const exclus = ings.filter(i => EXCLUS.test(i.nom.replace(/vinaigre (de |d')?\S+/gi, "")));
  const base = r.titre.split(/\s+[—–-]\s+(référence|source)/i)[0].trim();
  const regles = ADAPTATIONS.filter(g => exclus.some(i => g.re.test(i.nom)) || g.re.test(base));
  if (!regles.length) return null; // refus pour une autre raison (marquage du lot) : pas d'adaptation automatique
  const substitutions = [
    ...exclus.map(i => ({ produit: i.nom, par: (regles.find(g => g.re.test(i.nom)) || regles[0]).par })),
    ...ings.flatMap(i => PRECAUTIONS.filter(([re]) => re.test(i.nom)).map(([, par]) => ({ produit: i.nom, par }))),
  ];
  let titre = base; let change = false;
  for (const g of regles) for (const [re, rempl] of g.titre) if (re.test(titre)) { titre = titre.replace(re, rempl); change = true; }
  if (!change) titre = `${titre.replace(/\s+classique$/i, "")} ${regles[0].suffixe}`.trim();
  if (regles.some(g => g.suffixe === "sans alcool") && !/sans alcool/i.test(titre)) titre = `${titre}, sans alcool`;
  titre = titre.replace(/\s{2,}/g, " ").replace(/\s+,/g, ",").trim();
  const c = controlerTitre(titre);
  if (c.eligibilite === "non_eligible") titre = `Adaptation de ${r.ref_import}`;
  const remplace = (nom: string) => substitutions.find(s => s.produit === nom)?.par || nom;
  return { ref: `ADA-${r.ref_import}`, lot, titre, famille: famille(titre, r.categorie), categorie: r.categorie || "", poles: polesDe({ titre, categorie: r.categorie, pole_suggere: r.pole_suggere }),
    composantsCites: Array.from(new Set(ings.map(i => remplace(i.nom)))),
    note: `Adaptation originale proposée à partir de ${r.ref_import} (source privée intacte). Dosages non testés : essai, sanitaire et validation de la fondatrice requis.`,
    sources: [`${lot}:${r.ref_import} (source privée intacte, non éligible en l'état)`], eligibilite: "a_verifier",
    motifs: ["Adaptation proposée : dosage non testé, essai et validation requis", ...substitutions.map(s => `Remplacer « ${s.produit} » par ${s.par}`),
      ...A_VERIFIER.filter(([re]) => substitutions.some(s => re.test(s.par))).map(([, m]) => m)],
    origine: { type: "adaptation", ref: r.ref_import, titreSource: r.titre, substitutions } };
}

// ── Bilans (comptages explicites, une fiche peut avoir plusieurs univers) ──
const BOISSONS = new Set(["mocktail", "cocktail", "smoothie", "milkshake", "boisson", "jus", "the_glace"]);
export type BilanUnivers = { fiches: number; parUnivers: Record<Pole, number>; seul: Record<Pole, number>; plusieurs: number };
export function bilanUnivers(liste: { poles: Pole[] }[]): BilanUnivers {
  const z = (): Record<Pole, number> => ({ bellafood: 0, vildor: 0, bellaevents: 0 });
  const b: BilanUnivers = { fiches: liste.length, parUnivers: z(), seul: z(), plusieurs: 0 };
  for (const x of liste) { const u = Array.from(new Set(x.poles)); for (const p of u) b.parUnivers[p]++; if (u.length === 1) b.seul[u[0]]++; else if (u.length > 1) b.plusieurs++; }
  return b;
}
export const texteUnivers = (b: BilanUnivers) =>
  `${b.fiches} fiche(s) distincte(s) : ${(Object.keys(POLES) as Pole[]).map(p => `${POLES[p]} ${b.parUnivers[p]}`).join(", ")}` +
  (b.plusieurs ? ` (${b.plusieurs} fiche(s) rattachée(s) à plusieurs univers, comptée(s) dans chacun, jamais dupliquée(s))` : "");

export type PlanGlobal = {
  decisions: Decision[]; idees: Idee[]; veille: Veille[];
  compteurs: { sources: number; creer: number; rattacher: number; idee_variante: number; a_arbitrer: number; refusee: number; deja_importee: number;
    adaptations: number; ideesFichiers: number; ideesNouvelles: number; ideesDeja: number; veilleFichiers: number; veilleNouvelle: number; veilleDeja: number };
  univers: BilanUnivers; boissons: { total: number; parLot: Record<string, number>; parCategorie: Record<string, number> };
  parLot: Record<string, Record<Decision["action"], number>>;
};
export function planGlobal(p: Paquet, existantes: Existante[], memoire: { idees: Idee[]; veille: Veille[] }): PlanGlobal {
  const decisions = planImport(p.lots, existantes);
  const variantes: Idee[] = []; const adaptations: Idee[] = [];
  for (const d of decisions) {
    const s = sourceDe(p.lots, d.ref); if (!s) continue;
    if (d.action === "idee_variante" && d.variante_de) { const de = sourceDe(p.lots, d.variante_de); variantes.push(ideeVariante(s.r, s.lot, { ref: d.variante_de, titre: de?.r.titre || d.variante_de })); }
    if (d.action === "refusee") { const a = adaptationDe(s.r, s.lot); if (a) adaptations.push(a); }
  }
  const ideesFichiers = p.inspirations.flatMap(i => i.idees); const veilleFichiers = p.inspirations.flatMap(i => i.veille);
  const fi = fusionner(memoire.idees, [...ideesFichiers, ...variantes, ...adaptations]); const fv = fusionner(memoire.veille, veilleFichiers);
  const n = (a: Decision["action"]) => decisions.filter(d => d.action === a).length;
  const aCreer = decisions.filter(d => d.action === "creer").map(d => sourceDe(p.lots, d.ref)!).filter(Boolean);
  const boissons = { total: 0, parLot: {} as Record<string, number>, parCategorie: {} as Record<string, number> };
  for (const { lot, r } of aCreer) { const c = categorieDe(r); if (!BOISSONS.has(c)) continue; boissons.total++; boissons.parLot[lot] = (boissons.parLot[lot] || 0) + 1; boissons.parCategorie[c] = (boissons.parCategorie[c] || 0) + 1; }
  const parLot: PlanGlobal["parLot"] = {};
  for (const d of decisions) { const l = sourceDe(p.lots, d.ref)?.lot || "?"; parLot[l] = parLot[l] || ({} as any); parLot[l][d.action] = (parLot[l][d.action] || 0) + 1; }
  return {
    decisions, idees: fi.liste, veille: fv.liste, parLot,
    compteurs: { sources: decisions.length, creer: n("creer"), rattacher: n("rattacher"), idee_variante: n("idee_variante"), a_arbitrer: n("a_arbitrer"), refusee: n("refusee"),
      deja_importee: n("deja_importee"), adaptations: adaptations.length, ideesFichiers: ideesFichiers.length, ideesNouvelles: fi.ajoutes, ideesDeja: fi.deja,
      veilleFichiers: veilleFichiers.length, veilleNouvelle: fv.ajoutes, veilleDeja: fv.deja },
    univers: bilanUnivers(aCreer.map(({ r }) => ({ poles: polesDe(r) }))), boissons,
  };
}
