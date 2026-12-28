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
