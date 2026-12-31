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

// ── Suivi de l'optimisation des visuels existants ──────────────────────────
export const RATIO_MINIATURE = 0.1; // une miniature pèse ≈ 10 % de l'original (mesuré : 34 Ko pour 822 Ko)

export type Resume = { total: number; faits: number; restants: number; octetsADescendre: number; octetsAEnvoyer: number; pourcent: number };

/** Compte les visuels à optimiser, ceux déjà faits, et le volume à transférer (originaux descendus + miniatures envoyées). */
export function resumeOptimisation<T extends MediaMin & { id: string }>(medias: T[], faits: Set<string>): Resume {
  let total = 0, f = 0, desc = 0;
  for (const m of medias) {
    if (!aUneMiniature(m)) continue;
    total++;
    if (faits.has(m.id)) f++; else desc += Number(m.taille_stockee) || 0;
  }
  const restants = total - f;
  return { total, faits: f, restants, octetsADescendre: desc, octetsAEnvoyer: Math.round(desc * RATIO_MINIATURE), pourcent: total ? Math.round((f / total) * 100) : 100 };
}

/** Mémoire de session : une miniature absente n'est réclamée qu'une fois, puis l'original est servi directement (pas de 404 répétés). */
const manquantes = new Set<string>();
export const marquerManquante = (id: string) => { manquantes.add(id); };
export const estManquante = (id: string) => manquantes.has(id);
export const oublierManquantes = () => manquantes.clear();

export type ErreurOptim = { id: string; nom: string; message: string };
export function rapportErreurs(erreurs: ErreurOptim[]): string {
  if (!erreurs.length) return "Aucune erreur.";
  return [`${erreurs.length} erreur(s) :`, ...erreurs.map(e => `- ${e.nom} (${e.id}) : ${e.message}`)].join("\n");
}

const CLE_FAITS = "bellaia-miniatures-faites";
export function lireFaits(stockage: Pick<Storage, "getItem"> | null): Set<string> {
  try { const v = stockage?.getItem(CLE_FAITS); const a = v ? JSON.parse(v) : []; return new Set(Array.isArray(a) ? a.filter((x: any) => typeof x === "string") : []); } catch { return new Set(); }
}
export function ecrireFaits(stockage: Pick<Storage, "setItem"> | null, faits: Set<string>) {
  try { stockage?.setItem(CLE_FAITS, JSON.stringify([...faits])); } catch {}
}
