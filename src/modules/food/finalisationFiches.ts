// ═══════════════════════════════════════════════════════════
// Finalisation des fiches techniques : rubriques par univers et état réel de chaque recette.
// Règles PURES, en lecture seule : rien n'est publié, validé, chiffré ni modifié par ce module.
// Une recette peut appartenir à plusieurs rubriques et plusieurs univers SANS copie : on calcule
// seulement des appartenances. Une valeur absente reste absente (jamais devinée).
// ═══════════════════════════════════════════════════════════

export type Univers = "bellafood" | "vildor" | "bellaevents";
export const UNIVERS: Record<Univers, string> = { bellafood: "Bella’Food", vildor: "Vil’Dor Pâtisse", bellaevents: "Bella’Events" };

type R = { cle: string; univers: Univers; libelle: string; motif: RegExp; categories?: string[] };
// Motifs appliqués au nom + catégorie + sous-catégorie normalisés (sans accents, minuscules).
export const RUBRIQUES: R[] = [
  { cle: "entrees_salades", univers: "bellafood", libelle: "Entrées et salades", motif: /\b(salade|entree|soupe|veloute|accras|acras|marinades? de morue)\b/, categories: ["salade", "entree", "soupe"] },
  { cle: "plats", univers: "bellafood", libelle: "Plats", motif: /\b(boeuf|poulet|dinde|pintade|colombo|hachis|gratin|burger|barquette|riz (frit|cantonais|saute|au thon|au curry|mexicain|a la tomate)|quiche|pizza|bokit|bake|crepe (jambon|lardon)|saumon en croute|lentilles cuisinees|brochette)\b/, categories: ["boeuf", "poulet", "volaille", "burger", "pates", "street_food"] },
  { cle: "accompagnements", univers: "bellafood", libelle: "Accompagnements", motif: /\b(accompagnement|frites|riz (blanc|nature|djon|au lait de coco|ail|citronne|cremeux|aux legumes)|plantains?|haricots|legumes|supplement)\b/, categories: ["accompagnement"] },
  { cle: "sauces_marinades", univers: "bellafood", libelle: "Sauces et marinades", motif: /\b(sauce|marinades?|mayonnaise|huile pimentee|chili douce|vinaigrette)\b/, categories: ["sauce"] },
  { cle: "boissons_sans_alcool", univers: "bellafood", libelle: "Boissons sans alcool", motif: /\b(jus|boisson|smoothie|milkshake|the glace|limonade|eau de coco|sans alcool|sirop de)\b/, categories: ["jus", "boisson", "smoothie", "milkshake", "the_glace", "mocktail"] },
  { cle: "desserts", univers: "bellafood", libelle: "Desserts", motif: /\b(dessert|crepes? (nutella|sucre|au chocolat|classiques|legeres)|gaufres?|flan|verrine|danette|blanc-manger|tiramisu|banoffee|crumble)\b/, categories: ["dessert", "crepe", "gaufre"] },
  { cle: "pates_biscuits_base", univers: "vildor", libelle: "Pâtes et biscuits de base", motif: /\b(pate (brisee|sucree|sablee|feuilletee|a choux|friable|a savarin|a crepes|a gaufres|a pizza)|pate a|biscuit|genoise|dacquoise|joconde|craquelin|fond de|meringue)\b/ },
  { cle: "cremes_garnitures", univers: "vildor", libelle: "Crèmes et garnitures", motif: /\b(creme|ganache|chantilly|mousseline|diplomate|chiboust|curd|cremeux|appareil a (creme|flan)|frangipane|caramel|coulis|compote|marmelade|gelifie|glacage|sirop|mousse|foisonner)\b/ },
  { cle: "patisseries", univers: "vildor", libelle: "Pâtisseries", motif: /\b(tartes?|tartelettes?|entremets?|eclairs?|religieuse|paris-brest|saint-honore|mille-?feuille|fraisier|opera|charlotte|bavaroise|macarons?|financiers?|madeleines?|cake|cookies|choux|chouquette|tropezienne|savarin|pavlova|cheesecake|buche|roule|gateaux?|moelleux|brownie|quatre-quart|ile flottante|emotion|galette des rois|basbousa)\b/, categories: ["patisserie", "cake", "entremet", "macaron", "cupcake"] },
  { cle: "viennoiseries_boulangerie", univers: "vildor", libelle: "Viennoiseries et boulangerie", motif: /\b(croissants?|pains?|brioches?|viennoiserie|chausson|palmier|sacristain|oranais|cornet|roll|cinnamon)\b/, categories: ["pain", "viennoiserie"] },
  { cle: "cake_design", univers: "vildor", libelle: "Cake design", motif: /\b(layer|bento|wedding|naked|pate a sucre|fondant|pate a ecriture|roses en pate|decors?|cake pops|molly|glacage (royal|miroir)|cupcakes?)\b/ },
  { cle: "chocolaterie_confiserie", univers: "vildor", libelle: "Chocolaterie et confiserie", motif: /\b(temperage|mise au point|bonbons?|truffes?|nougat(ine)?|caramels tendres|pates de fruits|rochers?|croustillant|fruits secs caramelises|barres|bouchees|croquettes|saucisson sucre|twix)\b/ },
  { cle: "desserts_glaces", univers: "vildor", libelle: "Desserts glacés", motif: /\b(glaces?|sorbets?|dessert glace|bombe|parfait glace)\b/, categories: ["glace"] },
  { cle: "mignardises", univers: "bellaevents", libelle: "Mignardises", motif: /\b(macarons?|mignardise|financiers?|madeleines?|chouquettes?|mini|petits? fours?|truffes?|cake pops|rochers?|tartelettes?|verrines?|bouchees|cigarette russe|spritz|comtesses|cupcakes?)\b/ },
  { cle: "petits_dejeuners_brunchs", univers: "bellaevents", libelle: "Petits-déjeuners et brunchs", motif: /\b(croissants?|pain au|pain aux|brioches?|pancakes?|crepes?|gaufres?|chausson|cinnamon|smoothie|jus d|palmier)\b/ },
  { cle: "menus_evenementiels", univers: "bellaevents", libelle: "Menus événementiels", motif: /\b(dinde|pintade|saumon en croute|buche|noel|festive?|reveillon|galette des rois|wedding|layer|entremets?|fraisier|opera|saint-honore)\b/ },
  { cle: "buffets", univers: "bellaevents", libelle: "Buffets", motif: /\b(salade|accras|acras|quiches?|mini pizza|verrines?|brochettes?|beignets|dombres|plateau|wraps?)\b/ },
  { cle: "cocktails_sans_alcool", univers: "bellaevents", libelle: "Cocktails sans alcool", motif: /\b(mocktail|cocktail|sans alcool|limonade|fizz|mojito|the glace)\b/, categories: ["mocktail", "cocktail"] },
  { cle: "coffrets_gourmands", univers: "bellaevents", libelle: "Coffrets gourmands", motif: /\b(coffret|boite|lot de|bonbons?|truffes?|nougat|pates de fruits|caramels|gateaux secs|rochers|sables?|spritz|macarons|cookies|financiers|madeleines)\b/ },
];

