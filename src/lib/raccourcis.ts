// ═══════════════════════════════════════════════════════════
// Bellaïa — accès par Raccourcis iOS / Siri (14/12/2026). Règles pures, testées (tests/unit/t_raccourcis.js).
// • Un appareil est associé au compte fondatrice par un JETON D'APPAREIL : aléatoire, montré une seule fois,
//   stocké en base sous forme d'empreinte SHA-256 uniquement, limité à des portées en LECTURE, révocable,
//   durée de validité maîtrisée (90 jours maximum). Jamais de clé de service ni de secret global dans un raccourci.
// • Réponses courtes, lisibles à voix haute. Mode DISCRET (haut-parleur, téléphone verrouillé) : nature et pôle
//   seulement, sans nom, montant, adresse, message ni détail intime.
// • Ce que le web ne permet pas : aucune écoute permanente en arrière-plan ; « Dis Siri, Bellaïa » déclenche
//   le raccourci nommé « Bellaïa » (Siri) ; « Dis Bellaïa » seul exigerait une application native… et reste
//   impossible même en natif (le mot d'éveil d'iOS est réservé à Siri).
// ═══════════════════════════════════════════════════════════
import type { Brief, Section } from "../modules/autopilot/brief";

export const PORTEES = ["brief", "notifications", "actions", "commandes", "devis", "rendez_vous", "missions", "detail"] as const;
export type Portee = typeof PORTEES[number];
export const DUREE_MAX_JOURS = 90;
export const PREFIXE_JETON = "bla_";
/** Limitation du débit par appareil : 30 lectures par tranche de 10 minutes. */
export const DEBIT_MAX = 30, FENETRE_MS = 10 * 60 * 1000;
/** Nouvelle fenêtre de comptage ; `refuse` si la limite est atteinte dans la fenêtre en cours. */
export function compterDebit(a: { fenetre_debut?: string | null; fenetre_nb?: number | null }, maintenant = new Date()): { refuse: boolean; fenetre_debut: string; fenetre_nb: number } {
  const debut = a.fenetre_debut ? new Date(a.fenetre_debut).getTime() : 0;
  if (!debut || maintenant.getTime() - debut >= FENETRE_MS) return { refuse: false, fenetre_debut: maintenant.toISOString(), fenetre_nb: 1 };
  const nb = (a.fenetre_nb || 0) + 1;
  return { refuse: nb > DEBIT_MAX, fenetre_debut: new Date(debut).toISOString(), fenetre_nb: nb };
}
/**
 * Lecture TOUJOURS discrète par raccourci (consigne du 14/12 : authentification nécessaire pour les détails confidentiels).
 * Le jeton vit dans le raccourci de l'iPhone : il prouve la possession de l'appareil, pas l'identité de la personne.
 * Noms, montants, messages et contenus BSH ne se consultent que dans Bellaïa, après connexion.
 * Une ancienne portée « detail » éventuellement enregistrée est sans effet.
 */
export const discretImpose = (_portees: string[], _demandeDiscret: boolean) => true;

export type Appareil = { id: string; libelle: string; portees: string[]; expire_le: string; revoque_le: string | null; cree_le?: string };

/** Le jeton a-t-il la forme attendue (avant toute recherche en base) ? */
export const formeJetonValide = (j: string | null | undefined) => !!j && new RegExp(`^${PREFIXE_JETON}[A-Za-z0-9_-]{40,60}$`).test(j);

/** Durée demandée bornée (1 à 90 jours). */
export function dureeBornee(jours: unknown): number {
  const n = Math.floor(Number(jours)); return Number.isFinite(n) ? Math.min(DUREE_MAX_JOURS, Math.max(1, n)) : 30;
}
/** Portées demandées filtrées (lecture seule ; inconnues ignorées ; « brief » par défaut ; « detail » n'est JAMAIS accordée à un appareil). */
export function porteesValides(p: unknown): Portee[] {
  const l = (Array.isArray(p) ? p : []).map(String).filter((x): x is Portee => x !== "detail" && (PORTEES as readonly string[]).includes(x));
  return l.length ? Array.from(new Set(l)) : ["brief"];
}

