// ═══════════════════════════════════════════════════════════
// Atelier de production pédagogique — Bella'Studio Éditions (règles pures, 09/12/2026)
// Référentiels (niveaux, matières, supports), circuit de production en 10 statuts, classement à partir de
// métadonnées VÉRIFIABLES (nom de fichier, codes, mots-clés) avec niveau de confiance, doublons par empreinte,
// informations manquantes, collections incomplètes, packs proposés, quota de stockage, droits des ressources
// externes. Aucune IA : tout classement incertain est soumis à validation.
// Tables réutilisées : editions_ressources (fichiers, sha256), bellaia_missions, editorial_sessions_voix.
// Testé : tests/unit/t_atelier_pedagogique.js
// ═══════════════════════════════════════════════════════════

export const NIVEAUX = [
  { code: "TPS", cycle: "1", age: "2-3 ans" }, { code: "PS", cycle: "1", age: "3-4 ans" }, { code: "MS", cycle: "1", age: "4-5 ans" }, { code: "GS", cycle: "1", age: "5-6 ans" },
  { code: "CP", cycle: "2", age: "6-7 ans" }, { code: "CE1", cycle: "2", age: "7-8 ans" }, { code: "CE2", cycle: "2", age: "8-9 ans" },
  { code: "CM1", cycle: "3", age: "9-10 ans" }, { code: "CM2", cycle: "3", age: "10-11 ans" }, { code: "6E", cycle: "3", age: "11-12 ans" },
  { code: "5E", cycle: "4", age: "12-13 ans" }, { code: "4E", cycle: "4", age: "13-14 ans" }, { code: "3E", cycle: "4", age: "14-15 ans" },
  { code: "2DE", cycle: "lycée", age: "15-16 ans" }, { code: "1RE", cycle: "lycée", age: "16-17 ans" }, { code: "TLE", cycle: "lycée", age: "17-18 ans" },
] as const;
export type Niveau = typeof NIVEAUX[number]["code"];
export const libelleNiveau = (c?: string | null) => c ? ({ "6E": "6e", "5E": "5e", "4E": "4e", "3E": "3e", "2DE": "2de", "1RE": "1re", "TLE": "Terminale" } as Record<string, string>)[c] || c : "—";
export const cycleDe = (c?: string | null) => NIVEAUX.find(n => n.code === c)?.cycle || null;

export const MATIERES = [
  ["graphisme_ecriture", "Graphisme et écriture"], ["lecture", "Lecture et compréhension"], ["mathematiques", "Mathématiques"], ["sciences", "Sciences"],
  ["histoire_geographie", "Histoire et géographie"], ["etude_langue", "Grammaire, orthographe, conjugaison, vocabulaire"], ["logique_memoire", "Concentration, logique, mémorisation"],
  ["guyane", "Guyane : patrimoine et biodiversité"], ["projets", "Projets scolaires et sorties"], ["langues", "Langues"], ["arts", "Arts"],
] as const;
export type Matiere = typeof MATIERES[number][0];
export const libelleMatiere = (m?: string | null) => MATIERES.find(x => x[0] === m)?.[1] || "—";

export const SUPPORTS = [
  ["fiche", "Fiche"], ["affiche", "Affiche"], ["jeu", "Jeu"], ["livre", "Livre"], ["evaluation", "Évaluation"], ["cahier_activites", "Cahier d'activités"],
  ["cartes", "Cartes"], ["etiquettes", "Étiquettes"], ["dossier_pedagogique", "Dossier pédagogique"],
] as const;
export type Support = typeof SUPPORTS[number][0];
export const libelleSupport = (s?: string | null) => SUPPORTS.find(x => x[0] === s)?.[1] || "—";

