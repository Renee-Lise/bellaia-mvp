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
  [/mirin|sak[ée]|teriyaki/i, "Mirin, saké ou sauce teriyaki : alcool possible, version sans alcool à élaborer"],
  [/crevettes?|gambas|calamars?|encornets?|moules?|fruits de mer|crabes?|homards?|langoustes?|st-jacques|saint-jacques|hu[iî]tres?/i, "Crustacés ou mollusques : compatibilité alimentaire à confirmer par la fondatrice avant toute offre"],
  [/sauce (de )?poisson|nuoc|n[uư][oớ]c m[aắ]m|kimchi|p[aâ]te de crevettes?/i, "Produit composé (sauce poisson, kimchi) : espèce et ingrédients d'origine animale à contrôler"],
  [/\b(sprite|coca[- ]?cola|fanta|schweppes|nutella|ferrero|raffaello|kinder|oreo|smarties|haribo|bounty|twix|kit ?kat|lotus)\b/i, "Marque tierce : trace d'inspiration seulement, ne pas reprendre la dénomination"],
  [/sauce soja|sauce worcestershire/i, "Sauce composée : vérifier l'étiquette (alcool, anchois)"],
  [/colorants?|d[ée]cors?|vermicelles?|perles? en sucre/i, "Décoration : composition et colorants à vérifier"],
  [/pr[ée]sure|parmesan|grana/i, "Fromage à présure animale : à signaler"],
];
// Titre : une dénomination « sans alcool » n'est pas un alcool, mais elle se vérifie produit par produit.
export const SANS_ALCOOL = /\b(sans alcool|virgin|z[ée]ro alcool|0 ?%)\b/gi;
export const NOM_COCKTAIL = /\b(bellini|mojito|cosmopolitan|sangria|pi[nñ]a colada|spritz|daiquiri|margarita|sunrise|caipirinha|punch)\b/i;
// Validation sanitaire préalable à toute fabrication commerciale (consignes des lots).
export const SANITAIRE = /huile[^,;]*ail|\briz\b|glac[ée]|poisson cru|thon cru|tartare|ceviche/i;
export const optionnel = (i: { nom: string; note?: string }) => /optionnel|facultatif/i.test(`${i.nom} ${i.note || ""}`);
export type Constat = { niveau: "exclu" | "a_verifier" | "lacune"; ingredient?: string; message: string };

