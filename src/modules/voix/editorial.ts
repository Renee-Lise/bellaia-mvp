// ═══════════════════════════════════════════════════════════
// Bella'Studio Éditions — rôle « Assistante éditoriale », circuit de production et de validation
// (règles pures, tests : tests/unit/t_voix.js). Réutilise : comptes Bellaïa, fonctions par pôle (bellaia_roles,
// fonction « assistante » sur le pôle EDITIONS), permissions vérifiées par la base (a_permission), missions
// (bellaia_missions + fil de commentaires), Bellaïa Library. Aucune authentification parallèle.
// ═══════════════════════════════════════════════════════════

/** Permissions éditoriales individuelles (portée : pôle Bella'Studio Éditions). Accordées une à une par la fondatrice. */
export const PERMISSIONS_EDITORIALES: { code: string; libelle: string; sensibilite: "standard" | "sensible" }[] = [
  { code: "editions.fiches.creer", libelle: "Créer des fiches pédagogiques", sensibilite: "standard" },
  { code: "editions.histoires.creer", libelle: "Créer des histoires pour enfants", sensibilite: "standard" },
  { code: "editions.manuscrits.rediger", libelle: "Rédiger des manuscrits", sensibilite: "standard" },
  { code: "editions.voix.dicter", libelle: "Dictée et transcription vocales", sensibilite: "standard" },
  { code: "editions.correction", libelle: "Correction et reformulation", sensibilite: "standard" },
  { code: "editions.illustrations.creer", libelle: "Créer des illustrations (outils autorisés uniquement)", sensibilite: "sensible" },
  { code: "editions.ressources.consulter", libelle: "Consulter les ressources attribuées", sensibilite: "standard" },
  { code: "editions.brouillons.modifier", libelle: "Modifier ses brouillons", sensibilite: "standard" },
  { code: "editions.projets.collectifs", libelle: "Participer aux projets collectifs autorisés", sensibilite: "standard" },
  { code: "editions.transmettre", libelle: "Transmettre ses productions pour validation", sensibilite: "standard" },
  { code: "editions.exporter", libelle: "Exporter (Word, PDF) selon autorisation", sensibilite: "sensible" },
];
/** Interdits par défaut (jamais accordés par le modèle « Assistante éditoriale »). */
export const INTERDITS_PAR_DEFAUT = [
  "Finances, comptabilité, paiements et marges", "Autres entreprises et pôles", "Données personnelles non nécessaires (clientes, membres, coordonnées)",
  "Contenus adultes BSH Secret Stories et After Dark", "Modification de ses propres permissions", "Publication commerciale et modification définitive d'un ouvrage validé",
];

// ── Circuit de validation (12 statuts demandés par la fondatrice, 04/12/2026) ──────────────
// Le STATUT dit où en est la validation ; l'ÉTAPE dit sur quoi on travaille (dictée, rédaction, illustration…).
export const STATUTS_CIRCUIT = [
  ["mission_attribuee", "Mission attribuée"], ["en_cours", "En cours"], ["brouillon", "Brouillon"], ["a_completer", "À compléter"],
  ["a_relire", "À relire"], ["transmis", "Transmis pour validation"], ["corrections_demandees", "Corrections demandées"], ["corrige", "Corrigé"],
  ["valide", "Validé par la fondatrice"], ["pret_publication", "Prêt pour publication"], ["publie", "Publié"], ["archive", "Archivé"],
] as const;
export type StatutCircuit = typeof STATUTS_CIRCUIT[number][0];
export const ETAPES = [["idee", "Idée"], ["dictee", "Dictée"], ["transcription", "Transcription"], ["redaction", "Rédaction"], ["correction", "Correction"],
  ["illustration", "Illustration"], ["mise_en_page", "Mise en page"], ["narration", "Narration audio"]] as const;
