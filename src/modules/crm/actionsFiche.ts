// ═══════════════════════════════════════════════════════════
// CRM : actions depuis la fiche cliente (15/12/2026). Règles pures, sans IA. Testé : tests/unit/t_actions_fiche.js
// • Actions en attente : calculées sur les données réelles de la vue 360° (devis, reste à régler, brouillons, rendez-vous,
//   coordonnées manquantes) ; une source illisible n'engendre aucune action inventée.
// • Messages : modèles de service uniquement (relance de paiement, devis, confirmation de rendez-vous, remerciement),
//   remplis avec des données réelles ; un modèle sans donnée n'est pas proposé. Rien n'est envoyé automatiquement :
//   copier, ou ouvrir WhatsApp / Mail avec le texte (envoi par la fondatrice). Les messages commerciaux attendent le
//   registre des consentements (0175).
// • Rendez-vous : brouillon validé (date, heure, durée) puis enregistré dans le calendrier existant (calendar_events)
//   avec le repère [crm:<identifiant>] — le champ client_id de cette table vise l'ancienne table « clients » : non utilisé.
// ═══════════════════════════════════════════════════════════
import type { Vue360 } from "./fiche360";

export type FicheMin = { id: string; nom: string; prenom?: string | null; telephone?: string | null; whatsapp?: string | null; email?: string | null; adresses?: { ligne1?: string | null }[] | null; preferences?: any };
export type Action = { cle: string; libelle: string; detail: string; priorite: "haute" | "normale"; cible: { type: "onglet"; onglet: string } | { type: "message"; modele: CleModele } | { type: "documents" } };

const euros = (n: number) => n.toFixed(2).replace(".", ",") + " €";
const dateFr = (v: any) => { const d = new Date(v); return isNaN(+d) ? "" : d.toLocaleDateString("fr-FR", { timeZone: "America/Cayenne", weekday: "long", day: "numeric", month: "long" }); };
const heureFr = (v: any) => { const d = new Date(v); return isNaN(+d) ? "" : d.toLocaleTimeString("fr-FR", { timeZone: "America/Cayenne", hour: "2-digit", minute: "2-digit" }).replace(":", " h "); };
export const nomComplet = (f: FicheMin) => [f.prenom, f.nom].filter(Boolean).join(" ").trim();

/** Prochain rendez-vous à venir (réservations ou calendrier), s'il y en a un. */
export function prochainRdv(v: Vue360, maintenant: Date): any | null {
  const t = maintenant.getTime();
  return v.rendezVous.liste.map(r => r.ligne).filter(l => Date.parse(l.date_rdv || l.date_debut) >= t)
    .sort((a, b) => Date.parse(a.date_rdv || a.date_debut) - Date.parse(b.date_rdv || b.date_debut))[0] || null;
}

