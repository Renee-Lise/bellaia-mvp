// ═══════════════════════════════════════════════════════════
// Commande Bella'Secret Home : règles pures (12/12/2026), sans Supabase ni Next.
// Utilisées par la route serveur /api/bsh/commandes/create (prix et statuts RELUS en base, jamais ceux du
// navigateur) et par l'écran panier (aperçu). Testé : tests/unit/t_commande_bsh.js
//   • seuls les articles du CATALOGUE PUBLIC (projection 0164) sont commandables ;
//   • « Épuisé » est refusé ; « Sur commande » et « Précommande » sont acceptés avec une mention ;
//   • une taille est exigée quand l'article en propose plusieurs, et doit appartenir à la liste ;
//   • un article sans prix validé n'est jamais vendu (prix jamais inventé).
// ═══════════════════════════════════════════════════════════

export type ProduitPublic = { id: string; nom: string | null; univers: string | null; prix_vente: number | string | null; statut_commercial: string | null; tailles?: string | null };
export type LigneDemandee = { stock_id: string; qte: number; taille?: string | null };
export type LigneVerifiee = { stock_id: string; libelle: string; qte: number; taille: string | null; prixUnitaire: number; total: number; statut: string; mention: string | null };
export type ModeReglement = "carte_en_ligne" | "virement" | "au_retrait";
export type Refus = { refus: "PANIER_VIDE" | "PANIER_TROP_GRAND" | "LIGNE_INVALIDE" | "ARTICLE_INDISPONIBLE" | "ARTICLE_EPUISE" | "SANS_PRIX" | "TAILLE_REQUISE" | "TAILLE_INCONNUE" | "MODE_INVALIDE"; stock_id?: string };

export const MAX_LIGNES = 30, MAX_QTE = 20;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const MODES_REGLEMENT: { valeur: ModeReglement; libelle: string; detail: string }[] = [
  { valeur: "carte_en_ligne", libelle: "Carte bancaire en ligne", detail: "Paiement sécurisé SumUp, montant calculé par Bella'Studio." },
  { valeur: "virement", libelle: "Virement", detail: "Les coordonnées vous sont transmises avec la confirmation de Bella'Studio." },
  { valeur: "au_retrait", libelle: "Au retrait", detail: "Espèces ou carte lors du retrait, après confirmation." },
];

/** Carte en ligne pour la boutique BSH : DÉSACTIVÉE en production tant que la compatibilité des articles BSH avec les
 *  conditions de SumUp n'a pas été vérifiée et confirmée par la fondatrice (NEXT_PUBLIC_BSH_CARTE_EN_LIGNE=1).
 *  Lu à l'appel (navigateur et serveur) ; hors production, disponible pour les essais sur données fictives. */
export function carteEnLigneBshAutorisee(): boolean {
  const env = process.env.NEXT_PUBLIC_ENVIRONNEMENT || process.env.NEXT_PUBLIC_VERCEL_ENV;
  return env !== "production" || process.env.NEXT_PUBLIC_BSH_CARTE_EN_LIGNE === "1";
}
export function modesDisponibles() {
  return MODES_REGLEMENT.filter(m => m.valeur !== "carte_en_ligne" || carteEnLigneBshAutorisee());
}

export const MESSAGES_REFUS: Record<Refus["refus"], string> = {
  PANIER_VIDE: "Votre panier est vide.",
  PANIER_TROP_GRAND: "Votre panier contient trop d'articles pour une seule commande.",
  LIGNE_INVALIDE: "Un article ou une quantité est invalide.",
  ARTICLE_INDISPONIBLE: "Un article n'est plus proposé en boutique.",
  ARTICLE_EPUISE: "Un article est épuisé : retirez-le pour continuer.",
  SANS_PRIX: "Un article n'a pas encore de prix validé.",
  TAILLE_REQUISE: "Choisissez une taille pour chaque article qui en propose.",
  TAILLE_INCONNUE: "La taille choisie n'existe pas pour cet article.",
  MODE_INVALIDE: "Choisissez un mode de règlement.",
};

