// Synchronisation des idées et de la veille avec les tables privées food_idees / food_veille (migration 0183,
// fondatrice seule). Règles :
//  • la copie locale de l'appareil n'est JAMAIS effacée : elle sert de cache daté et de secours hors ligne ;
//  • ce qui n'existe que sur l'appareil est envoyé au serveur sans jamais écraser une ligne serveur (on_conflict=ref, ignore) ;
//  • en cas de conflit, la ligne serveur est gardée ; seul un état plus avancé (fiche créée, écartée) venant de
//    l'appareil est reporté ;
//  • une panne n'est jamais « 0 » : on affiche les dernières données connues, datées ;
//  • aucun prix converti (« frs » conservé tel quel), jamais de publication (publication_autorisee reste false).
import type { Idee, Veille, Famille, Eligibilite } from "./ideesVeille";
import type { Pole } from "./lotsRecettes";
import { lireMemoire, ecrireMemoire, type Memoire, type EtatIdee } from "./inspirationLocale";

const MARQUE_ORIGINE = "§origine:";
const tab = (x: any): string[] => (Array.isArray(x) ? x.map(String) : []);

// ── Conversion appareil ⇄ base (pures, testées) ──────────────────
export function versLigneIdee(i: Idee, etat: EtatIdee = "a_developper") {
  const motifs = [...(i.motifs || []).filter(m => !m.startsWith(MARQUE_ORIGINE))];
  if (i.origine) motifs.push(MARQUE_ORIGINE + JSON.stringify(i.origine)); // origine (variante / adaptation) conservée intégralement
  return {
    ref: i.ref, lot: i.lot || "—", titre: i.titre.slice(0, 200), famille: i.famille, categorie: i.categorie || null,
    poles: i.poles || [], composants_cites: i.composantsCites || [], sources: i.sources || [], note: i.note || null,
    eligibilite: i.eligibilite, motifs, etat,
  };
}
export function depuisLigneIdee(r: any): { idee: Idee; etat: EtatIdee } {
  const motifs = tab(r.motifs); let origine: Idee["origine"];
  const m = motifs.find(x => x.startsWith(MARQUE_ORIGINE));
  if (m) { try { origine = JSON.parse(m.slice(MARQUE_ORIGINE.length)); } catch { origine = undefined; } }
  return {
    idee: {
      ref: String(r.ref), lot: String(r.lot || ""), titre: String(r.titre || ""), famille: (r.famille || "autre") as Famille,
      categorie: r.categorie || "", poles: tab(r.poles) as Pole[], composantsCites: tab(r.composants_cites), note: r.note || "",
      sources: tab(r.sources), eligibilite: (r.eligibilite || "a_etudier") as Eligibilite, motifs: motifs.filter(x => !x.startsWith(MARQUE_ORIGINE)),
      ...(origine ? { origine } : {}),
    },
    etat: (r.etat || "a_developper") as EtatIdee,
  };
}
const dateIso = (d: string | null) => (d && /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : null);
export function versLigneVeille(v: Veille) {
  return {
    ref: v.ref, lot: v.lot || "—", titre: v.titre.slice(0, 200), famille: v.famille, categorie: v.categorie || null, poles: v.poles || [],
    prix_eur: v.prixEur, prix_source: v.prixSource, unite_source: v.uniteSource, devise_iso: v.deviseIso, // aucune conversion
    conditionnement: v.conditionnement, date_tarif: dateIso(v.date), historique: !!v.historique, forfait: !!v.forfait,
    source: v.source || null, eligibilite: v.eligibilite, motifs: v.motifs || [], publication_autorisee: false,
  };
}
export function depuisLigneVeille(r: any): Veille {
  const n = (x: any) => (x == null ? null : Number(x));
  return {
    ref: String(r.ref), lot: String(r.lot || ""), titre: String(r.titre || ""), famille: (r.famille || "autre") as Famille, categorie: r.categorie || "",
    poles: tab(r.poles) as Pole[], prixEur: n(r.prix_eur), prixSource: n(r.prix_source), uniteSource: r.unite_source ?? null, deviseIso: r.devise_iso ?? null,
    conditionnement: r.conditionnement ?? null, date: r.date_tarif ?? null, historique: !!r.historique, source: r.source || "",
    eligibilite: (r.eligibilite || "a_etudier") as Eligibilite, motifs: tab(r.motifs), forfait: !!r.forfait,
  };
}

const RANG: Record<EtatIdee, number> = { a_developper: 0, ecartee: 1, fiche_creee: 2 };
export type PlanSynchro = {
  memoire: Memoire;                            // vue fusionnée (serveur + appareil), sans perte
  envoyerIdees: Idee[]; envoyerVeille: Veille[]; // présentes seulement sur l'appareil
  etatsAReporter: { ref: string; etat: EtatIdee }[];
};
export function planSynchro(local: Memoire, serveur: { idees: { idee: Idee; etat: EtatIdee }[]; veille: Veille[] }): PlanSynchro {
  const sI = new Map(serveur.idees.map(x => [x.idee.ref, x])), sV = new Set(serveur.veille.map(v => v.ref));
  const envoyerIdees = local.idees.filter(i => !sI.has(i.ref)), envoyerVeille = local.veille.filter(v => !sV.has(v.ref));
  const etats: Record<string, EtatIdee> = {}; const etatsAReporter: { ref: string; etat: EtatIdee }[] = [];
  for (const { idee, etat } of serveur.idees) {
    const l = local.etats[idee.ref];
    if (l && RANG[l] > RANG[etat]) { etats[idee.ref] = l; etatsAReporter.push({ ref: idee.ref, etat: l }); } else etats[idee.ref] = etat;
  }
  for (const i of envoyerIdees) etats[i.ref] = local.etats[i.ref] || "a_developper";
  const memoire: Memoire = {
    idees: [...serveur.idees.map(x => x.idee), ...envoyerIdees],
    veille: [...serveur.veille, ...envoyerVeille],
    etats,
  };
  return { memoire, envoyerIdees, envoyerVeille, etatsAReporter };
}

