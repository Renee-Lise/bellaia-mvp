// Bellaïa Academy — règles pures (22/12/2026). Aucune donnée inventée : les programmes de référence reprennent
// seulement les identifiants, titres et statuts DÉCLARÉS du pack V11 et du sprint du 21/12 (métadonnées) ;
// le contenu des cours reste privé (bibliothèque, Drive, compartiment academy-supports).
// Tests : tests/unit/t_academy.js

export type StatutSource = "declare" | "support_manquant" | "verifie";
export type ProgrammeRef = { id: string; titre: string; modules?: number; lecons: number; quiz?: number; statutSource: StatutSource; note: string };

/** Programmes connus (registre du sprint du 21/12). Statuts = déclarations du dossier, pas une validation. */
export const PROGRAMMES_REFERENCE: ProgrammeRef[] = [
  { id: "academy-mini-dsa-bv", titre: "Mini-DSA BV Académie", modules: 3, lecons: 9, quiz: 27, statutSource: "verifie", note: "Manuel V3 contrôlé (22 pages, empreinte vérifiée) ; aucun score réel enregistré." },
  { id: "academy-digital-school", titre: "Digital School Académie (application séparée)", lecons: 4, statutSource: "support_manquant", note: "S1 à S3 déclarées validées ; S4 : support introuvable. Aucun cours reconstitué." },
  { id: "academy-digital-sovereign", titre: "Digital Sovereign Academy", lecons: 0, statutSource: "declare", note: "Charte et manifeste conservés séparément." },
  { id: "editorial-bellainvest-t1", titre: "BellaInvest, tome 1 (projet éditorial)", lecons: 0, statutSource: "declare", note: "Versions éditoriales et revue V4 conservées." },
];

/** Seuils de réussite PROPOSÉS par le dossier (à valider par la fondatrice). */
export const SEUILS_PROPOSES = { quiz: { score: 21, sur: 27 }, pratique: { score: 15, sur: 20 }, valide: false as const };

export function reussite(score: number | null | undefined, sur: number | null | undefined, seuil: { score: number; sur: number }): boolean | null {
  if (score == null || sur == null || !(sur > 0) || score < 0 || score > sur) return null;
  return score / sur >= seuil.score / seuil.sur - 1e-9;
}

/** Un quiz montré AVANT soumission : jamais la réponse ni l'explication. */
export function quizAffichable<Q extends { id: string; numero: number; question: string; choix?: unknown }>(q: Q & Record<string, unknown>) {
  return { id: q.id, numero: q.numero, question: q.question, choix: q.choix ?? null };
}

export type EvaluationLue = { lecon_id: string; nature: "quiz" | "pratique" | "projet"; score?: number | null; sur?: number | null; statut: "brouillon" | "soumise" | "validee" | "a_reprendre" };
export type EtatLecon = "a_faire" | "en_cours" | "a_valider" | "acquise" | "a_reprendre";
/** État d'une leçon : « acquise » seulement si une évaluation est VALIDÉE par la fondatrice (aucune auto-validation). */
export function etatLecon(leconId: string, evaluations: EvaluationLue[]): EtatLecon {
  const e = evaluations.filter(x => x.lecon_id === leconId);
  if (!e.length) return "a_faire";
  if (e.some(x => x.statut === "validee")) return "acquise";
  if (e.some(x => x.statut === "a_reprendre")) return "a_reprendre";
  if (e.some(x => x.statut === "soumise")) return "a_valider";
  return "en_cours";
}
export function progression(lecons: { id: string }[], evaluations: EvaluationLue[]) {
  const etats = lecons.map(l => etatLecon(l.id, evaluations));
  const acquises = etats.filter(x => x === "acquise").length;
  return { total: lecons.length, acquises, pourcentage: lecons.length ? Math.round((acquises / lecons.length) * 100) : 0, etats };
}