export const normaliser = (s: string) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’']/g, " ").toLowerCase();

/** Résumé d'une recette (calculé à partir de la base, sans le texte des fiches). */
export type FicheResume = {
  id: string; nom: string; statut: string | null; categorie?: string | null; sousCategorie?: string | null; tags?: string[] | null;
  nbIngredients: number; nbQuantitesManquantes: number; nbEtapes: number;
  rendement: boolean; temps: boolean; temperature: boolean; conservation: boolean; nbAllergenes: number;
  cout: boolean; prix: boolean; validee: boolean; enVente: boolean;
  /** Nom + noms d'ingrédients (ou termes repérés), pour les restrictions. */
  texte: string;
};

export function rubriquesDe(r: Pick<FicheResume, "nom" | "categorie" | "sousCategorie" | "tags">): { univers: Univers; cle: string; libelle: string }[] {
  const t = normaliser(`${r.nom} ${r.sousCategorie || ""}`);
  const poles = (r.tags || []).filter(x => x.startsWith("pole:")).map(x => x.slice(5));
  const out = RUBRIQUES.filter(q => q.motif.test(t) || (!!r.categorie && (q.categories || []).includes(r.categorie)));
  // Un tag de pôle explicite restreint les univers proposés (jamais d'ajout d'univers non prévu).
  const filtre = poles.length ? out.filter(q => poles.includes(q.univers)) : out;
  return (filtre.length ? filtre : out).map(({ univers, cle, libelle }) => ({ univers, cle, libelle }));
}

