// ═══════════════════════════════════════════════════════════
// Atelier recettes — import structuré des lots (JSON préparés, tableau CSV/Excel, texte dicté),
// contrôles (produits exclus, ingrédients à vérifier), doublons, mise à l'échelle, coût de revient,
// marge, besoins de production et liste de courses AVEC valeurs inconnues.
// Règles pures, sans réseau ni IA. Rien n'est validé ni publié ici : toute fiche importée reste
// « brouillon » privé (food_recettes, RLS fondatrice 0049) jusqu'à la validation de la fondatrice.
// Une quantité, un rendement, un prix ou une durée inconnus restent inconnus : jamais 0, jamais inventés.
// ═══════════════════════════════════════════════════════════
import type { Recette, Ingredient, UniteMesure, CategorieRecette } from "./foodTypes";

// ── Normalisation ────────────────────────────────────────────
export const normaliser = (s: string) => (s || "").toLowerCase().replace(/œ/g, "oe").replace(/æ/g, "ae").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  .replace(/[’']/g, " ").replace(/[^a-z0-9]+/g, " ").replace(/\b(de|du|des|la|le|les|au|aux|a|l|d|et|en|façon|facon)\b/g, " ").replace(/\s+/g, " ").trim();
export const empreinteIngredients = (noms: string[]) => Array.from(new Set(noms.map(normaliser).filter(Boolean))).sort().join("|");

// ── Unités : source → unité de la base + conversion vers l'unité de calcul (g, ml ou pièce) ──
const UNITES: [RegExp, UniteMesure, "g" | "ml" | "piece" | null, number][] = [
  [/^(g|gr|grammes?)$/i, "g", "g", 1], [/^kg|kilo/i, "kg", "g", 1000], [/^mg$/i, "mg", "g", 0.001],
  [/^ml$/i, "ml", "ml", 1], [/^cl$/i, "cl", "ml", 10], [/^(l|litres?)$/i, "L", "ml", 1000],
  [/^(pi[eè]ces?|pc|u|unit[ée]s?|œufs?|oeufs?)$/i, "piece", "piece", 1],
  [/^c\.? ?[àa] ?(caf[ée]|c\.?)|^cc$|cuill[eè]re? [àa] caf/i, "cuillere_cafe", null, 1],
  [/^c\.? ?[àa] ?(soupe|s\.?)|^cs$|cuill[eè]re? [àa] soupe/i, "cuillere_soupe", null, 1],
  [/^pinc[ée]es?$/i, "pincee", null, 1], [/^sachets?$/i, "sachet", null, 1], [/^tasses?$/i, "tasse", null, 1],
  [/^pots?$/i, "pot", null, 1], [/^gouttes?$/i, "goutte", null, 1], [/^tranches?$/i, "tranche", null, 1],
];
export function unite(src: string | null | undefined): { unite: UniteMesure; base: "g" | "ml" | "piece" | null; facteur: number } | null {
  if (!src) return null;
  const s = String(src).trim();
  for (const [re, u, b, f] of UNITES) if (re.test(s)) return { unite: u, base: b, facteur: f };
  return null;
}

// ── Contrôles alimentaires (contraintes de la fondatrice) ────
// Exclus des produits commercialisés : porc, alcool, canard, foie gras (CLAUDE.md).
export const EXCLUS = /\b(porc|cochon|jambon|lardons?|lard|bacon|saucisses?|chorizo|pancetta|rillettes|saindoux|canard|magret|foie gras|rhum|whisky|vodka|cognac|calvados|armagnac|kirsch|liqueurs?|amaretto|baileys|grand marnier|cointreau|bi[eè]res?|vins?|champagne|cidre|marsala|porto|alcool)\b/i;
// À vérifier avant fabrication : origine ou composition pouvant contenir un produit exclu.
export const A_VERIFIER: [RegExp, string][] = [
  [/extrait de vanille|ar[oô]me vanille|vanille liquide/i, "Vanille : choisir une version sans alcool"],
  [/g[ée]latine|chamallows?|guimauves?|marshmallows?/i, "Gélatine : origine à vérifier (porcine exclue)"],
  [/vinaigre de (vin|cidre|x[ée]r[eè]s)|vinaigre balsamique/i, "Vinaigre issu d'une boisson alcoolisée : arbitrage fondatrice (alcool résiduel)"],
  [/mirin|sak[ée]/i, "Mirin ou saké : alcool, remplacer"],
  [/sauce soja|sauce worcestershire/i, "Sauce composée : vérifier l'étiquette (alcool, anchois)"],
  [/colorants?|d[ée]cors?|vermicelles?|perles? en sucre/i, "Décoration : composition et colorants à vérifier"],
  [/pr[ée]sure|parmesan|grana/i, "Fromage à présure animale : à signaler"],
];
export type Constat = { niveau: "exclu" | "a_verifier" | "lacune"; ingredient?: string; message: string };

// ── Format des lots préparés (version_format des fichiers recettes_lotNN.json) ──
export type IngredientSource = { nom: string; quantite: number | null; unite: string | null; note?: string };
export type RecetteSource = {
  ref_import: string; titre: string; pole_suggere?: string; categorie?: string; source?: string; statut?: string;
  eligibilite?: string; composants?: { nom: string; ingredients: IngredientSource[] }[];
  etapes_source_reformulees?: string[]; rendement?: any; allergenes_identifies?: string[]; allergenes_identifies_candidats?: string[];
  allergenes_a_verifier?: string[]; a_completer?: string[]; variantes_source?: any; note_source?: string;
  validation_fondatrice?: boolean; publication_autorisee?: boolean;
};
export type Lot = { lot: string; recettes: RecetteSource[]; sources?: any };

export function lireLot(texte: string): Lot {
  const d = JSON.parse(texte);
  if (!d || !Array.isArray(d.recettes) || typeof d.lot !== "string") throw new Error("Fichier non reconnu : un lot contient « lot » et « recettes ».");
  for (const r of d.recettes) if (!r.ref_import || !r.titre) throw new Error("Chaque recette doit avoir « ref_import » et « titre ».");
  return d as Lot;
}

export const ingredientsDe = (r: RecetteSource) => (r.composants || []).flatMap(c => (c.ingredients || []).map(i => ({ ...i, composant: c.nom })));

export function controler(r: RecetteSource): Constat[] {
  const out: Constat[] = [];
  const ings = ingredientsDe(r);
  if (r.eligibilite && /non_eligible|exclu/i.test(r.eligibilite) || /non_eligible/.test(r.statut || "")) out.push({ niveau: "exclu", message: "Référence non éligible (marquée par la préparation du lot)" });
  for (const [k, t] of [r.titre, ...ings.map(i => i.nom)].entries()) {
    // Un vinaigre (de vin, de cidre) n'est pas une boisson : il passe en « à vérifier », pas en exclusion.
    const m = EXCLUS.exec((t || "").replace(/vinaigre (de |d')?\S+/gi, ""));
    // « saucisson sucré au chocolat » est un nom de confiserie : on le signale sans l'exclure.
    if (m && !/saucisson sucr/i.test(t)) out.push({ niveau: "exclu", ingredient: t, message: `Produit exclu : ${m[0]}` });
    if (k > 0) for (const [re, msg] of A_VERIFIER) if (re.test(t || "")) out.push({ niveau: "a_verifier", ingredient: t, message: msg });
  }
  if (/saucisson sucr/i.test(r.titre)) out.push({ niveau: "a_verifier", message: "Nom « saucisson » : aucun porc, mais renommer avant toute vente" });
  const inconnues = ings.filter(i => i.quantite == null).length;
  if (inconnues) out.push({ niveau: "lacune", message: `${inconnues} quantité(s) inconnue(s) dans la source` });
  if (r.rendement == null) out.push({ niveau: "lacune", message: "Rendement inconnu" });
  for (const a of r.a_completer || []) out.push({ niveau: "lacune", message: a });
  return out;
}

// ── Classement proposé (modifiable) ───────────────────────────
export function categorieDe(r: RecetteSource): CategorieRecette {
  const t = normaliser(`${r.categorie || ""} ${r.titre}`);
  if (/sauce|mayonnaise/.test(t)) return "sauce";
  if (/glace/.test(t)) return "glace";
  if (/cake pop|cupcake/.test(t)) return "cupcake";
  if (/creme|tiramisu|dessert/.test(t) && !/buche|roule/.test(t)) return "dessert";
  return "patisserie";
}

// ── Source → fiche Bella'Food en brouillon (aucune valeur inventée) ──
export const TAG_IMPORT = (ref: string) => `import:${ref}`;
export function versRecette(r: RecetteSource, lot: string): Partial<Recette> {
  const ings: Ingredient[] = ingredientsDe(r).map((i, k) => {
    const u = unite(i.unite);
    return { id: `${r.ref_import}-${k + 1}`, nom: i.nom, quantite: i.quantite == null ? 0 : i.quantite, unite: (u?.unite || "unite") as UniteMesure,
      categorie: i.composant, notes: [i.quantite == null ? "QUANTITÉ INCONNUE (source) — ne pas calculer" : "", !u && i.unite ? `unité source : ${i.unite}` : "", i.note || ""].filter(Boolean).join(" · ") || undefined };
  });
  const constats = controler(r);
  const pole = /vil/i.test(r.pole_suggere || "") ? "vildor" : "bellafood";
  const allerg = Array.from(new Set([...(r.allergenes_identifies || []), ...(r.allergenes_identifies_candidats || [])]));
  return {
    nom: r.titre, categorie: categorieDe(r), statut: "brouillon", nbParts: typeof r.rendement === "number" && r.rendement > 0 ? r.rendement : 1,
    difficulte: 3, tempsPrepa: 0, tempsCuisson: 0, ingredients: ings, etapes: r.etapes_source_reformulees || [],
    allergenes: allerg.length ? allerg : undefined,
    source: `Lot ${lot} · source ${r.source || "?"} (attribution, non revendiquée)`, sourceType: "document", dateImport: new Date().toISOString().slice(0, 10),
    tags: [TAG_IMPORT(r.ref_import), `lot:${lot}`, `pole:${pole}`, "a_valider", ...(typeof r.rendement === "number" ? [] : ["rendement_inconnu"]),
      ...(ings.some(i => /INCONNUE/.test(i.notes || "")) ? ["quantites_incompletes"] : []), ...(allerg.length ? ["allergenes_a_confirmer"] : [])],
    notes: ["Brouillon privé importé — à valider par la fondatrice avant toute fabrication ou vente.",
      "Prix, coût, conservation et valeurs nutritionnelles non repris (non validés).",
      ...constats.map(c => `[${c.niveau === "exclu" ? "EXCLU" : c.niveau === "a_verifier" ? "À VÉRIFIER" : "À COMPLÉTER"}] ${c.message}${c.ingredient ? ` (${c.ingredient})` : ""}`),
      ...(r.allergenes_a_verifier || []).map(a => `[ALLERGÈNE À VÉRIFIER] ${a}`), r.note_source ? `Note source : ${r.note_source}` : ""].filter(Boolean).join("\n"),
  };
}

// ── Plan d'import idempotent ──────────────────────────────────
export type Existante = { id: string; nom: string; statut?: string; tags?: string[]; ingredients?: { nom: string }[] };
export type Decision = { ref: string; titre: string; action: "creer" | "deja_importee" | "a_arbitrer" | "refusee"; motif: string; cible?: string; constats: Constat[] };
export function planImport(lots: Lot[], existantes: Existante[]): Decision[] {
  const parRef = new Map<string, Existante>(); const parTitre = new Map<string, Existante>(); const parEmpreinte = new Map<string, Existante>();
  for (const e of existantes) {
    for (const t of e.tags || []) if (t.startsWith("import:")) parRef.set(t.slice(7), e);
    parTitre.set(normaliser(e.nom), e);
    if (e.ingredients?.length) parEmpreinte.set(empreinteIngredients(e.ingredients.map(i => i.nom)), e);
  }
  const vus = new Map<string, string>(); const out: Decision[] = [];
  for (const lot of lots) for (const r of lot.recettes) {
    const constats = controler(r);
    const base = { ref: r.ref_import, titre: r.titre, constats };
    if (vus.has(r.ref_import)) { out.push({ ...base, action: "deja_importee", motif: "Référence répétée dans les fichiers reçus" }); continue; }
    vus.set(r.ref_import, r.titre);
    if (constats.some(c => c.niveau === "exclu")) { out.push({ ...base, action: "refusee", motif: "Non éligible : conservée dans la source privée, hors recettes actives" }); continue; }
    const e = parRef.get(r.ref_import);
    if (e) { out.push({ ...base, action: "deja_importee", motif: e.statut === "validee" ? "Déjà importée et validée : jamais écrasée" : "Déjà importée (second passage sans doublon)", cible: e.id }); continue; }
    const t = parTitre.get(normaliser(r.titre));
    const emp = empreinteIngredients(ingredientsDe(r).map(i => i.nom));
    const p = emp ? parEmpreinte.get(emp) : undefined;
    if (t || p) { out.push({ ...base, action: "a_arbitrer", motif: t ? `Même titre qu'une fiche existante (« ${t.nom} »)` : `Mêmes ingrédients que « ${p!.nom} »`, cible: (t || p)!.id }); continue; }
    out.push({ ...base, action: "creer", motif: "Nouvelle fiche, brouillon privé « à valider »" });
  }
  return out;
}

// ── Calculs avec inconnues ───────────────────────────────────
export type LigneCalc = { nom: string; unite: UniteMesure; quantite: number | null };
const inconnue = (i: Ingredient) => /INCONNUE/.test(i.notes || "");
export const lignesDe = (r: Pick<Recette, "ingredients">): LigneCalc[] => (r.ingredients || []).map(i => ({ nom: i.nom, unite: i.unite, quantite: inconnue(i) ? null : i.quantite }));

export function mettreAEchelle(r: Pick<Recette, "ingredients" | "nbParts" | "tags">, portions: number): { lignes: LigneCalc[]; calculable: boolean; motif?: string } {
  if ((r.tags || []).includes("rendement_inconnu")) return { lignes: lignesDe(r), calculable: false, motif: "Rendement inconnu : mise à l'échelle impossible avant validation" };
  const k = portions / (r.nbParts || 1);
  const lignes = lignesDe(r).map(l => ({ ...l, quantite: l.quantite == null ? null : Math.round(l.quantite * k * 1000) / 1000 }));
  return { lignes, calculable: lignes.every(l => l.quantite != null), motif: lignes.some(l => l.quantite == null) ? "Quantités inconnues : à compléter" : undefined };
}

// Prix d'achat SAISIS par la fondatrice (jamais déduits) : centimes pour une quantité dans une unité.
export type Prix = { centimes: number; pour: number; unite: UniteMesure };
const versBase = (q: number, u: UniteMesure) => { const x = UNITES.find(([, uu]) => uu === u); return x && x[2] ? { q: q * x[3], b: x[2] } : null; };
export function coutRevient(lignes: LigneCalc[], prix: Record<string, Prix>): { centimes: number | null; manquants: string[] } {
  let total = 0; const manquants: string[] = [];
  for (const l of lignes) {
    const p = prix[normaliser(l.nom)];
    if (l.quantite == null) { manquants.push(`${l.nom} (quantité)`); continue; }
    if (!p) { manquants.push(`${l.nom} (prix)`); continue; }
    if (l.unite === p.unite) { total += p.centimes * l.quantite / p.pour; continue; }
    const a = versBase(l.quantite, l.unite), b = versBase(p.pour, p.unite);
    if (a && b && a.b === b.b) total += p.centimes * a.q / b.q; else manquants.push(`${l.nom} (unités ${l.unite}/${p.unite})`);
  }
  return { centimes: manquants.length ? null : Math.round(total), manquants };
}
export function marge(prixVenteCentimes: number | null, coutCentimes: number | null): { margeCentimes: number | null; tauxPct: number | null } {
  if (prixVenteCentimes == null || coutCentimes == null || prixVenteCentimes <= 0) return { margeCentimes: null, tauxPct: null };
  const m = prixVenteCentimes - coutCentimes;
  return { margeCentimes: m, tauxPct: Math.round(m / prixVenteCentimes * 1000) / 10 };
}

// Besoins de production + liste de courses (stock en unité de base). Les lignes inconnues restent signalées.
export function listeCourses(besoins: { recette: Pick<Recette, "nom" | "ingredients" | "nbParts" | "tags">; portions: number }[], stock: Record<string, { quantite: number; unite: UniteMesure }> = {}) {
  const tot = new Map<string, { nom: string; base: string; besoin: number }>(); const incalculables: string[] = [];
  for (const b of besoins) {
    const e = mettreAEchelle(b.recette, b.portions);
    if (!e.calculable && e.motif?.startsWith("Rendement")) { incalculables.push(`${b.recette.nom} : ${e.motif}`); continue; }
    for (const l of e.lignes) {
      if (l.quantite == null) { incalculables.push(`${b.recette.nom} : ${l.nom} (quantité inconnue)`); continue; }
      const v = versBase(l.quantite, l.unite); const base = v ? v.b : l.unite; const q = v ? v.q : l.quantite;
      const k = `${normaliser(l.nom)}#${base}`; const x = tot.get(k) || { nom: l.nom, base, besoin: 0 }; x.besoin += q; tot.set(k, x);
    }
  }
  const lignes = Array.from(tot.entries()).map(([k, x]) => {
    const s = stock[normaliser(x.nom)]; const sv = s ? versBase(s.quantite, s.unite) : null;
    const dispo = s ? (sv && sv.b === x.base ? sv.q : s.unite === x.base ? s.quantite : null) : 0;
    return { nom: x.nom, unite: x.base, besoin: Math.round(x.besoin * 1000) / 1000, stock: dispo, aAcheter: dispo == null ? null : Math.max(0, Math.round((x.besoin - dispo) * 1000) / 1000) };
  }).sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
  return { lignes, incalculables };
}

// ── Saisies libres : tableau CSV (export Excel) et texte dicté ──
// CSV : titre;composant;ingredient;quantite;unite (séparateur ; ou , ; en-tête obligatoire)
export function depuisCSV(texte: string, lot = "CSV"): Lot {
  const l = texte.replace(/^\uFEFF/, "").split(/\r?\n/).filter(x => x.trim());
  if (!l.length) throw new Error("Tableau vide");
  const sep = (l[0].match(/;/g) || []).length >= (l[0].match(/,/g) || []).length ? ";" : ",";
  const tete = l[0].split(sep).map(h => normaliser(h));
  const col = (n: string) => tete.findIndex(h => h.startsWith(n));
  const [ct, cc, ci, cq, cu] = [col("titre"), col("composant"), col("ingredient"), col("quantite"), col("unite")];
  if (ct < 0 || ci < 0) throw new Error("Colonnes « titre » et « ingredient » obligatoires");
  const par = new Map<string, RecetteSource>();
  for (const ligne of l.slice(1)) {
    const c = ligne.split(sep).map(x => x.trim());
    const titre = c[ct]; if (!titre) continue;
    const r = par.get(titre) || { ref_import: `${lot}-${String(par.size + 1).padStart(3, "0")}`, titre, composants: [], rendement: null } as RecetteSource;
    const comp = (cc >= 0 && c[cc]) || "Ingrédients";
    let g = r.composants!.find(x => x.nom === comp); if (!g) { g = { nom: comp, ingredients: [] }; r.composants!.push(g); }
    const q = cq >= 0 && c[cq] ? Number(c[cq].replace(",", ".")) : NaN;
    g.ingredients.push({ nom: c[ci], quantite: Number.isFinite(q) ? q : null, unite: cu >= 0 ? c[cu] || null : null });
    par.set(titre, r);
  }
  return { lot, recettes: Array.from(par.values()) };
}

// Texte dicté : 1re ligne = titre ; lignes « 200 g de farine », « 3 œufs », « 1/2 c. à café de sel » ; « Étapes » puis une étape par ligne.
const FRACTION = (s: string) => { const m = s.match(/^(\d+)\s+(\d+)\/(\d+)$/) || s.match(/^(\d+)\/(\d+)$/); if (!m) return Number(s.replace(",", ".")); return m.length === 4 ? Number(m[1]) + Number(m[2]) / Number(m[3]) : Number(m[1]) / Number(m[2]); };
export function depuisTexte(texte: string, ref = "DICTEE-001"): RecetteSource {
  const l = texte.split(/\r?\n/).map(x => x.replace(/^[-•*\s]+/, "").trim()).filter(Boolean);
  if (!l.length) throw new Error("Texte vide");
  const r: RecetteSource = { ref_import: ref, titre: l[0], composants: [{ nom: "Ingrédients", ingredients: [] }], etapes_source_reformulees: [], rendement: null };
  let etapes = false;
  for (const x of l.slice(1)) {
    if (/^(étapes?|etapes?|préparation|preparation)\s*:?$/i.test(x)) { etapes = true; continue; }
    const rend = x.match(/^(?:pour|rendement\s*:?)\s*(\d+)\s*(?:parts?|personnes?|portions?|pi[eè]ces?)/i);
    if (rend) { r.rendement = Number(rend[1]); continue; }
    if (etapes) { r.etapes_source_reformulees!.push(x.replace(/^\d+[.)]\s*/, "")); continue; }
    const m = x.match(/^(\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:[.,]\d+)?)\s*(kg|g|gr|mg|ml|cl|l|c\.? ?[àa] ?(?:caf[ée]|soupe)|cuill[eè]res? [àa] (?:caf[ée]|soupe)|pinc[ée]es?|sachets?|tasses?|pots?)?\.?\s*(?:d['’]|de |du |des )?(.+)$/i);
    if (m) r.composants![0].ingredients.push({ nom: m[3].trim(), quantite: FRACTION(m[1].trim()), unite: m[2] || "pièce" });
    else r.composants![0].ingredients.push({ nom: x, quantite: null, unite: null, note: "quantité non dictée" });
  }
  return r;
}

// ── Validation avant publication ──────────────────────────────
// Une fiche ne passe « validee » que par un geste explicite de la fondatrice, et jamais avec un produit exclu
// ou une quantité inconnue. Même validée, aucune mise en vente : le catalogue reste une décision séparée.
export function peutValider(r: Pick<Recette, "ingredients" | "tags" | "notes">): { ok: boolean; motifs: string[] } {
  const motifs: string[] = [];
  if ((r.ingredients || []).some(inconnue)) motifs.push("Quantités inconnues à compléter");
  if ((r.tags || []).includes("rendement_inconnu")) motifs.push("Rendement à renseigner");
  if (/\[EXCLU\]/.test(r.notes || "") || (r.ingredients || []).some(i => EXCLUS.test(i.nom.replace(/vinaigre (de |d')?\S+/gi, "")))) motifs.push("Produit exclu présent");
  if (/\[À VÉRIFIER\]/.test(r.notes || "")) motifs.push("Points « à vérifier » à lever (vanille, gélatine, sauces, décors…)");
  if ((r.tags || []).includes("allergenes_a_confirmer")) motifs.push("Allergènes à confirmer");
  return { ok: motifs.length === 0, motifs };
}
