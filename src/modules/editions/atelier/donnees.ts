// ═══════════════════════════════════════════════════════════
// Atelier pédagogique : accès aux données (navigateur).
// Toutes les lectures et écritures passent par la base avec les droits de la personne connectée (RLS de 0159) :
// l'écran n'élargit aucun droit. Fichiers : compartiment PRIVÉ editions-pedago, dossier <uid>/…, liens signés d'une heure.
// Miniatures : pdf.js (version « legacy », compatible avec les anciens iPhone) et canvas, sans service externe.
// ═══════════════════════════════════════════════════════════
import { SB_URL, SB_KEY, jeton, sbSelect, sbInsert, sbUpdate } from "../../events/eventsAtelierLib";
import { BUCKET_PEDAGO, cheminStockage, decouperPdf, developperArchive, empreinte, controlerFichier, planifier, typeDe, type Element, type Ignore, type Journal, type Plan } from "./importLib";
import { classer, cycleDe } from "./regles";

const enc = (c: string) => c.split("/").map(encodeURIComponent).join("/");

export async function deposer(chemin: string, donnees: Blob | Uint8Array, type: string): Promise<void> {
  const t = await jeton();
  const corps = donnees instanceof Uint8Array ? new Blob([donnees as unknown as BlobPart], { type }) : donnees;
  const r = await fetch(`${SB_URL}/storage/v1/object/${BUCKET_PEDAGO}/${enc(chemin)}`, { method: "POST", headers: { apikey: SB_KEY, Authorization: `Bearer ${t}`, "Content-Type": type || "application/octet-stream", "x-upsert": "false" }, body: corps });
  if (r.ok) return;
  const x = await r.text().catch(() => "");
  if (/exists|Duplicate/i.test(x)) return;            // déjà déposé (reprise) : même chemin = même empreinte
  throw new Error(r.status === 413 || /size/i.test(x) ? "fichier trop lourd pour l'offre gratuite (50 Mo)" : /security|Unauthorized|403/i.test(x + r.status) ? "dépôt refusé (droits)" : `dépôt impossible (${r.status})`);
}

export async function lien(chemin?: string | null, duree = 3600): Promise<string | null> {
  if (!chemin) return null;
  try {
    const t = await jeton();
    const r = await fetch(`${SB_URL}/storage/v1/object/sign/${BUCKET_PEDAGO}/${enc(chemin)}`, { method: "POST", headers: { apikey: SB_KEY, Authorization: `Bearer ${t}`, "Content-Type": "application/json" }, body: JSON.stringify({ expiresIn: duree }) });
    if (!r.ok) return null;
    const j = await r.json(); const s = j.signedURL || j.signedUrl;
    return s ? `${SB_URL}/storage/v1${s.startsWith("/") ? s : "/" + s}` : null;
  } catch { return null; }
}

// ── Miniatures (navigateur) ───────────────────────────────
let pdfjs: any = null;
async function chargerPdfjs() {
  if (pdfjs) return pdfjs;
  const m: any = await import("pdfjs-dist/legacy/build/pdf.mjs");
  m.GlobalWorkerOptions.workerSrc = "/pdfjs/pdf.worker.min.mjs";
  return (pdfjs = m);
}
function canvasVersBlob(c: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise(ok => c.toBlob(b => b ? ok(b) : c.toBlob(b2 => ok(b2), "image/jpeg", 0.8), "image/webp", 0.8));
}
/** Miniature de 360 px de large (PDF : première page ; image : réduction). null si impossible (Word, PDF illisible). */
export async function miniature(octets: Uint8Array, type: string, largeur = 360): Promise<{ blob: Blob; type: string } | null> {
  try {
    const c = document.createElement("canvas"); const ctx = c.getContext("2d"); if (!ctx) return null;
    if (type === "application/pdf") {
      const m = await chargerPdfjs();
      const doc = await m.getDocument({ data: octets.slice(), isEvalSupported: false, disableFontFace: false }).promise;
      const p = await doc.getPage(1); const v0 = p.getViewport({ scale: 1 }); const v = p.getViewport({ scale: largeur / v0.width });
      c.width = Math.round(v.width); c.height = Math.round(v.height); ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height);
      await p.render({ canvasContext: ctx, viewport: v }).promise; await doc.destroy();
    } else if (type.startsWith("image/")) {
      const bmp = await createImageBitmap(new Blob([octets as unknown as BlobPart], { type }));
      const k = Math.min(1, largeur / bmp.width); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
      ctx.drawImage(bmp, 0, 0, c.width, c.height); (bmp as any).close?.();
    } else return null;
    const b = await canvasVersBlob(c); return b ? { blob: b, type: b.type || "image/webp" } : null;
  } catch { return null; }
}