export type Restriction = { type: "interdit" | "a_verifier"; motif: string };
/** Porc, alcool, canard, foie gras = interdits à la vente ; composants d'origine incertaine = à vérifier. */
export function restrictions(r: Pick<FicheResume, "nom" | "texte" | "tags">): Restriction[] {
  const nom = normaliser(r.nom), t = normaliser(`${r.nom} ${r.texte}`), out: Restriction[] = [];
  const sansAlcool = /sans alcool/.test(nom), volaille = /(volaille|dinde|poulet|boeuf)/.test(t);
  if (/\b(porc|bacon|chorizo|rillettes?)\b/.test(t) && !/sans porc/.test(t)) out.push({ type: "interdit", motif: "porc" });
  if (/\b(jambon|lardons?)\b/.test(t) && !volaille) out.push({ type: "interdit", motif: "porc (jambon ou lardons sans précision « volaille »)" });
  if (/\bsaucisson\b/.test(t) && !/chocolat/.test(t)) out.push({ type: "interdit", motif: "porc (saucisson)" });
  if (!sansAlcool && /\b(rhum|kirsch|calvados|liqueurs?|cognac|armagnac|grand marnier|cointreau|amaretto|marsala|porto|whisky|vodka|vin blanc|vin rouge|bieres?)\b/.test(t)) out.push({ type: "interdit", motif: "alcool" });
  if (!sansAlcool && /\b(punch|champagne|prosecco|chenet|chandon)\b/.test(nom)) out.push({ type: "interdit", motif: "alcool" });
  if (/\bcanard\b/.test(t)) out.push({ type: "interdit", motif: "canard" });
  if (/foie gras/.test(t)) out.push({ type: "interdit", motif: "foie gras" });
  if (/\bgelatine\b/.test(t)) out.push({ type: "a_verifier", motif: "gélatine : origine à préciser (bovine, poisson ou agar-agar)" });
  if (/\bmerguez\b/.test(t) || /\bsaucisses?\b(?! (fumee )?de (poulet|volaille|boeuf|dinde))/.test(t)) out.push({ type: "a_verifier", motif: "merguez ou saucisse : composition sans porc à confirmer" });
  if (/\btrablit\b/.test(t)) out.push({ type: "a_verifier", motif: "extrait de café : absence d’alcool à confirmer" });
  if (/\b(crevettes?|calamars?|fruits de mer|crabe|homard|gambas|sauce d huitre|huitres?|moules (de bouchot|marinieres))\b/.test(t)) out.push({ type: "a_verifier", motif: "crustacés ou mollusques : validation fondatrice" });
  if ((r.tags || []).includes("attente_validation_fondatrice") && !out.some(x => x.type === "a_verifier")) out.push({ type: "a_verifier", motif: "en attente de validation fondatrice" });
  return out;
}

/** Familles à risque sanitaire : conservation et température obligatoires avant la vente. */
export function risqueSanitaire(r: Pick<FicheResume, "nom" | "texte">): string | null {
  const t = normaliser(`${r.nom} ${r.texte}`);
  if (/(mayonnaise|oeufs? crus?|tiramisu|mascarpone|mousse|chantilly|creme (patissiere|diplomate|mousseline|chiboust|anglaise|au beurre|crue)|ganache|cremeux|bavaroise|cheesecake)/.test(t)) return "produit à base d’œufs ou de crème (chaîne du froid, durée de conservation)";
  if (/(crevettes?|morue|saumon|thon|poisson|calamars?|fruits de mer|anchois)/.test(t)) return "produit de la mer (chaîne du froid)";
  if (/(glaces?|sorbets?|dessert glace)/.test(t)) return "produit glacé (température de stockage)";
  if (/(riz|hache|burger|poulet|dinde|boeuf|volaille)/.test(t)) return "viande ou riz cuit (refroidissement et remise en température)";
  return null;
}

export type Etat = "archivee_non_eligible" | "incomplete" | "attente_validation_alimentaire" | "complete_a_verifier" | "a_tester" | "attente_validation_sanitaire" | "cout_a_calculer" | "validation_finale" | "validee" | "prete";
export const ETATS: Record<Etat, string> = {
  archivee_non_eligible: "Archivée ou non éligible", incomplete: "Incomplète", attente_validation_alimentaire: "En attente de validation alimentaire",
  complete_a_verifier: "Complète, à vérifier", a_tester: "À tester en cuisine", attente_validation_sanitaire: "En attente de validation sanitaire",
  cout_a_calculer: "Coût de revient à calculer", validation_finale: "Validation finale à donner", validee: "Validée (prix à fixer)", prete: "Prête à commercialiser",
};
const ORDRE: Etat[] = ["attente_validation_alimentaire", "incomplete", "complete_a_verifier", "a_tester", "attente_validation_sanitaire", "cout_a_calculer", "validation_finale", "validee", "prete"];

