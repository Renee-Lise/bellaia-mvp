// ═══════════════════════════════════════════════════════════
// Erreurs du navigateur : classement, anonymisation, décision d'affichage (04/12/2026, P0 iPhone).
//
// Anomalie : sur iPhone, appuyer sur « Partager » affichait « Erreur capturée — Script error. (fichier: ?:?) »
// et remplaçait toute l'application. « Script error. » sans fichier est une erreur OPAQUE : le navigateur en masque
// le contenu parce qu'elle ne vient pas du code de Bellaïa (scripts injectés par Safari à l'ouverture du menu de
// partage, extensions, traduction, gestionnaire de mots de passe…). Ce n'est pas une panne de Bellaïa.
//
// Règles :
//  • une erreur extérieure (opaque, extension, autre domaine) n'interrompt JAMAIS l'application : elle est notée ;
//  • une erreur du code de Bellaïa hors affichage (bouton, minuterie) n'efface plus l'écran : bandeau discret
//    « Actualiser / Fermer » ; les erreurs d'affichage restent gérées par error.tsx / global-error.tsx ;
//  • une version obsolète (fichier JavaScript introuvable après une mise en ligne) propose la mise à jour ;
//  • le journal ne contient ni courriel, ni jeton, ni numéro, ni paramètres d'adresse, ni contenu.
// Module autonome (aucune dépendance) : utilisable par la production comme par la branche.
// Testé : tests/unit/t_erreurs_client.js
// ═══════════════════════════════════════════════════════════

export type Categorie = "externe_opaque" | "externe_script" | "version_obsolete" | "reseau" | "sans_gravite" | "application";
export type Decision = "ignorer" | "bandeau" | "mise_a_jour";
export type ErreurBrute = { message?: string | null; filename?: string | null; lineno?: number | null; colno?: number | null; stack?: string | null; nom?: string | null; rejet?: boolean };

const RE_VERSION = /Loading chunk|ChunkLoadError|dynamically imported module|Importing a module script failed|Failed to fetch dynamically|error loading dynamically imported module/i;
const RE_RESEAU = /^(TypeError: )?(Failed to fetch|Load failed|NetworkError when attempting to fetch resource|The network connection was lost|cancelled|annulé)\.?$/i;
// Bruit connu des navigateurs, sans effet sur l'application.
const RE_SANS_GRAVITE = /ResizeObserver loop (limit exceeded|completed with undelivered notifications)|^AbortError|The operation was aborted|The user aborted a request|NotAllowedError: The request is not allowed by the user agent|webkitExitFullScreen|Non-Error promise rejection captured/i;

/** Origine d'un fichier : « meme » (code de Bellaïa), « autre » (autre domaine ou extension), « inconnue ». */
export function origineFichier(fichier: string | null | undefined, origine: string): "meme" | "autre" | "inconnue" {
  const f = String(fichier || "").trim();
  if (!f) return "inconnue";
  if (/^(safari-|webkit-|chrome-|moz-|ms-browser-)?extension:|^webkit-masked-url:|^user-script:|^about:|^blob:|^data:/i.test(f)) return "autre";
  try { return new URL(f).origin === origine ? "meme" : "autre"; } catch { return "inconnue"; }
}

/** Classe une erreur. `origine` = window.location.origin. */
export function classer(e: ErreurBrute, origine: string): Categorie {
  const msg = String(e.message || "").trim();
  const texte = `${e.nom || ""} ${msg} ${e.stack || ""}`;
  if (RE_VERSION.test(texte)) return "version_obsolete";
  if (RE_SANS_GRAVITE.test(texte)) return "sans_gravite";
  if (RE_RESEAU.test(msg)) return "reseau";
  // Erreur opaque : le navigateur masque une erreur venant d'ailleurs (message générique, sans fichier ni ligne).
  if (!e.rejet && (/^Script error\.?$/i.test(msg) || (!msg && !e.filename)) && !e.stack) return "externe_opaque";
  if (!e.rejet) {
    const o = origineFichier(e.filename, origine);
    if (o === "autre") return "externe_script";
    if (o === "inconnue" && !e.stack) return "externe_opaque";
  }
  return "application";
}

