// ═══════════════════════════════════════════════════════════
// Lecture des articles du panier et des favoris par le CATALOGUE PUBLIC (12/12/2026).
// Cause de l'anomalie corrigée : panier et favoris embarquaient `stocks(...)` ; depuis la fermeture de la
// table privée `stocks` aux clientes, l'embarquement revenait vide et le panier paraissait vide alors qu'il
// contenait des articles. Les lignes (panier_items, favoris : règles « chacune les siennes ») sont lues
// d'abord, puis les fiches dans `v_catalogue_public` (statut commercial, jamais de quantité).
// Un article qui n'est plus public reste listé comme « plus disponible » (il peut être retiré) : rien n'est caché.
// ═══════════════════════════════════════════════════════════
import { espaceFetch } from "./useBshEspace";
import type { ProduitBSH } from "../boutique/getProduits";

export const COLONNES_PUBLIQUES = "id,nom,categorie,notes,tailles,composition,usage_conseils,entretien,image_url,prix_vente,statut_commercial";

export type Ligne<T> = T & { stock_id: string; stocks: ProduitBSH | null };

/** `table` : panier_items ou favoris ; `colonnes` : colonnes propres à la ligne. Renvoie null si la lecture échoue. */
export async function lireAvecCatalogue<T>(token: string, table: "panier_items" | "favoris", colonnes: string): Promise<Ligne<T>[] | null> {
  const r = await espaceFetch(token, `${table}?select=${colonnes},stock_id&order=created_at.desc&limit=200`);
  if (!r.ok) return null;
  const lignes: any[] = await r.json();
  const ids = Array.from(new Set(lignes.map(l => l.stock_id).filter(Boolean)));
  let fiches: ProduitBSH[] = [];
  if (ids.length) {
    const c = await espaceFetch(token, `v_catalogue_public?select=${COLONNES_PUBLIQUES}&id=in.(${ids.join(",")})`);
    if (!c.ok) return null;
    fiches = await c.json();
  }
  return lignes.map(l => ({ ...l, stocks: fiches.find(f => f.id === l.stock_id) || null }));
}