export type Etape = typeof ETAPES[number][0];
export const libelleStatut = (s: string) => STATUTS_CIRCUIT.find(x => x[0] === s)?.[1] || s;
export const libelleEtape = (s: string) => ETAPES.find(x => x[0] === s)?.[1] || s;
/** Correspondance avec Bellaïa Library (aucun référentiel parallèle). */
export const VERS_LIBRARY: Record<StatutCircuit, string> = {
  mission_attribuee: "a_commencer", en_cours: "redaction", brouillon: "redaction", a_completer: "redaction", a_relire: "correction", transmis: "validation",
  corrections_demandees: "revision", corrige: "validation", valide: "finalise", pret_publication: "pret", publie: "publie", archive: "archive",
};
/** Réservés à la fondatrice : l'assistante ne valide, ne publie et n'archive jamais son propre travail. */
export const RESERVES_FONDATRICE: StatutCircuit[] = ["mission_attribuee", "corrections_demandees", "valide", "pret_publication", "publie", "archive"];
const SUIVANTS: Record<StatutCircuit, StatutCircuit[]> = {
  mission_attribuee: ["en_cours"], en_cours: ["brouillon", "a_completer", "a_relire", "transmis"], brouillon: ["en_cours", "a_completer", "a_relire", "transmis"],
  a_completer: ["en_cours", "brouillon", "a_relire"], a_relire: ["en_cours", "a_completer", "transmis"], transmis: ["corrections_demandees", "valide"],
  corrections_demandees: ["corrige", "en_cours"], corrige: ["transmis"], valide: ["pret_publication", "corrections_demandees"],
  pret_publication: ["publie", "valide"], publie: ["archive"], archive: [],
};
export function peutPasser(de: StatutCircuit, vers: StatutCircuit, fondatrice: boolean, permissions: string[] = []): { ok: boolean; raison?: string } {
  if (!SUIVANTS[de]?.includes(vers)) return { ok: false, raison: `Passage de « ${libelleStatut(de)} » à « ${libelleStatut(vers)} » non prévu.` };
  if (RESERVES_FONDATRICE.includes(vers) && !fondatrice) return { ok: false, raison: "Étape réservée à la fondatrice." };
  if (vers === "transmis" && !fondatrice && !permissions.includes("editions.transmettre")) return { ok: false, raison: "La permission « Transmettre pour validation » n'est pas accordée." };
  if (vers === "publie") return { ok: fondatrice, raison: "Publication commerciale : jamais automatique, confirmation explicite requise." };
  return { ok: true };
}
/** Transmission : « transmis » n'est affiché qu'après confirmation du serveur. Sinon l'envoi reste « en attente » (local). */
export type Transmission = { etat: "en_attente_serveur" | "envoye"; demandee_le: string; envoyee_le?: string | null };
export function libelleTransmission(t?: Transmission | null): string | null {
  if (!t) return null;
  return t.etat === "envoye" ? `Transmis à la fondatrice le ${new Date(t.envoyee_le || t.demandee_le).toLocaleString("fr-FR")}` : "Transmission en attente : NON envoyée à la fondatrice (espace privé pas encore activé). Votre travail est gardé sur cet appareil.";
}

// ── Avancement calculé à partir des livrables réellement présents ──
export type Livrables = { texte_mots: number; objectif_mots?: number | null; corrige: boolean; structure: boolean; illustrations: number; illustrations_prevues: number; mise_en_page: boolean; audio: boolean; audio_prevu: boolean; valide: boolean };
export function avancement(l: Livrables): { pourcentage: number; detail: { livrable: string; fait: boolean | number }[] } {
  const parts: [string, number, number][] = [];   // [livrable, poids, part réalisée 0..1]
  parts.push(["Texte", 30, l.objectif_mots ? Math.min(1, l.texte_mots / l.objectif_mots) : l.texte_mots > 0 ? 1 : 0]);
  parts.push(["Correction", 15, l.corrige ? 1 : 0]);
  parts.push(["Structure", 10, l.structure ? 1 : 0]);
  if (l.illustrations_prevues > 0) parts.push(["Illustrations", 15, Math.min(1, l.illustrations / l.illustrations_prevues)]);
  parts.push(["Mise en page", 10, l.mise_en_page ? 1 : 0]);
  if (l.audio_prevu) parts.push(["Narration audio", 10, l.audio ? 1 : 0]);
  parts.push(["Validation", 10, l.valide ? 1 : 0]);
  const total = parts.reduce((s, p) => s + p[1], 0); const fait = parts.reduce((s, p) => s + p[1] * p[2], 0);
  return { pourcentage: Math.round((fait / total) * 100), detail: parts.map(([livrable, , f]) => ({ livrable, fait: f === 1 ? true : f === 0 ? false : Math.round(f * 100) })) };
}

// ── Isolation jeunesse / adulte ───────────────────────────────
/** Un ouvrage n'est proposé à l'assistante éditoriale que s'il relève de la jeunesse ou des éditions tout public. */
export function ouvrageAutorise(espace: string | null | undefined, collection?: string | null): boolean {
  const e = String(espace || "").toLowerCase(); const c = String(collection || "").toLowerCase();
  if (["after_dark", "adulte", "secret_stories", "bsh", "18plus"].includes(e)) return false;
  if (/secret|after[-_ ]?dark|adulte|18/.test(c)) return false;
  return ["jeunesse", "editions", "motipy", "pedagogique", ""].includes(e);
}

// ── Missions éditoriales (sur bellaia_missions) ───────────────
export type MissionEditoriale = { projet: string; type_production: string; cahier_des_charges: string; ressources: string[]; priorite: "basse" | "normale" | "haute"; echeance?: string | null; avancement: number; livrables: string[] };
export function missionComplete(m: Partial<MissionEditoriale>): string[] {
  const manque: string[] = [];
  if (!m.projet?.trim()) manque.push("projet concerné"); if (!m.type_production?.trim()) manque.push("type de production");
  if (!m.cahier_des_charges?.trim()) manque.push("cahier des charges"); if (!m.priorite) manque.push("priorité");
  return manque;
}

/** Exigences éditoriales Mo Ti-Péyi rappelées dans l'atelier pédagogique (jamais inventées par la machine). */
export const EXIGENCES_MOTIPY = [
  "Contextualisation guyanaise (lieux, faune, flore, vie quotidienne) exacte et vérifiable",
  "Laïcité : aucun contenu religieux dans les ressources scolaires",
  "Illustrations exactes (espèces, objets, lieux) et sans stéréotype",
  "Écriture cursive scolaire française, lettres liées, pour les modèles d'écriture",
  "Aucune compétence officielle, référence de programme ou traduction créole inventée : à citer ou à faire vérifier",
  "Corrigés séparés de la fiche élève",
];