/** Préférences de planning de la fondatrice (22/12/2026).
 *  • SABBAT du samedi : jamais de session le samedi, non désactivable ;
 *  • jours libres supplémentaires, minutes disponibles par jour de semaine (obligations familiales et professionnelles),
 *    dates indisponibles (événements ponctuels) ;
 *  • ces préférences ne servent qu'à PROPOSER : rien n'est ajouté à l'agenda sans un geste explicite d'accord. */
export const SABBAT = 6; // samedi (getUTCDay)
export const JOURS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"] as const;
export type Obligation = { jour: number; minutes: number; libelle: string };
export type PreferencesPlanning = { minutesParJour: number; joursLibres: number[]; obligations: Obligation[]; datesIndisponibles: string[] };
export const PREFERENCES_DEFAUT: PreferencesPlanning = { minutesParJour: 30, joursLibres: [SABBAT], obligations: [], datesIndisponibles: [] };

/** Nettoie des préférences lues (appareil) : bornes, doublons, sabbat toujours présent ; jamais d'erreur bloquante. */
export function normaliserPreferences(p: any): PreferencesPlanning {
  const o = p && typeof p === "object" ? p : {};
  const min = Number.isFinite(+o.minutesParJour) ? Math.max(10, Math.min(Math.round(+o.minutesParJour), 120)) : 30;
  const jours = Array.from(new Set([SABBAT, ...(Array.isArray(o.joursLibres) ? o.joursLibres : []).map((x: any) => +x).filter((x: number) => Number.isInteger(x) && x >= 0 && x <= 6)])).sort();
  const obligations = (Array.isArray(o.obligations) ? o.obligations : [])
    .map((x: any) => ({ jour: +x?.jour, minutes: Math.max(0, Math.min(Math.round(+x?.minutes || 0), 1440)), libelle: String(x?.libelle || "").trim().slice(0, 80) }))
    .filter((x: Obligation) => Number.isInteger(x.jour) && x.jour >= 0 && x.jour <= 6 && x.libelle).slice(0, 30);
  const dates: string[] = Array.from(new Set<string>((Array.isArray(o.datesIndisponibles) ? o.datesIndisponibles : []).map((x: any) => String(x)).filter((x: string) => /^\d{4}-\d{2}-\d{2}$/.test(x)))).sort().slice(0, 200);
  return { minutesParJour: min, joursLibres: jours, obligations, datesIndisponibles: dates };
}

/** Minutes d'étude disponibles un jour de semaine : plafond quotidien moins le temps d'étude retiré par les obligations. */
export function capaciteJour(p: PreferencesPlanning, jour: number): number {
  if (jour === SABBAT || p.joursLibres.includes(jour)) return 0;
  const retire = p.obligations.filter(o => o.jour === jour).reduce((a, o) => a + o.minutes, 0);
  return Math.max(0, p.minutesParJour - retire);
}

/** Planning : sessions courtes réparties sur les jours disponibles (sabbat, jours libres, obligations et dates respectés). */
export function planifier(lecons: { id: string; titre: string; duree_min?: number | null }[], debut: Date, o: Partial<PreferencesPlanning> & { joursExclus?: string[] } = {}) {
  const p = normaliserPreferences({ ...PREFERENCES_DEFAUT, ...o, datesIndisponibles: [...(o.datesIndisponibles || []), ...(o.joursExclus || [])] });
  const exclus = new Set(p.datesIndisponibles);
  const res: { lecon_id: string; titre: string; prevu_le: string; duree_min: number }[] = [];
  if (![0, 1, 2, 3, 4, 5, 6].some(j => capaciteJour(p, j) >= 5)) return res;   // aucun jour disponible : rien proposé
  let d = new Date(Date.UTC(debut.getUTCFullYear(), debut.getUTCMonth(), debut.getUTCDate()));
  const iso = (x: Date) => x.toISOString().slice(0, 10);
  let reste = exclus.has(iso(d)) ? 0 : capaciteJour(p, d.getUTCDay()); let garde = 0;
  const avancer = () => { d = new Date(d.getTime() + 864e5); reste = exclus.has(iso(d)) ? 0 : capaciteJour(p, d.getUTCDay()); };
  for (const l of lecons) {
    const duree = Math.max(5, Math.min(l.duree_min ?? 20, p.minutesParJour));
    const besoin = () => Math.min(duree, capaciteJour(p, d.getUTCDay()));   // séance raccourcie si les obligations le demandent
    while (exclus.has(iso(d)) || besoin() < 5 || reste < besoin()) { if (garde++ > 800) return res; avancer(); }
    const d2 = besoin();
    res.push({ lecon_id: l.id, titre: l.titre, prevu_le: iso(d), duree_min: d2 }); reste -= d2;
  }
  return res;
}