export type Diagnostic = { etat: Etat; manques: string[]; restrictions: Restriction[]; risque: string | null; base: boolean; etapesRestantes: number; priorite: number };

/** État réel = première étape non franchie. Aucune étape n'est réputée franchie sans preuve en base. */
export function diagnostic(r: FicheResume): Diagnostic {
  const tags = r.tags || [];
  const rs = restrictions(r), risque = risqueSanitaire(r);
  const base = tags.includes("composant_non_commercial") || tags.includes("base_patisserie") || /^(pate|biscuit|genoise|creme|ganache|appareil|glacage|meringue|sirop|coulis|foisonner|realiser|mise au point|fond de|craquelin|frangipane)\b/.test(normaliser(r.nom));
  const manques: string[] = [];
  if (!r.nbIngredients) manques.push("ingrédients");
  if (r.nbQuantitesManquantes) manques.push(`${r.nbQuantitesManquantes} quantité(s)`);
  if (!r.nbEtapes) manques.push("étapes");
  if (!r.rendement) manques.push("rendement ou nombre de parts");
  if (!r.temps) manques.push("temps");
  if (!r.nbAllergenes) manques.push("allergènes confirmés");
  if (!r.conservation) manques.push("conservation");
  if (risque && !r.temperature) manques.push("température");
  if (!r.cout) manques.push("coût de revient");
  if (!r.prix) manques.push("prix conseillé");
  const verifiee = r.statut === "actif" || r.statut === "validee" || r.statut === "testee";
  const testee = r.statut === "testee" || r.statut === "validee" || r.validee || tags.includes("testee") || r.enVente;
  let etat: Etat;
  if (r.statut === "archivee" || rs.some(x => x.type === "interdit")) etat = "archivee_non_eligible";
  // La décision alimentaire (garder ou adapter) précède l'effort de complétion.
  else if (rs.length) etat = "attente_validation_alimentaire";
  else if (!r.nbIngredients || !r.nbEtapes || r.nbQuantitesManquantes > 0 || !r.rendement) etat = "incomplete";
  else if (!verifiee) etat = "complete_a_verifier";
  else if (!testee) etat = "a_tester";
  else if (!r.nbAllergenes || (risque && (!r.conservation || !r.temperature))) etat = "attente_validation_sanitaire";
  else if (!r.cout) etat = "cout_a_calculer";
  else if (!r.validee && r.statut !== "validee") etat = "validation_finale";
  else if (!r.prix) etat = "validee";
  else etat = "prete";
  const idx = ORDRE.indexOf(etat);
  const etapesRestantes = etat === "archivee_non_eligible" ? 99 : ORDRE.length - 1 - idx;
  // Priorité commerciale : moins d'étapes restantes d'abord ; déjà en vente et produit vendable seul avant les bases.
  const priorite = etapesRestantes * 10 + (r.enVente ? 0 : 3) + (base ? 4 : 0) + (r.prix ? 0 : 1);
  return { etat, manques, restrictions: rs, risque, base, etapesRestantes, priorite };
}

export type LignePilotage = { id: string; nom: string; univers: Univers[]; rubriques: string[] } & Diagnostic;
export function tableauPilotage(liste: FicheResume[]): LignePilotage[] {
  return liste.map(r => {
    const rub = rubriquesDe(r), d = diagnostic(r);
    return { id: r.id, nom: r.nom, univers: Array.from(new Set(rub.map(x => x.univers))), rubriques: rub.map(x => x.libelle), ...d };
  }).sort((a, b) => a.priorite - b.priorite || a.nom.localeCompare(b.nom, "fr"));
}

export function synthese(lignes: LignePilotage[]) {
  const parEtat: Record<string, number> = {}, parRubrique: Record<string, Record<string, number>> = {};
  for (const l of lignes) {
    parEtat[l.etat] = (parEtat[l.etat] || 0) + 1;
    for (const q of l.rubriques.length ? l.rubriques : ["Non classée"]) { (parRubrique[q] ||= {})[l.etat] = (parRubrique[q][l.etat] || 0) + 1; }
  }
  return { total: lignes.length, parEtat, parRubrique, sansRubrique: lignes.filter(l => !l.rubriques.length).length };
}

// ── Écran « Pilotage des fiches » : conversion depuis la base, validations, potentiel, rentabilité ──