/** Ce que voit la personne. Jamais d'écran plein qui remplace l'application. */
export function decision(c: Categorie): Decision {
  if (c === "version_obsolete") return "mise_a_jour";
  if (c === "application") return "bandeau";
  return "ignorer";
}

/** Retire tout ce qui pourrait identifier une personne ou exposer un secret. */
export function anonymiser(texte: string | null | undefined, max = 240): string {
  return String(texte || "")
    .replace(/eyJ[\w-]+\.[\w-]+\.[\w-]+/g, "[jeton]")
    .replace(/\b(sb_(publishable|secret)_|sk-|pk_|rk_|sk_live|sk_test)[\w-]+/gi, "[cle]")
    .replace(/(apikey|token|key|secret|password|mot_de_passe|authorization)=([^&\s"']+)/gi, "$1=[masque]")
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, "[courriel]")
    .replace(/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi, "[id]")
    .replace(/\+?\d[\d .-]{7,}\d/g, "[numero]")
    .replace(/(https?:\/\/[^\s?#"')]+)[?#][^\s"')]*/g, "$1")
    .replace(/[\r\n\t]+/g, " ")
    .slice(0, max);
}

/** Fichier réduit à son chemin (sans domaine ni paramètres) quand il appartient à Bellaïa ; sinon « externe ». */
export function fichierCourt(fichier: string | null | undefined, origine: string): string {
  const o = origineFichier(fichier, origine);
  if (o === "inconnue") return "?";
  if (o === "autre") return "externe";
  try { return new URL(String(fichier)).pathname.slice(0, 120); } catch { return "?"; }
}

/** Première ligne utile de la pile d'appels, anonymisée, sans domaine. */
export function premiereLigne(stack: string | null | undefined, origine: string): string {
  const l = String(stack || "").split("\n").map(x => x.trim()).find(x => /(\.js|\.tsx?|:\d+:\d+)/.test(x)) || "";
  return anonymiser(l.split(origine).join(""), 160);
}

export type Contexte = { visibilite?: string; dernierMasquageMs?: number | null; installee?: boolean; version?: string; ecran?: string | null };
export type Incident = {
  quand: string; categorie: Categorie; decision: Decision; message: string; fichier: string; ligne: number | null; colonne: number | null;
  pile: string; rejet: boolean; visibilite: string; autourDuPartage: boolean; installee: boolean; version: string; ecran: string | null;
};

/** Une erreur survenue page masquée ou moins de 5 s après un masquage (menu Partager, changement d'app) est marquée. */
export function autourDuPartage(c: Contexte, maintenantMs: number): boolean {
  if (c.visibilite === "hidden") return true;
  return typeof c.dernierMasquageMs === "number" && maintenantMs - c.dernierMasquageMs >= 0 && maintenantMs - c.dernierMasquageMs < 5000;
}

/** Incident prêt à être noté et transmis : uniquement des informations techniques anonymisées. */
export function incident(e: ErreurBrute, origine: string, ctx: Contexte = {}, maintenant = new Date()): Incident {
  const categorie = classer(e, origine);
  return {
    quand: maintenant.toISOString(), categorie, decision: decision(categorie),
    message: anonymiser(e.message || e.nom || "", 200),
    fichier: fichierCourt(e.filename, origine),
    ligne: typeof e.lineno === "number" && e.lineno > 0 ? e.lineno : null,
    colonne: typeof e.colno === "number" && e.colno > 0 ? e.colno : null,
    pile: premiereLigne(e.stack, origine),
    rejet: !!e.rejet,
    visibilite: ctx.visibilite || "inconnue",
    autourDuPartage: autourDuPartage(ctx, maintenant.getTime()),
    installee: !!ctx.installee,
    version: anonymiser(ctx.version || "", 20),
    ecran: ctx.ecran ? anonymiser(ctx.ecran, 60) : null,
  };
}

/** Évite d'inonder le journal : même catégorie + même message en moins de 10 s = doublon. */
export function estDoublon(precedents: Incident[], nouveau: Incident): boolean {
  const t = Date.parse(nouveau.quand);
  return precedents.some(p => p.categorie === nouveau.categorie && p.message === nouveau.message && t - Date.parse(p.quand) < 10_000);
}

export const CLE_JOURNAL_ERREURS = "bellaia-erreurs";
export const MAX_JOURNAL_ERREURS = 30;
