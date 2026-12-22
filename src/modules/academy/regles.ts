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

/** Planning : sessions courtes réparties sur les jours disponibles (jours exclus respectés, jamais de surcharge). */
export function planifier(lecons: { id: string; titre: string; duree_min?: number | null }[], debut: Date, o: { minutesParJour?: number; joursExclus?: string[]; jourOff?: number[] } = {}) {
  const max = Math.max(10, Math.min(o.minutesParJour ?? 30, 120)); const exclus = new Set(o.joursExclus || []); const off = new Set(o.jourOff ?? [0]);
  const res: { lecon_id: string; titre: string; prevu_le: string; duree_min: number }[] = [];
  let d = new Date(Date.UTC(debut.getUTCFullYear(), debut.getUTCMonth(), debut.getUTCDate())); let reste = max; let garde = 0;
  const iso = (x: Date) => x.toISOString().slice(0, 10);
  const avancer = () => { d = new Date(d.getTime() + 864e5); reste = max; };
  for (const l of lecons) {
    let duree = Math.max(5, Math.min(l.duree_min ?? 20, max));
    while ((exclus.has(iso(d)) || off.has(d.getUTCDay()) || reste < duree) && garde++ < 400) avancer();
    res.push({ lecon_id: l.id, titre: l.titre, prevu_le: iso(d), duree_min: duree }); reste -= duree;
  }
  return res;
}

/** Action professionnelle PROPOSÉE à partir d'une leçon acquise (titre seulement, rien d'inventé ; à accepter). */
export function actionDepuisLecon(lecon: { id: string; titre: string }, pole = "Bella'Studio"): { lecon_id: string; titre: string; pole: string; statut: "proposee" } {
  return { lecon_id: lecon.id, titre: `Appliquer « ${lecon.titre} » à ${pole}`.slice(0, 200), pole, statut: "proposee" };
}