// ── Circuit de production (demandé par la fondatrice le 09/12/2026) ──────────────
export const CIRCUIT = [
  ["idee", "Idée"], ["a_etudier", "À étudier"], ["a_produire", "À produire"], ["en_cours", "En cours"], ["a_corriger", "À corriger"],
  ["a_valider", "À valider"], ["valide", "Validé"], ["pret_publier", "Prêt à publier"], ["publie", "Publié"], ["archive", "Archivé"],
] as const;
export type Statut = typeof CIRCUIT[number][0];
export const libelleStatut = (s?: string | null) => CIRCUIT.find(x => x[0] === s)?.[1] || "—";
/** Statuts que seule la fondatrice peut donner (validation finale, publication, archivage, demande de correction, décision d'étude). */
export const RESERVES_FONDATRICE: Statut[] = ["a_produire", "a_corriger", "valide", "pret_publier", "publie", "archive"];
const SUIVANTS: Record<Statut, Statut[]> = {
  idee: ["a_etudier", "archive"], a_etudier: ["a_produire", "archive"], a_produire: ["en_cours", "archive"], en_cours: ["a_valider", "archive"],
  a_corriger: ["en_cours", "a_valider"], a_valider: ["valide", "a_corriger"], valide: ["pret_publier", "a_corriger", "archive"],
  pret_publier: ["publie", "valide"], publie: ["archive"], archive: ["idee"],
};
/** Transition permise ? La fondatrice suit le circuit ; l'assistante ne donne jamais un statut réservé. */
export function transitionPermise(de: Statut, vers: Statut, fondatrice: boolean): { ok: boolean; raison?: string } {
  if (!SUIVANTS[de]?.includes(vers)) return { ok: false, raison: `Passage « ${libelleStatut(de)} » → « ${libelleStatut(vers)} » hors circuit.` };
  if (!fondatrice && RESERVES_FONDATRICE.includes(vers)) return { ok: false, raison: `« ${libelleStatut(vers)} » est réservé à la fondatrice.` };
  return { ok: true };
}
export const suivantsPermis = (de: Statut, fondatrice: boolean) => SUIVANTS[de].filter(v => transitionPermise(de, v, fondatrice).ok);

// ── Classement par métadonnées vérifiables ──────────────────────────────────────
export type Confiance = "certain" | "probable" | "absent";
export type Classement = { niveau: Niveau | null; matiere: Matiere | null; support: Support | null; confiance: { niveau: Confiance; matiere: Confiance; support: Confiance }; aValider: boolean; raisons: string[] };
const sa = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const MOTS_MATIERE: [Matiere, RegExp][] = [
  ["graphisme_ecriture", /cursive|graphisme|ecriture|ecrire|lettres? (capitales?|script|minuscules?)|capitales?|tracer|lignage|seyes/],
  ["mathematiques", /addition|soustraction|compter|calcul|nombres?|numeration|quantites?|formes? geometriques|geometrie|suites? logiques?|des\b|doigts|mesures?/],
  ["lecture", /lecture|lire|syllabes?|sons?\b|phonolog|comprehension|alphabet/],
  ["etude_langue", /grammaire|orthographe|conjugaison|vocabulaire|verbes?|accords?|dictee/],
  ["sciences", /sciences?|vivant|plantes?|corps humain|matiere|experience|eau|meteo/],
  ["histoire_geographie", /histoire|geographie|carte de|frise|epoque|continents?/],
  ["guyane", /guyane|guyanais|kourou|cayenne|sinnamary|maroni|ibis|jaguar|toucan|carnaval|creole|wayana|amerindien|biodiversite|foret amazon/],
  ["logique_memoire", /logique|memoire|memory|concentration|labyrinthe|differences|intrus|puzzle|sudoku/],
  ["projets", /projet|sortie|classe verte|exposition/],
  ["langues", /anglais|espagnol|portugais|english|langue vivante/],
  ["arts", /coloriage|dessin|arts? plastiques?|musique|chanson|comptine/],
];
const MOTS_SUPPORT: [Support, RegExp][] = [
  ["evaluation", /evaluation|eval\b|bilan|controle/], ["affiche", /affiche|poster/], ["jeu", /\bjeu\b|jeux|plateau|domino|loto|memory/],
  ["cartes", /cartes?\b|flashcards?/], ["etiquettes", /etiquettes?/], ["cahier_activites", /cahier/], ["livre", /livre|album|histoire illustree/],
  ["dossier_pedagogique", /dossier|sequence|guide enseignant|fiche de preparation/], ["fiche", /fiche|exercice|activite/],
];

