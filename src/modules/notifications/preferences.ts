// Notifications V2 — préférences individuelles et consentements (règles pures). Base : migration 0175 (appliquée le 15/12/2026).
// Principe : une notification de SERVICE suit les préférences ; une communication COMMERCIALE exige EN PLUS un consentement
// en vigueur pour la finalité « informations_commerciales » et le canal — vérifié aussi par la base à la création et à l'envoi.
// Aucun consentement n'est déduit : absence de ligne = refus. Un retrait = une nouvelle ligne (journal en ajout seul).
// Tests : tests/unit/t_notifications_preferences.js
import type { Pole } from "./centre";

export type Canal = "interne" | "push" | "email" | "sms" | "whatsapp" | "voix";
export const CANAUX_PREF: Canal[] = ["interne", "push", "email", "sms", "whatsapp", "voix"];
export const LIBELLE_CANAL: Record<Canal, string> = { interne: "Dans Bellaïa", push: "Notification push", email: "E-mail", sms: "SMS", whatsapp: "WhatsApp", voix: "Lecture vocale" };
/** Canaux ouverts aux communications commerciales (consentement distinct pour chacun). */
export const CANAUX_COMMERCIAUX: ("email" | "sms" | "whatsapp" | "push")[] = ["email", "sms", "whatsapp", "push"];

export type Finalite = "notifications_service" | "informations_commerciales" | "newsletter" | "partage_partenaires" | "publication_photos" | "mesure_audience";
export const LIBELLE_FINALITE: Record<Finalite, string> = {
  notifications_service: "Notifications de service", informations_commerciales: "Offres et informations commerciales", newsletter: "Lettre d'information",
  partage_partenaires: "Partage avec des partenaires", publication_photos: "Publication de photos", mesure_audience: "Mesure d'audience",
};
/** Textes présentés au moment du choix ; la version est enregistrée avec chaque accord ou retrait. */
export const VERSION_TEXTE = "consentement-v1-2026-12-15";
export const TEXTE_FINALITE: Partial<Record<Finalite, string>> = {
  informations_commerciales: "J'accepte de recevoir des offres et informations commerciales de Bella'Studio par ce canal. Je peux retirer mon accord à tout moment ; le retrait s'applique immédiatement, y compris aux envois déjà programmés.",
  newsletter: "J'accepte de recevoir la lettre d'information de Bella'Studio par ce canal. Désinscription possible à tout moment.",
};

export type Preferences = { user_id?: string; canaux: Record<Canal, boolean>; poles_coupes: string[]; silence_debut: string | null; silence_fin: string | null; lecture_vocale: boolean };
/** Valeurs par défaut = celles de la base (seul « Dans Bellaïa » est actif ; rien n'est activé à la place de la personne). */
export const PREFS_DEFAUT: Preferences = { canaux: { interne: true, push: false, email: false, sms: false, whatsapp: false, voix: false }, poles_coupes: [], silence_debut: null, silence_fin: null, lecture_vocale: false };
export function prefsDepuis(ligne: any | null | undefined): Preferences {
  if (!ligne) return { ...PREFS_DEFAUT, canaux: { ...PREFS_DEFAUT.canaux } };
  return { user_id: ligne.user_id, canaux: { ...PREFS_DEFAUT.canaux, ...(ligne.canaux || {}) }, poles_coupes: Array.isArray(ligne.poles_coupes) ? ligne.poles_coupes : [], silence_debut: ligne.silence_debut ? String(ligne.silence_debut).slice(0, 5) : null, silence_fin: ligne.silence_fin ? String(ligne.silence_fin).slice(0, 5) : null, lecture_vocale: !!ligne.lecture_vocale };
}
export const basculerCanal = (p: Preferences, c: Canal): Preferences => (c === "interne" ? p : { ...p, canaux: { ...p.canaux, [c]: !p.canaux[c] } });
export const basculerPole = (p: Preferences, pole: string): Preferences => ({ ...p, poles_coupes: p.poles_coupes.includes(pole) ? p.poles_coupes.filter(x => x !== pole) : [...p.poles_coupes, pole] });
/** Ligne à enregistrer (upsert sur user_id). */
export const lignePreferences = (userId: string, p: Preferences) => ({ user_id: userId, canaux: p.canaux, poles_coupes: p.poles_coupes, silence_debut: p.silence_debut || null, silence_fin: p.silence_fin || null, lecture_vocale: p.lecture_vocale, modifie_le: new Date().toISOString() });

/** Plage de silence (heure de Cayenne), y compris à cheval sur minuit (22:00 → 07:00). */
export function enSilence(p: Preferences, maintenant: Date): boolean {
  if (!p.silence_debut || !p.silence_fin) return false;
  const h = new Date(maintenant.getTime() - 3 * 3600e3); const m = h.getUTCHours() * 60 + h.getUTCMinutes();
  const v = (s: string) => { const [a, b] = s.split(":").map(Number); return a * 60 + (b || 0); };
  const d = v(p.silence_debut), f = v(p.silence_fin);
  return d === f ? false : d < f ? m >= d && m < f : m >= d || m < f;
}