// ── Réseau ─────────────────────────────────────────────────────
const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const SB_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
async function jeton(): Promise<string> {
  if (typeof window !== "undefined" && (window as any).getTokenAsync) { try { return await (window as any).getTokenAsync(); } catch { /* repli */ } }
  return SB_KEY;
}
type Reponse = { ok: boolean; statut: number; donnees: any };
async function appel(chemin: string, init: RequestInit = {}): Promise<Reponse> {
  if (!SB_URL) return { ok: false, statut: 0, donnees: null };
  try {
    const t = await jeton();
    const r = await fetch(`${SB_URL}/rest/v1/${chemin}`, { ...init, headers: { apikey: SB_KEY, Authorization: `Bearer ${t}`, "Content-Type": "application/json", ...(init.headers || {}) } });
    const txt = await r.text().catch(() => "");
    let d: any = null; try { d = txt ? JSON.parse(txt) : null; } catch { d = txt; }
    return { ok: r.ok, statut: r.status, donnees: d };
  } catch { return { ok: false, statut: 0, donnees: null }; }
}
const PAQUET = 100;
async function inserer(table: string, lignes: any[]): Promise<{ ok: number; ko: number }> {
  let ok = 0, ko = 0;
  for (let k = 0; k < lignes.length; k += PAQUET) {
    const lot = lignes.slice(k, k + PAQUET);
    const r = await appel(`${table}?on_conflict=ref`, { method: "POST", headers: { Prefer: "resolution=ignore-duplicates,return=minimal" }, body: JSON.stringify(lot) });
    if (r.ok) ok += lot.length; else ko += lot.length;
  }
  return { ok, ko };
}

export type EtatSynchro =
  | { mode: "serveur"; date: string; envoyees: number; echecs: number }
  | { mode: "local"; raison: string; derniere: string | null };
const CLE_DATE = "bellaia.food.inspiration.synchro";
export function derniereSynchro(): string | null { try { return localStorage.getItem(CLE_DATE); } catch { return null; } }

// Synchronise et renvoie la vue fusionnée. En cas d'échec : la copie locale inchangée, et la raison.
export async function synchroniser(): Promise<{ memoire: Memoire; etat: EtatSynchro }> {
  const local = lireMemoire();
  const [ri, rv] = await Promise.all([appel("food_idees?select=*&order=ref.asc&limit=5000"), appel("food_veille?select=*&order=ref.asc&limit=5000")]);
  if (!ri.ok || !rv.ok || !Array.isArray(ri.donnees) || !Array.isArray(rv.donnees)) {
    const st = !ri.ok ? ri.statut : rv.statut;
    const raison = st === 0 ? "serveur injoignable" : st === 404 ? "stockage serveur non disponible" : st === 401 || st === 403 ? "accès refusé (fondatrice seule)" : `erreur ${st}`;
    return { memoire: local, etat: { mode: "local", raison, derniere: derniereSynchro() } };
  }
  const p = planSynchro(local, { idees: ri.donnees.map(depuisLigneIdee), veille: rv.donnees.map(depuisLigneVeille) });
  const a = await inserer("food_idees", p.envoyerIdees.map(i => versLigneIdee(i, p.memoire.etats[i.ref])));
  const b = await inserer("food_veille", p.envoyerVeille.map(versLigneVeille));
  let ko = a.ko + b.ko;
  for (const e of p.etatsAReporter) { const r = await appel(`food_idees?ref=eq.${encodeURIComponent(e.ref)}`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ etat: e.etat }) }); if (!r.ok) ko++; }
  ecrireMemoire(p.memoire); // cache local mis à jour (jamais vidé)
  const date = new Date().toISOString();
  if (!ko) { try { localStorage.setItem(CLE_DATE, date); } catch { /* sans effet */ } }
  return { memoire: p.memoire, etat: { mode: "serveur", date, envoyees: a.ok + b.ok, echecs: ko } };
}

// Changement d'état d'une idée : copie locale d'abord (jamais perdue), puis serveur si disponible.
export async function changerEtat(m: Memoire, ref: string, etat: EtatIdee, recetteId?: string): Promise<{ memoire: Memoire; serveur: boolean }> {
  const memoire = { ...m, etats: { ...m.etats, [ref]: etat } }; ecrireMemoire(memoire);
  const r = await appel(`food_idees?ref=eq.${encodeURIComponent(ref)}`, { method: "PATCH", headers: { Prefer: "return=representation" }, body: JSON.stringify({ etat, ...(recetteId ? { recette_id: recetteId } : {}) }) });
  return { memoire, serveur: r.ok && Array.isArray(r.donnees) && r.donnees.length > 0 };
}