/** Classe une ressource à partir de son nom, de son chemin et d'un éventuel texte extrait. Rien n'est deviné : sans indice, « absent ». */
export function classer(meta: { nom: string; chemin?: string; texte?: string }): Classement {
  const brut = `${meta.chemin || ""} ${meta.nom || ""}`; const s = sa(`${brut} ${meta.texte || ""}`);
  const raisons: string[] = [];
  // Niveau : code normalisé de collection (ex. MTP-L01-GS-01) = certain ; mention en clair = probable
  let niveau: Niveau | null = null, cn: Confiance = "absent";
  const code = brut.toUpperCase().match(/(?:^|[-_ /])(TPS|PS|MS|GS|CP|CE1|CE2|CM1|CM2)(?=[-_ /.]|$)/);
  if (code) { niveau = code[1] as Niveau; cn = /[A-Z]{2,4}-L\d+-/.test(brut.toUpperCase()) ? "certain" : "probable"; raisons.push(`niveau « ${niveau} » lu dans le nom`); }
  else {
    const clair: [RegExp, Niveau][] = [[/toute petite section/, "TPS"], [/petite section/, "PS"], [/moyenne section/, "MS"], [/grande section/, "GS"], [/\bcours preparatoire\b/, "CP"], [/\b6e\b|sixieme/, "6E"], [/\b5e\b|cinquieme/, "5E"], [/\b4e\b|quatrieme/, "4E"], [/\b3e\b|troisieme/, "3E"], [/seconde\b|\b2de\b/, "2DE"], [/terminale/, "TLE"]];
    for (const [re, n] of clair) if (re.test(s)) { niveau = n; cn = "probable"; raisons.push(`niveau « ${n} » déduit d'une mention`); break; }
  }
  let matiere: Matiere | null = null, cm = "absent" as Confiance;
  const touches = MOTS_MATIERE.filter(([, re]) => re.test(s)).map(([m]) => m);
  if (touches.length === 1) { matiere = touches[0]; cm = "probable"; raisons.push(`matière « ${libelleMatiere(matiere)} » d'après les mots-clés`); }
  else if (touches.length > 1) { matiere = touches[0]; cm = "probable"; raisons.push(`plusieurs matières possibles (${touches.map(libelleMatiere).join(", ")}) : à confirmer`); }
  let support: Support | null = null, cs = "absent" as Confiance;
  for (const [sp, re] of MOTS_SUPPORT) if (re.test(s)) { support = sp; cs = "probable"; raisons.push(`support « ${libelleSupport(sp)} » d'après le nom`); break; }
  const aValider = cn !== "certain" || cm !== "certain" || cs !== "certain" || touches.length > 1;
  return { niveau, matiere, support, confiance: { niveau: cn, matiere: cm, support: cs }, aValider, raisons };
}

// ── Contrôles automatiques sans IA ──────────────────────────────────────────────
export type Ressource = { id?: string; titre?: string; collection?: string; identifiant?: string; niveau?: string | null; matiere?: string | null; competence?: string | null; type_support?: string | null; statut_production?: string | null; sha256?: string | null; provenance?: string | null; source_url?: string | null; octets?: number | null; echeance?: string | null };

/** Informations manquantes, dans l'ordre utile à la fondatrice. */
export function infosManquantes(r: Ressource): string[] {
  const m: string[] = [];
  if (!r.titre?.trim()) m.push("titre");
  if (!r.niveau) m.push("niveau"); if (!r.matiere) m.push("matière"); if (!r.competence?.trim()) m.push("compétence"); if (!r.type_support) m.push("type de support");
  if (r.source_url && !r.provenance?.trim()) m.push("droits d'utilisation de la source externe");
  return m;
}

/** Groupes de doublons exacts (même empreinte SHA-256). */
export function doublons(liste: Ressource[]): Ressource[][] {
  const g = new Map<string, Ressource[]>();
  for (const r of liste) if (r.sha256) g.set(r.sha256, [...(g.get(r.sha256) || []), r]);
  return [...g.values()].filter(x => x.length > 1);
}