/** Contrôle d'un appareil retrouvé en base pour une portée donnée. */
export function controlerAppareil(a: Appareil | null, portee: Portee, maintenant = new Date()): { ok: true } | { ok: false; statut: 401 | 403; raison: string } {
  if (!a) return { ok: false, statut: 401, raison: "Appareil inconnu : associez-le de nouveau depuis Bellaïa." };
  if (a.revoque_le) return { ok: false, statut: 401, raison: "Accès de cet appareil révoqué." };
  if (new Date(a.expire_le).getTime() <= maintenant.getTime()) return { ok: false, statut: 401, raison: "Accès de cet appareil expiré : renouvelez-le depuis Bellaïa." };
  if (!a.portees.includes(portee)) return { ok: false, statut: 403, raison: "Cet appareil n'est pas autorisé pour cette demande." };
  return { ok: true };
}

const DECALAGE = -3 * 3600 * 1000;
/** « il est 8 h 30 » (heure de Guyane). */
export function heureParlee(d: Date): string {
  const c = new Date(d.getTime() + DECALAGE); const h = c.getUTCHours(), m = c.getUTCMinutes();
  return `il est ${h} h${m ? " " + String(m).padStart(2, "0") : ""}`;
}
const salutation = (d: Date) => { const h = new Date(d.getTime() + DECALAGE).getUTCHours(); return h < 18 ? "Bonjour" : "Bonsoir"; };

/** Sections qui portent des détails sensibles : en mode discret, seul leur nombre est annoncé. */
const SENSIBLES = new Set(["nouveautes", "rendez_vous", "commandes", "decisions", "retards", "echeances", "missions", "opportunites"]);
const nombre = (n: number, s: string, p = s + "s") => `${n} ${n > 1 ? p : s}`;

/**
 * Texte du brief à lire à voix haute.
 * resume : salutation, heure, synthèse, puis une phrase par rubrique non vide (au plus 2 éléments chacune) ;
 * complet : tous les éléments ; discret : comptes uniquement pour les rubriques sensibles.
 * Une rubrique illisible est dite « indisponible », jamais « zéro ».
 */
export function texteOral(b: Brief, o: { prenom?: string; maintenant?: Date; mode?: "resume" | "complet"; discret?: boolean; perime?: boolean } = {}): string {
  const now = o.maintenant || new Date(); const mode = o.mode || "resume";
  const l: string[] = [`${salutation(now)}${o.prenom ? " " + o.prenom : ""}, ${heureParlee(now)}.`];
  if (o.perime) l.push(`Attention : le brief du jour n'est pas encore prêt ; voici celui du ${b.libelleDate}.`);
  l.push(b.resume);
  for (const s of b.sections as Section[]) {
    if (s.etat === "indisponible") { l.push(`${s.titre} : données indisponibles pour le moment.`); continue; }
    if (!s.elements.length) continue;
    const urgents = s.elements.filter(e => e.gravite === "urgent").length;
    if (o.discret && SENSIBLES.has(s.cle)) { l.push(`${s.titre} : ${nombre(s.elements.length, "élément")}${urgents ? `, dont ${nombre(urgents, "urgent")}` : ""}.`); continue; }
    const el = mode === "complet" ? s.elements : s.elements.slice(0, 2);
    const reste = s.elements.length - el.length;
    l.push(`${s.titre} : ${el.map(e => e.texte.replace(/\s+/g, " ").trim().replace(/[.;]$/, "")).join(" ; ")}${reste > 0 ? `, et ${nombre(reste, "autre")}` : ""}.`);
  }
  if (mode === "resume") l.push("Voulez-vous que j'approfondisse une rubrique ? Ouvrez Bellaïa ou relancez le raccourci en mode complet.");
  return l.join("\n");
}