// ── Format des lots préparés (version_format des fichiers recettes_lotNN.json) ──
export type IngredientSource = { nom: string; quantite: number | null; unite: string | null; note?: string };
export type RecetteSource = {
  ref_import: string; titre: string; pole_suggere?: string; categorie?: string; source?: string; statut?: string;
  eligibilite?: string; composants?: { nom: string; ingredients: IngredientSource[] }[];
  etapes_source_reformulees?: string[]; rendement?: any; allergenes_identifies?: string[]; allergenes_identifies_candidats?: string[]; contraintes_alimentaires?: string[];
  allergenes_a_verifier?: string[]; a_completer?: string[]; variantes_source?: any; note_source?: string;
  validation_fondatrice?: boolean; publication_autorisee?: boolean;
};
export type Rapprochement = { ref: string; rapprocher_de?: string; raison?: string; decision?: string };
export type Lot = { lot: string; recettes: RecetteSource[]; sources?: any; rapprochements?: Rapprochement[] };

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
  // Titre : « sans alcool » / « virgin » est retiré avant le contrôle (jamais dans les ingrédients : une boisson
  // désalcoolisée reste refusée), puis signalé pour vérifier chaque produit.
  const titre = (r.titre || "").replace(SANS_ALCOOL, " ");
  if (titre !== r.titre) out.push({ niveau: "a_verifier", message: "Dénomination « sans alcool » : vérifier chaque produit (aucune boisson alcoolisée, même désalcoolisée)" });
  if (NOM_COCKTAIL.test(r.titre)) out.push({ niveau: "a_verifier", message: "Nom inspiré d'un cocktail alcoolisé : composition sans alcool à confirmer, renommer avant vente si besoin" });
  if (SANITAIRE.test(`${r.titre} ${r.categorie || ""}`)) out.push({ niveau: "a_verifier", message: "Validation sanitaire avant fabrication commerciale (procédé, chaîne du froid, conservation)" });
  for (const [k, t] of [titre, ...ings.map(i => i.nom)].entries()) {
    // Un vinaigre (de vin, de cidre) n'est pas une boisson : il passe en « à vérifier », pas en exclusion.
    const m = EXCLUS.exec((t || "").replace(/vinaigre (de |d')?\S+/gi, ""));
    // « saucisson sucré au chocolat » est un nom de confiserie : on le signale sans l'exclure.
    if (m && !/saucisson sucr/i.test(t)) {
      // Ingrédient exclu marqué « optionnel » par la source : retiré de la version brouillon, source privée intacte.
      if (k > 0 && optionnel(ings[k - 1])) out.push({ niveau: "a_verifier", ingredient: t, message: `Ingrédient exclu optionnel (${m[0]}) retiré de la version brouillon ; source privée intacte` });
      else out.push({ niveau: "exclu", ingredient: t, message: `Produit exclu : ${m[0]}` });
    }
    if (k > 0) for (const [re, msg] of A_VERIFIER) if (re.test(t || "")) out.push({ niveau: "a_verifier", ingredient: t, message: msg });
    if (k > 0 && /^\s*[a-zà-ÿ]/.test(ings[k - 1].nom) && ings[k - 1].quantite == null) out.push({ niveau: "lacune", ingredient: t.trim(), message: "Ligne d'ingrédient ambiguë dans la source (fragment) : à relire" });
  }
  for (const [re, msg] of A_VERIFIER.slice(3, 5)) if (re.test(r.titre) && !out.some(c => c.message === msg)) out.push({ niveau: "a_verifier", message: msg });
  if (/saucisson sucr/i.test(r.titre)) out.push({ niveau: "a_verifier", message: "Nom « saucisson » : aucun porc, mais renommer avant toute vente" });
  const inconnues = ings.filter(i => i.quantite == null).length;
  if (inconnues) out.push({ niveau: "lacune", message: `${inconnues} quantité(s) inconnue(s) dans la source` });
  if (r.rendement == null) out.push({ niveau: "lacune", message: "Rendement inconnu" });
  for (const a of r.a_completer || []) out.push({ niveau: "lacune", message: a });
  return out;
}

// ── Classement proposé (modifiable) ───────────────────────────
export function categorieDe(r: RecetteSource): CategorieRecette {
  const t = normaliser(`${r.categorie || ""} ${r.titre}`), ti = normaliser(r.titre);
  // Le titre prime : une catégorie source « Smoothies et milkshakes » ne doit pas classer un smoothie en milkshake.
  if (/smoothie/.test(ti)) return "smoothie";
  if (/milkshake/.test(ti)) return "milkshake";
  if (/milkshake/.test(t)) return "milkshake";
  if (/smoothie/.test(t)) return "smoothie";
  if (/mocktail|cocktail|mojito|limonade|fizz|sangria|colada|boisson/.test(t)) return "mocktail";
  if (/salade fruits/.test(t)) return "dessert";
  if (/salade/.test(t)) return "salade";
  if (/macaron/.test(t)) return "macaron";
  if (/riz/.test(t) && !/sucre|dessert/.test(t)) return "riz";
  if (/boeuf/.test(t) && !/sauce/.test(t)) return "boeuf";
  if (/poulet/.test(t) && !/sauce/.test(t)) return "poulet";
  if (/brioch/.test(t)) return "viennoiserie";
  if (/sauce|mayonnaise/.test(t)) return "sauce";
  if (/glace/.test(t)) return "glace";
  if (/cake pop|cupcake/.test(t)) return "cupcake";
  if (/creme|tiramisu|dessert/.test(t) && !/buche|roule/.test(t)) return "dessert";
  return "patisserie";
}

// ── Univers (proposition modifiable) : Bella'Food, Vil'Dor Pâtisse, Bella'Events ──
export type Pole = "bellafood" | "vildor" | "bellaevents";
export const POLES: Record<Pole, string> = { bellafood: "Bella'Food", vildor: "Vil'Dor Pâtisse", bellaevents: "Bella'Events" };
export function polesDe(r: { titre: string; categorie?: string; pole_suggere?: string }): Pole[] {
  const t = normaliser(`${r.categorie || ""} ${r.titre}`); const p = new Set<Pole>();
  const s = r.pole_suggere || "";
  if (/vil/i.test(s)) p.add("vildor"); if (/event/i.test(s)) p.add("bellaevents"); if (/food/i.test(s) || !p.size) p.add("bellafood");
  if (/macaron|caramel|brioch|genoise|patisserie|viennoiserie|entremet|buche/.test(t)) p.add("vildor");
  // Formats d'événement : boissons sans alcool, salades festives, buffets, verrines, mignardises, menus.
  if (/cocktail|mocktail|smoothie|milkshake|limonade|fizz|boisson|noel|festi|fete|buffet|brunch|verrine|mignardise|macaron|menu|evenement|mariage|anniversaire/.test(t)) p.add("bellaevents");
  return Array.from(p);
}

// ── Source → fiche Bella'Food en brouillon (aucune valeur inventée) ──
export const TAG_IMPORT = (ref: string) => `import:${ref}`;
export const TAG_ATTENTE_FONDATRICE = "attente_validation_fondatrice";
export function versRecette(r: RecetteSource, lot: string, supplementaires: Constat[] = []): Partial<Recette> {
  const ings: Ingredient[] = ingredientsDe(r).filter(i => !(optionnel(i) && EXCLUS.test(i.nom))).map((i, k) => {
    const u = unite(i.unite);
    return { id: `${r.ref_import}-${k + 1}`, nom: i.nom, quantite: i.quantite == null ? 0 : i.quantite, unite: (u?.unite || "unite") as UniteMesure,
      categorie: i.composant, notes: [i.quantite == null ? "QUANTITÉ INCONNUE (source) — ne pas calculer" : "", !u && i.unite ? `unité source : ${i.unite}` : "", i.note || ""].filter(Boolean).join(" · ") || undefined };
  });
  const constats = [...controler(r), ...supplementaires.filter(c => !controler(r).some(x => x.message === c.message && x.ingredient === c.ingredient))];
  const poles = polesDe(r);
  const allerg = Array.from(new Set([...(r.allergenes_identifies || []), ...(r.allergenes_identifies_candidats || [])]));
  return {
    nom: r.titre, categorie: categorieDe(r), statut: "brouillon", nbParts: typeof r.rendement === "number" && r.rendement > 0 ? r.rendement : 1,
    difficulte: 3, tempsPrepa: 0, tempsCuisson: 0, ingredients: ings, etapes: r.etapes_source_reformulees || [],
    allergenes: allerg.length ? allerg : undefined, ...(/no[eë]l/i.test(r.titre) ? { feteAssociee: "Noël" } : {}),
    source: `Lot ${lot} · source ${r.source || "?"} (attribution, non revendiquée)`, sourceType: "document", dateImport: new Date().toISOString().slice(0, 10),
    tags: [TAG_IMPORT(r.ref_import), `lot:${lot}`, ...poles.map(p => `pole:${p}`), "a_valider", "difficulte_a_renseigner",
      ...(constats.some(c => c.message.startsWith("Crustacés")) ? [TAG_ATTENTE_FONDATRICE] : []), ...(typeof r.rendement === "number" ? [] : ["rendement_inconnu"]),
      ...(ings.some(i => /INCONNUE/.test(i.notes || "")) ? ["quantites_incompletes"] : []), ...(allerg.length ? ["allergenes_a_confirmer"] : [])],
    notes: ["Brouillon privé importé — à valider par la fondatrice avant toute fabrication ou vente.",
      ...(constats.some(c => c.message.startsWith("Crustacés")) ? ["[EN ATTENTE DE VALIDATION FONDATRICE] Crustacés ou mollusques : ni supprimés de la source, ni proposés à la vente."] : []),
      "Difficulté non renseignée par la source (valeur technique 3 à corriger).",
      "Prix, coût, conservation et valeurs nutritionnelles non repris (non validés).",
      ...constats.map(c => `[${c.niveau === "exclu" ? "EXCLU" : c.niveau === "a_verifier" ? "À VÉRIFIER" : "À COMPLÉTER"}] ${c.message}${c.ingredient ? ` (${c.ingredient})` : ""}`),
      ...(r.allergenes_a_verifier || []).map(a => `[ALLERGÈNE À VÉRIFIER] ${a}`), ...(Array.isArray(r.contraintes_alimentaires) ? r.contraintes_alimentaires : []).map(c => `[CONTRAINTE SOURCE] ${c}`),
      `Univers proposés (modifiables) : ${poles.map(p => POLES[p]).join(", ")}.`, r.note_source ? `Note source : ${r.note_source}` : ""].filter(Boolean).join("\n"),
  };
}

// ── Plan d'import idempotent ──────────────────────────────────
export type Existante = { id: string; nom: string; statut?: string; tags?: string[]; notes?: string; ingredients?: { nom: string; quantite?: number | null }[] };
export type Decision = { ref: string; titre: string; action: "creer" | "deja_importee" | "rattacher" | "idee_variante" | "a_arbitrer" | "refusee"; motif: string; cible?: string; constats: Constat[]; comparaison?: ComparaisonFiche; variante_de?: string };

// ── Comparaison source ↔ fiche existante (rattachement sans écrasement) ──
// Clé d'ingrédient : mots significatifs (sans « haché », « frais », pluriels) pour rapprocher « Gousses d'ail hachées » et « Ail haché ».
const MOTS_VIDES = /^(de|du|des|la|le|les|d|l|en|au|aux|a|et|ou|frais|fraiche|fraiches|hache|hachee|haches|hachees|finement|cisele|ciselee|moulu|moulue|gousses?|feuilles?|pincee|sauce|jus)$/;
export const motsIngredient = (nom: string) => normaliser(nom).replace(/[^a-z0-9 ]+/g, " ").split(/\s+/).map(m => m.replace(/s$/, "")).filter(m => m.length > 2 && !MOTS_VIDES.test(m));
const memeIngredient = (a: string, b: string) => { const x = motsIngredient(a), y = motsIngredient(b); return x.length > 0 && y.length > 0 && (x.every(m => y.includes(m)) || y.every(m => x.includes(m))); };
export type ComparaisonFiche = { communs: string[]; seulementSource: string[]; seulementExistante: string[]; quantitesSource: number; quantitesExistante: number; compatible: boolean };
export function comparerFiches(src: RecetteSource, ex: { ingredients?: { nom: string; quantite?: number | null }[] }): ComparaisonFiche {
  const s = ingredientsDe(src); const e = ex.ingredients || [];
  const communs = s.filter(i => e.some(x => memeIngredient(i.nom, x.nom))).map(i => i.nom);
  const seulementSource = s.filter(i => !e.some(x => memeIngredient(i.nom, x.nom))).map(i => i.nom);
  const seulementExistante = e.filter(x => !s.some(i => memeIngredient(i.nom, x.nom))).map(x => x.nom.trim());
  return { communs, seulementSource, seulementExistante, quantitesSource: s.filter(i => i.quantite != null).length,
    quantitesExistante: e.filter(x => typeof x.quantite === "number" && x.quantite > 0).length,
    // Compatible = la fiche existante ne contient rien que la source ignore (la source la complète, ne la contredit pas).
    compatible: e.length > 0 && seulementExistante.length === 0 };
}
// Rattachement : AJOUT seulement (tag de traçabilité + note datée). Ingrédients, quantités, statut, prix : jamais touchés.
export function patchRattachement(src: RecetteSource, lot: string, ex: { tags?: string[]; notes?: string }, c: ComparaisonFiche, date = new Date().toISOString().slice(0, 10)): { tags: string[]; notes: string } {
  const q = ingredientsDe(src).map(i => `${i.quantite == null ? "? (inconnue)" : `${i.quantite} ${i.unite || ""}`.trim()} ${i.nom}`).join(" ; ");
  const note = [`[RATTACHEMENT ${date}] Source ${src.ref_import} (lot ${lot}) comparée à cette fiche, sans écrasement.`,
    `Ingrédients communs : ${c.communs.length}${c.seulementSource.length ? ` · présents seulement dans la source : ${c.seulementSource.join(", ")}` : ""}${c.seulementExistante.length ? ` · seulement dans cette fiche : ${c.seulementExistante.join(", ")}` : ""}.`,
    `Quantités de la source (à reporter seulement après validation, non appliquées) : ${q}.`,
    typeof src.rendement === "number" ? `Rendement source : ${src.rendement}.` : "Rendement source : inconnu."].join("\n");
  return { tags: Array.from(new Set([...(ex.tags || []), TAG_IMPORT(src.ref_import), "source_rattachee"])), notes: [ex.notes || "", note].filter(Boolean).join("\n\n") };
}
export function planImport(lots: Lot[], existantes: Existante[]): Decision[] {
  const parRef = new Map<string, Existante>(); const parTitre = new Map<string, Existante>(); const parEmpreinte = new Map<string, Existante>();
  for (const e of existantes) {
    for (const t of e.tags || []) if (t.startsWith("import:")) parRef.set(t.slice(7), e);
    parTitre.set(normaliser(e.nom), e);
    if (e.ingredients?.length) parEmpreinte.set(empreinteIngredients(e.ingredients.map(i => i.nom)), e);
  }
  const vus = new Map<string, string>(); const out: Decision[] = [];
  // Doublons à l'intérieur de l'envoi : titre normalisé ou mêmes ingrédients qu'une fiche déjà retenue.
  const lotTitre = new Map<string, string>(); const lotEmpreinte = new Map<string, string>();
  const rappr = new Map<string, Rapprochement[]>();
  for (const lot of lots) for (const x of lot.rapprochements || []) if (x?.ref) rappr.set(x.ref, [...(rappr.get(x.ref) || []), x]);
  for (const lot of lots) for (const r of lot.recettes) {
    const constats = [...controler(r), ...(rappr.get(r.ref_import) || []).filter(x => x.rapprocher_de).map(x => ({ niveau: "a_verifier" as const,
      message: `Rapprochement proposé avec ${x.rapprocher_de} : à confirmer, sans écrasement${x.raison ? ` (${x.raison})` : ""}` }))];
    const base = { ref: r.ref_import, titre: r.titre, constats };
    if (vus.has(r.ref_import)) { out.push({ ...base, action: "deja_importee", motif: "Référence répétée dans les fichiers reçus" }); continue; }
    vus.set(r.ref_import, r.titre);
    if (constats.some(c => c.niveau === "exclu")) { out.push({ ...base, action: "refusee", motif: "Non éligible : conservée dans la source privée, hors recettes actives" }); continue; }
    const e = parRef.get(r.ref_import);
    if (e) { out.push({ ...base, action: "deja_importee", motif: e.statut === "validee" ? "Déjà importée et validée : jamais écrasée" : "Déjà importée (second passage sans doublon)", cible: e.id }); continue; }
    const t = parTitre.get(normaliser(r.titre));
    const emp = empreinteIngredients(ingredientsDe(r).map(i => i.nom));
    const p = emp ? parEmpreinte.get(emp) : undefined;
    if (t) {
      // Même titre : comparaison. La source complète la fiche sans la contredire → rattachement (ajout de notes seulement).
      const comparaison = comparerFiches(r, t);
      if (comparaison.compatible) { out.push({ ...base, action: "rattacher", cible: t.id, comparaison, motif: `Même fiche que « ${t.nom} » : rattachement sans écrasement (source et quantités ajoutées en note)` }); continue; }
      out.push({ ...base, action: "a_arbitrer", cible: t.id, comparaison, motif: `Même titre qu'une fiche existante (« ${t.nom} ») mais composition différente : à arbitrer` }); continue;
    }
    if (p) { out.push({ ...base, action: "a_arbitrer", motif: `Mêmes ingrédients que « ${p.nom} »`, cible: p.id }); continue; }
    const tl = lotTitre.get(normaliser(r.titre)), pl = emp ? lotEmpreinte.get(emp) : undefined;
    if (tl) { out.push({ ...base, action: "a_arbitrer", motif: `Même titre que ${tl} dans cet envoi` }); continue; }
    // Mêmes ingrédients qu'une autre fiche de l'envoi : pas de formule distincte → idée de variante (jamais une 2e fiche).
    if (pl) { out.push({ ...base, action: "idee_variante", variante_de: pl, motif: `Mêmes ingrédients que ${pl} : conservée comme idée de variante jusqu'à validation d'une formule distincte` }); continue; }
    lotTitre.set(normaliser(r.titre), r.ref_import); if (emp) lotEmpreinte.set(emp, r.ref_import);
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
  if ((r.tags || []).includes(TAG_ATTENTE_FONDATRICE)) motifs.push("En attente de validation fondatrice (crustacés ou mollusques)");
  return { ok: motifs.length === 0, motifs };
}