/** Liste des tailles d'un article (« S, M, L », « S/M/L », « Taille unique »). */
export function taillesDe(t: string | null | undefined): string[] {
  if (!t || !String(t).trim()) return [];
  const l = String(t).split(/[,;/|]|\s+-\s+/).map(x => x.trim()).filter(Boolean);
  return Array.from(new Set(l));
}

export function mentionStatut(s: string | null): string | null {
  return s === "sur_commande" ? "Sur commande : délai confirmé par Bella'Studio" : s === "precommande" ? "Précommande : expédiée dès réception" : null;
}

/** Vérifie la demande contre le catalogue public relu par le serveur. */
export function verifierCommande(demande: unknown, produits: ProduitPublic[], mode: unknown): { lignes: LigneVerifiee[]; total: number } | Refus {
  if (!Array.isArray(demande) || demande.length === 0) return { refus: "PANIER_VIDE" };
  if (demande.length > MAX_LIGNES) return { refus: "PANIER_TROP_GRAND" };
  if (!MODES_REGLEMENT.some(m => m.valeur === mode)) return { refus: "MODE_INVALIDE" };
  const fusion = new Map<string, LigneDemandee>();
  for (const d of demande as any[]) {
    const id = String(d?.stock_id || ""); const q = Number(d?.qte);
    const taille = typeof d?.taille === "string" && d.taille.trim() ? d.taille.trim().slice(0, 40) : null;
    if (!UUID.test(id) || !Number.isInteger(q) || q < 1 || q > MAX_QTE) return { refus: "LIGNE_INVALIDE", stock_id: id || undefined };
    const cle = `${id}|${taille || ""}`; const prec = fusion.get(cle);
    const total = (prec?.qte || 0) + q; if (total > MAX_QTE) return { refus: "LIGNE_INVALIDE", stock_id: id };
    fusion.set(cle, { stock_id: id, qte: total, taille });
  }
  const lignes: LigneVerifiee[] = [];
  for (const d of fusion.values()) {
    const p = produits.find(x => x.id === d.stock_id);
    if (!p || p.univers !== "BSH") return { refus: "ARTICLE_INDISPONIBLE", stock_id: d.stock_id };
    if (p.statut_commercial === "epuise") return { refus: "ARTICLE_EPUISE", stock_id: d.stock_id };
    const pu = Number(p.prix_vente);
    if (!Number.isFinite(pu) || pu <= 0) return { refus: "SANS_PRIX", stock_id: d.stock_id };
    const tailles = taillesDe(p.tailles);
    if (tailles.length > 1 && !d.taille) return { refus: "TAILLE_REQUISE", stock_id: d.stock_id };
    if (d.taille && tailles.length && !tailles.some(t => t.toLowerCase() === d.taille!.toLowerCase())) return { refus: "TAILLE_INCONNUE", stock_id: d.stock_id };
    const taille = d.taille ? (tailles.find(t => t.toLowerCase() === d.taille!.toLowerCase()) || d.taille) : tailles.length === 1 ? tailles[0] : null;
    const total = Math.round(pu * 100) * d.qte / 100;
    lignes.push({ stock_id: d.stock_id, libelle: `${p.nom || "Article"}${taille ? ` — taille ${taille}` : ""}`, qte: d.qte, taille, prixUnitaire: pu, total, statut: p.statut_commercial || "disponible", mention: mentionStatut(p.statut_commercial) });
  }
  const totalCentimes = lignes.reduce((s, l) => s + Math.round(l.prixUnitaire * 100) * l.qte, 0);
  return { lignes, total: totalCentimes / 100 };
}

/** Étape de suivi affichée à la cliente à partir du statut interne de la commande. */
export function etapeSuivi(statut: string | null | undefined): string {
  const s = String(statut || "").toUpperCase();
  if (/ANNUL/.test(s)) return "Annulée";
  if (/LIVR|TERMIN/.test(s)) return "Terminée";
  if (/EXPED/.test(s)) return "Expédiée";
  if (/PREPA|PRODUCTION/.test(s)) return "Préparation";
  if (/PAYE|PAYEE/.test(s)) return "Paiement complet reçu";
  if (/ACOMPTE/.test(s)) return "Acompte reçu";
  if (/CONFIRM|VALID/.test(s)) return "Confirmée";
  return "Demande reçue";
}
