// ═══════════════════════════════════════════════════════════
// Bellaïa Print Studio — contrôles qualité et statuts (règles pures, testées).
// Un support n'est jamais « validé » s'il contient : champ obligatoire vide, QR code sans destination vérifiée,
// coordonnée non officielle, allégation non vérifiée, texte trop petit pour être lu, élément hors zone sûre.
// Les informations alimentaires obligatoires manquantes BLOQUENT la validation (jamais inventées).
// ═══════════════════════════════════════════════════════════

export type Statut = "brouillon" | "a_completer" | "a_verifier" | "valide" | "pret_a_imprimer" | "archive";
export const LIBELLES_STATUT: Record<Statut, string> = {
  brouillon: "Brouillon", a_completer: "À compléter", a_verifier: "À vérifier", valide: "Validé", pret_a_imprimer: "Prêt à imprimer", archive: "Archivé",
};

export type Champ = { cle: string; libelle: string; valeur: string | null; obligatoire?: boolean; source?: string };
export type Qr = { destination: string | null; verifie: boolean; libelle?: string };
export type Element = { id: string; x: number; y: number; l: number; h: number; tailleTexteMm?: number; /** image matricielle : largeur source en pixels */ imagePx?: number };
export type SupportAControler = {
  marque: string; categorie: string; largeur: number; hauteur: number; zoneSure?: number;
  champs: Champ[]; qr?: Qr | null; telephones?: string[]; textes?: string[]; elements?: Element[];
  alimentaire?: boolean; dessin?: string;
};
import { referencesSurveillees } from "../../lib/guardian/conformiteProduits";

export type Anomalie = { gravite: "bloquant" | "a_verifier"; message: string };

/** Numéros officiels communiqués par la fondatrice (les anciens numéros des visuels ne sont jamais repris). */
export const TELEPHONES_OFFICIELS: Record<string, string[]> = { BSH: ["+33 7 69 76 34 97"], BSH_MEMBERS: ["+33 7 69 76 34 97"] };

/** Mentions alimentaires à prévoir selon le produit (réglementation INCO) ; la liste exacte dépend du produit. */
export const CHAMPS_ALIMENTAIRES_OBLIGATOIRES = ["denomination", "ingredients", "allergenes", "quantite_nette", "date_limite", "conservation", "lot", "coordonnees"];

/** Promesses jamais reprises automatiquement depuis des visuels (à vérifier sur les fiches officielles). */
const ALLEGATIONS = /\b(100\s*%\s*naturel|naturel(le)?s?\s+à\s+100|effet garanti|efficacité (prouvée|garantie)|longue durée|dure \d+\s*h|résultats? garantis?|sans danger|bio\b|guéri[rt]|soigne|médical)/i;

