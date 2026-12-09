// ═══════════════════════════════════════════════════════════
// Atelier pédagogique : préparation d'un import (sans IA, sans service payant)
//   • extraction SÉCURISÉE des archives ZIP (fflate) : extensions autorisées seulement, aucun chemin
//     remontant, taille par fichier et taille totale plafonnées (protection contre les « bombes »)
//   • découpage d'un PDF multipage en fiches d'une page (pdf-lib), l'original étant conservé
//   • empreinte SHA-256 de chaque fichier : doublons écartés, reprise après interruption
//   • plan d'import : à déposer / déjà présents / refusés, quota de stockage, versions
// Fonctions pures ou exécutables hors navigateur : testées dans tests/unit/t_atelier_import.js.
// Les miniatures (pdf.js + canvas) sont produites dans le navigateur : voir apercus.ts.
// ═══════════════════════════════════════════════════════════
import { unzipSync } from "fflate";
import { PDFDocument } from "pdf-lib";
import { entreeArchiveAcceptee, nomPage, quota, classer, type Classement } from "./regles";

export const BUCKET_PEDAGO = "editions-pedago";
export const LIMITE_FICHIER = 50 * 1024 ** 2;          // limite du compartiment privé (offre gratuite)
export const LIMITE_ARCHIVE = 400 * 1024 ** 2;          // total décompressé accepté pour une archive
export const MAX_ENTREES = 1500;
export const MAX_PAGES = 400;

export type Element = {
  nom: string; chemin: string; octets: Uint8Array; type: string;
  role: "original" | "page" | "fichier" | "archive";
  parent?: string;      // nom de l'élément d'origine (PDF découpé ou archive)
  page?: number; sha256?: string; classement?: Classement;
};
export type Ignore = { chemin: string; raison: string };

const MIME: [RegExp, string][] = [[/\.pdf$/i, "application/pdf"], [/\.png$/i, "image/png"], [/\.jpe?g$/i, "image/jpeg"], [/\.webp$/i, "image/webp"], [/\.zip$/i, "application/zip"],
  [/\.docx$/i, "application/vnd.openxmlformats-officedocument.wordprocessingml.document"], [/\.doc$/i, "application/msword"]];
export const typeDe = (nom: string) => MIME.find(([re]) => re.test(nom))?.[1] || "";
export const estPdf = (o: Uint8Array) => o.length > 4 && o[0] === 0x25 && o[1] === 0x50 && o[2] === 0x44 && o[3] === 0x46; // %PDF
export const estZip = (o: Uint8Array) => o.length > 3 && o[0] === 0x50 && o[1] === 0x4b && (o[2] === 3 || o[2] === 5);
const base = (chemin: string) => chemin.split("/").pop() || chemin;

/** Contrôle d'un fichier déposé directement (type réel, taille). */
export function controlerFichier(nom: string, octets: Uint8Array): string | null {
  const t = typeDe(nom);
  if (!t) return "type de fichier non accepté (PDF, ZIP, Word, PNG, JPEG ou WebP)";
  if (octets.length > LIMITE_FICHIER) return `fichier trop lourd (${(octets.length / 1024 ** 2).toFixed(0)} Mo > 50 Mo)`;
  if (t === "application/pdf" && !estPdf(octets)) return "le contenu n'est pas un PDF";
  if (t === "application/zip" && !estZip(octets)) return "le contenu n'est pas une archive ZIP";
  return null;
}

/** Extrait une archive ZIP en mémoire, sans jamais écrire hors de la liste retournée. */
export function developperArchive(octets: Uint8Array, nomArchive: string): { elements: Element[]; ignores: Ignore[] } {
  const ignores: Ignore[] = []; let total = 0; let n = 0;
  let contenu: Record<string, Uint8Array> = {};
  try {
    contenu = unzipSync(octets, { filter: f => {
      if (f.name.endsWith("/")) return false;
      if (!entreeArchiveAcceptee(f.name)) { ignores.push({ chemin: f.name, raison: "type ou chemin refusé" }); return false; }
      if (++n > MAX_ENTREES) { ignores.push({ chemin: f.name, raison: `plus de ${MAX_ENTREES} fichiers dans l'archive` }); return false; }
      if (f.originalSize > LIMITE_FICHIER) { ignores.push({ chemin: f.name, raison: "fichier de plus de 50 Mo" }); return false; }
      if (total + f.originalSize > LIMITE_ARCHIVE) { ignores.push({ chemin: f.name, raison: "taille totale décompressée dépassée (400 Mo)" }); return false; }
      total += f.originalSize; return true;
    } });
  } catch (e: any) { return { elements: [], ignores: [{ chemin: nomArchive, raison: `archive illisible ou chiffrée (${String(e?.message || e).slice(0, 60)})` }] }; }
  const elements: Element[] = [];
  for (const [chemin, o] of Object.entries(contenu)) {
    // Contrôle a posteriori : la taille réelle doit rester dans les limites, quel que soit l'en-tête de l'archive
    if (o.length > LIMITE_FICHIER) { ignores.push({ chemin, raison: "taille réelle supérieure à 50 Mo" }); continue; }
    const err = controlerFichier(base(chemin), o);
    if (err) { ignores.push({ chemin, raison: err }); continue; }
    elements.push({ nom: base(chemin), chemin, octets: o, type: typeDe(chemin), role: "fichier", parent: nomArchive });
  }
  return { elements: elements.sort((a, b) => a.chemin.localeCompare(b.chemin, "fr", { numeric: true })), ignores };
}