/** Annonce d'un événement (notification) : discrète par défaut — nature et pôle, sans détail. */
export function annonceEvenement(e: { categorie: string; pole?: string | null; prenom?: string }, discret = true): string {
  const libelles: Record<string, string> = {
    commande: "une nouvelle commande", devis: "une demande de devis", rendez_vous: "un nouveau rendez-vous", partenaire: "une demande de partenariat",
    candidature: "une candidature", echeance: "une échéance administrative qui demande votre attention", anomalie: "une anomalie technique", message: "un nouveau message",
  };
  const quoi = libelles[e.categorie] || "un nouvel événement";
  const pole = e.pole ? ` (${e.pole})` : "";
  return `${e.prenom ? e.prenom + ", vous avez reçu" : "Vous avez reçu"} ${quoi}${pole}.${discret ? " Ouvrez Bellaïa pour le détail." : ""}`;
}

/** Les six raccourcis proposés : nom affiché, demande envoyée à la route, portée exigée. */
export const RACCOURCIS: { cle: string; nom: string; q: string | null; portee: Portee | null; description: string }[] = [
  { cle: "conversation", nom: "Bellaïa — Conversation", q: null, portee: null, description: "Ouvre Bellaïa Voice (/voix) pour parler avec Bellaïa, au premier plan." },
  { cle: "brief", nom: "Bellaïa — Brief du matin", q: "brief", portee: "brief", description: "Lit le brief du jour (préparé vers 7 h, ou à la demande)." },
  { cle: "notifications", nom: "Bellaïa — Toutes mes notifications", q: "notifications", portee: "notifications", description: "Lit les notifications non lues." },
  { cle: "commandes", nom: "Bellaïa — Nouvelles commandes", q: "commandes", portee: "commandes", description: "Lit les commandes en cours, les plus récentes d'abord." },
  { cle: "priorites", nom: "Bellaïa — Mes priorités", q: "priorites", portee: "actions", description: "Lit les décisions urgentes ou bloquées." },
  { cle: "soir", nom: "Bellaïa — Bilan du soir", q: "soir", portee: "brief", description: "Lit le récapitulatif du soir s'il est activé." },
];
/** Portée exigée par une demande de la route (« priorites » relève des actions, « soir » du brief). */
export function porteeDe(q: string): Portee | null {
  const r = RACCOURCIS.find(x => x.q === q); return r ? r.portee : (PORTEES as readonly string[]).includes(q) ? (q as Portee) : null;
}

/** Détail d'une seule rubrique du brief (« Bellaïa, dis-m'en plus sur les commandes »). */
export function texteRubrique(b: Brief, cle: string, o: { discret?: boolean } = {}): string {
  const s = (b.sections as Section[]).find(x => x.cle === cle);
  if (!s) return "Je ne connais pas cette rubrique du brief.";
  if (s.etat === "indisponible") return `${s.titre} : données indisponibles pour le moment.`;
  if (!s.elements.length) return `${s.titre} : rien à signaler.`;
  if (o.discret && SENSIBLES.has(s.cle)) return `${s.titre} : ${nombre(s.elements.length, "élément")}. Détail disponible dans Bellaïa.`;
  return `${s.titre} :\n` + s.elements.map((e, i) => `${i + 1}. ${e.texte.replace(/\s+/g, " ").trim()}`).join("\n");
}

/** Liste générique lue à voix haute ; discret = nombre seulement. Lecture impossible = dite telle quelle. */
export function texteListe(titre: string, lignes: string[] | null, o: { discret?: boolean; vide?: string; max?: number } = {}): string {
  if (lignes === null) return `${titre} : lecture impossible pour le moment. Rien n'est inventé ; réessayez plus tard.`;
  if (!lignes.length) return o.vide || `${titre} : rien de nouveau.`;
  if (o.discret) return `${titre} : ${nombre(lignes.length, "élément")}. Détail disponible dans Bellaïa.`;
  const max = o.max ?? 8; const l = lignes.slice(0, max);
  return `${titre} : ${nombre(lignes.length, "élément")}.\n` + l.map((x, i) => `${i + 1}. ${x}`).join("\n") + (lignes.length > max ? `\nEt ${nombre(lignes.length - max, "autre")}.` : "");
}
