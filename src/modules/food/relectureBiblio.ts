// Relecture SANS IA (0 €) des fiches de la bibliothèque culinaire avec le lecteur corrigé.
// Règles pures, testées : jamais de suppression, jamais de doublon, jamais d'écrasement
// d'une recette déjà retouchée ou validée par la fondatrice.
import { titreIndesirable } from "../../lib/ficheMassena";

/** États qu'une relecture peut reprendre. */
export const ETATS_RELECTURE = ["suspendu", "doublon", "a_valider"] as const;

export function relecturePossible(f: { etat: string; recette_id?: string | null; texte_extrait?: string | null; espace?: string | null }): boolean {
  if (!(ETATS_RELECTURE as readonly string[]).includes(f.etat)) return false;
  if (f.etat === "doublon" && f.recette_id) return false;          // doublon déjà relié : rien à reprendre
  if (f.etat === "a_valider" && !f.recette_id && f.espace !== "VILDOR") return false;
  return String(f.texte_extrait || "").trim().length >= 150;   // relecture du texte déjà extrait uniquement
}

type Recette = { id: string; nom: string; statut: string; created_at: string; updated_at: string; ingredients?: any[] | null; etapes?: string[] | null };

/** Nouveau nom proposé pour une recette « à valider » mal titrée (null = garder le nom). */
export function nomCorrige(ancien: string, lu: string | null | undefined): string | null {
  const n = String(lu || "").trim(); const a = String(ancien || "").trim();
  if (!n || n === a || titreIndesirable(n)) return null;
  if (titreIndesirable(a)) return n;                                // en-tête de page, « Fiche recette »…
  if (n.toLowerCase().startsWith(a.toLowerCase()) && n.length > a.length) return n;   // titre coupé à la ligne
  return null;
}

/**
 * Décision pour une recette « à valider » déjà créée depuis la fiche.
 * - nom : corrigé si l'ancien est un en-tête ou un titre coupé (suffixe si le nom existe déjà ailleurs) ;
 * - contenu : remplacé seulement si la recette n'a JAMAIS été retouchée, est toujours « à valider »,
 *   et si la nouvelle lecture ne perd ni ingrédient ni étape.
 */
export function decisionRelecture(r: Recette, lu: { nom?: string | null; ingredients?: any[]; etapes?: string[] }, nomPrisAilleurs: boolean) {
  if (r.statut !== "a_valider") return { nom: null as string | null, contenu: false, raison: "recette déjà validée ou modifiée de statut : conservée telle quelle" };
  const intacte = String(r.created_at) === String(r.updated_at);
  const oi = (r.ingredients || []).length, oe = (r.etapes || []).length;
  const ni = (lu.ingredients || []).length, ne = (lu.etapes || []).length;
  const contenu = intacte && ni >= oi && ne >= oe && (ni > oi || ne > oe);
  let nom = nomCorrige(r.nom, lu.nom);
  if (nom && nomPrisAilleurs) nom = `${nom} — fiche Massena`;
  const raison = !nom && !contenu ? (intacte ? "lecture déjà complète : rien à changer" : "recette retouchée depuis l'import : contenu conservé") : "";
  return { nom, contenu, raison };
}