/** Découpe un PDF en fiches d'une page. L'original n'est pas modifié. */
export async function decouperPdf(octets: Uint8Array, nom: string): Promise<{ pages: Element[]; total: number; erreur?: string }> {
  let src: PDFDocument;
  try { src = await PDFDocument.load(octets, { updateMetadata: false }); }
  catch (e: any) { return { pages: [], total: 0, erreur: /encrypt/i.test(String(e?.message)) ? "PDF protégé par mot de passe : découpage impossible, l'original est conservé" : "PDF illisible : l'original est conservé sans découpage" }; }
  const total = src.getPageCount();
  if (total <= 1) return { pages: [], total };
  if (total > MAX_PAGES) return { pages: [], total, erreur: `PDF de ${total} pages : découpage limité à ${MAX_PAGES} pages, l'original est conservé` };
  const pages: Element[] = [];
  for (let i = 0; i < total; i++) {
    // Sortie DÉTERMINISTE (aucune date ni métadonnée variable) : la même page donne toujours la même empreinte,
    // condition de la reprise après interruption et de la détection des doublons.
    const d = await PDFDocument.create({ updateMetadata: false });
    const [p] = await d.copyPages(src, [i]); d.addPage(p);
    const o = await d.save({ useObjectStreams: true, updateFieldAppearances: false });
    const n = nomPage(nom, i + 1);
    pages.push({ nom: n, chemin: n, octets: o, type: "application/pdf", role: "page", parent: nom, page: i + 1 });
  }
  return { pages, total };
}

export async function empreinte(o: Uint8Array): Promise<string> {
  const h = await (globalThis.crypto as Crypto).subtle.digest("SHA-256", o as unknown as ArrayBuffer);
  return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, "0")).join("");
}

/** Identifiant stable dans la collection : nom normalisé ; une nouvelle version d'un même nom reçoit « -vN ». */
export function identifiantDe(nom: string): string {
  return nom.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\.[a-z0-9]{2,5}$/i, "").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80) || "ressource";
}
export function versionLibre(id: string, existants: Set<string>): { identifiant: string; version: string } {
  if (!existants.has(id)) return { identifiant: id, version: "1" };
  let v = 2; while (existants.has(`${id}-v${v}`)) v++;
  return { identifiant: `${id}-v${v}`, version: String(v) };
}

export type Plan = {
  aDeposer: (Element & { identifiant: string; version: string })[];
  dejaPresents: { nom: string; sha256: string; identifiant?: string }[];
  doublonsLot: { nom: string; memeQue: string }[];
  refuses: Ignore[];
  octets: number; quota: ReturnType<typeof quota>;
};
/**
 * Plan d'import. `existants` : empreintes déjà présentes (reprise après interruption : ce qui est déjà déposé est
 * sauté) ; `identifiants` : identifiants déjà pris dans la collection (gestion des versions).
 */
export function planifier(elements: Element[], existants: Map<string, string | undefined>, identifiants: Set<string>, occupe: number, limite?: number, refusesAvant: Ignore[] = []): Plan {
  const vus = new Map<string, string>(); const pris = new Set(identifiants);
  const plan: Plan = { aDeposer: [], dejaPresents: [], doublonsLot: [], refuses: [...refusesAvant], octets: 0, quota: quota(occupe, 0, limite) };
  for (const e of elements) {
    if (!e.sha256) { plan.refuses.push({ chemin: e.chemin, raison: "empreinte absente" }); continue; }
    if (existants.has(e.sha256)) { plan.dejaPresents.push({ nom: e.nom, sha256: e.sha256, identifiant: existants.get(e.sha256) }); continue; }
    if (vus.has(e.sha256)) { plan.doublonsLot.push({ nom: e.nom, memeQue: vus.get(e.sha256)! }); continue; }
    vus.set(e.sha256, e.nom);
    const { identifiant, version } = versionLibre(identifiantDe(e.chemin.includes("/") ? e.chemin : e.nom), pris); pris.add(identifiant);
    plan.aDeposer.push({ ...e, identifiant, version, classement: e.classement || classer({ nom: e.nom, chemin: e.chemin }) });
    plan.octets += e.octets.length;
  }
  plan.quota = quota(occupe, plan.octets, limite);
  return plan;
}

/** Chemin privé dans le compartiment : <uid>/<collection>/<empreinte courte>-<nom sûr>. Le premier dossier conditionne les droits. */
export function cheminStockage(uid: string, collection: string, sha: string, nom: string): string {
  const sur = nom.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z0-9.-]+/g, "-").replace(/^-+|-+$/g, "").slice(-90) || "fichier";
  const col = collection.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "import";
  return `${uid}/${col}/${sha.slice(0, 12)}-${sur}`;
}

/** Collection interdite à l'atelier jeunesse (séparation stricte avec BSH Edit et les contenus adultes). */
export const collectionInterdite = (c: string) => /(bsh|secret|adulte|after.?dark)/i.test(c || "");

/** Journal de reprise : ce qui reste à faire si l'import est interrompu (fermeture, réseau). */
export type Journal = { collection: string; debut: string; total: number; faits: string[]; noms: string[] };
export function resteAFaire(j: Journal | null): { reste: number; message: string } | null {
  if (!j) return null; const reste = j.total - j.faits.length;
  if (reste <= 0) return null;
  return { reste, message: `Import interrompu le ${new Date(j.debut).toLocaleString("fr-FR")} : ${j.faits.length} sur ${j.total} fichiers déposés dans « ${j.collection} ». Sélectionnez à nouveau les mêmes fichiers : ceux déjà déposés seront reconnus par leur empreinte et sautés.` };
}
