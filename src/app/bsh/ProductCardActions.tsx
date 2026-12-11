// ═══════════════════════════════════════════════════════════
// ProductCard + favori + panier — src/app/bsh/ProductCardActions.tsx
//
// Compose ProductCard (fiche produit, Server-Component-safe) avec
// FavoriToggle et PanierButton (Client Components) sans transformer
// ProductCard lui-même — utilisé par Boutique et Coffrets.
// ═══════════════════════════════════════════════════════════
import ProductCard from "./ProductCard";
import FavoriToggle from "./FavoriToggle";
import PanierButton from "./PanierButton";
import type { ProduitBSH } from "./boutique/getProduits";
import { normaliserStatut, statutCommandable } from "@/lib/statutCommercial";

export default function ProductCardActions({ p }: { p: ProduitBSH }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <div style={{ position: "relative" }}>
        <ProductCard p={p} />
        <div style={{ position: "absolute", top: 8, right: 8 }}>
          <FavoriToggle stockId={p.id} />
        </div>
      </div>
      {/* 0164 : un article épuisé ne s'ajoute pas au panier (statut public, jamais la quantité). */}
      {statutCommandable(normaliserStatut(p.statut_commercial)) ? <PanierButton stockId={p.id} /> : (
        <div data-test="bsh-epuise" style={{ textAlign: "center", padding: "10px 12px", fontSize: 12, color: "rgba(203,185,185,0.6)", border: "1px solid rgba(198,161,91,0.15)", borderRadius: 2 }}>Épuisé pour le moment</div>
      )}
    </div>
  );
}
