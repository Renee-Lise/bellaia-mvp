// Bibliothèque d'illustrations — lecture et écriture dans la base (migration 0176, compartiment privé « illustrations »).
// Les règles (contrôles d'import, droits, résolution) restent celles de bibliotheque.ts ; la base les applique à nouveau
// côté serveur (déclencheurs, RLS). Aucun fichier n'est supprimé ; aucune version n'est réécrite.
import { sbSelect, sbInsert, jeton, SB_URL, SB_KEY } from "../events/eventsAtelierLib";
import { cadreGSCP, type Illustration, type Usage, type Version, type MetaImport, type Statut } from "./bibliotheque";
import { ILLUSTRATIONS_INITIALES, USAGES_INITIAUX } from "./registreInitial";

export const BUCKET_ILLUSTRATIONS = "illustrations";
const enc = (c: string) => c.split("/").map(encodeURIComponent).join("/");

type LigneIll = { id: string; nom: string; categorie: string; mots_cles: string[]; statut: Statut; public_cible: string; version_active: number | null; cree_le: string };
type LigneVer = Version & { illustration_id: string; ajoutee_le: string };
type LigneUsage = { support_type: Usage["support_type"]; support_id: string; etat_support: Usage["etat_support"]; illustration_id: string; version: number | null; cadre_l_mm: number; cadre_h_mm: number; public_support: string };
type LigneJournal = { illustration_id: string | null; action: string; le: string };

export async function chargerBibliotheque(): Promise<{ bib: Illustration[]; usages: Usage[] }> {
  const [ills, vers, us] = await Promise.all([
    sbSelect<LigneIll>("bellaia_illustrations", "select=id,nom,categorie,mots_cles,statut,public_cible,version_active,cree_le&order=id"),
    sbSelect<LigneVer>("bellaia_illustration_versions", "select=*&order=illustration_id,n"),
    sbSelect<LigneUsage>("bellaia_illustration_usages", "select=*&order=support_id"),
  ]);
  // Journal : réservé à la fondatrice par la base (liste vide pour les autres comptes, jamais une erreur).
  const jr = await sbSelect<LigneJournal>("bellaia_illustration_journal", "select=illustration_id,action,le&order=le").catch(() => [] as LigneJournal[]);
  const bib: Illustration[] = ills.map(i => ({
    id: i.id, nom: i.nom, categorie: i.categorie as Illustration["categorie"], mots_cles: i.mots_cles || [], statut: i.statut, public_cible: i.public_cible as Illustration["public_cible"],
    version_active: i.version_active, versions: vers.filter(v => v.illustration_id === i.id).map(({ illustration_id, ...v }) => ({ ...v, ajoutee_le: String(v.ajoutee_le).slice(0, 10) })),
    historique: [{ le: String(i.cree_le).slice(0, 10), action: "fiche créée", par: "base" }, ...jr.filter(j => j.illustration_id === i.id).map(j => ({ le: String(j.le).slice(0, 16).replace("T", " "), action: j.action, par: "journal" }))],
  }));
  const usages: Usage[] = us.map(u => ({ support_type: u.support_type, support_id: u.support_id, etat_support: u.etat_support, illustration_id: u.illustration_id, version: u.version, cadre_mm: { l: Number(u.cadre_l_mm), h: Number(u.cadre_h_mm) } }));
  return { bib, usages };
}

/** Dépôt d'un original dans le compartiment privé : chemin = catégorie/empreinte.extension (deux dépôts du même fichier
 *  aboutissent au même chemin ; jamais d'écrasement). */
export async function deposerOriginal(f: File, categorie: string, sha: string): Promise<string> {
  const ext = (f.name.match(/\.([a-z0-9]+)$/i)?.[1] || "png").toLowerCase();
  const chemin = `${categorie}/${sha}.${ext}`;
  const r = await fetch(`${SB_URL}/storage/v1/object/${BUCKET_ILLUSTRATIONS}/${enc(chemin)}`, { method: "POST", headers: { apikey: SB_KEY, Authorization: `Bearer ${await jeton()}`, "Content-Type": f.type || "application/octet-stream", "x-upsert": "false" }, body: f });
  if (r.ok) return chemin;
  const x = await r.text().catch(() => "");
  if (/exists|Duplicate/i.test(x)) return chemin;
  throw new Error(r.status === 413 || /size/i.test(x) ? "fichier trop lourd (50 Mo au plus)" : /security|Unauthorized|403/i.test(x + r.status) ? "dépôt refusé (droits)" : `dépôt impossible (${r.status})`);
}

