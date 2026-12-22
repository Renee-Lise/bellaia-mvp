// Bellaïa Life — règles pures (22/12/2026). Vie personnelle et familiale de la fondatrice : famille et enfants,
// budget PERSONNEL (jamais mélangé aux comptes professionnels), courses, routines, démarches.
// Aucune donnée inventée : tout vient de la saisie. Le samedi (sabbat) n'est jamais ajouté d'office à une routine.

export type EspaceLife = "famille" | "budget" | "courses" | "routines" | "demarches";
export type StatutLife = "actif" | "fait" | "archive";
export type ElementLife = {
  id: string; espace: EspaceLife; titre: string; donnees: Record<string, any>;
  echeance: string | null; statut: StatutLife; cree_le?: string; modifie_le?: string;
};

export const ESPACES_LIFE: { id: EspaceLife; libelle: string; aide: string }[] = [
  { id: "famille", libelle: "Famille", aide: "Membres, école, rendez-vous (santé, école, activités)" },
  { id: "budget", libelle: "Budget perso", aide: "Revenus, dépenses et plafonds du foyer, séparés des comptes professionnels" },
  { id: "courses", libelle: "Courses", aide: "Liste par rayon, cochée en magasin" },
  { id: "routines", libelle: "Routines", aide: "Gestes réguliers par jour et moment ; le samedi reste libre sauf choix explicite" },
  { id: "demarches", libelle: "Démarches", aide: "Échéances, organisme, pièces à fournir" },
];

export const SABBAT = 6;
export const JOURS_COURTS = ["dim", "lun", "mar", "mer", "jeu", "ven", "sam"] as const;
export const JOURS_ROUTINE_DEFAUT = [1, 2, 3, 4, 5];
export const MOMENTS = ["matin", "midi", "après-midi", "soir"] as const;
export const RAYONS = ["Fruits et légumes", "Viandes et poissons", "Crèmerie", "Épicerie", "Boulangerie", "Surgelés", "Boissons", "Hygiène", "Maison", "Enfants", "Autre"] as const;

/** Date locale Guyane (UTC−3) au format AAAA-MM-JJ. */
export function jourGuyane(d: Date = new Date()): string {
  return new Date(d.getTime() - 3 * 3600_000).toISOString().slice(0, 10);
}
const estDate = (s: unknown) => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s + "T12:00:00Z"));
const ecartJours = (a: string, b: string) => Math.round((Date.parse(b + "T12:00:00Z") - Date.parse(a + "T12:00:00Z")) / 86_400_000);
const montant = (v: unknown) => { const n = Number(v); return Number.isFinite(n) ? Math.round(n * 100) / 100 : NaN; };
const jourSemaine = (jour: string) => new Date(jour + "T12:00:00Z").getUTCDay();

/** Contrôle d'un élément avant enregistrement : liste des erreurs, vide si valable. */
export function valider(e: Pick<ElementLife, "espace" | "titre" | "donnees" | "echeance">): string[] {
  const err: string[] = [];
  const t = String(e.titre || "").trim();
  if (!t) err.push("Titre manquant.");
  if (t.length > 200) err.push("Titre trop long (200 caractères au plus).");
  if (e.echeance != null && e.echeance !== "" && !estDate(e.echeance)) err.push("Date invalide.");
  const d = e.donnees || {};
  if (e.espace === "budget") {
    if (!["revenu", "depense", "plafond"].includes(d.sens)) err.push("Choisissez revenu, dépense ou plafond.");
    const m = montant(d.montant);
    if (!(m >= 0)) err.push("Montant invalide (positif ou nul).");
    if (d.sens !== "plafond" && !/^\d{4}-\d{2}$/.test(String(d.mois || "")) && !d.recurrent) err.push("Mois manquant (AAAA-MM) ou cochez « chaque mois ».");
  }
  if (e.espace === "routines") {
    const j = Array.isArray(d.jours) ? d.jours : [];
    if (!j.length || j.some((x: unknown) => !Number.isInteger(x) || (x as number) < 0 || (x as number) > 6)) err.push("Choisissez au moins un jour.");
  }
  if (e.espace === "famille" && d.rdv != null && (!Array.isArray(d.rdv) || d.rdv.some((r: any) => !estDate(r?.date) || !String(r?.libelle || "").trim()))) err.push("Rendez-vous incomplet (date et libellé).");
  return err;
}