// ── Lectures ──────────────────────────────────────────────
export const COLONNES_R = "id,collection,identifiant,type,titre,niveau,cycle,matiere,competence,thematique,type_support,statut_production,publication,sha256,octets,version,provenance,source_url,stockage_chemin,apercu_chemin,original_id,page,classement,depose_par,nom_original,note,created_at,updated_at";
export const lireRessources = () => sbSelect<any>("editions_ressources", `select=${COLONNES_R}&statut_production=not.is.null&order=updated_at.desc&limit=2000`);
/** Colonnes d'origine (migration 0109), présentes en production même sans 0159. */
export const COLONNES_BASE = "id,collection,identifiant,type,niveau,version,provenance,octets,sha256,publication,stockage_chemin,note,nom_original,created_at,updated_at";
export const schemaIncomplet = (e: unknown) => /does not exist|42703|PGRST204|column/i.test(String((e as any)?.message || e));
/**
 * Lecture tolérante (recette iPhone du 14/12 : « column editions_ressources.titre does not exist ») : si la migration 0159
 * n'est pas installée sur la base, les ressources EXISTANTES sont lues avec les colonnes d'origine, en lecture seule,
 * sans créer de colonne ni dupliquer quoi que ce soit. Le mode est signalé à l'écran ; jamais de compteur à zéro trompeur.
 */
export async function lireRessourcesTolerant(): Promise<{ lignes: any[]; schema: "complet" | "0109" }> {
  try { return { lignes: await lireRessources(), schema: "complet" }; }
  catch (e) {
    if (!schemaIncomplet(e)) throw e;
    const l = await sbSelect<any>("editions_ressources", `select=${COLONNES_BASE}&order=updated_at.desc&limit=2000`);
    return { lignes: l.map(r => ({ ...r, titre: r.nom_original || r.identifiant, statut_production: null, classement: null })), schema: "0109" };
  }
}
export const lireIdees = () => sbSelect<any>("editions_idees", "select=*&order=created_at.desc&limit=500");
export const lireMissions = (uid?: string, fondatrice?: boolean) => sbSelect<any>("bellaia_missions", `select=id,titre,statut,priorite,echeance,assigne_a,details,commentaire_fondatrice,updated_at${fondatrice ? "" : `&assigne_a=eq.${uid}`}&order=echeance.asc.nullslast&limit=300`).catch(() => [] as any[]);

// ── Import complet : préparation (archives, découpage, empreintes) puis dépôt fichier par fichier ──
export type Entree = { nom: string; octets: Uint8Array };
export async function preparer(fichiers: Entree[], opts: { decouper: boolean }, onEtape?: (t: string) => void): Promise<{ elements: Element[]; refuses: Ignore[] }> {
  const elements: Element[] = []; const refuses: Ignore[] = [];
  const ajouterPdf = async (e: Element) => {
    elements.push(e);
    if (opts.decouper) { onEtape?.(`Découpage de ${e.nom}…`); const d = await decouperPdf(e.octets, e.nom); if (d.erreur) refuses.push({ chemin: e.nom, raison: d.erreur }); if (d.pages.length) e.role = "original"; elements.push(...d.pages); }
  };
  for (const f of fichiers) {
    const err = controlerFichier(f.nom, f.octets); if (err) { refuses.push({ chemin: f.nom, raison: err }); continue; }
    const type = typeDe(f.nom);
    if (type === "application/zip") {
      onEtape?.(`Extraction sécurisée de ${f.nom}…`);
      const a = developperArchive(f.octets, f.nom); refuses.push(...a.ignores);
      elements.push({ nom: f.nom, chemin: f.nom, octets: f.octets, type, role: "archive" });   // l'archive d'origine est conservée
      for (const e of a.elements) e.type === "application/pdf" ? await ajouterPdf(e) : elements.push(e);
    } else {
      const e: Element = { nom: f.nom, chemin: f.nom, octets: f.octets, type, role: "fichier" };
      type === "application/pdf" ? await ajouterPdf(e) : elements.push(e);
    }
  }
  onEtape?.(`Calcul des empreintes (${elements.length} fichiers)…`);
  for (const e of elements) e.sha256 = await empreinte(e.octets);
  return { elements, refuses };
}

