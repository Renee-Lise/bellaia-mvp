// ═══════════════════════════════════════════════════════════
// Bellaïa Library ↔ Writing Studio ↔ Secret Stories — règles pures (tests/unit/t_synchro_library.js).
// • Une fiche unique par œuvre, quelle que soit sa source : jeunesse/éditions (histoires_tomes) ou adulte (ss_oeuvres).
// • Rapprochement : lien explicite > identifiant source > titre normalisé + collection. Aucun doublon créé,
//   aucune suppression : un volume dont l'origine n'est pas vérifiée est SIGNALÉ, jamais retiré.
// • Versions : historique, comparaison (comparer() des arbitrages), restauration = nouvelle version.
// • Continuité : contrôles déterministes → alertes ; une alerte peut ouvrir un arbitrage.
// • Avancement réel : calculé depuis des preuves en base, jamais déclaratif seul.
// • Séparation : les œuvres adultes restent dans une section distincte, réservée au studio ET à un majeur vérifié.
// ═══════════════════════════════════════════════════════════
import { depuisTome, statutDepuisEtat, type Ouvrage, type Statut } from "./regles";
import { comparer, statsComparaison, type Segment } from "../secretStories/arbitrages";

export type Source = "histoires" | "studio_adulte";
export type Fiche = Ouvrage & { source: Source; source_id: string; atelier: string; origine_verifiee: boolean; reel?: AvancementReel };
const norm = (s: string) => (s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
export const cleTitre = (titre: string, collection?: string | null) => `${norm(collection || "")}|${norm(titre).replace(/^(le|la|les|l) /, "")}`;

// ── Œuvre du studio adulte (ss_oeuvres) → fiche Library ──
const STATUT_SS: Record<string, Statut> = { brouillon: "a_commencer", ecriture: "redaction", relecture: "correction", pret: "pret", publie: "publie", archive: "archive" };
export function depuisOeuvre(o: any, ch: { mots: number; nb: number } = { mots: 0, nb: 0 }): Fiche {
  const statut: Statut = (o.statut === "brouillon" && ch.mots > 0) ? "commence" : STATUT_SS[o.statut] || "idee";
  return {
    id: `ss:${o.id}`, titre: o.titre, collection: o.collection_id ? `ss-${o.collection_id}` : "after-dark", collection_titre: o.collection_titre || "After Dark",
    serie: null, tome: o.numero_dans_collection ?? null, public: "adulte", espace: "after_dark", statut, chantiers: statut === "redaction" || statut === "commence" ? ["texte"] : [],
    mots: ch.mots || o.nb_mots || 0, objectif_mots: OBJECTIFS[o.parametres?.longueur] ?? null, scenes: ch.nb, couverture: !!o.couverture_chemin, audio: (o.duree_audio_s || 0) > 0, video: false,
    publie: o.statut === "publie", resume: o.synopsis ?? null, maj: o.updated_at ?? null, prochaine_action: null, blocages: [],
    source: "studio_adulte", source_id: o.id, atelier: `studio:${o.id}`, origine_verifiee: true,
  };
}
export const OBJECTIFS: Record<string, number> = { nouvelle: 15000, court: 40000, roman: 70000 }; // mêmes cibles que le studio (StudioSecretStories)

export type Signalement = { fiche: string; titre: string; motif: string };
/**
 * Fusionne les deux sources en fiches uniques. Lien explicite (tome.studio_oeuvre_id ou oeuvre.parametres.tome_identifiant),
 * sinon même identifiant source, sinon même titre normalisé dans la même collection. Les doublons d'une même source sont
 * conservés et signalés ; rien n'est supprimé.
 */
export function rapprocher(tomes: any[], oeuvres: any[], stats: { tomes?: Map<string, { mots: number; nb: number }>; oeuvres?: Map<string, { mots: number; nb: number }> } = {}) {
  const fiches: Fiche[] = []; const signalements: Signalement[] = []; const parCle = new Map<string, Fiche>();
  for (const t of tomes) {
    const base = depuisTome(t, stats.tomes?.get(t.id));
    const f: Fiche = { ...base, source: "histoires", source_id: t.id, atelier: `histoires:${t.id}`, origine_verifiee: !!t.identifiant };
    const cle = cleTitre(t.titre, t.collection);
    if (!t.identifiant) signalements.push({ fiche: f.id, titre: f.titre, motif: "origine non vérifiée (pas d'identifiant éditorial) : à contrôler, rien n'est supprimé" });
    const deja = parCle.get(cle);
    if (deja && deja.source === "histoires") signalements.push({ fiche: f.id, titre: f.titre, motif: `doublon probable de « ${deja.titre} » (même titre et même collection) : à arbitrer, les deux volumes sont conservés` });
    else parCle.set(cle, f);
    fiches.push(f);
  }
  for (const o of oeuvres) {
    const lien = o.parametres?.tome_identifiant as string | undefined;
    const lie = lien ? fiches.find(f => f.source === "histoires" && f.id === lien) : undefined;
    if (lie) {
      // Une œuvre du studio adulte ne peut pas être fusionnée avec un volume jeunesse ou tout public.
      if (lie.public !== "adulte") { signalements.push({ fiche: `ss:${o.id}`, titre: o.titre, motif: `lien refusé : « ${lie.titre} » n'est pas un volume adulte (séparation jeunesse / adultes)` }); }
      else { lie.atelier = `studio:${o.id}`; continue; }
    }
    const f = depuisOeuvre(o, stats.oeuvres?.get(o.id));
    const homonyme = fiches.find(x => x.source === "histoires" && cleTitre(x.titre, "") === cleTitre(f.titre, ""));
    if (homonyme) signalements.push({ fiche: f.id, titre: f.titre, motif: `même titre qu'un volume ${homonyme.public === "adulte" ? "adulte" : "non adulte"} de la bibliothèque : vérifier qu'il ne s'agit pas du même ouvrage` });
    fiches.push(f);
  }
  return { fiches, signalements };
}

/** Sections d'affichage : jamais d'adulte mêlé au reste ; adulte seulement pour le studio ET un majeur vérifié. */
export function sections(fiches: Fiche[], acces: { studio: boolean; majeur: boolean }) {
  return { generale: fiches.filter(f => f.public !== "adulte"), adulte: acces.studio && acces.majeur ? fiches.filter(f => f.public === "adulte") : [] };
}

// ── Versions ──
export type Version = { id?: string; version: number; titre?: string | null; texte: string; source?: string; created_at?: string };
export function historique(courante: { version: number; titre?: string | null; texte: string; updated_at?: string }, anciennes: Version[]): (Version & { courante: boolean })[] {
  return [{ ...courante, created_at: courante.updated_at, courante: true }, ...[...anciennes].sort((a, b) => b.version - a.version).map(v => ({ ...v, courante: false }))];
}
export function comparerVersions(a: Version, b: Version): { segments: Segment[]; stats: ReturnType<typeof statsComparaison> } {
  const segments = comparer(a.texte || "", b.texte || ""); return { segments, stats: statsComparaison(segments) };
}
/** Restaurer = écrire le texte d'une ancienne version comme NOUVELLE version : la base archive l'état courant (aucun écrasement). */
export function restauration(cible: Version, courante: { version: number; texte: string }): { ok: true; patch: { texte: string; titre?: string | null } } | { ok: false; raison: string } {
  if (cible.version === courante.version) return { ok: false, raison: "C'est déjà la version courante." };
  if ((cible.texte || "") === (courante.texte || "")) return { ok: false, raison: "Texte identique à la version courante : rien à restaurer." };
  return { ok: true, patch: { texte: cible.texte, ...(cible.titre !== undefined ? { titre: cible.titre } : {}) } };
}

// ── Continuité ──
export type Alerte = { type: "personnage_inconnu" | "reference_inconnue" | "chronologie_inversee" | "lieu_inconnu" | "avant_naissance"; gravite: "attention" | "a_verifier"; message: string; chapitre?: number | null; arbitrage: { sujet: string; options: { cle: string; libelle: string; texte: string }[] } };
const MOTS_COURANTS = new Set("Il Elle Ils Elles Le La Les Un Une Des Mais Puis Alors Quand Dans Sur Pour Avec Sans Ce Cette Ces Son Sa Ses Mon Ma Mes Nous Vous On Je Tu Et Ou Oui Non Monsieur Madame Mademoiselle Dieu Lundi Mardi Mercredi Jeudi Vendredi Samedi Dimanche Janvier Février Mars Avril Mai Juin Juillet Août Septembre Octobre Novembre Décembre Chapitre".split(" "));
const opt = (a: string, b: string) => [{ cle: "A", libelle: "Corriger le texte", texte: a }, { cle: "B", libelle: "Mettre à jour la fiche", texte: b }];
export function controlerContinuite(d: { chapitres: { id: string; ordre: number; texte: string }[]; personnages: { id: string; nom: string; description?: string | null }[]; chronologie: { id: string; ordre: number; evenement: string; moment?: string | null; lieu?: string | null; personnages?: string[]; chapitre_id?: string | null }[]; lieux?: string[] }): Alerte[] {
  const alertes: Alerte[] = [];
  const noms = new Set(d.personnages.flatMap(p => [p.nom, ...p.nom.split(/\s+/)]).map(norm));
  const lieux = new Set((d.lieux || []).map(norm));
  // 1. Noms propres répétés dans le texte, absents des fiches personnages et lieux (hors début de phrase et mots courants).
  for (const c of [...d.chapitres].sort((a, b) => a.ordre - b.ordre)) {
    const vus = new Map<string, number>();
    for (const m of (c.texte || "").matchAll(/(?<![.!?…»"]\s)(?<!^)(?<=\s)([A-ZÉÈÀÂÎÔÛÇ][a-zéèêëàâîïôöûüç]{2,})/g)) { const w = m[1]; if (!MOTS_COURANTS.has(w)) vus.set(w, (vus.get(w) || 0) + 1); }
    for (const [w, n] of vus) if (n >= 2 && !noms.has(norm(w)) && !lieux.has(norm(w)))
      alertes.push({ type: "personnage_inconnu", gravite: "a_verifier", chapitre: c.ordre, message: `« ${w} » apparaît ${n} fois au chapitre ${c.ordre} mais n'a pas de fiche (personnage ou lieu).`, arbitrage: { sujet: `« ${w} » : personnage ou lieu à répertorier ? (chapitre ${c.ordre})`, options: opt(`Remplacer « ${w} » par un nom existant`, `Créer la fiche de « ${w} »`) } });
  }
  // 2. Chronologie : un événement plus tard dans la chronologie ne doit pas être rattaché à un chapitre antérieur.
  const ordreChap = new Map(d.chapitres.map(c => [c.id, c.ordre]));
  const ev = [...d.chronologie].sort((a, b) => a.ordre - b.ordre).filter(e => e.chapitre_id && ordreChap.has(e.chapitre_id));
  for (let i = 1; i < ev.length; i++) {
    const a = ordreChap.get(ev[i - 1].chapitre_id!)!, b = ordreChap.get(ev[i].chapitre_id!)!;
    if (b < a) alertes.push({ type: "chronologie_inversee", gravite: "attention", chapitre: b, message: `« ${ev[i].evenement} » suit « ${ev[i - 1].evenement} » dans la chronologie, mais se trouve au chapitre ${b}, avant le chapitre ${a}.`, arbitrage: { sujet: `Ordre des événements : chapitres ${b} et ${a}`, options: [{ cle: "A", libelle: "Garder l'ordre des chapitres (retour en arrière assumé)", texte: "Marquer le passage comme un retour en arrière." }, { cle: "B", libelle: "Corriger la chronologie", texte: "Réordonner les événements de la chronologie." }] } });
  }
  // 3. Références : personnage de la chronologie sans fiche ; lieu inconnu (si une liste de lieux est tenue).
  const ids = new Set(d.personnages.map(p => p.id));
  for (const e of d.chronologie) {
    for (const p of e.personnages || []) if (!ids.has(p)) alertes.push({ type: "reference_inconnue", gravite: "attention", message: `L'événement « ${e.evenement} » cite un personnage supprimé ou inconnu.`, arbitrage: { sujet: `Personnage manquant : « ${e.evenement} »`, options: opt("Retirer le personnage de l'événement", "Recréer la fiche du personnage") } });
    if (e.lieu && lieux.size && !lieux.has(norm(e.lieu))) alertes.push({ type: "lieu_inconnu", gravite: "a_verifier", message: `Lieu « ${e.lieu} » absent de la liste des lieux de l'univers.`, arbitrage: { sujet: `Lieu « ${e.lieu} »`, options: opt("Remplacer par un lieu connu", `Ajouter « ${e.lieu} » aux lieux`) } });
  }
  // 4. Dates : événement daté avant la naissance d'un personnage qu'il cite (« né en 1985 », « née en 1990 »).
  const naissance = new Map(d.personnages.map(p => [p.id, Number((p.description || "").match(/\bnée?\s+en\s+(\d{4})\b/i)?.[1]) || null]));
  for (const e of d.chronologie) {
    const an = Number((e.moment || "").match(/\b(1[89]\d{2}|20\d{2})\b/)?.[1]) || null; if (!an) continue;
    for (const p of e.personnages || []) { const n = naissance.get(p); const nom = d.personnages.find(x => x.id === p)?.nom;
      if (n && an < n) alertes.push({ type: "avant_naissance", gravite: "attention", message: `« ${e.evenement} » (${an}) cite ${nom}, né(e) en ${n}.`, arbitrage: { sujet: `Date incohérente : ${nom} en ${an}`, options: opt("Corriger la date de l'événement", "Corriger l'année de naissance") } }); }
  }
  return alertes;
}

// ── Avancement réel (preuves en base, jamais déclaratif seul) ──
export const ETAPES: [string, string, number][] = [["ecriture", "Écriture", 0.35], ["relecture", "Relecture", 0.15], ["corrections", "Corrections", 0.1], ["mise_en_page", "Mise en page", 0.1], ["illustration", "Illustration", 0.1], ["narration", "Narration audio", 0.1], ["publication", "Publication", 0.1]];
export type Preuves = { mots: number; objectif?: number | null; chapitres: { statut: string }[]; fichiers?: { type_fichier: string; statut: string }[]; couverture_validee?: boolean; couverture?: boolean; duree_audio_s?: number | null; audio?: boolean; publie?: boolean };
export type AvancementReel = { pourcent: number; etapes: { cle: string; libelle: string; valeur: number; preuve: string }[] };
export function avancementReel(p: Preuves): AvancementReel {
  const n = p.chapitres.length; const relus = p.chapitres.filter(c => ["a_relire", "valide"].includes(c.statut)).length; const valides = p.chapitres.filter(c => c.statut === "valide").length;
  const pdf = (p.fichiers || []).some(f => ["pdf", "epub"].includes(f.type_fichier) && f.statut === "valide");
  const audio = (p.duree_audio_s || 0) > 0 || (p.fichiers || []).some(f => f.type_fichier.startsWith("audio") && f.statut === "valide") || !!p.audio;
  const v: Record<string, [number, string]> = {
    ecriture: [p.objectif ? Math.min(1, p.mots / p.objectif) : 0, p.objectif ? `${p.mots.toLocaleString("fr-FR")} / ${p.objectif.toLocaleString("fr-FR")} mots` : "aucun objectif de longueur : non mesurable"],
    relecture: [n ? relus / n : 0, n ? `${relus} / ${n} chapitres relus` : "aucun chapitre"],
    corrections: [n ? valides / n : 0, n ? `${valides} / ${n} chapitres validés` : "aucun chapitre"],
    mise_en_page: [pdf ? 1 : 0, pdf ? "fichier PDF ou EPUB validé" : "aucun fichier mis en page validé"],
    illustration: [p.couverture_validee ? 1 : p.couverture ? 0.5 : 0, p.couverture_validee ? "couverture validée" : p.couverture ? "couverture enregistrée, non validée" : "aucune couverture"],
    narration: [audio ? 1 : 0, audio ? "audio enregistré" : "aucun fichier audio"],
    publication: [p.publie ? 1 : 0, p.publie ? "publié" : "non publié"],
  };
  const etapes = ETAPES.map(([cle, libelle]) => ({ cle, libelle, valeur: Math.round(v[cle][0] * 100) / 100, preuve: v[cle][1] }));
  return { pourcent: Math.round(100 * ETAPES.reduce((s, [cle, , poids]) => s + poids * v[cle][0], 0)), etapes };
}

// ── Arbitrages privés par ouvrage (studio seulement) ──
export function arbitragesOuverts(arbs: { id: string; oeuvre_id: string; sujet: string; statut: string; priorite?: number }[]): Map<string, { id: string; sujet: string; priorite: number }[]> {
  const m = new Map<string, { id: string; sujet: string; priorite: number }[]>();
  for (const a of arbs) if (a.statut === "ouvert") m.set(a.oeuvre_id, [...(m.get(a.oeuvre_id) || []), { id: a.id, sujet: a.sujet, priorite: a.priorite ?? 2 }].sort((x, y) => x.priorite - y.priorite));
  return m;
}
export { statutDepuisEtat };