/** Action professionnelle PROPOSÉE à partir d'une leçon acquise (titre seulement, rien d'inventé ; à accepter). */
export function actionDepuisLecon(lecon: { id: string; titre: string }, pole = "Bella'Studio"): { lecon_id: string; titre: string; pole: string; statut: "proposee" } {
  return { lecon_id: lecon.id, titre: `Appliquer « ${lecon.titre} » à ${pole}`.slice(0, 200), pole, statut: "proposee" };
}

// ——— Vague 2 (22/12/2026) : correction côté serveur, nouvelles tentatives, seuils personnalisables, compétences, livrables ———

/** Seuils retenus PROVISOIREMENT (conformes au support : final_assessment du pack V11, revue fondatrice requise).
 *  Personnalisables : seule la note minimale change, le barème (sur) reste celui du support. */
export type Seuils = { quiz: { score: number; sur: number }; pratique: { score: number; sur: number } };
export const SEUILS_DEFAUT: Seuils = { quiz: { score: 21, sur: 27 }, pratique: { score: 15, sur: 20 } };
export function normaliserSeuils(s: any): Seuils {
  const borne = (v: any, sur: number, def: number) => Number.isFinite(+v) ? Math.max(1, Math.min(Math.round(+v), sur)) : def;
  return { quiz: { score: borne(s?.quiz?.score, 27, 21), sur: 27 }, pratique: { score: borne(s?.pratique?.score, 20, 15), sur: 20 } };
}

/** Identifiant de choix : uniquement ceux proposés par la question (A, B, C…). */
export const idChoix = (v: unknown): string | null => (typeof v === "string" && /^[A-Z]$/.test(v) ? v : null);

/** Correction (exécutée sur le serveur) : renvoie la bonne réponse et l'explication SEULEMENT après soumission. */
export function corriger(questions: { id: string; choix?: any }[], reponses: Record<string, unknown>, corriges: { quiz_id: string; reponse: unknown; explication?: string | null }[]) {
  const parId = new Map(corriges.map(c => [c.quiz_id, c]));
  const details = questions.map(q => {
    const c = parId.get(q.id); const donnee = idChoix(reponses[q.id]);
    const ids = Array.isArray(q.choix) ? q.choix.map((x: any) => x?.id) : [];
    const valide = donnee !== null && ids.includes(donnee);
    const bonne = c ? idChoix(c.reponse) : null;
    return { quiz_id: q.id, reponse: valide ? donnee : null, correcte: valide && bonne !== null ? donnee === bonne : (c ? false : null), bonne, explication: c?.explication ?? null };
  });
  const complet = details.every(d => d.reponse !== null);
  return { details, score: details.filter(d => d.correcte === true).length, sur: questions.length, complet };
}

export type TentativeLue = { quiz_id: string; correcte: boolean | null; created_at: string };
/** Tentatives regroupées : une soumission = un même instant d'enregistrement (insertion groupée côté serveur).
 *  Historique conservé (jamais réécrit) ; la DERNIÈRE tentative de chaque leçon compte pour le score global. */
