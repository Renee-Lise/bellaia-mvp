// ═══════════════════════════════════════════════════════════
// Suivi des exigences : statuts et décompte des décisions (réconciliation du 03/12/2026).
// • Tout statut présent en base est affiché (le statut « a_decider » était compté dans le total mais dans aucune case).
// • « Décisions attendues » ne compte plus chaque champ « décision » rempli : les accords de migration sont regroupés
//   dans les GO de vague, les accords de mise en production dans le GO de lot, les validations sont comptées à part.
// Tests : tests/unit/t_exigences.js
// ═══════════════════════════════════════════════════════════
export const STATUTS_EXIGENCE: [string, string][] = [
  ["a_faire", "À faire"], ["en_cours", "En cours"], ["bloque", "Bloqué"], ["a_tester", "À tester"], ["a_decider", "À décider"],
  ["a_valider", "À valider"], ["valide", "Validé"], ["deploye", "Déployé"], ["archive", "Archivé"],
];
export type NatureDecision = "decision" | "financiere" | "a_fournir" | "validation" | "go_vague" | "go_lot" | "aucune" | "a_confirmer";
type Ex = { s?: string | null; dec?: string | null; resp?: string | null };
const FERMES = ["archive", "valide", "deploye"];

export function natureDecision(x: Ex): NatureDecision {
  const dec = (x.dec || "").toLowerCase().trim(), r = (x.resp || "").toLowerCase();
  if (FERMES.includes(x.s || "") || !dec || dec === "—" || dec === "-") return "aucune";
  if (/go migration|accord migration|autorisation 0|accord 0\d|autorisation des migrations|accord migrations/.test(dec)) return "go_vague";
  if (/go de mise en production|accord de déploiement|liste des fonctions|accord déploiement/.test(dec)) return "go_lot";
  if (/validation de la fondatrice|validation pédagogique|validation des visuels|validation en prévisualisation|validation des maquettes/.test(dec)) return "validation";
  if (/budget|dépense|crédit|forfait|payante|prix|tarif|coût/.test(dec)) return "financiere";
  if (/fournir|envoyer|renvoyer|transmission|déposer|captures|lien officiel|invitation/.test(dec)) return "a_fournir";
  if (r.includes("fondatrice") || /choix|choisir|décision|définition|masquer|confirmer|règle/.test(dec)) return "decision";
  return "a_confirmer";
}

/** Décompte affiché : chaque catégorie séparément ; les GO regroupés comptent pour une réponse chacun. */
export function decompteDecisions(items: Ex[]) {
  const c: Record<NatureDecision, number> = { decision: 0, financiere: 0, a_fournir: 0, validation: 0, go_vague: 0, go_lot: 0, aucune: 0, a_confirmer: 0 };
  for (const x of items) c[natureDecision(x)]++;
  return { ...c, personnelles: c.decision + c.financiere };
}
