// ═══════════════════════════════════════════════════════════
// Import Studio — entrées multimédias (règles pures, testées : tests/unit/t_import_entrees.js).
// Complète routage.ts : vidéos, liens (Instagram, TikTok, Pinterest, YouTube, Internet), idées écrites ou dictées,
// et l'écran de l'application qui ouvre l'atelier de destination.
// Règle : un lien n'est JAMAIS « lu » s'il n'est pas accessible ; son contenu n'est jamais inventé, et les
// restrictions des plateformes ne sont pas contournées.
// ═══════════════════════════════════════════════════════════
import { analyser, formatDe, type Analyse } from "./routage";

export type Plateforme = "instagram" | "tiktok" | "pinterest" | "youtube" | "internet";
export const LIBELLE_PLATEFORME: Record<Plateforme, string> = { instagram: "Instagram", tiktok: "TikTok", pinterest: "Pinterest", youtube: "YouTube", internet: "Lien Internet" };

export type Famille = "pdf" | "word" | "tableur" | "texte" | "archive" | "image" | "video" | "audio" | "lien" | "idee" | "autre";

/** Famille d'un fichier (icône et traitement), y compris les vidéos que routage.ts ne connaît pas. */
export function familleDe(nom: string): Famille {
  if (/\.(mp4|mov|m4v|webm|avi|3gp)$/i.test(nom)) return "video";
  const f = formatDe(nom);
  if (f.ext === "pdf") return "pdf";
  if (f.ext === "docx" || f.ext === "doc") return "word";
  if (f.ext === "tableur" || f.ext === "csv") return "tableur";
  if (f.ext === "texte") return "texte";
  if (f.ext === "zip") return "archive";
  if (f.ext === "image") return "image";
  if (f.ext === "audio") return "audio";
  return "autre";
}

/** Analyse d'un fichier : les vidéos sont conservées et orientées par leur nom (aucune transcription inventée). */
export function analyserFichier(nom: string, texte?: string): Analyse & { famille: Famille } {
  const famille = familleDe(nom);
  if (famille === "video") {
    const a = analyser({ nom: nom.replace(/\.[a-z0-9]+$/i, ".png"), texte });
    return { ...a, nom, famille, format: { ext: "video", exploitable: false, conservation: true, note: "vidéo conservée ; transcription locale à étudier (Voice Studio)", accepte: true },
      manquants: [...new Set([...a.manquants, "contenu de la vidéo (non transcrit)"])] };
  }
  return { ...analyser({ nom, texte }), famille };
}

export function plateformeDe(url: string): Plateforme | null {
  let u: URL; try { u = new URL(url.trim()); } catch { return null; }
  if (!/^https?:$/.test(u.protocol)) return null;
  const h = u.hostname.replace(/^www\.|^m\./, "").toLowerCase();
  if (h === "instagram.com" || h.endsWith(".instagram.com") || h === "instagr.am") return "instagram";
  if (h === "tiktok.com" || h.endsWith(".tiktok.com")) return "tiktok";
  if (h === "pinterest.com" || /(^|\.)pinterest\.[a-z.]+$/.test(h) || h === "pin.it") return "pinterest";
  if (h === "youtube.com" || h.endsWith(".youtube.com") || h === "youtu.be") return "youtube";
  return "internet";
}

/** Un lien : enregistré, jamais lu à la place de la plateforme. Classement par les seuls mots écrits par la fondatrice. */
export function analyserLien(url: string, description = ""): (Analyse & { famille: Famille; plateforme: Plateforme; lu: false; note: string }) | null {
  const p = plateformeDe(url); if (!p) return null;
  const a = analyser({ nom: `${LIBELLE_PLATEFORME[p]} ${description}`.trim() + ".txt", texte: description });
  const note = p === "internet"
    ? "Lien enregistré. Son contenu n'a pas été lu : ajoutez une courte description pour le classer."
    : `Lien ${LIBELLE_PLATEFORME[p]} enregistré. ${LIBELLE_PLATEFORME[p]} n'autorise pas la lecture automatique de ses publications : le contenu n'est ni lu ni inventé. Ajoutez une description pour le classer.`;
  return { ...a, nom: url.trim(), titre: description || LIBELLE_PLATEFORME[p], famille: "lien", plateforme: p, lu: false, note,
    manquants: [...new Set([...a.manquants, ...(description ? [] : ["description du contenu"])])] };
}

/** Une idée écrite ou dictée : boîte à idées, ou pôle reconnu dans le texte. */
export function analyserIdee(texte: string): Analyse & { famille: Famille } {
  const t = texte.trim();
  const a = analyser({ nom: `idee ${t.slice(0, 60)}.txt`, texte: t });
  return { ...a, nom: t.length > 70 ? t.slice(0, 70) + "…" : t, titre: t.slice(0, 120), famille: "idee" };
}

/** Écran de l'application qui reçoit chaque destination (bouton « Ouvrir l'atelier »). null : boîte « À classer ». */
export function pageAtelier(a: Pick<Analyse, "destination" | "pole">): string | null {
  const at = a.destination.atelier;
  if (/Bella'Food/.test(at)) return "food";
  if (/Vil'Dor/.test(at)) return "partenaires";
  if (/Atelier pédagogique|Boîte à idées/.test(at)) return "atelier_pedago";
  if (/Registre éditorial/.test(at)) return "editions";
  if (/BSH Edit/.test(at)) return "bsh";
  if (/Bellaïa Documents/.test(at)) return "documents_bib";
  if (/Events/.test(at)) return "events";
  if (/Catalogue/.test(at)) return "catalogue_admin";
  return null;
}

/** Libellé du niveau de classement, dans les mots de la fondatrice. */
export function libelleConfiance(c: Analyse["confiance"]): string {
  return c === "certain" ? "Classé" : c === "probable" ? "Proposé" : "À classer";
}