export function tentativesParLecon(tentatives: TentativeLue[], quizLecon: Record<string, string>) {
  const m = new Map<string, Map<string, { score: number; sur: number; le: string }>>();
  for (const t of tentatives) {
    const lecon = quizLecon[t.quiz_id]; if (!lecon) continue;
    const parDate = m.get(lecon) || new Map(); const k = t.created_at;
    const e = parDate.get(k) || { score: 0, sur: 0, le: k }; e.sur++; if (t.correcte === true) e.score++; parDate.set(k, e); m.set(lecon, parDate);
  }
  const res: Record<string, { tentatives: { score: number; sur: number; le: string }[]; derniere: { score: number; sur: number; le: string } }> = {};
  m.forEach((parDate, lecon) => { const l = Array.from(parDate.values()).sort((a, b) => a.le.localeCompare(b.le)); res[lecon] = { tentatives: l, derniere: l[l.length - 1] }; });
  return res;
}
/** Score global du questionnaire (dernière tentative par leçon) comparé au seuil ; « null » tant que tout n'a pas été tenté. */
export function bilanQuiz(parLecon: ReturnType<typeof tentativesParLecon>, nbQuestions: number, seuils: Seuils) {
  const score = Object.values(parLecon).reduce((a, x) => a + x.derniere.score, 0);
  const faites = Object.values(parLecon).reduce((a, x) => a + x.derniere.sur, 0);
  return { score, sur: nbQuestions, faites, atteint: faites >= nbQuestions && nbQuestions > 0 ? score >= seuils.quiz.score * nbQuestions / seuils.quiz.sur - 1e-9 : null };
}

/** Compétence ACQUISE seulement si toutes ses leçons liées sont acquises (évaluation validée par la fondatrice). */
export function competencesAcquises(competences: { id: string; code: string; libelle: string }[], liens: { lecon_id: string; competence_id: string }[], evaluations: EvaluationLue[]) {
  return competences.map(c => {
    const lecons = liens.filter(l => l.competence_id === c.id).map(l => l.lecon_id);
    const acquises = lecons.filter(id => etatLecon(id, evaluations) === "acquise").length;
    return { ...c, lecons: lecons.length, acquises, acquise: lecons.length > 0 && acquises === lecons.length };
  });
}