/** Ligne brute de food_recettes (colonnes lues par l'écran). Les valeurs nulles restent nulles. */
export type LigneRecetteDb = {
  id: string; nom: string; statut?: string | null; categorie?: string | null; sous_cat?: string | null; tags?: string[] | null;
  ingredients?: any[] | null; etapes?: string[] | null; rendement?: string | null; nb_parts?: number | null;
  temps_prepa?: number | null; temps_cuisson?: number | null; temperature?: number | null; conservation?: string | null;
  allergenes?: string[] | null; prix_revient?: number | null; cout_matiere?: number | null; prix_conseille?: number | null; validee_le?: string | null;
};
export type LigneCatalogueDb = { recette_id: string | null; visible_client?: boolean | null; prix?: number | null; metadata?: any };

const nomIngredient = (i: any) => (i && typeof i === "object" ? `${i.nom || ""} ${i.notes || ""}` : String(i || ""));

export function resumeDepuisDb(r: LigneRecetteDb, catalogue: LigneCatalogueDb[] = []): FicheResume {
  const ings = Array.isArray(r.ingredients) ? r.ingredients : [];
  const produits = catalogue.filter(c => c.recette_id === r.id);
  return {
    id: r.id, nom: r.nom, statut: r.statut ?? null, categorie: r.categorie ?? null, sousCategorie: r.sous_cat ?? null, tags: r.tags || [],
    nbIngredients: ings.length,
    nbQuantitesManquantes: ings.filter(i => i && typeof i === "object" && (i.quantite == null || i.quantite === "")).length,
    nbEtapes: Array.isArray(r.etapes) ? r.etapes.filter(e => String(e || "").trim()).length : 0,
    rendement: !!(r.rendement && String(r.rendement).trim()) || (typeof r.nb_parts === "number" && r.nb_parts > 0),
    temps: r.temps_prepa != null || r.temps_cuisson != null,
    temperature: r.temperature != null,
    conservation: !!(r.conservation && String(r.conservation).trim()),
    nbAllergenes: (r.allergenes || []).length,
    cout: (typeof r.prix_revient === "number" && r.prix_revient > 0) || (typeof r.cout_matiere === "number" && r.cout_matiere > 0),
    prix: (typeof r.prix_conseille === "number" && r.prix_conseille > 0) || produits.some(p => typeof p.prix === "number" && p.prix > 0),
    validee: !!r.validee_le || r.statut === "validee",
    enVente: produits.some(p => !!p.visible_client),
    texte: ings.map(nomIngredient).join(" "),
  };
}

/** Validations à obtenir, dans l'ordre, pour l'étape courante et les suivantes. */
export function validationsNecessaires(d: Diagnostic): string[] {
  const v: string[] = [];
  if (d.etat === "archivee_non_eligible") return d.restrictions.filter(x => x.type === "interdit").length ? ["Décision fondatrice : retirer, adapter (version conforme) ou archiver"] : ["Aucune (archivée)"];
  for (const r of d.restrictions) v.push(`Validation alimentaire : ${r.motif}`);
  const i = ORDRE.indexOf(d.etat);
  if (i <= ORDRE.indexOf("complete_a_verifier")) v.push("Relecture de la fiche par la fondatrice");
  if (i <= ORDRE.indexOf("a_tester")) v.push("Test en cuisine (rendement et procédé)");
  if (i <= ORDRE.indexOf("attente_validation_sanitaire")) v.push(`Validation sanitaire : allergènes confirmés${d.risque ? `, conservation et température (${d.risque})` : ", conservation"}`);
  if (i <= ORDRE.indexOf("cout_a_calculer")) v.push("Coût de revient sur prix fournisseurs réels");
  if (i <= ORDRE.indexOf("validation_finale")) v.push("Validation finale de la fondatrice");
  if (i <= ORDRE.indexOf("validee")) v.push("Prix de vente validé");
  return v;
}

export type Potentiel = "eleve" | "moyen" | "faible" | "nul";
export const POTENTIELS: Record<Potentiel, string> = { eleve: "Élevé", moyen: "Moyen", faible: "Faible (base, non vendue seule)", nul: "Nul en l'état" };
/** Potentiel commercial qualitatif (aucun chiffre de vente inventé). */
export function potentielCommercial(r: FicheResume, d: Diagnostic, nbUnivers: number): { niveau: Potentiel; raison: string } {
  if (d.etat === "archivee_non_eligible") return { niveau: "nul", raison: d.restrictions.length ? "non conforme aux exclusions (adaptation possible)" : "archivée" };
  if (d.base) return { niveau: "faible", raison: "préparation de base utilisée dans d'autres recettes" };
  if (r.enVente) return { niveau: "eleve", raison: "déjà proposée à la vente" };
  if (r.prix || nbUnivers >= 2) return { niveau: "moyen", raison: r.prix ? "prix déjà renseigné" : `utilisable dans ${nbUnivers} univers` };
  return { niveau: "moyen", raison: "à positionner dans une offre" };
}

