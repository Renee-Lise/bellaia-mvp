// ═══════════════════════════════════════════════════════════
// Bellaïa Library — règles (pures, testées : tests/unit/t_bibliotheque.js)
// Source réelle : histoires_tomes + histoires_scenes + collections (production). Aucun ouvrage inventé :
// un ouvrage n'existe dans la bibliothèque que s'il existe dans une source.
// Séparation stricte : les contenus « adultes » n'apparaissent jamais dans un espace jeunesse ni pour un profil
// non vérifié majeur ; les ouvrages jeunesse n'apparaissent pas dans l'espace After Dark.
// ═══════════════════════════════════════════════════════════

export const STATUTS = [
  ["idee", "Idée"], ["a_commencer", "À commencer"], ["commence", "Commencé"], ["redaction", "En cours de rédaction"], ["correction", "En correction"],
  ["illustration", "En illustration"], ["mise_en_page", "En mise en page"], ["narration", "En narration"], ["validation", "En attente de validation"],
  ["finalise", "Finalisé"], ["pret", "Prêt à publier"], ["publie", "Publié"], ["revision", "En révision"], ["suspendu", "Suspendu"], ["archive", "Archivé"],
] as const;
export type Statut = typeof STATUTS[number][0];
export const libelleStatut = (s: string) => STATUTS.find(x => x[0] === s)?.[1] || s;

export type Public = "jeunesse" | "tout_public" | "adulte";
export type Chantier = "texte" | "illustrations" | "mise_en_page" | "narration" | "video";
export type Ouvrage = {
  id: string; titre: string; collection: string; collection_titre: string; serie?: string | null; tome?: number | null; public: Public; espace: string;
  statut: Statut; chantiers: Chantier[]; mots: number; objectif_mots?: number | null; scenes: number;
  couverture: boolean; audio: boolean; video: boolean; publie: boolean; resume?: string | null; maj?: string | null; prochaine_action?: string | null; blocages: string[];
};

/** Correspondance des états éditoriaux réellement présents en base (histoires_tomes.etat_editorial). */
export function statutDepuisEtat(etat: string | null | undefined, publie: boolean, mots: number): Statut {
  if (publie) return "publie";
  switch (etat) {
    case "a_ecrire": return mots > 0 ? "commence" : "a_commencer";
    case "brouillon": return "redaction";
    case "texte_fourni": return "correction";
    case "valide": return "validation";
    case "pret": return "pret";
    default: return mots > 0 ? "commence" : "idee";
  }
}
export function publicDepuisEspace(espace: string | null | undefined): Public {
  return espace === "jeunesse" ? "jeunesse" : espace === "after_dark" || espace === "adulte" ? "adulte" : "tout_public";
}

/** Ligne histoires_tomes (+ décomptes de scènes) → ouvrage. */
export function depuisTome(t: any, scenes: { mots: number; nb: number } = { mots: 0, nb: 0 }): Ouvrage {
  const statut = statutDepuisEtat(t.etat_editorial, !!t.publie, scenes.mots);
  const chantiers: Chantier[] = [];
  if (["a_commencer", "commence", "redaction", "correction"].includes(statut)) chantiers.push("texte");
  if (t.couverture_etat && t.couverture_etat !== "fait") chantiers.push("illustrations");
  if (t.audio_etat && t.audio_etat !== "fait" && t.audio_etat !== "aucun") chantiers.push("narration");
  if (t.video_etat && t.video_etat !== "fait" && t.video_etat !== "aucun") chantiers.push("video");
  const blocages: string[] = [];
  if (/titre à retrouver/i.test(t.titre || "")) blocages.push("Titre définitif à retrouver");
  return {
    id: String(t.identifiant || t.id), titre: t.titre, collection: t.collection, collection_titre: t.collection_titre || t.collection, serie: t.serie, tome: t.numero ?? null,
    public: publicDepuisEspace(t.espace), espace: t.espace || "editions", statut, chantiers, mots: scenes.mots, scenes: scenes.nb,
    couverture: !!t.couverture_chemin, audio: !!t.audio_chemin, video: !!t.video_chemin, publie: !!t.publie, resume: t.synopsis ?? null, maj: t.updated_at ?? null,
    prochaine_action: statut === "a_commencer" ? "Écrire le texte" : statut === "correction" ? "Relire et valider le texte" : !t.couverture_chemin ? "Créer la couverture" : null, blocages,
  };
}

/** Avancement global (0–100) : texte 50 %, couverture 20 %, narration 15 %, validation 15 %. Rien n'est compté sans preuve en base. */
export function avancement(o: Ouvrage): number {
  const texte = o.objectif_mots ? Math.min(1, o.mots / o.objectif_mots) : ["correction", "validation", "finalise", "pret", "publie"].includes(o.statut) ? 1 : o.mots > 0 ? 0.3 : 0;
  const valide = ["validation", "finalise", "pret", "publie"].includes(o.statut) ? (o.statut === "validation" ? 0.5 : 1) : 0;
  return Math.round(100 * (0.5 * texte + 0.2 * (o.couverture ? 1 : 0) + 0.15 * (o.audio ? 1 : 0) + 0.15 * valide));
}