export const PT_EN_MM = 25.4 / 72;
export const TAILLE_TEXTE_MIN_MM = 5 * PT_EN_MM;       // 5 pt : en dessous, bloquant (illisible à l'impression)
export const TAILLE_TEXTE_CONSEILLEE_MM = 7 * PT_EN_MM; // 7 pt : en dessous, à revoir (8 à 10 pt pour les informations importantes)
/** Corps de texte (mm) relevés dans un dessin SVG (attributs et styles font-size). */
export function taillesTexte(dessin: string | undefined): number[] {
  if (!dessin) return [];
  return [...dessin.matchAll(/font-size(?:="|:\s*)([0-9.]+)/g)].map(m => +m[1]).filter(n => n > 0);
}
const enPt = (mm: number) => Math.round(mm / PT_EN_MM * 10) / 10;

const norm = (t: string) => t.replace(/[\s.\-()]/g, "").replace(/^0033/, "+33").replace(/^0(\d{9})$/, "+33$1");

export function controler(s: SupportAControler): Anomalie[] {
  const a: Anomalie[] = [];
  // Guardian : aucune référence sous alerte sanitaire, rappelée ou suspendue ne peut figurer sur un support commercial.
  for (const f of new Map([...(s.textes || []), ...s.champs.map(c => c.valeur || "")].flatMap(t => referencesSurveillees(t)).map(f => [f.cle, f])).values())
    a.push({ gravite: "bloquant", message: `Référence sous surveillance Guardian (${f.nom}) : commercialisation bloquée en attendant la vérification réglementaire du produit exact.` });
  for (const c of s.champs) if (c.obligatoire && !(c.valeur && c.valeur.trim())) a.push({ gravite: "bloquant", message: `${c.libelle} manquant(e) : à compléter (jamais inventé).` });
  if (s.alimentaire) {
    const presentes = new Set(s.champs.filter(c => c.valeur && c.valeur.trim()).map(c => c.cle));
    for (const k of CHAMPS_ALIMENTAIRES_OBLIGATOIRES) if (!presentes.has(k)) a.push({ gravite: "bloquant", message: `Mention alimentaire obligatoire absente : ${k.replace(/_/g, " ")}.` });
  }
  if (s.qr) {
    if (!s.qr.destination) a.push({ gravite: "bloquant", message: "QR code sans destination : aucun QR fictif n'est imprimé." });
    else if (!s.qr.verifie) a.push({ gravite: "bloquant", message: `Destination du QR code non vérifiée (${s.qr.destination}).` });
    else if (!/^https:\/\//.test(s.qr.destination)) a.push({ gravite: "a_verifier", message: "Le QR code ne pointe pas vers une adresse sécurisée (https)." });
  }
  const officiels = (TELEPHONES_OFFICIELS[s.marque] || []).map(norm);
  for (const t of s.telephones || []) if (!officiels.includes(norm(t))) a.push({ gravite: "bloquant", message: `Numéro non officiel pour cette marque : ${t}.` });
  for (const t of s.textes || []) if (ALLEGATIONS.test(t)) a.push({ gravite: "a_verifier", message: `Allégation à vérifier sur la fiche officielle : « ${t.match(ALLEGATIONS)![0]} ».` });
  const zs = s.zoneSure ?? 3;
  for (const e of s.elements || []) {
    if (e.x < zs - 1e-6 || e.y < zs - 1e-6 || e.x + e.l > s.largeur - zs + 1e-6 || e.y + e.h > s.hauteur - zs + 1e-6) a.push({ gravite: "bloquant", message: `Élément « ${e.id} » hors de la zone sûre (risque de coupe).` });
    if (e.imagePx) {
      const dpi = Math.round(e.imagePx / (e.l / 25.4));
      if (dpi < 150) a.push({ gravite: "bloquant", message: `Image « ${e.id} » pixellisée à cette taille (${dpi} dpi) : fournir un fichier source plus grand.` });
      else if (dpi < 300) a.push({ gravite: "a_verifier", message: `Image « ${e.id} » à ${dpi} dpi (< 300) : acceptable en impression maison, à vérifier pour un imprimeur.` });
    }
    if (e.tailleTexteMm != null && e.tailleTexteMm < TAILLE_TEXTE_MIN_MM) a.push({ gravite: "bloquant", message: `Texte « ${e.id} » trop petit pour être lu (${e.tailleTexteMm} mm).` });
  }
  // Lisibilité réelle : corps relevés dans le dessin (en points à la taille d'impression).
  const tailles = taillesTexte(s.dessin);
  if (tailles.length) {
    const mini = Math.min(...tailles);
    if (mini < TAILLE_TEXTE_MIN_MM - 1e-9) a.push({ gravite: "bloquant", message: `Texte à ${enPt(mini)} pt : illisible à l'impression (minimum 5 pt ; viser 7 pt, 8 à 10 pt pour les informations importantes). Recomposer ou agrandir le format.` });
    else if (mini < TAILLE_TEXTE_CONSEILLEE_MM - 1e-9) a.push({ gravite: "a_verifier", message: `Texte à ${enPt(mini)} pt (< 7 pt) : à agrandir si le contenu et le format le permettent.` });
  }
  return a;
}

/** Statut calculé : un support ne passe « validé » que sans aucune anomalie ; la fondatrice confirme ensuite. */
export function statutCalcule(anomalies: Anomalie[], demande: Statut = "a_verifier"): Statut {
  if (demande === "archive" || demande === "brouillon") return demande;
  if (anomalies.some(x => x.gravite === "bloquant")) return "a_completer";
  if (anomalies.length) return "a_verifier";
  return demande === "pret_a_imprimer" ? "pret_a_imprimer" : demande === "valide" ? "valide" : "a_verifier";
}
