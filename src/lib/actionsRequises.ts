// ═══════════════════════════════════════════════════════════
// Actions requises — règle de comptage unique (accueil, badge du menu, écran « Actions requises »).
// Corrige le « 50 » permanent : l'accueil lisait au plus 50 lignes (limit=50) et affichait ce plafond ;
// le badge comptait une autre sélection (priorité ≤ 2) et incluait la ligne technique du registre.
// Règles explicites :
//  • « à traiter » = statut a_faire (attend une décision de la fondatrice) ;
//  • « en cours »  = statut en_cours (décision prise, travail en cours) — affiché à part ;
//  • fermées       = fait, annule(e), abandonne, sans_objet — jamais comptées ;
//  • lignes techniques (ex. le registre des exigences, cle = suivi_exigences) — jamais comptées.
// ═══════════════════════════════════════════════════════════
export const CLES_TECHNIQUES = ["suivi_exigences"];
export const STATUTS_FERMES = ["fait", "annule", "annulee", "abandonne", "sans_objet"];
export const REQUETE_ACTIONS = "select=id,cle,titre,univers,priorite,date_limite,statut,decision,bloque&order=priorite.asc,date_limite.asc.nullslast";

type ActionMin = { statut?: string | null; cle?: string | null; priorite?: number | null; date_limite?: string | null };

export const estTechnique = (a: ActionMin) => CLES_TECHNIQUES.includes(a.cle || "");
export const estOuverte = (a: ActionMin) => !estTechnique(a) && !STATUTS_FERMES.includes(a.statut || "");
export const aTraiter = (a: ActionMin) => estOuverte(a) && a.statut === "a_faire";

export function compterActions(actions: ActionMin[], aujourdhui = new Date()) {
  const ouvertes = actions.filter(estOuverte);
  const jour = aujourdhui.toISOString().slice(0, 10);
  return {
    aTraiter: ouvertes.filter(a => a.statut === "a_faire").length,
    enCours: ouvertes.filter(a => a.statut === "en_cours").length,
    urgentes: ouvertes.filter(a => a.statut === "a_faire" && a.priorite === 1).length,
    echues: ouvertes.filter(a => !!a.date_limite && (a.date_limite as string) < jour).length,
    ouvertes: ouvertes.length,
  };
}

// ── Centre de missions : vues dérivées des données RÉELLES (aucune colonne d'assignation en base avant 0150) ──
// Tant que la table ne porte ni assignation ni origine, toutes les actions ouvertes concernent la fondatrice ;
// la catégorie est déduite de la clé et du titre (règle documentée, testée : tests/unit/t_actions_requises.js).
export type CategorieAction = "validation" | "decision" | "document_attendu" | "travail_en_cours" | "technique";
type ActionCat = ActionMin & { titre?: string | null; bloque?: string | null };
export function categorie(a: ActionCat): CategorieAction {
  const t = (a.titre || "").toLowerCase(), c = (a.cle || "").toLowerCase();
  if (estTechnique(a)) return "technique";
  if (a.statut === "en_cours") return "travail_en_cours";
  if (/^(apercu_|go_|migration)|_validation|^valider/.test(c) || /^valider|^go |^décider de l'application|aperçu/.test(t)) return "validation";
  if (/(documents attendus|photos|manuscrits|couvertures, audios|coûts réels|recettes à compléter|dimensions|justificatif|fiches de la collection|parfums, allergènes)/.test(t)) return "document_attendu";
  return "decision";
}
export function vuesMissions(actions: ActionCat[], aujourdhui = new Date()) {
  const jour = aujourdhui.toISOString().slice(0, 10);
  const ouvertes = actions.filter(estOuverte);
  const par = (k: CategorieAction) => ouvertes.filter(a => a.statut === "a_faire" && categorie(a) === k);
  return {
    mesActions: ouvertes.filter(a => a.statut === "a_faire" && categorie(a) === "decision"),
    mesValidations: par("validation"),
    documentsAttendus: par("document_attendu"),
    travauxEnCours: ouvertes.filter(a => a.statut === "en_cours"),
    bloquees: ouvertes.filter(a => !!(a.bloque && a.bloque.trim())),
    echues: ouvertes.filter(a => !!a.date_limite && (a.date_limite as string) < jour),
    terminees: actions.filter(a => !estTechnique(a) && STATUTS_FERMES.includes(a.statut || "")),
  };
}

// ── Badge : une erreur réseau n'est JAMAIS « 0 action ». On garde la dernière valeur connue, datée. ──
export type EtatBadge = { valeur: number | null; synchro: "a_jour" | "hors_ligne" | "inconnu"; le: string | null };
export const CLE_CACHE_BADGE = "bellaia_badge_actions";
export function badgeApresLecture(precedent: EtatBadge, lecture: { ok: true; actions: ActionMin[] } | { ok: false }, maintenant = new Date()): EtatBadge {
  if (lecture.ok) return { valeur: compterActions(lecture.actions, maintenant).aTraiter, synchro: "a_jour", le: maintenant.toISOString() };
  return { valeur: precedent.valeur, synchro: precedent.valeur == null ? "inconnu" : "hors_ligne", le: precedent.le };
}
export function lireBadgeCache(stockage: { getItem(k: string): string | null } | null): EtatBadge {
  try { const v = JSON.parse(stockage?.getItem(CLE_CACHE_BADGE) || "null"); if (v && (typeof v.valeur === "number" || v.valeur === null)) return { valeur: v.valeur, synchro: "inconnu", le: v.le ?? null }; } catch { /* cache illisible */ }
  return { valeur: null, synchro: "inconnu", le: null };
}