/** Jours d'une nouvelle routine : le samedi n'est retenu que s'il a été coché explicitement. */
export function joursRoutine(coches: number[] | undefined, samediExplicite = false): number[] {
  const base = (coches && coches.length ? coches : JOURS_ROUTINE_DEFAUT).filter(j => Number.isInteger(j) && j >= 0 && j <= 6);
  return [...new Set(base.filter(j => j !== SABBAT || samediExplicite))].sort();
}

// ── Budget personnel ──
export type BilanBudget = {
  mois: string; revenus: number; depenses: number; reste: number;
  parCategorie: { categorie: string; depense: number; plafond: number | null; depassement: number }[];
  alertes: string[];
};
export function bilanBudget(elements: ElementLife[], mois: string): BilanBudget {
  const lignes = elements.filter(e => e.espace === "budget" && e.statut !== "archive");
  const duMois = (e: ElementLife) => e.donnees?.recurrent || e.donnees?.mois === mois;
  let revenus = 0, depenses = 0; const dep = new Map<string, number>(); const plaf = new Map<string, number>();
  for (const e of lignes) {
    const m = montant(e.donnees?.montant); if (!(m >= 0)) continue;
    const cat = String(e.donnees?.categorie || "Divers").trim() || "Divers";
    if (e.donnees?.sens === "plafond") { plaf.set(cat, m); continue; }
    if (!duMois(e)) continue;
    if (e.donnees?.sens === "revenu") revenus += m;
    else if (e.donnees?.sens === "depense") { depenses += m; dep.set(cat, (dep.get(cat) || 0) + m); }
  }
  const cats = [...new Set([...dep.keys(), ...plaf.keys()])].sort((a, b) => a.localeCompare(b, "fr"));
  const parCategorie = cats.map(c => { const d = Math.round((dep.get(c) || 0) * 100) / 100, p = plaf.has(c) ? plaf.get(c)! : null; return { categorie: c, depense: d, plafond: p, depassement: p != null && d > p ? Math.round((d - p) * 100) / 100 : 0 }; });
  const r2 = (n: number) => Math.round(n * 100) / 100;
  const alertes = parCategorie.filter(c => c.depassement > 0).map(c => `${c.categorie} : plafond dépassé de ${euros(c.depassement)}.`);
  if (r2(revenus - depenses) < 0) alertes.unshift(`Dépenses supérieures aux revenus de ${euros(r2(depenses - revenus))} ce mois.`);
  return { mois, revenus: r2(revenus), depenses: r2(depenses), reste: r2(revenus - depenses), parCategorie, alertes };
}
export const euros = (n: number) => n.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " €";

// ── Courses ──
export function groupesCourses(elements: ElementLife[]): { rayon: string; articles: ElementLife[] }[] {
  const actifs = elements.filter(e => e.espace === "courses" && e.statut !== "archive");
  const ordre = (r: string) => { const i = (RAYONS as readonly string[]).indexOf(r); return i < 0 ? RAYONS.length : i; };
  const m = new Map<string, ElementLife[]>();
  for (const e of actifs) { const r = String(e.donnees?.rayon || "Autre"); m.set(r, [...(m.get(r) || []), e]); }
  return [...m.entries()].sort((a, b) => ordre(a[0]) - ordre(b[0]) || a[0].localeCompare(b[0], "fr"))
    .map(([rayon, articles]) => ({ rayon, articles: articles.sort((a, b) => Number(a.statut === "fait") - Number(b.statut === "fait") || a.titre.localeCompare(b.titre, "fr")) }));
}
/** Doublon de liste : même article (casse et accents ignorés) encore à acheter. */
export function doublonCourse(elements: ElementLife[], titre: string): ElementLife | null {
  const n = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  return elements.find(e => e.espace === "courses" && e.statut === "actif" && n(e.titre) === n(titre)) || null;
}

// ── Routines ──
export function routinesDuJour(elements: ElementLife[], jour: string): (ElementLife & { faite: boolean })[] {
  const js = jourSemaine(jour);
  const rang = (m: string) => { const i = (MOMENTS as readonly string[]).indexOf(m); return i < 0 ? 9 : i; };
  return elements.filter(e => e.espace === "routines" && e.statut === "actif" && Array.isArray(e.donnees?.jours) && e.donnees.jours.includes(js))
    .map(e => ({ ...e, faite: e.donnees?.faitLe === jour }))
    .sort((a, b) => rang(a.donnees?.moment) - rang(b.donnees?.moment) || a.titre.localeCompare(b.titre, "fr"));
}

