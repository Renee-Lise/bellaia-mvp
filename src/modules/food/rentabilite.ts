// ═══════════════════════════════════════════════════════════
// Bella'Food — Moteur de rentabilité (règles pures, sans réseau, sans IA).
// Principes : aucun prix fictif ; un calcul n'est produit que si toutes ses données existent,
// sinon la liste exacte des informations manquantes est rendue. Les remises ne sont jamais
// « validées » ici : leur impact est calculé, la décision reste à la fondatrice.
// Stockage (sans migration) : référentiel = stock_global (FOOD) ; achats = food_achats ;
// fiche de coût par recette = food_versions_recettes (type_version « fiche_cout ») ;
// paramètres = ligne stock_global inactive « PARAM-RENTA » (notes JSON).
// ═══════════════════════════════════════════════════════════

export type UniteRef = "kg" | "L" | "unité";
export const CATEGORIES_MATIERE = { ingredient: "Ingrédient", emballage: "Emballage", consommable: "Consommable" } as const;

export const norm = (s: string) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/œ/gi, "oe").replace(/æ/gi, "ae").toLowerCase().replace(/[’']/g, " ").replace(/\s+/g, " ").trim();
/** Clé de rapprochement d'un ingrédient : minuscules, sans accents, singulier simple. */
export const cleIngredient = (s: string) => norm(s).replace(/[^a-z0-9 ]/g, " ").split(" ").filter(Boolean).map(m => m.length > 3 ? m.replace(/(s|x)$/, "") : m).join(" ");
const nombre = (s: string) => Number(String(s).replace(/\s/g, "").replace(",", "."));
const arrondi = (n: number, d = 2) => Math.round(n * 10 ** d) / 10 ** d;

/** Conversion d'une unité de recette ou d'achat vers l'unité de référence. null = conversion à renseigner (cuillère, sachet, pincée…). */
export function versUniteRef(unite: string | null | undefined): { ref: UniteRef; facteur: number } | null {
  const u = norm(unite || "").replace(/\.$/, "");
  if (/^(kg|kilo|kilos|kilogrammes?)$/.test(u)) return { ref: "kg", facteur: 1 };
  if (/^(g|gr|grammes?)$/.test(u)) return { ref: "kg", facteur: 0.001 };
  if (/^(mg)$/.test(u)) return { ref: "kg", facteur: 0.000001 };
  if (/^(l|litres?)$/.test(u)) return { ref: "L", facteur: 1 };
  if (/^(dl)$/.test(u)) return { ref: "L", facteur: 0.1 };
  if (/^(cl)$/.test(u)) return { ref: "L", facteur: 0.01 };
  if (/^(ml)$/.test(u)) return { ref: "L", facteur: 0.001 };
  if (/^(unite|unites|u|pc|pcs|piece|pieces|p|x)$/.test(u)) return { ref: "unité", facteur: 1 };
  return null;
}

export type Conditionnement = { qte: number; unite: UniteRef };
/** Lit le conditionnement dans un libellé d'achat (« FARINE T45 1KG », « LAIT 6X1L », « OEUFS X12 », « BEURRE 250G »). */
export function lireConditionnement(libelle: string): Conditionnement | null {
  const t = norm(libelle).replace(/,/g, ".");
  let m = t.match(/(\d+)\s*x\s*(\d+(?:\.\d+)?)\s*(kg|g|cl|ml|l)\b/);
  if (m) { const c = versUniteRef(m[3])!; return { qte: arrondi(Number(m[1]) * Number(m[2]) * c.facteur, 6), unite: c.ref }; }
  m = t.match(/(\d+(?:\.\d+)?)\s*(kg|g|cl|ml|l)\b/);
  if (m) { const c = versUniteRef(m[2])!; return { qte: arrondi(Number(m[1]) * c.facteur, 6), unite: c.ref }; }
  m = t.match(/\bx\s*(\d+)\b/) || t.match(/\b(\d+)\s*(?:oeufs?|pieces?|pcs|unites?)\b/);
  if (m) return { qte: Number(m[1]), unite: "unité" };
  return null;
}

/** Prix par unité de référence à partir d'un prix de conditionnement. */
export function prixReference(prixConditionnement: number, cond: Conditionnement | null): { prix: number; unite: UniteRef } | null {
  if (!cond || !(cond.qte > 0) || !(prixConditionnement > 0)) return null;
  return { prix: arrondi(prixConditionnement / cond.qte, 4), unite: cond.unite };
}

// ── Lecture gratuite d'un ticket ou d'une facture (texte collé depuis Texte en direct, ou texte d'un PDF) ──
export type LigneTicket = { libelle: string; quantite: number; prixLigne: number; prixUnitaire: number; conditionnement: Conditionnement | null };
const EXCLUS = /(sous[- ]?total|total|tva|t\.v\.a|carte|cb\b|especes|rendu|monnaie|merci|ticket|caisse|siret|tel\b|avoir|remise fidel|points?\b|solde|paiement|net a payer|a payer|montant)/;
export function analyserTicket(texte: string): { lignes: LigneTicket[]; totalLu: number | null; sommeLignes: number; ecart: number | null } {
  const brut = String(texte || "").split(/\r?\n/).map(l => l.replace(/\s+/g, " ").trim()).filter(Boolean);
  let totalLu: number | null = null; const lignes: LigneTicket[] = []; let qtePendante: { q: number; pu: number } | null = null;
  for (const l of brut) {
    const n = norm(l);
    const tot = n.match(/^(?:total|net a payer|a payer|montant)\s*(?:ttc|eur|€)?\s*:?\s*(\d+[.,]\d{2})/);
    if (tot && totalLu == null) { totalLu = nombre(tot[1]); continue; }
    const seuleQte = n.match(/^(\d+(?:[.,]\d+)?)\s*[x*]\s*(\d+[.,]\d{2})\s*(?:€|eur)?$/);
    if (seuleQte) { qtePendante = { q: nombre(seuleQte[1]), pu: nombre(seuleQte[2]) }; continue; }
    if (EXCLUS.test(n)) continue;
    const m = l.match(/^(.*?[A-Za-zÀ-ÿ].*?)\s+(-?\d+[.,]\d{2})\s*(?:€|EUR)?\s*[A-Z0-9]?$/);
    if (!m) continue;
    let libelle = m[1].trim(); const prixLigne = nombre(m[2]);
    if (!(prixLigne > 0)) continue;
    let quantite = 1, prixUnitaire = prixLigne;
    const q = libelle.match(/^(\d+(?:[.,]\d+)?)\s*[x*]\s*(\d+[.,]\d{2})\s+(.*)$/i) || libelle.match(/^(.*?)\s+(\d+(?:[.,]\d+)?)\s*[x*]\s*(\d+[.,]\d{2})$/i);
    if (q) {
      if (/^\d/.test(q[1])) { quantite = nombre(q[1]); prixUnitaire = nombre(q[2]); libelle = q[3]; } else { libelle = q[1]; quantite = nombre(q[2]); prixUnitaire = nombre(q[3]); }
    } else if (qtePendante && Math.abs(qtePendante.q * qtePendante.pu - prixLigne) < 0.011) { quantite = qtePendante.q; prixUnitaire = qtePendante.pu; }
    qtePendante = null;
    lignes.push({ libelle, quantite, prixLigne, prixUnitaire, conditionnement: lireConditionnement(libelle) });
  }
  const sommeLignes = arrondi(lignes.reduce((s, x) => s + x.prixLigne, 0));
  return { lignes, totalLu, sommeLignes, ecart: totalLu == null ? null : arrondi(totalLu - sommeLignes) };
}

// ── Référentiel, liens et fiches de coût ──
export type Matiere = { id: string; nom: string; categorie: string; unite: string; prixRef: number | null; fournisseur?: string | null };
/** Lien d'un ingrédient de recette vers une matière (ou une sous-recette), réutilisable dans toutes les recettes. */
export type Lien = { stockItemId?: string; recetteId?: string; conversions?: Record<string, number>; pertePct?: number };
/** Répartition des charges fixes : par portion (défaut), ou selon le temps de production de chaque produit ;
 *  une part peut être réservée aux prestations (traiteur, buffets, coffrets), répartie par prestation. */
/** cle « auto » : au temps de production dès que les heures mensuelles ET le temps de la portion sont renseignés,
 *  sinon par portion (aucun temps n'est jamais supposé). */
export type Repartition = { cle: "portions" | "temps" | "auto"; partPrestationsPct: number | null; prestationsMensuelles: number | null; heuresProductionMensuelles: number | null };
/** Marges cibles personnalisées (% du prix de vente). Priorité : produit > catégorie > univers > marge générale. */
export type MargesCibles = { univers: Record<string, number>; categorie: Record<string, number>; produit: Record<string, number>;
  /** Cibles par famille de produits/prestations (propositions modifiables). Priorité : produit > catégorie > famille > univers > générale. */
  famille?: Record<string, number> };
/** Familles de marge : regroupent catégories du catalogue, règles de nom et types de prestation.
 *  La première famille qui correspond s'applique ; l'ordre compte (un « Supplément frites » est un supplément, pas un plat). */
/** nomEt : condition de nom exigée EN PLUS de la catégorie (ex. quiches entières parmi les entrées). */
export type FamilleMarge = { cle: string; libelle: string; categories?: string[]; nom?: RegExp; nomEt?: RegExp; nomExclus?: RegExp; tag?: RegExp; prestations?: string[] };
export const FAMILLES_MARGE: FamilleMarge[] = [
  { cle: "supplements", libelle: "Suppléments et sauces", categories: ["sauce"], nom: /^suppl[ée]ment/i },
  { cle: "cake_design", libelle: "Cake design", tag: /cake[ _-]?design/i },
  { cle: "gateaux_perso", libelle: "Gâteaux personnalisés", nom: /personnalis/i, tag: /personnalis/i },
  // Décision du 30/12 : quiches entières (nom « Quiche(s) » / « Tarte(s) » en entrée, hors « Mini ») = quiches et tartes salées.
  { cle: "quiches_tartes", libelle: "Quiches et tartes salées", categories: ["entree"], nomEt: /^(quiches?|tartes?)\b/i },
  { cle: "crepes_snacks", libelle: "Crêpes et snacks", categories: ["crepe", "street_food", "burger", "entree"] },
  { cle: "plats", libelle: "Plats cuisinés", categories: ["pates", "poulet", "riz", "soupe", "accompagnement"] },
  { cle: "menus", libelle: "Menus complets", prestations: ["menu"] },
  // Décision du 30/12 : boissons revendues = famille distincte (catégorie boisson, nom « sans alcool »).
  { cle: "boissons_revendues", libelle: "Boissons revendues", categories: ["boisson"], nomEt: /sans alcool/i },
  { cle: "boissons_maison", libelle: "Boissons maison", categories: ["jus", "the_glace", "milkshake", "smoothie", "cocktail", "boisson"], nomExclus: /sans alcool/i },
  { cle: "patisseries_indiv", libelle: "Pâtisseries individuelles", categories: ["cupcake", "dessert", "patisserie", "entremet"] },
  { cle: "gateaux_classiques", libelle: "Gâteaux entiers classiques (pâtisserie)", categories: ["cake"] },
  { cle: "coffrets", libelle: "Coffrets gourmands", prestations: ["coffret"] },
  { cle: "buffets", libelle: "Buffets et réceptions", prestations: ["buffet"] },
];
/** Cibles proposées par la fondatrice le 29/12/2026 (% du prix de vente), propositions modifiables. */
export const PROPOSITIONS_FAMILLES_2026_12_29: Record<string, number> = { supplements: 40, crepes_snacks: 45, plats: 50, menus: 55, boissons_maison: 65, patisseries_indiv: 60, gateaux_perso: 60, cake_design: 65, coffrets: 60, buffets: 60 };
/** Décisions commerciales du 30/12/2026 (propositions validées par la fondatrice, prévisionnelles et modifiables). */
export const CIBLES_FAMILLES_2026_12_30: Record<string, number> = { ...PROPOSITIONS_FAMILLES_2026_12_29, quiches_tartes: 50, gateaux_classiques: 60, boissons_revendues: 60 };
/** Famille d'un produit (catégorie, nom, étiquettes) ou d'une prestation (type). null = aucune famille (cible générale). */
export function familleDe(o: { categorie?: string | null; nom?: string | null; tags?: string[] | null; prestation?: string | null }): FamilleMarge | null {
  const nom = o.nom || ""; const tags = (o.tags || []).join(" ");
  for (const f of FAMILLES_MARGE) {
    if (o.prestation) { if (f.prestations?.includes(o.prestation)) return f; continue; }
    if (f.nomExclus && f.nomExclus.test(nom)) continue;
    if (f.nomEt) { if (o.categorie && f.categories?.includes(o.categorie) && f.nomEt.test(nom)) return f; continue; }
    if (f.nom && f.nom.test(nom)) return f;
    if (f.tag && f.tag.test(tags)) return f;
    if (o.categorie && f.categories?.includes(o.categorie)) return f;
  }
  return null;
}
export type Parametres = {
  coutHoraire: number | null; chargesFixesMensuelles: number | null; volumeMensuelPortions: number | null;
  /** Marge cible générale, en % DU PRIX DE VENTE (60 % = prix = coût × 2,5 = majoration de 150 %). */
  margeCiblePct: number | null; tvaVentePct: number | null; prixAchat: "TTC" | "HT" | null;
  alias: Record<string, Lien>;
  /** « previsionnel » tant que les paramètres ne reposent pas sur des données réelles validées. */
  statut?: "previsionnel" | "valide"; misAJourLe?: string | null;
  repartition?: Repartition; margesCibles?: MargesCibles;
};
export const REPARTITION_DEFAUT: Repartition = { cle: "portions", partPrestationsPct: null, prestationsMensuelles: null, heuresProductionMensuelles: null };
export const MARGES_VIDES: MargesCibles = { univers: {}, categorie: {}, produit: {} };
export const PARAMETRES_VIDES: Parametres = { coutHoraire: null, chargesFixesMensuelles: null, volumeMensuelPortions: null, margeCiblePct: null, tvaVentePct: null, prixAchat: null, alias: {}, statut: "previsionnel", repartition: REPARTITION_DEFAUT, margesCibles: MARGES_VIDES };
/** Volumes mensuels comparés par défaut (portions). */
export const VOLUMES_SIMULATION = [100, 250, 500, 1000];
export type FicheCout = {
  portions: number | null; poidsFourneeG: number | null; tempsActifMin: number | null; perteInvendusPct: number | null;
  emballages: { stockItemId: string; qte: number }[]; sansEmballage?: boolean; liens: Record<string, Lien>;
  conservation?: string | null; allergenesConfirmes?: string[] | null;
};
export const FICHE_VIDE: FicheCout = { portions: null, poidsFourneeG: null, tempsActifMin: null, perteInvendusPct: null, emballages: [], liens: {} };
export type RecetteCout = { id: string; nom: string; nb_parts?: number | null; ingredients?: any[] | null };

export type StatutLigne = "ok" | "quantite_manquante" | "lien_manquant" | "prix_manquant" | "conversion_manquante" | "sous_recette_incomplete";
export type LigneCout = { nom: string; quantite: number | null; unite: string; statut: StatutLigne; cout: number | null; detail: string; cle: string; matiere?: Matiere; sousRecette?: string };
export type ResultatCout = {
  lignes: LigneCout[]; portions: number | null; coutMatiereFournee: number | null;
  coutMatiere: number | null; coutEmballage: number | null; coutMainOeuvre: number | null; quotePart: number | null; coutRevient: number | null;
  coutParKg: number | null; manques: string[]; complet: boolean;
  /** Matière + emballage + main-d'œuvre par portion (sans charges), null si l'un manque. */
  coutVariable: number | null; pertePct: number; tempsParPortionMin: number | null;
  /** Mode de répartition réellement appliqué, et explication (cle « auto »). */
  modeRepartition?: "portions" | "temps"; infoRepartition?: string;
  /** Somme des seuls coûts déjà connus par portion (plancher), quand des données manquent ; null si non estimable. */
  coutMinimalConnu?: number | null;
};

// ── Répartition des charges fixes ──
/** Charges mensuelles affectées aux ventes à la portion et aux prestations. null = inconnu. */
export function chargesReparties(p: Parametres): { produits: number | null; prestations: number | null } {
  const ch = p.chargesFixesMensuelles; if (ch == null) return { produits: null, prestations: null };
  const part = p.repartition?.partPrestationsPct;
  if (part == null || !(part > 0)) return { produits: ch, prestations: null };
  const pp = Math.min(part, 100);
  return { produits: arrondi(ch * (1 - pp / 100), 4), prestations: arrondi(ch * pp / 100, 4) };
}
/** Quote-part de charges fixes d'UNE portion. Clé « portions » : charges ÷ volume mensuel ;
 *  clé « temps » : charges ÷ heures de production mensuelles × temps de la portion (un produit long absorbe plus). */
export function quotePartCharges(p: Parametres, tempsParPortionMin: number | null, volume: number | null = p.volumeMensuelPortions): { valeur: number | null; manques: string[]; mode?: "portions" | "temps"; info?: string } {
  const manques: string[] = [];
  const ch = chargesReparties(p).produits;
  if (p.chargesFixesMensuelles == null) manques.push("charges fixes mensuelles");
  const r = p.repartition || REPARTITION_DEFAUT;
  const auto = r.cle === "auto";
  if (auto) {
    const tempsOk = !!(r.heuresProductionMensuelles && r.heuresProductionMensuelles > 0) && tempsParPortionMin != null;
    const sous = quotePartCharges({ ...p, repartition: { ...r, cle: tempsOk ? "temps" : "portions" } }, tempsParPortionMin, volume);
    return { ...sous, mode: tempsOk ? "temps" : "portions", info: tempsOk ? "répartie au temps de production" : `répartie par portion : ${!(r.heuresProductionMensuelles && r.heuresProductionMensuelles > 0) ? "heures de production mensuelles" : "temps de production de la portion"} non renseigné(es)` };
  }
  if (r.cle === "temps") {
    if (!(r.heuresProductionMensuelles && r.heuresProductionMensuelles > 0)) manques.push("heures de production mensuelles (répartition au temps)");
    if (tempsParPortionMin == null) manques.push("temps de travail par portion (répartition au temps)");
    if (ch == null || !(r.heuresProductionMensuelles! > 0) || tempsParPortionMin == null) return { valeur: null, manques };
    return { valeur: arrondi(ch / r.heuresProductionMensuelles! * (tempsParPortionMin / 60), 4), manques, mode: "temps" };
  }
  if (!(volume && volume > 0)) manques.push("volume mensuel estimé (portions)");
  if (ch == null || !(volume && volume > 0)) return { valeur: null, manques };
  return { valeur: arrondi(ch / volume, 4), manques, mode: "portions" };
}
/** Quote-part de charges fixes d'UNE prestation (part réservée aux prestations ÷ nombre de prestations par mois). */
export function quotePartPrestation(p: Parametres): number | null {
  const ch = chargesReparties(p).prestations; const n = p.repartition?.prestationsMensuelles;
  return ch != null && n && n > 0 ? arrondi(ch / n, 2) : null;
}

// ── Marge cible personnalisée ──
export type CibleMarge = { pct: number | null; source: "produit" | "categorie" | "famille" | "univers" | "generale" | "aucune"; famille?: string };
export function margeCibleEffective(p: Parametres, o: { produitId?: string | null; categorie?: string | null; univers?: (string | null)[] | null; nom?: string | null; tags?: string[] | null; prestation?: string | null }): CibleMarge {
  const m = p.margesCibles || MARGES_VIDES; const ok = (x: unknown): x is number => typeof x === "number" && x >= 0 && x < 100;
  if (o.produitId && ok(m.produit[o.produitId])) return { pct: m.produit[o.produitId], source: "produit" };
  if (o.categorie && ok(m.categorie[o.categorie])) return { pct: m.categorie[o.categorie], source: "categorie" };
  const fam = familleDe(o);
  if (fam && ok(m.famille?.[fam.cle])) return { pct: m.famille![fam.cle], source: "famille", famille: fam.libelle };
  const us = (o.univers || []).filter(Boolean).map(u => m.univers[u as string]).filter(ok);
  if (us.length) return { pct: Math.max(...us), source: "univers" }; // plusieurs univers : la cible la plus exigeante
  if (ok(p.margeCiblePct)) return { pct: p.margeCiblePct, source: "generale" };
  return { pct: null, source: "aucune" };
}
/** Équivalences : marge sur prix de vente ↔ taux de majoration du coût ↔ coefficient. */
export function equivalencesMarge(margePct: number | null): { margePct: number; majorationPct: number; coefficient: number } | null {
  if (margePct == null || !(margePct >= 0) || margePct >= 100) return null;
  return { margePct, majorationPct: arrondi(margePct / (100 - margePct) * 100, 1), coefficient: arrondi(100 / (100 - margePct), 2) };
}

function quantiteRef(q: number, unite: string, lien: Lien | undefined, refCible: UniteRef): number | null {
  const c = versUniteRef(unite);
  if (c && c.ref === refCible) return q * c.facteur;
  const conv = lien?.conversions?.[norm(unite)];
  if (typeof conv === "number" && conv > 0) return q * conv;
  return null;
}

/** Coût d'une recette par portion, avec la liste des manques. sousRecettes : profondeur limitée à 3. */
export function coutRecette(r: RecetteCout, fiche: FicheCout | null, matieres: Matiere[], params: Parametres, toutes: { recette: RecetteCout; fiche: FicheCout | null }[] = [], profondeur = 0): ResultatCout {
  const f = { ...FICHE_VIDE, ...(fiche || {}) };
  const manques: string[] = [];
  const parId = new Map(matieres.map(m => [m.id, m]));
  const lignes: LigneCout[] = (Array.isArray(r.ingredients) ? r.ingredients : []).map((i: any) => {
    const nom = typeof i === "object" ? String(i?.nom || "") : String(i || "");
    const cle = cleIngredient(nom); const unite = typeof i === "object" ? String(i?.unite || "") : "";
    const quantite = typeof i === "object" && i?.quantite !== "" && i?.quantite != null && isFinite(Number(i.quantite)) ? Number(i.quantite) : null;
    const lien: Lien | undefined = f.liens[cle] || params.alias[cle];
    const base = { nom, quantite, unite, cle };
    if (quantite == null) return { ...base, statut: "quantite_manquante" as const, cout: null, detail: "quantité à renseigner" };
    // Sous-recette (lien explicite, ou nom identique à une autre recette)
    const sousId = lien?.recetteId || (!lien?.stockItemId ? toutes.find(t => t.recette.id !== r.id && cleIngredient(t.recette.nom) === cle)?.recette.id : undefined);
    if (sousId && profondeur < 3) {
      const t = toutes.find(x => x.recette.id === sousId);
      if (!t) return { ...base, statut: "sous_recette_incomplete" as const, cout: null, detail: "sous-recette introuvable" };
      const sr = coutRecette(t.recette, t.fiche, matieres, { ...params }, toutes, profondeur + 1);
      const c = versUniteRef(unite);
      let cout: number | null = null;
      if (c?.ref === "unité" && sr.coutMatiere != null) cout = quantite * c.facteur * (sr.coutMatiere + (sr.coutEmballage ?? 0));
      else if (c?.ref === "kg" && sr.coutParKg != null) cout = quantite * c.facteur * sr.coutParKg;
      else { const conv = lien?.conversions?.[norm(unite)]; if (conv && sr.coutParKg != null) cout = quantite * conv * sr.coutParKg; }
      if (cout == null) return { ...base, statut: "sous_recette_incomplete" as const, cout: null, detail: `sous-recette « ${t.recette.nom} » : ${sr.complet ? "poids de fournée ou conversion à renseigner" : "coût incomplet"}`, sousRecette: t.recette.nom };
      return { ...base, statut: "ok" as const, cout: arrondi(cout, 4), detail: `${quantite} × « ${t.recette.nom} »`, sousRecette: t.recette.nom };
    }
    const m = lien?.stockItemId ? parId.get(lien.stockItemId) : undefined;
    if (!m) return { ...base, statut: "lien_manquant" as const, cout: null, detail: "à relier à une matière première" };
    if (m.prixRef == null || !(m.prixRef > 0)) return { ...base, statut: "prix_manquant" as const, cout: null, detail: `prix d'achat de « ${m.nom} » à saisir`, matiere: m };
    const ref = (versUniteRef(m.unite)?.ref) || "unité";
    const qRef = quantiteRef(quantite, unite, lien, ref);
    if (qRef == null) return { ...base, statut: "conversion_manquante" as const, cout: null, detail: `conversion « ${unite || "sans unité"} » → ${ref} à renseigner pour « ${m.nom} »`, matiere: m };
    const perte = lien?.pertePct && lien.pertePct > 0 && lien.pertePct < 100 ? lien.pertePct : 0;
    const cout = (qRef / (1 - perte / 100)) * m.prixRef;
    return { ...base, statut: "ok" as const, cout: arrondi(cout, 4), detail: `${arrondi(qRef, 4)} ${ref} × ${m.prixRef} €${perte ? ` (perte ${perte} %)` : ""}`, matiere: m };
  });
  if (!lignes.length) manques.push("ingrédients de la recette");
  for (const l of lignes) if (l.statut !== "ok") manques.push(`${l.nom || "ingrédient"} : ${l.detail}`);
  const portions = f.portions && f.portions > 0 ? f.portions : null;
  if (!portions) manques.push("nombre de portions par fournée");
  const matOk = lignes.length > 0 && lignes.every(l => l.statut === "ok");
  const coutMatiereFournee = matOk ? arrondi(lignes.reduce((s, l) => s + (l.cout || 0), 0), 4) : null;
  const coutMatiere = coutMatiereFournee != null && portions ? arrondi(coutMatiereFournee / portions, 4) : null;
  // Emballage (par portion vendue)
  let coutEmballage: number | null = 0;
  if (!f.emballages.length && !f.sansEmballage) { coutEmballage = null; manques.push("emballage utilisé (ou « aucun »)"); }
  else for (const e of f.emballages) { const m = parId.get(e.stockItemId); if (!m || m.prixRef == null) { coutEmballage = null; manques.push(`prix de l'emballage « ${m?.nom || "inconnu"} »`); break; } coutEmballage += (e.qte || 0) * m.prixRef; }
  if (coutEmballage != null) coutEmballage = arrondi(coutEmballage, 4);
  // Main-d'œuvre
  let coutMainOeuvre: number | null = null;
  if (f.tempsActifMin == null) manques.push("temps de travail actif par fournée");
  if (params.coutHoraire == null) manques.push("coût horaire de production");
  if (f.tempsActifMin != null && params.coutHoraire != null && portions) coutMainOeuvre = arrondi(f.tempsActifMin / 60 * params.coutHoraire / portions, 4);
  // Quote-part des charges (répartition choisie dans les paramètres)
  const tempsParPortionMin = f.tempsActifMin != null && portions ? arrondi(f.tempsActifMin / portions, 4) : null;
  const qp = quotePartCharges(params, tempsParPortionMin);
  for (const m of qp.manques) if (!manques.includes(m)) manques.push(m);
  const quotePart = qp.valeur;
  const perteV = f.perteInvendusPct && f.perteInvendusPct > 0 && f.perteInvendusPct < 100 ? f.perteInvendusPct : 0;
  const coutVariable = [coutMatiere, coutEmballage, coutMainOeuvre].every(x => x != null) ? arrondi(coutMatiere! + coutEmballage! + coutMainOeuvre!, 4) : null;
  const coutRevient = coutVariable != null && quotePart != null ? arrondi((coutVariable + quotePart) / (1 - perteV / 100), 4) : null;
  const coutParKg = coutMatiereFournee != null && f.poidsFourneeG && f.poidsFourneeG > 0 ? arrondi(coutMatiereFournee / (f.poidsFourneeG / 1000), 4) : null;
  // Plancher : uniquement les coûts déjà connus (jamais d'estimation des manquants), pour détecter une perte certaine.
  const matConnue = portions ? arrondi(lignes.reduce((s, l) => s + (l.statut === "ok" ? (l.cout || 0) : 0), 0) / portions, 4) : null;
  const coutMinimalConnu = coutRevient != null ? coutRevient : matConnue != null ? arrondi(matConnue + (coutEmballage || 0) + (coutMainOeuvre || 0) + (quotePart || 0), 4) : null;
  return { lignes, portions, coutMatiereFournee, coutMatiere, coutEmballage, coutMainOeuvre, quotePart, coutRevient, coutParKg, manques, complet: coutRevient != null, coutVariable, pertePct: perteV, tempsParPortionMin, modeRepartition: qp.mode, infoRepartition: qp.info, coutMinimalConnu };
}

export type AnalyseVente = {
  prixAffiche: number | null; prixHT: number | null; tvaConfirmee: boolean;
  margeBrute: number | null; tauxMargeBrute: number | null; margeNette: number | null; tauxMargeNette: number | null;
  /** Taux de majoration du coût de revient (%) = marge nette ÷ coût de revient ; coefficient = prix HT ÷ coût de revient. */
  tauxMajoration: number | null; coefficient: number | null;
  prixConseille: number | null; prixConseilleTTC: number | null; seuilRentabilite: number | null; manques: string[];
  margeCiblePct: number | null; sourceMargeCible: CibleMarge["source"];
};
/** Marge brute = prix HT − (matière + emballage) ; marge nette = prix HT − coût de revient ;
 *  seuil de rentabilité (portions / mois) = charges fixes ÷ (prix HT − coûts variables par portion) ;
 *  prix conseillé HT = coût de revient ÷ (1 − marge cible). */
export function analyseVente(c: ResultatCout, prixAffiche: number | null, p: Parametres, cible: CibleMarge = margeCibleEffective(p, {})): AnalyseVente {
  const manques: string[] = [];
  const tvaConfirmee = p.tvaVentePct != null;
  const prixHT = prixAffiche != null && prixAffiche > 0 ? arrondi(tvaConfirmee ? prixAffiche / (1 + p.tvaVentePct! / 100) : prixAffiche, 4) : null;
  if (prixAffiche == null) manques.push("prix de vente");
  if (!tvaConfirmee) manques.push("taux de TVA de vente (à confirmer avec la comptable) — calcul sur le prix affiché en attendant");
  const variable = c.coutMatiere != null && c.coutEmballage != null ? c.coutMatiere + c.coutEmballage : null;
  const margeBrute = prixHT != null && variable != null ? arrondi(prixHT - variable, 4) : null;
  const margeNette = prixHT != null && c.coutRevient != null ? arrondi(prixHT - c.coutRevient, 4) : null;
  const variableComplet = variable != null && c.coutMainOeuvre != null ? variable + c.coutMainOeuvre : null;
  const contribution = prixHT != null && variableComplet != null ? prixHT - variableComplet : null;
  const seuilRentabilite = contribution != null && contribution > 0 && p.chargesFixesMensuelles != null ? Math.ceil(p.chargesFixesMensuelles / contribution) : null;
  if (cible.pct == null) manques.push("marge cible souhaitée (%)");
  const prixConseille = c.coutRevient != null && cible.pct != null && cible.pct < 100 ? arrondi(c.coutRevient / (1 - cible.pct / 100), 2) : null;
  return {
    prixAffiche, prixHT, tvaConfirmee, margeBrute, tauxMargeBrute: margeBrute != null && prixHT ? arrondi(margeBrute / prixHT * 100, 1) : null,
    margeNette, tauxMargeNette: margeNette != null && prixHT ? arrondi(margeNette / prixHT * 100, 1) : null,
    tauxMajoration: margeNette != null && c.coutRevient ? arrondi(margeNette / c.coutRevient * 100, 1) : null,
    coefficient: prixHT != null && c.coutRevient ? arrondi(prixHT / c.coutRevient, 2) : null,
    margeCiblePct: cible.pct, sourceMargeCible: cible.source,
    prixConseille, prixConseilleTTC: prixConseille != null && tvaConfirmee ? arrondi(prixConseille * (1 + p.tvaVentePct! / 100), 2) : null,
    seuilRentabilite, manques,
  };
}

export type AnalyseLot = {
  n: number; prixLot: number; prixSansRemise: number; remiseEuros: number; remisePct: number;
  coutLot: number | null; margeLot: number | null; margeUnitaireEquivalente: number | null; margeSiVenteUnitaire: number | null; margePerdue: number | null;
  alerte: "vente_a_perte" | "sous_marge_cible" | null; statut: "impact_calcule_a_valider" | "donnees_manquantes";
};
/** Impact réel d'un lot ou d'une promotion par rapport à la vente à l'unité. Jamais validé automatiquement. */
export function analyseLot(n: number, prixLot: number, prixUnitaire: number, coutRevientUnitaire: number | null, coutEmballageLotSupp = 0, margeCiblePct: number | null = null, tvaVentePct: number | null = null): AnalyseLot {
  const ht = (x: number) => (tvaVentePct != null ? x / (1 + tvaVentePct / 100) : x);
  const prixSansRemise = arrondi(n * prixUnitaire);
  const remiseEuros = arrondi(prixSansRemise - prixLot);
  const remisePct = prixSansRemise > 0 ? arrondi(remiseEuros / prixSansRemise * 100, 1) : 0;
  if (coutRevientUnitaire == null) return { n, prixLot, prixSansRemise, remiseEuros, remisePct, coutLot: null, margeLot: null, margeUnitaireEquivalente: null, margeSiVenteUnitaire: null, margePerdue: null, alerte: null, statut: "donnees_manquantes" };
  const coutLot = arrondi(n * coutRevientUnitaire + coutEmballageLotSupp, 4);
  const margeLot = arrondi(ht(prixLot) - coutLot, 4);
  const margeSiVenteUnitaire = arrondi(n * (ht(prixUnitaire) - coutRevientUnitaire), 4);
  const alerte = margeLot < 0 ? "vente_a_perte" : margeCiblePct != null && ht(prixLot) > 0 && margeLot / ht(prixLot) * 100 < margeCiblePct ? "sous_marge_cible" : null;
  return { n, prixLot, prixSansRemise, remiseEuros, remisePct, coutLot, margeLot, margeUnitaireEquivalente: arrondi(margeLot / n, 4), margeSiVenteUnitaire, margePerdue: arrondi(margeSiVenteUnitaire - margeLot, 4), alerte, statut: "impact_calcule_a_valider" };
}

/** Liste consolidée des ingrédients d'un ensemble de recettes (sous-recettes exclues), avec les recettes qui les utilisent. */
export function ingredientsConsolides(recettes: RecetteCout[]): { cle: string; nom: string; recettes: string[]; unites: string[]; sansQuantite: number; conversionARenseigner: boolean }[] {
  const noms = new Set(recettes.map(r => cleIngredient(r.nom)));
  const m = new Map<string, { cle: string; nom: string; recettes: string[]; unites: string[]; sansQuantite: number; conversionARenseigner: boolean }>();
  for (const r of recettes) for (const i of Array.isArray(r.ingredients) ? r.ingredients : []) {
    const nom = typeof i === "object" ? String(i?.nom || "").trim() : String(i || "").trim(); const cle = cleIngredient(nom);
    if (!cle || noms.has(cle)) continue;
    const u = typeof i === "object" ? String(i?.unite || "") : "";
    const x = m.get(cle) || { cle, nom, recettes: [], unites: [], sansQuantite: 0, conversionARenseigner: false };
    if (!x.recettes.includes(r.nom)) x.recettes.push(r.nom);
    if (u && !x.unites.includes(u)) x.unites.push(u);
    if (typeof i !== "object" || i?.quantite == null || i?.quantite === "") x.sansQuantite++;
    if (u && !versUniteRef(u)) x.conversionARenseigner = true;
    m.set(cle, x);
  }
  return Array.from(m.values()).sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
}

/** Informations à transmettre pour une recette (checklist). */
export function aCompleter(r: RecetteCout & { allergenes?: string[] | null; conservation?: string | null }, fiche: FicheCout | null, c: ResultatCout): string[] {
  const f = { ...FICHE_VIDE, ...(fiche || {}) }; const out: string[] = [];
  if (!f.poidsFourneeG) out.push("poids d'une fournée (g)");
  if (!f.portions) out.push("nombre de portions par fournée");
  if (f.tempsActifMin == null) out.push("temps de travail actif par fournée (min)");
  const sansQ = c.lignes.filter(l => l.statut === "quantite_manquante").map(l => l.nom);
  if (sansQ.length) out.push(`quantités : ${sansQ.join(", ")}`);
  const prix = Array.from(new Set(c.lignes.filter(l => l.statut === "lien_manquant" || l.statut === "prix_manquant").map(l => l.matiere?.nom || l.nom)));
  if (prix.length) out.push(`prix d'achat : ${prix.join(", ")}`);
  const conv = c.lignes.filter(l => l.statut === "conversion_manquante").map(l => `${l.nom} (${l.unite})`);
  if (conv.length) out.push(`poids ou volume de : ${conv.join(", ")}`);
  if (!(f.allergenesConfirmes?.length || r.allergenes?.length)) out.push("allergènes confirmés (étiquettes des produits utilisés)");
  if (!(f.conservation || r.conservation)) out.push("conservation : durée et température");
  if (!f.emballages.length && !f.sansEmballage) out.push("emballage utilisé (ou « aucun »)");
  return out;
}

// ── Persistance sans migration ──
export const REF_PARAMETRES = "PARAM-RENTA";
export const TYPE_FICHE_COUT = "fiche_cout";
const MARQUEUR = "⟦données⟧";
/** Notes lisibles par un humain, suivies des données structurées. */
export const ecrireNotes = (titre: string, donnees: unknown) => `${titre}\n${MARQUEUR}${JSON.stringify(donnees)}`;
export function lireNotes<T extends object>(notes: string | null | undefined, defaut: T): T {
  const s = String(notes || ""); const i = s.indexOf(MARQUEUR);
  if (i < 0) return { ...defaut };
  try { const o = JSON.parse(s.slice(i + MARQUEUR.length)); return o && typeof o === "object" ? { ...defaut, ...o } : { ...defaut }; } catch { return { ...defaut }; }
}
export const TYPES_MATIERE = ["ingredient", "emballage", "consommable"] as const;
/** Ligne stock_global (FOOD) → matière du référentiel. Un prix nul ou absent reste « à saisir ». */
export function matiereDepuisStock(r: any): Matiere {
  const type = (TYPES_MATIERE as readonly string[]).includes(r?.sous_categorie) ? r.sous_categorie : "ingredient";
  const p = Number(r?.prix_achat);
  return { id: r.id, nom: r.nom, categorie: type, unite: r.unite || "unité", prixRef: isFinite(p) && p > 0 ? p : null, fournisseur: r.fournisseur_nom ?? null };
}
/** Détection d'un lot : « Lot de 4 crêpes Nutella » → { n: 4, base: « crêpes nutella » }. */
export function lireLot(nom: string): { n: number; base: string } | null {
  const m = norm(nom).match(/^lot de (\d+)\s+(.*)$/);
  return m ? { n: Number(m[1]), base: m[2] } : null;
}
/** Historique des prix d'une matière à partir des achats enregistrés (plus récent d'abord). */
export function historiquePrix(achats: { date: string; fournisseur_nom?: string; lignes?: any[] }[], stockItemId: string): { date: string; fournisseur: string; prixUnitaire: number; quantite: number; produit: string }[] {
  const out: { date: string; fournisseur: string; prixUnitaire: number; quantite: number; produit: string }[] = [];
  for (const a of achats || []) for (const l of Array.isArray(a.lignes) ? a.lignes : []) if (l?.stockItemId === stockItemId) out.push({ date: a.date, fournisseur: a.fournisseur_nom || "", prixUnitaire: Number(l.prixUnitaire), quantite: Number(l.quantite), produit: String(l.produit || "") });
  return out.sort((x, y) => (x.date < y.date ? 1 : -1));
}

// ── Simulations comparatives de volume ──
export type LigneSimulation = { volume: number; quotePart: number | null; coutRevient: number | null; prixConseille: number | null; margeNette: number | null; tauxMargeNette: number | null; resultatMensuel: number | null };
/** Coût, prix conseillé et résultat pour plusieurs volumes mensuels (portions). Seule la quote-part de charges
 *  varie avec le volume ; tout coût inconnu laisse la ligne « à calculer ». Clé « temps » : la quote-part ne dépend
 *  pas du volume vendu, elle est reprise telle quelle. */
export function simulerVolumes(c: ResultatCout, prixHT: number | null, p: Parametres, cible: number | null = p.margeCiblePct, volumes: number[] = VOLUMES_SIMULATION): LigneSimulation[] {
  return volumes.map(volume => {
    const qp = (c.modeRepartition === "temps" || (c.modeRepartition == null && p.repartition?.cle === "temps")) ? c.quotePart : quotePartCharges({ ...p, repartition: { ...(p.repartition || REPARTITION_DEFAUT), cle: "portions" } }, null, volume).valeur;
    const coutRevient = c.coutVariable != null && qp != null ? arrondi((c.coutVariable + qp) / (1 - c.pertePct / 100), 4) : null;
    const prixConseille = coutRevient != null && cible != null && cible < 100 ? arrondi(coutRevient / (1 - cible / 100), 2) : null;
    const margeNette = coutRevient != null && prixHT != null ? arrondi(prixHT - coutRevient, 4) : null;
    return { volume, quotePart: qp, coutRevient, prixConseille, margeNette, tauxMargeNette: margeNette != null && prixHT ? arrondi(margeNette / prixHT * 100, 1) : null, resultatMensuel: margeNette != null ? arrondi(margeNette * volume, 2) : null };
  });
}
/** Charges fixes par portion selon le volume (calculable dès que les charges sont connues). */
export const chargesParPortion = (p: Parametres, volumes: number[] = VOLUMES_SIMULATION) => volumes.map(v => ({ volume: v, valeur: quotePartCharges({ ...p, repartition: { ...(p.repartition || REPARTITION_DEFAUT), cle: "portions" } }, null, v).valeur }));

// ── Alerte sur un tarif existant (le tarif n'est jamais modifié) ──
/** Trois alertes distinctes : « vente à perte » (ne_couvre_pas), « marge insuffisante » (sous_marge_cible),
 *  « données manquantes » (a_calculer). Une perte est « certaine » quand les seuls coûts connus dépassent déjà le tarif. */
export type AlerteTarif = { statut: "a_calculer" | "ne_couvre_pas" | "sous_marge_cible" | "ok" | "prix_absent"; margeNette: number | null; tauxMargeNette: number | null; prixCible: number | null; ecartPrix: number | null; motif: string; partiel?: boolean };
export function alerteTarif(coutRevient: number | null, prixHT: number | null, margeCiblePct: number | null, coutMinimalConnu: number | null = null): AlerteTarif {
  const vide = { margeNette: null, tauxMargeNette: null, prixCible: null, ecartPrix: null };
  if (prixHT == null || !(prixHT > 0)) return { statut: "prix_absent", ...vide, motif: "Tarif non renseigné" };
  if (coutRevient == null || !(coutRevient > 0)) {
    if (coutMinimalConnu != null && coutMinimalConnu > prixHT) return { statut: "ne_couvre_pas", ...vide, partiel: true, margeNette: null, motif: `Vente à perte certaine : les seuls coûts déjà connus (${coutMinimalConnu.toLocaleString("fr-FR", { maximumFractionDigits: 2 })} €) dépassent le tarif ; d'autres données manquent encore` };
    return { statut: "a_calculer", ...vide, motif: "Données manquantes : coût de revient à calculer" };
  }
  const margeNette = arrondi(prixHT - coutRevient, 4); const taux = arrondi(margeNette / prixHT * 100, 1);
  const prixCible = margeCiblePct != null && margeCiblePct < 100 ? arrondi(coutRevient / (1 - margeCiblePct / 100), 2) : null;
  const ecartPrix = prixCible != null ? arrondi(prixCible - prixHT, 2) : null;
  if (margeNette < 0) return { statut: "ne_couvre_pas", margeNette, tauxMargeNette: taux, prixCible, ecartPrix, motif: "Vente à perte : le tarif ne couvre pas le coût de revient" };
  if (margeCiblePct != null && taux < margeCiblePct) return { statut: "sous_marge_cible", margeNette, tauxMargeNette: taux, prixCible, ecartPrix, motif: `Marge insuffisante : ${taux.toLocaleString("fr-FR")} % < cible ${margeCiblePct} %` };
  return { statut: "ok", margeNette, tauxMargeNette: taux, prixCible, ecartPrix, motif: margeCiblePct != null ? "Marge cible atteinte" : "Coûts couverts (aucune marge cible définie)" };
}
/** Univers d'une recette d'après ses étiquettes « pole:… » (jamais deviné). */
export const universDeTags = (tags: string[] | null | undefined) => (tags || []).filter(t => t.startsWith("pole:")).map(t => t.slice(5));
/** Paramètres prévisionnels de la fondatrice du 29/12/2026 (modifiables ; TVA et prix d'achat non précisés). */
/** Saisie depuis l'iPhone : ce qui manque, par étape, pour une liste de recettes (aucune valeur supposée). */
export type EtapeSaisie = { cle: "achats" | "rendements" | "temps" | "emballages" | "heures"; libelle: string; faits: number; total: number; aFaire: string[] };
export function parcoursSaisie(recettes: { recette: RecetteCout; fiche: FicheCout | null; cout: ResultatCout | null }[], matieres: Matiere[], p: Parametres): EtapeSaisie[] {
  const n = recettes.length;
  const sansPrix = new Set<string>(); let lignesOk = 0, lignesTot = 0;
  for (const x of recettes) for (const l of x.cout?.lignes || []) { lignesTot++; if (l.statut === "ok") lignesOk++; else if (l.statut === "prix_manquant" || l.statut === "lien_manquant") sansPrix.add(l.nom); }
  const rendOk = recettes.filter(x => x.fiche?.portions && x.fiche.portions > 0);
  const tempsOk = recettes.filter(x => x.fiche?.tempsActifMin != null);
  const embOk = recettes.filter(x => x.fiche && (x.fiche.sansEmballage || x.fiche.emballages.length > 0));
  const auTemps = p.repartition?.cle === "temps" || p.repartition?.cle === "auto";
  const etapes: EtapeSaisie[] = [
    { cle: "achats", libelle: "Achats (tickets, factures) et prix des matières", faits: lignesOk, total: lignesTot, aFaire: Array.from(sansPrix).slice(0, 12) },
    { cle: "rendements", libelle: "Rendements (portions et poids par fournée)", faits: rendOk.length, total: n, aFaire: recettes.filter(x => !rendOk.includes(x)).map(x => x.recette.nom) },
    { cle: "temps", libelle: "Temps de production actif par fournée", faits: tempsOk.length, total: n, aFaire: recettes.filter(x => !tempsOk.includes(x)).map(x => x.recette.nom) },
    { cle: "emballages", libelle: "Emballages (ou « aucun »)", faits: embOk.length, total: n, aFaire: recettes.filter(x => !embOk.includes(x)).map(x => x.recette.nom) },
  ];
  if (auTemps) etapes.push({ cle: "heures", libelle: "Heures de production par mois (répartition au temps)", faits: p.repartition?.heuresProductionMensuelles ? 1 : 0, total: 1, aFaire: p.repartition?.heuresProductionMensuelles ? [] : ["heures de production mensuelles"] });
  return etapes;
}
export const PARAMETRES_PREVISIONNELS_2026_12_29 = { coutHoraire: 20, chargesFixesMensuelles: 300, volumeMensuelPortions: 250, margeCiblePct: 60 } as const;
