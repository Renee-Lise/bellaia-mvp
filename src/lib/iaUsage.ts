// ═══════════════════════════════════════════════════════════
// Consommation IA : quotas journaliers, budget mensuel, alerte,
// journal de chaque appel (jetons + coût estimé). Client SERVEUR
// uniquement (clé service) : la table ia_consommation n'est lisible
// que par la fondatrice et inscriptible par le serveur.
// Les prix par million de jetons sont des ESTIMATIONS configurables
// (table ia_limites) — à ajuster d'après la facturation réelle.
// ═══════════════════════════════════════════════════════════
export type Limites = { appels_jour: number; budget_mensuel_eur: number; alerte_pct: number; prix_entree_mtok: number; prix_sortie_mtok: number; suspendu: boolean };
const DEFAUT: Limites = { appels_jour: 200, budget_mensuel_eur: 20, alerte_pct: 80, prix_entree_mtok: 3, prix_sortie_mtok: 15, suspendu: false };

export async function limitesIA(admin: any, espace = "GENERAL"): Promise<Limites> {
  try {
    const { data } = await admin.from("ia_limites").select("*").eq("espace", espace).maybeSingle();
    return { ...DEFAUT, ...(data || {}) };
  } catch { return DEFAUT; }
}

/** Refuse l'appel si quota du jour, budget du mois ou suspension atteints. */
export async function verifierQuota(admin: any, userId: string | null, espace = "GENERAL"): Promise<{ ok: boolean; raison?: string; alerte?: string; limites: Limites; depenseMois: number }> {
  const lim = await limitesIA(admin, espace);
  if (lim.suspendu) return { ok: false, raison: "Traitement IA suspendu par la fondatrice (Bibliothèque → Coûts IA).", limites: lim, depenseMois: 0 };
  const debutJour = new Date(); debutJour.setUTCHours(0, 0, 0, 0);
  const debutMois = new Date(Date.UTC(debutJour.getUTCFullYear(), debutJour.getUTCMonth(), 1));
  try {
    const [{ count }, { data: mois }] = await Promise.all([
      admin.from("ia_consommation").select("id", { count: "exact", head: true }).eq("user_id", userId).gte("created_at", debutJour.toISOString()),
      admin.from("ia_consommation").select("cout_estime_eur").gte("created_at", debutMois.toISOString()).limit(20000),
    ]);
    const depenseMois = (mois || []).reduce((s: number, r: any) => s + Number(r.cout_estime_eur || 0), 0);
    if ((count || 0) >= lim.appels_jour) return { ok: false, raison: `Limite de ${lim.appels_jour} analyses IA par jour atteinte.`, limites: lim, depenseMois };
    if (depenseMois >= lim.budget_mensuel_eur) return { ok: false, raison: `Budget IA du mois atteint (${depenseMois.toFixed(2)} € / ${lim.budget_mensuel_eur} €).`, limites: lim, depenseMois };
    const alerte = depenseMois >= lim.budget_mensuel_eur * lim.alerte_pct / 100 ? `Attention : ${Math.round(depenseMois / lim.budget_mensuel_eur * 100)} % du budget IA du mois consommé.` : undefined;
    return { ok: true, alerte, limites: lim, depenseMois };
  } catch {
    // Table absente ou erreur : on n'empêche pas l'usage, mais rien n'est journalisé.
    return { ok: true, limites: lim, depenseMois: 0 };
  }
}

export const coutEstime = (lim: Limites, entree: number, sortie: number) =>
  Math.round(((entree * lim.prix_entree_mtok + sortie * lim.prix_sortie_mtok) / 1_000_000) * 10000) / 10000;

export async function journaliserIA(admin: any, e: { userId: string | null; route: string; modele?: string; entree?: number; sortie?: number; cout?: number; cible?: string; ok?: boolean }) {
  try {
    await admin.from("ia_consommation").insert({ user_id: e.userId, route: e.route, modele: e.modele || null, jetons_entree: e.entree || 0, jetons_sortie: e.sortie || 0, cout_estime_eur: e.cout ?? null, cible: e.cible || null, ok: e.ok !== false });
  } catch { /* journal best-effort */ }
}

// ── Réservation ATOMIQUE (fonction SQL ia_reserver, verrou consultatif) :
// plusieurs analyses lancées en même temps ne peuvent pas dépasser le
// quota du jour ni le budget du mois. Le coût maximal est réservé AVANT
// l'appel IA, puis remplacé par le coût calculé sur les jetons réels.
/** Majorant prudent des jetons d'entrée : au plus un jeton par caractère (+ marge de consignes). Jamais une estimation moyenne. */
export const majorantJetons = (caracteres: number, marge = 1000): number => Math.ceil(Math.max(0, caracteres)) + marge;

export async function reserverIA(admin: any, espace: string, userId: string | null, route: string, coutMaxEur: number): Promise<{ ok: true; id: string } | { ok: false; raison: string }> {
  const { data, error } = await admin.rpc("ia_reserver", { p_espace: espace, p_user: userId, p_route: route, p_cout_max: coutMaxEur });
  if (!error && data) return { ok: true, id: data };
  const m = String(error?.message || "");
  if (m.includes("IA_SUSPENDUE")) return { ok: false, raison: "Traitement IA suspendu par la fondatrice (Coûts IA)." };
  if (m.includes("IA_QUOTA_JOUR")) return { ok: false, raison: "Limite quotidienne d'analyses IA atteinte." };
  if (m.includes("IA_BUDGET")) return { ok: false, raison: "Budget IA du mois atteint : rien n'est dépensé au-delà." };
  if (m.includes("IA_LIMITES_ABSENTES")) return { ok: false, raison: "Plafond IA introuvable : rien n'est dépensé par prudence." };
  return { ok: false, raison: "Contrôle du budget IA indisponible : analyse non lancée par prudence." };
}
export async function solderIA(admin: any, id: string, e: { entree: number; sortie: number; cout: number; modele: string; cible?: string; ok: boolean }) {
  try { await admin.rpc("ia_solder", { p_id: id, p_entree: e.entree, p_sortie: e.sortie, p_cout: e.cout, p_modele: e.modele, p_cible: e.cible || null, p_ok: e.ok }); } catch { /* best-effort */ }
}
