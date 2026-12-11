// ═══════════════════════════════════════════════════════════
// Statut commercial public d'un article (décision de la fondatrice du 11/12/2026).
// Le public ne voit JAMAIS de quantité : seulement Disponible, Épuisé, Sur commande ou Précommande.
// « Sur commande » et « Précommande » viennent uniquement d'un réglage manuel (stocks.mode_commercial) ;
// ils ne sont jamais déduits d'une rupture. Règle identique à celle de la base (migration 0164).
// ═══════════════════════════════════════════════════════════
export type StatutCommercial = "disponible" | "epuise" | "sur_commande" | "precommande";
export type ModeCommercial = "sur_commande" | "precommande" | null;

export const LIBELLES_STATUT: Record<StatutCommercial, string> = {
  disponible: "Disponible",
  epuise: "Épuisé",
  sur_commande: "Sur commande",
  precommande: "Précommande",
};

export const MODES_COMMERCIAUX: { valeur: ModeCommercial; libelle: string; aide: string }[] = [
  { valeur: null, libelle: "Automatique", aide: "Disponible tant qu'il reste du stock, sinon Épuisé." },
  { valeur: "sur_commande", libelle: "Sur commande", aide: "Toujours proposé, fabriqué ou commandé après la vente." },
  { valeur: "precommande", libelle: "Précommande", aide: "Réservable avant l'arrivée du produit." },
];

/** Valeur reçue de l'API → statut connu, ou null (jamais deviné). */
export function normaliserStatut(v: unknown): StatutCommercial | null {
  return v === "disponible" || v === "epuise" || v === "sur_commande" || v === "precommande" ? v : null;
}

/** Même calcul que la base : le réglage manuel prime, sinon la quantité (réservée aux personnes habilitées). */
export function calculerStatut(mode: ModeCommercial | string | null | undefined, quantite: number | null | undefined): StatutCommercial {
  if (mode === "sur_commande" || mode === "precommande") return mode;
  return (Number(quantite) || 0) > 0 ? "disponible" : "epuise";
}

/** Un article épuisé ne se commande pas ; statut inconnu (ancienne base) : on ne bloque pas. */
export function statutCommandable(s: StatutCommercial | null): boolean {
  return s !== "epuise";
}

export function couleursStatut(s: StatutCommercial): { fond: string; texte: string } {
  switch (s) {
    case "disponible": return { fond: "rgba(34,139,84,0.16)", texte: "#2f9e64" };
    case "epuise": return { fond: "rgba(120,120,120,0.18)", texte: "#8a8a8a" };
    case "sur_commande": return { fond: "rgba(198,161,91,0.18)", texte: "#b88a3a" };
    case "precommande": return { fond: "rgba(122,90,200,0.16)", texte: "#7a5ac8" };
  }
}

/** Libellé que verra le public pour ce réglage et ce stock (aperçu dans la fiche de la fondatrice). */
export function calculerStatutLibelle(mode: ModeCommercial | string | null | undefined, quantite: number | string | null | undefined): string {
  return "« " + LIBELLES_STATUT[calculerStatut(mode, Number(quantite))] + " »";
}