/** Livrable réellement produit : titre et preuve (lien https ou description) obligatoires ; « déclaré » jusqu'à vérification. */
export type Livrable = { titre: string; preuve: string; lecon_id?: string | null; statut: "declare" | "verifie" };
export function livrableValide(l: Partial<Livrable>): string | null {
  const titre = String(l.titre || "").trim(), preuve = String(l.preuve || "").trim();
  if (titre.length < 3) return "Titre trop court.";
  if (preuve.length < 3) return "Indiquez une preuve (lien ou description du fichier réellement produit).";
  if (/^https?:\/\//i.test(preuve) && !/^https:\/\//i.test(preuve)) return "Lien non sécurisé (https requis).";
  if (titre.length > 200 || preuve.length > 2000) return "Texte trop long.";
  return null;
}

// ── Vague 2 bis (22/12/2026) : exercice pratique et grille d'évaluation (0180 appliquée) ──
/** Réponse à un exercice pratique : un vrai essai (20 caractères au moins), sans dépasser 4 000 caractères. */
export function reponseExerciceValide(t: unknown): string | null {
  const s = typeof t === "string" ? t.trim() : "";
  if (s.length < 20) return "Rédigez votre réponse (20 caractères au moins) avant de voir le corrigé.";
  if (s.length > 4000) return "Réponse trop longue (4 000 caractères au plus).";
  return null;
}
export type Critere = { code: string; titre: string; max_points: number; preuves?: string[] | null; ordre?: number };
/** Auto-évaluation sur la grille : chaque note est bornée à 0..max ; le bilan n'est connu que si tous les critères sont notés. */
export function bilanGrille(criteres: Critere[], notes: Record<string, unknown>, seuils: Seuils) {
  let total = 0, sur = 0, notes_ok = 0;
  for (const c of criteres) {
    const max = Math.max(0, Number(c.max_points) || 0); sur += max;
    const v = notes?.[c.code]; if (v === undefined || v === null || v === "") continue;
    const n = Math.min(max, Math.max(0, Math.round(Number(v)))); if (!Number.isFinite(n)) continue;
    total += n; notes_ok++;
  }
  const complet = criteres.length > 0 && notes_ok === criteres.length;
  return { total, sur, complet, atteint: complet ? total >= seuils.pratique.score : null as boolean | null };
}
/** Découpe un cours en sections : bloc séparé par une ligne vide, première ligne = intertitre. */
export function sectionsCours(cours: string | null | undefined): { titre: string; texte: string }[] {
  return String(cours || "").split(/\n\s*\n/).map(b => b.trim()).filter(Boolean).map(b => { const [t, ...r] = b.split("\n"); return r.length ? { titre: t.trim(), texte: r.join("\n").trim() } : { titre: "", texte: t.trim() }; });
}

// ── Bellaïa Voice × Academy, étape 1 (22/12/2026) : lecture, explications et révisions, sans IA ni dépense ──
// Les textes sont lus par le service vocal UNIQUE (direBellaia) : identité vocale inchangée. Aucune réponse n'est lue avant correction.
/** Segments d'une leçon dans l'ordre d'apprentissage : objectif, sections du cours, exemple, étapes, livrable. */
export function scriptLecon(titre: string, c: { objectif?: string | null; cours?: string | null; exemple?: string | null; etapes?: string[] | null; livrable_attendu?: string | null } | null | undefined): string[] {
  if (!c) return [];
  const s: string[] = [`Leçon : ${titre}.`];
  if (c.objectif) s.push(`Objectif : ${c.objectif}`);
  for (const sx of sectionsCours(c.cours)) s.push(sx.titre ? `${sx.titre}. ${sx.texte}` : sx.texte);
  if (c.exemple) s.push(`Exemple : ${c.exemple}`);
  (Array.isArray(c.etapes) ? c.etapes : []).forEach((e, i) => s.push(`Étape ${i + 1} : ${e}`));
  if (c.livrable_attendu) s.push(`Livrable attendu : ${c.livrable_attendu}`);
  return s.map(x => x.replace(/\s+/g, " ").trim()).filter(Boolean);
}
/** Révision après correction seulement : les questions manquées, la bonne réponse et l'explication ; sinon un encouragement. */
export function scriptRevision(questions: { id: string; numero: number; question: string; choix?: { id: string; text: string }[] | null }[], details: { quiz_id: string; correcte: boolean | null; bonne: string | null; explication: string | null }[] | null | undefined): string[] {
  if (!details?.length) return [];
  const rates = details.filter(d => d.correcte === false);
  if (!rates.length) return [`Toutes les réponses sont justes : ${details.length} sur ${details.length}. Bravo, vous pouvez passer à l'exercice pratique.`];
  const s = [`Révision : ${rates.length} question${rates.length > 1 ? "s" : ""} à revoir sur ${details.length}.`];
  for (const d of rates) {
    const q = questions.find(x => x.id === d.quiz_id); if (!q) continue;
    const bonne = (q.choix || []).find(c => c.id === d.bonne);
    s.push(`Question ${q.numero} : ${q.question} La bonne réponse est ${d.bonne}${bonne ? `, ${bonne.text}` : ""}.${d.explication ? ` ${d.explication}` : ""}`);
  }
  s.push("Relisez ces points, puis faites une nouvelle tentative quand vous êtes prête.");
  return s;
}
/** Explication de l'exercice : consigne avant la réponse ; corrigé seulement s'il a été obtenu après la réponse. */
export function scriptExercice(consigne: string, corrige?: string | null): string[] {
  return corrige ? [`Corrigé proposé : ${corrige}`, "Comparez avec votre réponse ; la validation reste votre décision."] : [`Exercice pratique : ${consigne}`, "Rédigez votre réponse, puis demandez le corrigé."];
}