export function actionsEnAttente(f: FicheMin, v: Vue360 | null, maintenant: Date): Action[] {
  const a: Action[] = [];
  if (v && v.documents.etat === "ok") {
    if (v.documents.resteARegler > 0) a.push({ cle: "reste", libelle: `Reste à régler : ${euros(v.documents.resteARegler)}`, detail: "Factures émises non soldées (règlement confirmé seulement).", priorite: "haute", cible: { type: "message", modele: "relance_paiement" } });
    if (v.documents.devisEnAttente > 0) a.push({ cle: "devis", libelle: `${v.documents.devisEnAttente} devis en attente de réponse`, detail: "Relancer ou mettre à jour le devis.", priorite: "normale", cible: { type: "message", modele: "devis" } });
    const nb = v.documents.brouillons ?? 0;
    if (nb > 0 || v.documents.prepares !== 0) a.push({ cle: "brouillons", libelle: nb > 0 ? `${nb} brouillon${nb > 1 ? "s" : ""} à finaliser${v.documents.prepares !== 0 ? ` (${euros(v.documents.prepares)} à facturer)` : ""}` : `Brouillons à finaliser (${euros(v.documents.prepares)})`, detail: "Préparés, pas encore émis ni envoyés.", priorite: "normale", cible: { type: "documents" } });
  }
  if (v && v.rendezVous.etat === "ok") { const r = prochainRdv(v, maintenant); if (r) a.push({ cle: "rdv", libelle: `Rendez-vous ${dateFr(r.date_rdv || r.date_debut)} à ${heureFr(r.date_rdv || r.date_debut)}`, detail: "Envoyer une confirmation.", priorite: "normale", cible: { type: "message", modele: "confirmation_rdv" } }); }
  if (v && v.commandes.etat === "ok" && v.commandes.enCours > 0) a.push({ cle: "commandes", libelle: `${v.commandes.enCours} commande(s) en cours`, detail: "Suivre la préparation et la livraison.", priorite: "normale", cible: { type: "onglet", onglet: "vue360" } });
  const manquants = [!(f.telephone || f.whatsapp) && "téléphone", !f.email && "e-mail", !(f.adresses || []).some(x => (x.ligne1 || "").trim()) && "adresse"].filter(Boolean) as string[];
  if (manquants.length) a.push({ cle: "coordonnees", libelle: `Fiche à compléter : ${manquants.join(", ")}`, detail: "Les brouillons liés se complètent automatiquement une fois la fiche enregistrée.", priorite: manquants.includes("adresse") && v?.documents.prepares ? "haute" : "normale", cible: { type: "onglet", onglet: "infos" } });
  return a.sort((x, y) => (x.priorite === y.priorite ? 0 : x.priorite === "haute" ? -1 : 1));
}

// ─── Messages de service ───
export type CleModele = "relance_paiement" | "devis" | "confirmation_rdv" | "remerciement";
export const LIBELLE_MODELE: Record<CleModele, string> = { relance_paiement: "Relance de paiement", devis: "Suivi de devis", confirmation_rdv: "Confirmation de rendez-vous", remerciement: "Remerciement" };
/** Modèles disponibles : seulement ceux dont les données existent. */
export function modelesDisponibles(v: Vue360 | null, maintenant: Date): CleModele[] {
  const m: CleModele[] = [];
  if (v?.documents.etat === "ok" && v.documents.resteARegler > 0) m.push("relance_paiement");
  if (v?.documents.etat === "ok" && v.documents.devisEnAttente > 0) m.push("devis");
  if (v?.rendezVous.etat === "ok" && prochainRdv(v, maintenant)) m.push("confirmation_rdv");
  m.push("remerciement");
  return m;
}
export function texteMessage(modele: CleModele, f: FicheMin, v: Vue360 | null, maintenant: Date, signature = "Bella’Studio"): string {
  const prenom = (f.prenom || "").trim(); const bonjour = `Bonjour${prenom ? " " + prenom : ""},`;
  if (modele === "relance_paiement" && v) {
    const nums = v.documents.liste.filter(d => ["facture", "facture_acompte"].includes(d.ligne.type) && d.ligne.numero && d.ligne.statut !== "paye" && d.ligne.statut !== "annule").map(d => d.ligne.numero);
    return `${bonjour}\n\nSauf erreur de ma part, ${nums.length > 1 ? `les factures ${nums.join(", ")} restent` : `la facture ${nums[0] || ""} reste`} à régler, pour un montant de ${euros(v.documents.resteARegler)}. Si le règlement a déjà été effectué, merci de ne pas tenir compte de ce message.\n\nBelle journée,\n${signature}`;
  }
  if (modele === "devis") return `${bonjour}\n\nJe reviens vers vous au sujet du devis que je vous ai transmis. Avez-vous des questions ou souhaitez-vous des ajustements ? Je reste à votre disposition.\n\nBelle journée,\n${signature}`;
  if (modele === "confirmation_rdv" && v) {
    const r = prochainRdv(v, maintenant); const d = r ? (r.date_rdv || r.date_debut) : null;
    return `${bonjour}\n\nJe vous confirme notre rendez-vous ${d ? `${dateFr(d)} à ${heureFr(d)}` : ""}${r?.lieu ? `, ${r.lieu}` : ""}${r?.prestation ? ` (${r.prestation})` : ""}. Merci de me prévenir en cas d'empêchement.\n\nÀ bientôt,\n${signature}`;
  }
  return `${bonjour}\n\nMerci pour votre confiance. Ce fut un plaisir, et je reste à votre écoute.\n\nÀ bientôt,\n${signature}`;
}
/** Indicatif des mobiles et fixes d'outre-mer (préfixes officiels de l'ARCEP) ; le reste de 06/07 = métropole (33). */
const OUTRE_MER: [RegExp, string][] = [[/^0(694|594)/, "594"], [/^0(690|691|590)/, "590"], [/^0(696|697|596)/, "596"], [/^0(692|693|262|639|269)/, "262"]];
export function telInternational(tel: string | null | undefined): string | null {
  let d = String(tel || "").replace(/\D+/g, ""); if (d.startsWith("00")) d = d.slice(2);
  if (/^0\d{9}$/.test(d)) { const om = OUTRE_MER.find(([re]) => re.test(d)); d = (om ? om[1] : "33") + d.slice(1); }
  return /^\d{11,13}$/.test(d) ? d : null;
}
/** Lien WhatsApp (TEXTE SEUL — WhatsApp n'accepte aucun fichier par lien). */
export function lienWhatsApp(tel: string | null | undefined, texte: string): string | null {
  const d = telInternational(tel); return d ? `https://wa.me/${d}?text=${encodeURIComponent(texte)}` : null;
}
export function lienMail(email: string | null | undefined, sujet: string, texte: string): string | null {
  const e = String(email || "").trim(); if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) return null;
  return `mailto:${encodeURIComponent(e)}?subject=${encodeURIComponent(sujet)}&body=${encodeURIComponent(texte)}`;
}

