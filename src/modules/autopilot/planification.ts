// ═══════════════════════════════════════════════════════════
// Bellaïa Autopilot — planification du brief côté serveur (12/12/2026). Règles pures, testées (tests/unit/t_brief_serveur.js).
// • Heure du matin réglable (5 h – 11 h, défaut 8 h, heure de Guyane) ; récapitulatif du soir facultatif (17 h – 22 h).
// • « Rattrapage » : si la tâche planifiée passe après l'heure choisie, le brief est préparé au passage suivant,
//   une seule fois par jour et par type (l'unicité en base empêche toute notification en double).
// • Fermetures par activité : signalées dans le brief ; si TOUTES les activités sont fermées, aucune notification.
// • Rubriques ajoutées : sauvegardes (rapport Guardian, jamais deviné) et objectif financier (seulement s'il est saisi).
// ═══════════════════════════════════════════════════════════
import { jourCayenne, type Brief, type Element } from "./brief";

export type TypeBrief = "matin" | "soir";
export type Reglages = { heure_matin: number; soir_actif: boolean; heure_soir: number; notification: boolean; jours_fermes: Record<string, number[]>; objectif_ca_mensuel: number | null };
export const REGLAGES_DEFAUT: Reglages = { heure_matin: 8, soir_actif: false, heure_soir: 19, notification: true, jours_fermes: {}, objectif_ca_mensuel: null };
export const ACTIVITES: { code: string; libelle: string }[] = [
  { code: "BSH", libelle: "Bella'Secret Home" }, { code: "ODYSSEE", libelle: "Bella'Odyssée" }, { code: "FOOD", libelle: "Bella'Food" }, { code: "STUDIO", libelle: "Bella'Studio Éditions" },
];
const JOURS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
const DECALAGE = -3 * 3600 * 1000;

export function heureCayenne(d: Date): number { return new Date(d.getTime() + DECALAGE).getUTCHours(); }
export function jourSemaineCayenne(d: Date): number { return new Date(d.getTime() + DECALAGE).getUTCDay(); }

/** Réglages lus en base, normalisés ; toute valeur absente ou hors bornes retombe sur la valeur par défaut. */
export function normaliserReglages(r: any): Reglages {
  const h = (v: any, min: number, max: number, def: number) => (Number.isInteger(Number(v)) && Number(v) >= min && Number(v) <= max ? Number(v) : def);
  const jf: Record<string, number[]> = {};
  if (r?.jours_fermes && typeof r.jours_fermes === "object") for (const [k, v] of Object.entries(r.jours_fermes)) if (ACTIVITES.some(a => a.code === k) && Array.isArray(v)) jf[k] = Array.from(new Set((v as any[]).map(Number).filter(x => Number.isInteger(x) && x >= 0 && x <= 6))).sort();
  const obj = Number(r?.objectif_ca_mensuel);
  return { heure_matin: h(r?.heure_matin, 5, 11, 8), soir_actif: r?.soir_actif === true, heure_soir: h(r?.heure_soir, 17, 22, 19), notification: r?.notification !== false, jours_fermes: jf, objectif_ca_mensuel: Number.isFinite(obj) && obj > 0 ? obj : null };
}

/** Quel brief préparer maintenant ? `faits` : types déjà préparés aujourd'hui (lus en base). */
export function creneauAExecuter(r: Reglages, maintenant: Date, faits: TypeBrief[]): TypeBrief | null {
  const h = heureCayenne(maintenant);
  if (r.soir_actif && h >= r.heure_soir && !faits.includes("soir")) return "soir";
  if (h >= r.heure_matin && h < 17 && !faits.includes("matin")) return "matin";
  return null;
}

export function fermeesAujourdhui(r: Reglages, maintenant: Date): string[] {
  const j = jourSemaineCayenne(maintenant);
  return ACTIVITES.filter(a => (r.jours_fermes[a.code] || []).includes(j)).map(a => a.code);
}

