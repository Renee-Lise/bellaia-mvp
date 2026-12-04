// ═══════════════════════════════════════════════════════════
// Garde commune des routes IA (04/12/2026) : plafond de consommation et taille des entrées.
// Réutilise la réservation atomique existante (iaUsage : ia_reserver / ia_solder, quota du jour,
// budget du mois, suspension par la fondatrice) au lieu de créer un second système.
// Règle : sans contrôle du budget possible (clé serveur absente, fonction indisponible), l'appel
// payant N'EST PAS lancé (« fermé par défaut »).
// Testé : tests/unit/t_garde_ia.js
// ═══════════════════════════════════════════════════════════
import { createClient } from "@supabase/supabase-js";
import { limitesIA, reserverIA, solderIA, coutEstime } from "./iaUsage";

/** Nombre maximal de caractères envoyés au modèle en une requête (somme des textes). */
export const TAILLE_MAX_TEXTE = 60_000;

/** Somme des longueurs de texte d'une liste de valeurs (chaînes, ou objets {content|contenu}). */
export function tailleTexte(parts: unknown[]): number {
  let n = 0;
  for (const p of parts || []) {
    if (typeof p === "string") n += p.length;
    else if (p && typeof p === "object") {
      const o = p as Record<string, unknown>;
      const c = o.content ?? o.contenu;
      if (typeof c === "string") n += c.length;
      else if (Array.isArray(c)) n += tailleTexte(c as unknown[]);
      else if (typeof o.text === "string") n += (o.text as string).length;
    }
  }
  return n;
}
export const texteTropLong = (parts: unknown[], max = TAILLE_MAX_TEXTE) => tailleTexte(parts) > max;

export type Solde = { entree: number; sortie: number; modele: string; ok: boolean; cible?: string };
export type Garde = { solder: (e: Solde) => Promise<void> };
// Type à champs optionnels (et non union discriminée) : le projet compile avec strict: false.
export type ResultatGarde = { ok: boolean; garde?: Garde; statut?: number; message?: string };

function clientServeur(): any | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, cle = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !cle) return null;
  try { return createClient(url, cle); } catch { return null; }
}

/**
 * Réserve le coût MAXIMAL de l'appel avant de le lancer, puis le remplace par le coût réel (solder).
 * `coutFixeEur` : pour les appels facturés à l'unité (image), coût estimé réservé et soldé tel quel.
 */
export async function ouvrirGardeIA(o: { route: string; userId: string; espace?: string; entreeMax: number; sortieMax: number; coutFixeEur?: number; admin?: any }): Promise<ResultatGarde> {
  const admin = o.admin ?? clientServeur();
  if (!admin) return { ok: false, statut: 503, message: "Contrôle du budget IA indisponible : appel non lancé par prudence." };
  const espace = o.espace || "GENERAL";
  const lim = await limitesIA(admin, espace);
  const coutMax = o.coutFixeEur ?? coutEstime(lim, o.entreeMax, o.sortieMax);
  const r = await reserverIA(admin, espace, o.userId, o.route, coutMax);
  if (!r.ok) return { ok: false, statut: 429, message: (r as { raison: string }).raison };
  const id = (r as { id: string }).id;
  let solde = false;
  return {
    ok: true,
    garde: {
      solder: async (e: Solde) => {
        if (solde) return; solde = true;
        const cout = !e.ok ? 0 : (o.coutFixeEur ?? coutEstime(lim, e.entree, e.sortie));
        await solderIA(admin, id, { entree: e.entree, sortie: e.sortie, cout, modele: e.modele, cible: e.cible, ok: e.ok });
      },
    },
  };
}