export function planPour(elements: Element[], refuses: Ignore[], ressources: any[], collection: string): Plan {
  const existants = new Map<string, string | undefined>(ressources.filter(r => r.sha256).map(r => [r.sha256, r.identifiant]));
  const ids = new Set<string>(ressources.filter(r => r.collection === collection).map(r => r.identifiant));
  const occupe = ressources.reduce((s, r) => s + (Number(r.octets) || 0), 0);
  return planifier(elements, existants, ids, occupe, undefined, refuses);
}

const CLE_JOURNAL = "bellaia-atelier-import";
export const lireJournal = (): Journal | null => { try { return JSON.parse(localStorage.getItem(CLE_JOURNAL) || "null"); } catch { return null; } };
const ecrireJournal = (j: Journal | null) => { try { j ? localStorage.setItem(CLE_JOURNAL, JSON.stringify(j)) : localStorage.removeItem(CLE_JOURNAL); } catch {} };

/** Dépose les fichiers du plan un par un. Chaque fichier déposé est noté : une interruption n'oblige jamais à tout recommencer. */
export async function executer(plan: Plan, uid: string, collection: string, fondatrice: boolean, onProgres: (fait: number, total: number, nom: string, erreur?: string) => void): Promise<{ deposes: number; erreurs: Ignore[] }> {
  const total = plan.aDeposer.length; const erreurs: Ignore[] = [];
  const journal: Journal = { collection, debut: new Date().toISOString(), total, faits: [], noms: plan.aDeposer.map(e => e.nom) }; ecrireJournal(journal);
  const idsParNom = new Map<string, string>();    // nom de l'original / de l'archive → id de la ressource créée
  let deposes = 0;
  for (const e of plan.aDeposer) {
    try {
      const chemin = cheminStockage(uid, collection, e.sha256!, e.nom);
      await deposer(chemin, e.octets, e.type);
      let apercu: string | null = null;
      if (e.role !== "archive") { const m = await miniature(e.octets, e.type); if (m) { apercu = cheminStockage(uid, collection + "-apercus", e.sha256!, e.nom.replace(/\.[a-z0-9]+$/i, "") + (m.type.includes("webp") ? ".webp" : ".jpg")); await deposer(apercu, m.blob, m.type).catch(() => { apercu = null; }); } }
      const c = e.classement || classer({ nom: e.nom, chemin: e.chemin });
      const ligne: any = {
        collection, identifiant: e.identifiant, version: e.version, type: e.role === "archive" ? "archive" : e.role === "original" ? "original" : "fiche_pedagogique",
        titre: e.nom.replace(/\.[a-z0-9]+$/i, ""), nom_original: e.chemin, octets: e.octets.length, sha256: e.sha256, preuve: "fichier_joint",
        stockage_chemin: chemin, apercu_chemin: apercu, page: e.page ?? null, original_id: e.parent ? idsParNom.get(e.parent) ?? null : null,
        niveau: c.niveau, cycle: cycleDe(c.niveau), matiere: c.matiere, type_support: e.role === "archive" ? null : c.support,
        classement: { confiance: c.confiance, raisons: c.raisons, a_valider: c.aValider }, statut_production: "a_etudier",
        provenance: "import atelier", publication: "brouillon",
      };
      if (!fondatrice) delete ligne.publication;   // forcé à « brouillon » par la base de toute façon
      const [cree] = await sbInsert<any>("editions_ressources", ligne);
      if (cree?.id && (e.role === "archive" || e.role === "original")) idsParNom.set(e.nom, cree.id);
      deposes++; journal.faits.push(e.sha256!); ecrireJournal(journal);
      onProgres(deposes, total, e.nom);
    } catch (err: any) { erreurs.push({ chemin: e.nom, raison: String(err?.message || err).slice(0, 140) }); onProgres(deposes, total, e.nom, String(err?.message || err)); }
  }
  if (!erreurs.length) ecrireJournal(null);
  return { deposes, erreurs };
}

export const majRessource = (id: string, patch: any) => sbUpdate<any>("editions_ressources", id, patch);
export const majIdee = (id: string, patch: any) => sbUpdate<any>("editions_idees", id, patch);
export const creerIdee = (ligne: any) => sbInsert<any>("editions_idees", ligne);