// ── Démarches ──
export type Urgence = "en_retard" | "aujourdhui" | "cette_semaine" | "plus_tard" | "sans_date";
export function urgence(e: ElementLife, jour: string): Urgence {
  if (!e.echeance || !estDate(e.echeance)) return "sans_date";
  const d = ecartJours(jour, e.echeance);
  return d < 0 ? "en_retard" : d === 0 ? "aujourdhui" : d <= 7 ? "cette_semaine" : "plus_tard";
}
export function demarchesTriees(elements: ElementLife[], jour: string) {
  const rang: Record<Urgence, number> = { en_retard: 0, aujourdhui: 1, cette_semaine: 2, plus_tard: 3, sans_date: 4 };
  return elements.filter(e => e.espace === "demarches" && e.statut === "actif")
    .map(e => ({ ...e, urgence: urgence(e, jour) }))
    .sort((a, b) => rang[a.urgence] - rang[b.urgence] || String(a.echeance || "").localeCompare(String(b.echeance || "")));
}

// ── Famille : rendez-vous à venir ──
export function prochainsRendezVous(elements: ElementLife[], jour: string, horizon = 14) {
  const out: { membre: string; date: string; libelle: string; dans: number }[] = [];
  for (const e of elements) {
    if (e.espace !== "famille" || e.statut === "archive" || !Array.isArray(e.donnees?.rdv)) continue;
    for (const r of e.donnees.rdv) { if (!estDate(r?.date)) continue; const d = ecartJours(jour, r.date); if (d >= 0 && d <= horizon) out.push({ membre: e.titre, date: r.date, libelle: String(r.libelle || ""), dans: d }); }
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

// ── Synthèse « Ma journée » (lue par la voix officielle) ──
export type SyntheseJour = {
  jour: string; sabbat: boolean; routines: (ElementLife & { faite: boolean })[];
  demarches: ReturnType<typeof demarchesTriees>; rendezVous: ReturnType<typeof prochainsRendezVous>;
  coursesRestantes: number; budget: BilanBudget;
};
export function syntheseJour(elements: ElementLife[], jour: string): SyntheseJour {
  return {
    jour, sabbat: jourSemaine(jour) === SABBAT, routines: routinesDuJour(elements, jour),
    demarches: demarchesTriees(elements, jour).filter(d => d.urgence !== "plus_tard" && d.urgence !== "sans_date"),
    rendezVous: prochainsRendezVous(elements, jour, 7),
    coursesRestantes: elements.filter(e => e.espace === "courses" && e.statut === "actif").length,
    budget: bilanBudget(elements, jour.slice(0, 7)),
  };
}
export function phraseJour(s: SyntheseJour): string {
  const p: string[] = [];
  if (s.sabbat) p.push("C'est le sabbat : rien n'est ajouté à votre journée.");
  const aFaire = s.routines.filter(r => !r.faite);
  p.push(aFaire.length ? `${aFaire.length} routine${aFaire.length > 1 ? "s" : ""} aujourd'hui : ${aFaire.slice(0, 4).map(r => r.titre).join(", ")}.` : "Aucune routine en attente aujourd'hui.");
  const retard = s.demarches.filter(d => d.urgence === "en_retard").length, proches = s.demarches.length - retard;
  if (retard) p.push(`${retard} démarche${retard > 1 ? "s" : ""} en retard.`);
  if (proches) p.push(`${proches} démarche${proches > 1 ? "s" : ""} à faire cette semaine.`);
  if (s.rendezVous.length) { const r = s.rendezVous[0]; p.push(`Prochain rendez-vous : ${r.libelle} pour ${r.membre}, ${r.dans === 0 ? "aujourd'hui" : r.dans === 1 ? "demain" : `dans ${r.dans} jours`}.`); }
  if (s.coursesRestantes) p.push(`${s.coursesRestantes} article${s.coursesRestantes > 1 ? "s" : ""} sur la liste de courses.`);
  if (s.budget.revenus || s.budget.depenses) p.push(`Budget personnel du mois : reste ${euros(s.budget.reste)}.`);
  if (s.budget.alertes.length) p.push(s.budget.alertes[0]);
  return p.join(" ");
}