export type Sauvegarde = { statut: string; resume: string; date: string | null } | null | "illisible";

/** Ajoute les rubriques serveur au brief calculé par composerBrief. */
export function completerBrief(b: Brief, o: { type: TypeBrief; reglages: Reglages; maintenant: Date; sauvegarde: Sauvegarde; caMois: number | null | "illisible" }): Brief {
  const fermees = fermeesAujourdhui(o.reglages, o.maintenant);
  const elementsSauv: Element[] = o.sauvegarde === "illisible" ? [{ texte: "Rapport des sauvegardes illisible ce matin : ce n'est pas « tout va bien ».", page: "guardian", gravite: "attention" }]
    : o.sauvegarde === null ? [{ texte: "Aucun rapport de sauvegarde disponible pour l'instant.", page: "guardian", gravite: "attention" }]
    : [{ texte: `${o.sauvegarde.resume}${o.sauvegarde.date ? ` (rapport du ${o.sauvegarde.date})` : ""}`, page: "guardian", gravite: o.sauvegarde.statut === "conforme" ? "info" : "urgent" }];
  const elementsObj: Element[] = [];
  if (o.reglages.objectif_ca_mensuel) {
    if (o.caMois === "illisible") elementsObj.push({ texte: "Chiffre d'affaires du mois illisible : progression inconnue.", page: "finances", gravite: "attention" });
    else if (o.caMois !== null) {
      const pct = Math.round((o.caMois / o.reglages.objectif_ca_mensuel) * 100);
      elementsObj.push({ texte: `Objectif du mois : ${o.caMois.toFixed(2).replace(".", ",")} € encaissés sur ${o.reglages.objectif_ca_mensuel.toFixed(2).replace(".", ",")} € (${pct} %)`, page: "finances", gravite: pct >= 100 ? "info" : "attention" });
    }
  }
  const sections = [...b.sections,
    { cle: "sauvegardes" as const, titre: "Sauvegardes et sécurité", icone: "🛡️", etat: "ok" as const, elements: elementsSauv },
    ...(o.reglages.objectif_ca_mensuel ? [{ cle: "objectifs" as const, titre: "Objectif financier du mois", icone: "🎯", etat: "ok" as const, elements: elementsObj }] : []),
  ];
  const libFermees = fermees.map(c => ACTIVITES.find(a => a.code === c)!.libelle);
  const prefixe = (o.type === "soir" ? "Récapitulatif du soir. " : "") + (libFermees.length ? `Fermé aujourd'hui (${JOURS[jourSemaineCayenne(o.maintenant)]}) : ${libFermees.join(", ")}. ` : "");
  return { ...b, sections, resume: prefixe + b.resume };
}

/** Le brief contient-il une alerte urgente de sécurité (sauvegardes, Guardian) ? */
export function alerteSecuriteUrgente(b: Brief): boolean {
  return b.sections.some(s => (s.cle === "sauvegardes" || s.cle === "anomalies") && s.elements.some(e => e.gravite === "urgent"));
}

/** Faut-il notifier ? Jamais si les notifications sont coupées. Un jour où toutes les activités sont fermées,
 *  seule une alerte urgente de sécurité déclenche la notification (elle n'est jamais masquée). */
export function doitNotifier(r: Reglages, maintenant: Date, b?: Brief): boolean {
  if (!r.notification) return false;
  if (fermeesAujourdhui(r, maintenant).length < ACTIVITES.length) return true;
  return !!b && alerteSecuriteUrgente(b);
}

export function titreNotification(b: Brief, type: TypeBrief): { titre: string; message: string } {
  const urgents = b.sections.reduce((n, s) => n + s.elements.filter(e => e.gravite === "urgent").length, 0);
  return { titre: type === "soir" ? "Bellaïa · récapitulatif du soir" : `Bellaïa · brief du ${b.libelleDate}`, message: (urgents ? `${urgents} point(s) urgent(s). ` : "") + b.resume.slice(0, 160) };
}

export { jourCayenne };