export type LigneConsentement = { id?: string; user_id: string; finalite: Finalite; canal: string; accorde: boolean; version_texte: string; source?: string; cree_le?: string };
/** Consentement en vigueur = dernière ligne pour (finalité, canal) ; aucune ligne = non. */
export function consentementActif(lignes: LigneConsentement[], finalite: Finalite, canal: string): boolean {
  const l = (lignes || []).filter(x => x.finalite === finalite && x.canal === canal).sort((a, b) => String(b.cree_le || "").localeCompare(String(a.cree_le || "")));
  return l.length ? !!l[0].accorde : false;
}
export const ligneConsentement = (userId: string, finalite: Finalite, canal: string, accorde: boolean): LigneConsentement => ({ user_id: userId, finalite, canal, accorde, version_texte: VERSION_TEXTE, source: "application" });
export function historique(lignes: LigneConsentement[]): LigneConsentement[] { return [...(lignes || [])].sort((a, b) => String(b.cree_le || "").localeCompare(String(a.cree_le || ""))); }

export type NotifEnvoi = { nature: "service" | "commerciale"; canal: Canal; pole?: string | null; priorite?: string };
/** Décision d'envoi (même règle que la base pour le commercial) avec le motif affiché. */
export function peutEnvoyer(n: NotifEnvoi, p: Preferences, consentements: LigneConsentement[], maintenant: Date): { ok: boolean; motif: string } {
  if (n.nature === "commerciale") {
    if (n.canal === "interne" || n.canal === "voix") return { ok: false, motif: "Canal non prévu pour une communication commerciale." };
    if (!consentementActif(consentements, "informations_commerciales", n.canal)) return { ok: false, motif: `Aucun consentement commercial en vigueur pour « ${LIBELLE_CANAL[n.canal]} ».` };
  }
  if (!p.canaux[n.canal]) return { ok: false, motif: `Canal « ${LIBELLE_CANAL[n.canal]} » désactivé dans vos préférences.` };
  if (n.pole && p.poles_coupes.includes(n.pole) && n.priorite !== "urgente") return { ok: false, motif: "Pôle mis en sourdine dans vos préférences." };
  if (enSilence(p, maintenant) && n.priorite !== "urgente" && n.canal !== "interne") return { ok: false, motif: "Plage de silence : envoi reporté." };
  return { ok: true, motif: n.nature === "commerciale" ? "Consentement en vigueur pour ce canal." : "Notification de service conforme à vos préférences." };
}

/** Rappel : « dans 1 heure », « ce soir 18 h », « demain 8 h » (heure de Cayenne). */
export function dateRappel(choix: "1h" | "ce_soir" | "demain", maintenant: Date): string {
  if (choix === "1h") return new Date(maintenant.getTime() + 3600e3).toISOString();
  const jour = new Date(maintenant.getTime() - 3 * 3600e3).toISOString().slice(0, 10);
  const base = new Date(`${jour}T00:00:00-03:00`).getTime();
  const t = choix === "ce_soir" ? base + 18 * 3600e3 : base + (24 + 8) * 3600e3;
  return new Date(t <= maintenant.getTime() ? t + 864e5 : t).toISOString();
}

export type Etat = "creee" | "envoyee" | "recue" | "lue" | "traitee" | "echec";
export type VueEtat = "non_lues" | "lues" | "traitees" | "toutes";
export const LIBELLE_VUE: Record<VueEtat, string> = { non_lues: "Non lues", lues: "Lues", traitees: "Traitées", toutes: "Historique" };
export function dansVue(etat: string | undefined, lu: boolean | undefined, vue: VueEtat): boolean {
  const e = etat || (lu ? "lue" : "creee");
  if (vue === "toutes") return true;
  if (vue === "traitees") return e === "traitee";
  if (vue === "lues") return e === "lue";
  return !["lue", "traitee"].includes(e);
}

/** Texte lu à voix haute par Bellaïa : les non lues, urgentes d'abord, sans détail sensible (titres seulement). */
export function texteVocal(items: { titre: string; priorite: string; lu?: boolean; etat?: string }[], max = 5): string {
  const a = items.filter(i => !["lue", "traitee"].includes(i.etat || (i.lu ? "lue" : "creee")));
  if (!a.length) return "Vous n'avez aucune notification non lue.";
  const tri = [...a].sort((x, y) => (x.priorite === "urgente" ? 0 : x.priorite === "importante" ? 1 : 2) - (y.priorite === "urgente" ? 0 : y.priorite === "importante" ? 1 : 2));
  const u = tri.filter(i => i.priorite === "urgente").length;
  return `Vous avez ${a.length} notification${a.length > 1 ? "s" : ""} non lue${a.length > 1 ? "s" : ""}${u ? `, dont ${u} urgente${u > 1 ? "s" : ""}` : ""}. ` + tri.slice(0, max).map((i, k) => `${k + 1}. ${i.titre}.`).join(" ") + (a.length > max ? ` Et ${a.length - max} autre${a.length - max > 1 ? "s" : ""}.` : "");
}
export type { Pole };
