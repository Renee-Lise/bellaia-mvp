// ═══════════════════════════════════════════════════════════
// Filtres de la bibliothèque culinaire : univers, catégorie, occasion, saveur, difficulté, rentabilité, validation.
// Valeurs DÉDUITES des fiches (tags, champs saisis) ; une valeur absente reste « non renseignée », jamais devinée en chiffre.
// Une même fiche peut appartenir à plusieurs univers (tags pole:*) sans être dupliquée.
// ═══════════════════════════════════════════════════════════
import type { Recette } from "./foodTypes";
import { polesDe, normaliser, TAG_ATTENTE_FONDATRICE, type Pole } from "./lotsRecettes";

export type Occasion = "noel" | "fetes" | "anniversaire" | "mariage" | "brunch" | "buffet" | "quotidien";
export const OCCASIONS: Record<Occasion, string> = { noel: "Noël", fetes: "Fêtes et événements", anniversaire: "Anniversaire", mariage: "Mariage", brunch: "Brunch", buffet: "Buffet et cocktail", quotidien: "Quotidien" };
export type Saveur = "sucre" | "sale" | "boisson";
export const SAVEURS: Record<Saveur, string> = { sucre: "Sucré", sale: "Salé", boisson: "Boisson" };
export type Difficulte = "facile" | "moyenne" | "difficile" | "non_renseignee";
export const DIFFICULTES: Record<Difficulte, string> = { facile: "Facile", moyenne: "Moyenne", difficile: "Difficile", non_renseignee: "Non renseignée" };
export type Rentabilite = "forte" | "correcte" | "faible" | "inconnue";
export const RENTABILITES: Record<Rentabilite, string> = { forte: "Forte (marge ≥ 70 %)", correcte: "Correcte (50 à 70 %)", faible: "Faible (< 50 %)", inconnue: "Inconnue (coût ou prix manquant)" };
export type Validation = "attente_fondatrice" | "a_valider" | "testee" | "a_ameliorer" | "validee" | "archivee";
export const VALIDATIONS: Record<Validation, string> = { attente_fondatrice: "En attente de validation fondatrice", a_valider: "Brouillon à valider", testee: "Testée", a_ameliorer: "À améliorer", validee: "Validée", archivee: "Archivée" };

const SUCRE = new Set(["dessert", "glace", "patisserie", "cake", "cupcake", "entremet", "macaron", "viennoiserie"]);
const BOISSON = new Set(["boisson", "cocktail", "mocktail", "jus", "smoothie", "milkshake", "the_glace"]);

export type Profil = { univers: Pole[]; categorie: string; occasions: Occasion[]; saveur: Saveur; difficulte: Difficulte; rentabilite: Rentabilite; tauxMarge: number | null; validation: Validation };
export function profil(r: Pick<Recette, "nom" | "categorie" | "tags" | "statut" | "difficulte" | "feteAssociee" | "prixConseille" | "prixRevient" | "coutMatiere" | "nbParts">): Profil {
  const tags = r.tags || [];
  const poles = tags.filter(t => t.startsWith("pole:")).map(t => t.slice(5)).filter((p): p is Pole => p === "bellafood" || p === "vildor" || p === "bellaevents");
  const univers = poles.length ? Array.from(new Set(poles)) : polesDe({ titre: r.nom, categorie: r.categorie });
  const t = normaliser(`${r.nom} ${r.feteAssociee || ""} ${tags.filter(x => x.startsWith("occasion:")).join(" ")}`);
  const occasions = new Set<Occasion>();
  if (/noel|occasion:noel/.test(t)) occasions.add("noel");
  if (/fete|festi|evenement|reveillon|paques|nouvel an/.test(t)) occasions.add("fetes");
  if (/anniversaire/.test(t) || r.categorie === "anniversaire") occasions.add("anniversaire");
  if (/mariage/.test(t) || r.categorie === "mariage") occasions.add("mariage");
  if (/brunch/.test(t) || r.categorie === "brunch") occasions.add("brunch");
  if (/buffet|cocktail|verrine|mignardise|aperitif/.test(t) || r.categorie === "buffet" || r.categorie === "traiteur") occasions.add("buffet");
  if (!occasions.size) occasions.add("quotidien");
  const saveur: Saveur = BOISSON.has(r.categorie) ? "boisson" : SUCRE.has(r.categorie) ? "sucre" : "sale";
  const difficulte: Difficulte = tags.includes("difficulte_a_renseigner") || !r.difficulte ? "non_renseignee" : r.difficulte <= 2 ? "facile" : r.difficulte === 3 ? "moyenne" : "difficile";
  // Marge sur prix de vente : (prix − coût de revient par portion) / prix. Coût : prix de revient, sinon coût matière / portions.
  const cout = typeof r.prixRevient === "number" && r.prixRevient > 0 ? r.prixRevient : typeof r.coutMatiere === "number" && r.coutMatiere > 0 && r.nbParts > 0 ? r.coutMatiere / r.nbParts : null;
  const prix = typeof r.prixConseille === "number" && r.prixConseille > 0 ? r.prixConseille : null;
  const tauxMarge = cout != null && prix != null ? Math.round((prix - cout) / prix * 1000) / 10 : null;
  const rentabilite: Rentabilite = tauxMarge == null ? "inconnue" : tauxMarge >= 70 ? "forte" : tauxMarge >= 50 ? "correcte" : "faible";
  const validation: Validation = tags.includes(TAG_ATTENTE_FONDATRICE) && r.statut !== "archivee" ? "attente_fondatrice"
    : r.statut === "validee" ? "validee" : r.statut === "testee" ? "testee" : r.statut === "a_ameliorer" ? "a_ameliorer" : r.statut === "archivee" ? "archivee" : "a_valider";
  return { univers, categorie: r.categorie, occasions: Array.from(occasions), saveur, difficulte, rentabilite, tauxMarge, validation };
}

export type Filtres = { univers?: Pole; categorie?: string; occasion?: Occasion; saveur?: Saveur; difficulte?: Difficulte; rentabilite?: Rentabilite; validation?: Validation; texte?: string };
export function filtrerRecettes<R extends Parameters<typeof profil>[0]>(liste: R[], f: Filtres): R[] {
  const q = normaliser(f.texte || "").trim();
  return liste.filter(r => {
    const p = profil(r);
    return (!f.univers || p.univers.includes(f.univers)) && (!f.categorie || p.categorie === f.categorie) && (!f.occasion || p.occasions.includes(f.occasion))
      && (!f.saveur || p.saveur === f.saveur) && (!f.difficulte || p.difficulte === f.difficulte) && (!f.rentabilite || p.rentabilite === f.rentabilite)
      && (!f.validation || p.validation === f.validation) && (!q || normaliser(r.nom).includes(q));
  });
}
export const nbFiltresActifs = (f: Filtres) => Object.values(f).filter(v => v != null && v !== "").length;