export type Rentabilite = { coutPortion: number | null; prixVente: number | null; margePct: number | null; statut: "calculee" | "non_calculable"; raison: string };
/** Coût par portion = prix de revient, sinon coût matière ÷ parts. Marge sur prix de vente. Jamais estimé sans donnée. */
export function rentabilite(r: Pick<LigneRecetteDb, "prix_revient" | "cout_matiere" | "nb_parts" | "prix_conseille">, prixCatalogue: number | null = null): Rentabilite {
  const cout = typeof r.prix_revient === "number" && r.prix_revient > 0 ? r.prix_revient
    : typeof r.cout_matiere === "number" && r.cout_matiere > 0 && typeof r.nb_parts === "number" && r.nb_parts > 0 ? Math.round(r.cout_matiere / r.nb_parts * 100) / 100 : null;
  const prix = typeof prixCatalogue === "number" && prixCatalogue > 0 ? prixCatalogue : typeof r.prix_conseille === "number" && r.prix_conseille > 0 ? r.prix_conseille : null;
  if (cout == null || prix == null) return { coutPortion: cout, prixVente: prix, margePct: null, statut: "non_calculable", raison: cout == null && prix == null ? "coût et prix manquants" : cout == null ? "coût de revient manquant" : "prix de vente manquant" };
  return { coutPortion: cout, prixVente: prix, margePct: Math.round((prix - cout) / prix * 1000) / 10, statut: "calculee", raison: "calculée sur les données saisies" };
}

/** Étiquettes de pilotage (ajout et retrait réversibles ; aucune autre donnée n'est modifiée). */
export const ETIQUETTES_PILOTAGE = { "pilotage:priorite": "Priorité commerciale", "pilotage:a_tester": "À tester en cuisine", "pilotage:a_completer": "À compléter", "pilotage:validation_alimentaire": "Validation alimentaire demandée" } as const;
export type EtiquettePilotage = keyof typeof ETIQUETTES_PILOTAGE;
export function tagsApres(tags: string[] | null | undefined, e: EtiquettePilotage, ajouter: boolean): string[] | null {
  const t = tags || [];
  if (ajouter) return t.includes(e) ? null : [...t, e];
  return t.includes(e) ? t.filter(x => x !== e) : null;
}

/** Export CSV (séparateur point-virgule, compatible tableur français). */
export function csvPilotage(lignes: (LignePilotage & { potentiel?: string; marge?: string })[]): string {
  const esc = (s: any) => `"${String(s ?? "").replace(/"/g, '""')}"`;
  const tete = ["Recette", "Univers", "Rubriques", "État", "Priorité", "Potentiel", "Manques", "Validations", "Marge"];
  return [tete.join(";"), ...lignes.map(l => [l.nom, l.univers.map(u => UNIVERS[u]).join(", "), l.rubriques.join(", "), ETATS[l.etat], l.priorite, l.potentiel || "", l.manques.join(", "), validationsNecessaires(l).join(" | "), l.marge || ""].map(esc).join(";"))].join("\n");
}

/** Alternatives à la gélatine : propositions à tester, jamais appliquées automatiquement. Dosages à établir en cuisine. */
export const ALTERNATIVES_GELATINE: { nom: string; usage: string; attention: string }[] = [
  { nom: "Gélatine bovine certifiée halal", usage: "même usage que la gélatine actuelle", attention: "certificat et origine à conserver ; la gélatine porcine est exclue" },
  { nom: "Gélatine de poisson", usage: "mousses, bavarois, glaçages", attention: "ajoute l'allergène « poissons » à déclarer" },
  { nom: "Agar-agar", usage: "gélifiés, inserts, nappages fermes", attention: "texture plus cassante, doit bouillir ; ne supporte pas la congélation de la même façon" },
  { nom: "Pectine NH", usage: "nappages et inserts aux fruits", attention: "réversible à la chaleur, demande un apport de calcium" },
  { nom: "Carraghénane", usage: "crémeux, panna cotta, glaçages", attention: "tenue différente selon la base lactée ; à tester" },
];
export const contientGelatine = (texte: string) => /\bgelatine\b/.test(normaliser(texte));