/** Numéros manquants dans une collection numérotée (identifiants terminés par -NN). */
export function collectionsIncompletes(liste: Ressource[]): { collection: string; manquants: number[]; total: number }[] {
  const par = new Map<string, number[]>();
  for (const r of liste) { const m = String(r.identifiant || "").match(/^(.*?)-(\d{1,3})$/); if (m) par.set(m[1], [...(par.get(m[1]) || []), +m[2]]); }
  const res: { collection: string; manquants: number[]; total: number }[] = [];
  for (const [c, ns] of par) { const max = Math.max(...ns); const manq = Array.from({ length: max }, (_, i) => i + 1).filter(n => !ns.includes(n)); if (manq.length) res.push({ collection: c, manquants: manq, total: max }); }
  return res;
}

/** Packs commerciaux proposés : ressources VALIDÉES d'un même niveau et d'une même matière (au moins `min`). Simple proposition. */
export function packsProposes(liste: Ressource[], min = 5): { titre: string; niveau: string; matiere: string; ids: string[] }[] {
  const ok = liste.filter(r => r.niveau && r.matiere && ["valide", "pret_publier", "publie"].includes(String(r.statut_production)));
  const g = new Map<string, Ressource[]>();
  for (const r of ok) { const k = `${r.niveau}|${r.matiere}`; g.set(k, [...(g.get(k) || []), r]); }
  return [...g.entries()].filter(([, v]) => v.length >= min).map(([k, v]) => { const [n, m] = k.split("|"); return { titre: `Pack ${libelleNiveau(n)} · ${libelleMatiere(m)} (${v.length} ressources)`, niveau: n, matiere: m, ids: v.map(x => String(x.id || x.identifiant)) }; });
}

/** Quota de stockage : l'offre gratuite Supabase offre 1 Go de fichiers. Alerte dès 80 %, refus au-delà de 100 %. */
export function quota(occupeOctets: number, ajoutOctets: number, limiteOctets = 1024 ** 3): { ok: boolean; alerte: boolean; pourcent: number; message: string } {
  const apres = occupeOctets + ajoutOctets; const pourcent = Math.round(apres / limiteOctets * 1000) / 10;
  const mo = (o: number) => (o / 1024 ** 2).toFixed(1).replace(".", ",") + " Mo";
  if (apres > limiteOctets) return { ok: false, alerte: true, pourcent, message: `Import refusé : ${mo(apres)} dépasseraient le quota de ${mo(limiteOctets)} (offre gratuite). Libérez de la place ou importez moins de fichiers.` };
  return { ok: true, alerte: pourcent >= 80, pourcent, message: `${mo(apres)} utilisés sur ${mo(limiteOctets)} (${String(pourcent).replace(".", ",")} %)${pourcent >= 80 ? " : quota bientôt atteint" : ""}.` };
}

/** Droits d'une source externe : une image Pinterest/Instagram n'est qu'une inspiration, jamais une ressource réutilisable. */
export function droitsSource(url?: string | null): { categorie: "interne" | "inspiration" | "a_verifier"; message: string } {
  if (!url) return { categorie: "interne", message: "Création interne." };
  const s = sa(url);
  if (/pinterest|instagram|facebook|tiktok|pin\.it/.test(s)) return { categorie: "inspiration", message: "Inspiration uniquement : ne pas reproduire ni vendre sans l'accord de l'auteur ; créer une version originale." };
  return { categorie: "a_verifier", message: "Droits à vérifier avant toute réutilisation (licence, auteur, conditions)." };
}