// ─── Rendez-vous ───
export const REPERE_CRM = (id: string) => `[crm:${id}]`;
export type SaisieRdv = { date: string; heure: string; duree_min: number; objet: string; lieu?: string; pole?: string | null };
/** Valide la saisie et prépare la ligne du calendrier (heure de Cayenne, UTC−3). Rien n'est enregistré ici. */
export function brouillonRdv(f: FicheMin, s: SaisieRdv, maintenant: Date, fondatriceId: string): { ok: true; ligne: any } | { ok: false; erreurs: string[] } {
  const e: string[] = [];
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s.date || "")) e.push("Date à indiquer.");
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(s.heure || "")) e.push("Heure à indiquer (HH:MM).");
  const duree = Math.round(Number(s.duree_min) || 0); if (duree < 5 || duree > 720) e.push("Durée entre 5 minutes et 12 heures.");
  if (!(s.objet || "").trim()) e.push("Objet du rendez-vous à indiquer.");
  if (e.length) return { ok: false, erreurs: e };
  const debut = new Date(`${s.date}T${s.heure}:00-03:00`);
  if (debut.getTime() < maintenant.getTime() - 60_000) return { ok: false, erreurs: ["Ce rendez-vous serait dans le passé."] };
  const fin = new Date(debut.getTime() + duree * 60_000);
  const nom = nomComplet(f) || "Cliente";
  return { ok: true, ligne: {
    fondatrice_id: fondatriceId, titre: `RDV — ${nom} — ${s.objet.trim()}`.slice(0, 200), type_event: "rendez_vous", pole: s.pole || null,
    date_debut: debut.toISOString(), date_fin: fin.toISOString(), toute_journee: false, lieu: (s.lieu || "").trim() || null, statut: "planifié",
    description: `Rendez-vous avec ${nom}. ${REPERE_CRM(f.id)}`,
  } };
}