// ── Visibilité ──
export type Lecteur = { espace: "jeunesse" | "editions" | "after_dark" | "fondatrice"; majeur_verifie: boolean };
export function visible(o: Ouvrage, l: Lecteur): boolean {
  if (o.public === "adulte") return l.majeur_verifie && (l.espace === "after_dark" || l.espace === "fondatrice");
  if (l.espace === "after_dark") return false;          // jamais de jeunesse dans l'espace adulte
  if (l.espace === "jeunesse") return o.public === "jeunesse";
  return true;
}

// ── Recherche, filtres, tri ──
const norm = (s: string) => (s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
export type Filtres = { q?: string; statut?: string; public?: string; collection?: string; tri?: "titre" | "date" | "avancement"; bloques?: boolean };
export function filtrer(liste: Ouvrage[], f: Filtres): Ouvrage[] {
  const mots = norm(f.q || "").split(/\s+/).filter(Boolean);
  const r = liste.filter(o => (!f.statut || o.statut === f.statut) && (!f.public || o.public === f.public) && (!f.collection || o.collection === f.collection)
    && (!f.bloques || o.blocages.length > 0) && mots.every(w => norm(`${o.titre} ${o.collection_titre} ${o.serie || ""} ${o.resume || ""}`).includes(w)));
  const tri = f.tri || "titre";
  return r.sort((a, b) => tri === "avancement" ? avancement(b) - avancement(a) : tri === "date" ? String(b.maj || "").localeCompare(String(a.maj || "")) : (a.collection_titre + String(a.tome ?? 0).padStart(3, "0")).localeCompare(b.collection_titre + String(b.tome ?? 0).padStart(3, "0"), "fr"));
}
export function tableauDeBord(liste: Ouvrage[]) {
  const parStatut: Record<string, number> = {}; for (const o of liste) parStatut[o.statut] = (parStatut[o.statut] || 0) + 1;
  return { total: liste.length, parStatut, bloques: liste.filter(o => o.blocages.length).length, mots: liste.reduce((s, o) => s + o.mots, 0),
    sansCouverture: liste.filter(o => !o.couverture).length, avancementMoyen: liste.length ? Math.round(liste.reduce((s, o) => s + avancement(o), 0) / liste.length) : 0,
    collections: Array.from(new Set(liste.map(o => o.collection))).length };
}

// ── Synchronisation intelligente : une information nouvelle met à jour la fiche de travail si elle ne contredit rien ──
export type Info = { champ: "resume" | "titre" | "statut" | "objectif_mots" | "texte_canonique"; valeur: string | number; source: string };
export type Decision = { action: "appliquer" | "valider"; raison: string };
export function arbitrer(o: Ouvrage, i: Info): Decision {
  if (i.champ === "texte_canonique") return { action: "valider", raison: "modification du texte canonique" };
  if (["finalise", "pret", "publie"].includes(o.statut)) return { action: "valider", raison: "ouvrage finalisé" };
  const actuel = (o as any)[i.champ];
  if (actuel == null || actuel === "" || (i.champ === "titre" && /titre à retrouver/i.test(String(actuel)))) return { action: "appliquer", raison: "champ vide : complément sans contradiction" };
  if (String(actuel) === String(i.valeur)) return { action: "appliquer", raison: "identique" };
  return { action: "valider", raison: `contradiction avec la valeur actuelle (« ${String(actuel).slice(0, 60)} »)` };
}

// ── Préférences locales (étagères, favoris, récents, reprise de lecture) ──
export type Prefs = { favoris: string[]; recents: string[]; etageres: Record<string, string[]>; lecture: Record<string, number> };
export const PREFS_VIDES: Prefs = { favoris: [], recents: [], etageres: {}, lecture: {} };
export function lirePrefs(s: { getItem(k: string): string | null } | null): Prefs {
  try { const v = JSON.parse(s?.getItem("bellaia_library") || "null"); if (v && Array.isArray(v.favoris)) return { ...PREFS_VIDES, ...v }; } catch { /* illisible */ }
  return { ...PREFS_VIDES };
}
export const basculerFavori = (p: Prefs, id: string): Prefs => ({ ...p, favoris: p.favoris.includes(id) ? p.favoris.filter(x => x !== id) : [...p.favoris, id] });
export const consulte = (p: Prefs, id: string): Prefs => ({ ...p, recents: [id, ...p.recents.filter(x => x !== id)].slice(0, 8) });
export const ranger = (p: Prefs, etagere: string, id: string): Prefs => ({ ...p, etageres: { ...p.etageres, [etagere]: Array.from(new Set([...(p.etageres[etagere] || []), id])) } });
export const reprendre = (p: Prefs, id: string, scene: number): Prefs => ({ ...p, lecture: { ...p.lecture, [id]: scene } });