/** Nom de fichier d'une page extraite : <base>-p<NN>.pdf (sans accent ni espace). */
export function nomPage(base: string, page: number): string {
  const b = sa(base).replace(/\.pdf$/i, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "document";
  return `${b}-p${String(page).padStart(2, "0")}.pdf`;
}

/** Extensions acceptées dans une archive ; tout le reste (exécutables, scripts, chemins dangereux) est ignoré. */
export function entreeArchiveAcceptee(chemin: string): boolean {
  if (/(^|\/)\.\.(\/|$)|^\/|\\|^__MACOSX\/|(^|\/)\./.test(chemin)) return false;
  return /\.(pdf|png|jpe?g|webp|docx?)$/i.test(chemin);
}

// ── Règles graphiques et pédagogiques Mo Ti-Péyi (déjà validées) : contrôle avant validation ──
export const REGLES_MTP = [
  ["cursive", "Écriture cursive scolaire française véritable (lettres liées, modèle scolaire), jamais une police fantaisie"],
  ["lignage", "Lignage adapté au niveau (interlignes et réglure lisibles, sens du tracé respecté)"],
  ["capitales", "Capitales d'imprimerie pour les consignes destinées aux plus jeunes"],
  ["consigne", "Consigne courte, une seule tâche par exercice, pictogramme si non-lecteur"],
  ["laicite", "Laïcité : aucun contenu religieux ou partisan"],
  ["impression", "Format imprimable A4, marges sûres, noir et blanc lisible"],
  ["droits", "Visuels et textes originaux ou sous licence vérifiée (aucune reprise d'une source externe)"],
] as const;
export type CleRegle = typeof REGLES_MTP[number][0];
/** Règles concernées selon la matière : la cursive et le lignage ne s'imposent qu'aux supports d'écriture. */
export function reglesApplicables(matiere?: string | null): CleRegle[] {
  const toutes = REGLES_MTP.map(r => r[0]) as CleRegle[];
  return matiere === "graphisme_ecriture" || matiere === "etude_langue" ? toutes : toutes.filter(k => k !== "cursive" && k !== "lignage");
}
/** Conformité : liste des règles encore non cochées (validation impossible tant qu'elle n'est pas vide). */
export function conformiteManquante(matiere: string | null | undefined, cochees: Record<string, boolean> | null | undefined): CleRegle[] {
  return reglesApplicables(matiere).filter(k => !cochees?.[k]);
}

/** Rappels d'échéance : en retard, aujourd'hui, sous 7 jours (hors validé, publié, archivé). */
export function rappels<T extends { echeance?: string | null; statut?: string | null; statut_production?: string | null }>(liste: T[], aujourdhui = new Date().toISOString().slice(0, 10)): { element: T; etat: "en_retard" | "aujourdhui" | "bientot"; jours: number }[] {
  const j0 = Date.parse(aujourdhui + "T12:00:00Z");
  return liste.filter(x => x.echeance && !["valide", "pret_publier", "publie", "archive"].includes(String(x.statut ?? x.statut_production)))
    .map(x => { const jours = Math.round((Date.parse(String(x.echeance).slice(0, 10) + "T12:00:00Z") - j0) / 864e5); return { element: x, jours, etat: (jours < 0 ? "en_retard" : jours === 0 ? "aujourdhui" : "bientot") as "en_retard" | "aujourdhui" | "bientot" }; })
    .filter(x => x.jours <= 7).sort((a, b) => a.jours - b.jours);
}

/** Liste des productions à réaliser : à produire, en cours, à corriger ; tri par priorité puis échéance. */
const RANG_PRIO: Record<string, number> = { urgente: 0, haute: 1, normale: 2, basse: 3 };
export function productionsARealiser<T extends { titre?: string | null; statut?: string | null; statut_production?: string | null; priorite?: string | number | null; echeance?: string | null }>(liste: T[]): T[] {
  return liste.filter(x => ["a_produire", "en_cours", "a_corriger"].includes(String(x.statut ?? x.statut_production)))
    .sort((a, b) => (RANG_PRIO[String(a.priorite)] ?? 2) - (RANG_PRIO[String(b.priorite)] ?? 2) || String(a.echeance || "9999").localeCompare(String(b.echeance || "9999")));
}
export function texteListeProductions(liste: { titre?: string | null; statut?: string | null; statut_production?: string | null; echeance?: string | null; niveau?: string | null }[]): string {
  return ["Productions à réaliser — Bella'Studio Éditions", ...liste.map((x, i) => `${i + 1}. ${x.titre || "Sans titre"} — ${libelleStatut(x.statut ?? x.statut_production)}${x.niveau ? ` — ${libelleNiveau(x.niveau)}` : ""}${x.echeance ? ` — échéance ${new Date(String(x.echeance).slice(0, 10) + "T12:00").toLocaleDateString("fr-FR")}` : ""}`)].join("\n");
}
