// Miniatures WebP de la médiathèque : règles pures (sans réseau), testées par tests/unit/t_miniatures.js.
// Objectif : la galerie ne télécharge plus les originaux (≈ 300 Ko) mais des miniatures (≈ 10-30 Ko).
// Les originaux ne sont jamais modifiés ni supprimés. Aucune colonne ni migration : le chemin de la
// miniature se déduit du chemin de l'original.

export const PAGE_GALERIE = 20;
export const MINIATURE_COTE = 320;
export const MINIATURE_PREFIXE = "_min/";
export const VERSION_MINIATURE = 1;
export const CACHE_LONG = "max-age=31536000"; // 1 an : les chemins contiennent un identifiant unique (jamais réécrits)
/** En dessous de ce poids, l'original est déjà aussi léger qu'une miniature : on l'utilise tel quel. */
export const SEUIL_DIRECT = 40_000;

type MediaMin = { chemin_storage?: string | null; type_mime?: string | null; taille_stockee?: number | null; url?: string | null };

export function cheminMiniature(chemin: string): string {
  return `${MINIATURE_PREFIXE}${String(chemin).replace(/\.[^./]+$/, "")}.webp`;
}

/** Une miniature a-t-elle un sens pour ce média ? (pas pour les PDF, SVG, ni les fichiers déjà légers) */
export function aUneMiniature(m: MediaMin): boolean {
  if (!m || !m.chemin_storage) return false;
  const t = m.type_mime || "";
  if (!/^image\/(jpeg|png|webp)$/.test(t)) return false;
  if (typeof m.taille_stockee === "number" && m.taille_stockee > 0 && m.taille_stockee <= SEUIL_DIRECT) return false;
  return true;
}

export function urlMiniature(m: MediaMin, base: string, bucket = "events-medias"): string {
  if (!aUneMiniature(m)) return m.url || "";
  return `${base}/storage/v1/object/public/${bucket}/${cheminMiniature(m.chemin_storage as string)}?v=${VERSION_MINIATURE}`;
}

export function dimensionsMiniature(L: number, H: number, cote = MINIATURE_COTE): { l: number; h: number } {
  const e = Math.min(1, cote / Math.max(L || 1, H || 1));
  return { l: Math.max(1, Math.round(L * e)), h: Math.max(1, Math.round(H * e)) };
}

/** Prochain groupe de médias à optimiser : seulement ceux qui en ont besoin et dont la miniature manque. */
export function prochainLot<T extends MediaMin & { id: string }>(medias: T[], dejaFaits: Set<string>, taille = PAGE_GALERIE): T[] {
  const out: T[] = [];
  for (const m of medias) { if (out.length >= taille) break; if (aUneMiniature(m) && !dejaFaits.has(m.id)) out.push(m); }
  return out;
}

/** Même chose à partir d'une simple URL publique (ex. image d'un calque). Si la miniature n'existe pas, l'écran retombe sur l'original (onError). */
export function urlMiniatureDepuisUrl(url: string, bucket = "events-medias"): string {
  const marque = `/storage/v1/object/public/${bucket}/`;
  const i = String(url || "").indexOf(marque);
  if (i < 0) return url;
  const chemin = decodeURIComponent(url.slice(i + marque.length).split("?")[0]);
  if (!/\.(jpe?g|png|webp)$/i.test(chemin) || chemin.startsWith(MINIATURE_PREFIXE)) return url;
  return `${url.slice(0, i)}${marque}${cheminMiniature(chemin)}?v=${VERSION_MINIATURE}`;
}