/** Enregistre ce que importerLot a accepté : fiche nouvelle si besoin, puis version (ajout seul). */
export async function enregistrerImport(apres: Illustration[], avant: Illustration[], fichiers: Map<string, File>, metas: MetaImport[]): Promise<string[]> {
  const faits: string[] = [];
  for (const i of apres) {
    const anc = avant.find(a => a.id === i.id);
    const nouvelles = i.versions.filter(v => !anc?.versions.some(a => a.n === v.n));
    if (!nouvelles.length) continue;
    if (!anc) await sbInsert("bellaia_illustrations", { id: i.id, nom: i.nom, categorie: i.categorie, mots_cles: i.mots_cles, statut: "brouillon", public_cible: i.public_cible || "jeunesse" }, "return=minimal");
    for (const v of nouvelles) {
      const f = fichiers.get(v.sha256); const m = metas.find(x => x.sha256 === v.sha256);
      if (!f) throw new Error(`fichier introuvable pour ${i.nom}`);
      const chemin = await deposerOriginal(f, i.categorie, v.sha256);
      await sbInsert("bellaia_illustration_versions", { illustration_id: i.id, n: v.n, fichier: chemin, sha256: v.sha256, largeur_px: v.largeur_px, hauteur_px: v.hauteur_px, source: v.source, droits: v.droits,
        licence_url: v.licence_url || null, outil: m?.outil || null, cree_le_origine: m?.cree_le_origine || null, consigne: m?.consigne || null, restrictions: m?.restrictions || null, statut: "brouillon" }, "return=minimal");
      faits.push(`${i.id} v${v.n}`);
    }
  }
  return faits;
}

/** Validation graphique d'une version : la base revérifie (fondatrice seule, droits établis, pas de miniature). */
export async function validerVersion(id: string, n: number): Promise<void> {
  const t = await jeton(); const h = { apikey: SB_KEY, Authorization: `Bearer ${t}`, "Content-Type": "application/json", Prefer: "return=minimal" };
  const r1 = await fetch(`${SB_URL}/rest/v1/bellaia_illustration_versions?illustration_id=eq.${encodeURIComponent(id)}&n=eq.${n}`, { method: "PATCH", headers: h, body: JSON.stringify({ statut: "validee" }) });
  if (!r1.ok) throw new Error((await r1.json().catch(() => ({}))).message || "validation refusée");
  const r2 = await fetch(`${SB_URL}/rest/v1/bellaia_illustrations?id=eq.${encodeURIComponent(id)}`, { method: "PATCH", headers: h, body: JSON.stringify({ statut: "validee", version_active: n }) });
  if (!r2.ok) throw new Error((await r2.json().catch(() => ({}))).message || "validation refusée");
}

/** Lien temporaire (1 h) vers un original du compartiment privé. */
export async function lienOriginal(chemin: string): Promise<string | null> {
  try {
    const r = await fetch(`${SB_URL}/storage/v1/object/sign/${BUCKET_ILLUSTRATIONS}/${enc(chemin)}`, { method: "POST", headers: { apikey: SB_KEY, Authorization: `Bearer ${await jeton()}`, "Content-Type": "application/json" }, body: JSON.stringify({ expiresIn: 3600 }) });
    if (!r.ok) return null; const j = await r.json(); const s = j.signedURL || j.signedUrl;
    return s ? `${SB_URL}/storage/v1${s.startsWith("/") ? s : "/" + s}` : null;
  } catch { return null; }
}

/** Registre de départ : les 26 sujets de l'alphabet (fiches seules, sans fichier) et leurs 26 fiches GS-CP en brouillon,
 *  au cadre cible de la règle GS-CP (35–45 mm). Idempotent : rien n'est doublé si on recommence. */
export async function initialiserRegistre(): Promise<{ fiches: number; usages: number }> {
  const fiches = ILLUSTRATIONS_INITIALES.map(i => ({ id: i.id, nom: i.nom, categorie: i.categorie, mots_cles: i.mots_cles, statut: i.statut === "validee" ? "pilote" : i.statut, public_cible: "jeunesse" }));
  await sbInsert("bellaia_illustrations", fiches, "return=minimal,resolution=ignore-duplicates");
  const c = cadreGSCP({ images: 1, reponse_mm: 40 }).cote_mm;
  const lettres = USAGES_INITIAUX.map(u => ({ support_type: u.support_type, support_id: u.support_id, etat_support: "brouillon", public_support: "jeunesse", illustration_id: u.illustration_id, version: null, cadre_l_mm: c, cadre_h_mm: c }));
  await sbInsert("bellaia_illustration_usages", lettres, "return=minimal,resolution=ignore-duplicates");
  return { fiches: fiches.length, usages: lettres.length };
}

