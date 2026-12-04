// ═══════════════════════════════════════════════════════════
// Bellaïa Voice Studio — sessions de travail vocal (règles pures, tests : tests/unit/t_voix.js)
// Machine d'états de l'écoute, segments des enregistrements longs, sauvegarde automatique et reprise.
// Le micro n'est JAMAIS ouvert sans un geste de l'utilisatrice ; toute interruption (appel, application en
// arrière-plan, coupure réseau, fin inattendue du moteur) met en PAUSE et sauvegarde : rien ne repart seul en
// arrière-plan.
// ═══════════════════════════════════════════════════════════
import { DocVoix, docVide, ajouterOriginal, texteDeTravail, nbMots, texteDe } from "./couches";
import { avancement } from "./editorial";
import type { Mode } from "./commandes";

export type Etat = "inactif" | "ecoute" | "pause" | "termine";
export type Evenement =
  | { type: "demarrer" } | { type: "pause" } | { type: "reprendre" } | { type: "arreter" } | { type: "annuler" }
  | { type: "fin_moteur" } | { type: "erreur"; code: string } | { type: "arriere_plan" } | { type: "hors_ligne" };
export type Transition = { etat: Etat; message?: string; relancer?: boolean; sauvegarder?: boolean; jeterEnCours?: boolean };

/** Messages d'erreur compréhensibles (codes de la Web Speech API et de getUserMedia). */
export const MESSAGES_ERREUR: Record<string, string> = {
  "not-allowed": "Le micro est refusé. Pour l'autoriser : Réglages de l'appareil → navigateur → Micro. Vous pouvez aussi écrire au clavier.",
  "service-not-allowed": "La reconnaissance vocale n'est pas autorisée sur cet appareil. Utilisez le micro du clavier ou écrivez.",
  "audio-capture": "Aucun micro n'a été trouvé. Vérifiez qu'il est branché et qu'aucune autre application ne l'utilise.",
  "no-speech": "Je n'ai rien entendu. Approchez-vous du téléphone et parlez normalement.",
  "network": "La connexion Internet est nécessaire pour la reconnaissance vocale de ce navigateur. Votre texte est gardé ; reprenez quand la connexion revient.",
  "language-not-supported": "Le français n'est pas proposé par la reconnaissance vocale de ce navigateur.",
  "aborted": "L'écoute a été interrompue. Votre texte est gardé.",
  "bad-grammar": "L'écoute a été interrompue. Votre texte est gardé.",
};
export const messageErreur = (code: string) => MESSAGES_ERREUR[code] || "L'écoute s'est arrêtée. Votre texte est gardé : touchez « Reprendre ».";

// Une longue dictée = plusieurs écoutes successives : le moteur s'arrête seul après un silence et l'écoute reprend.
// Le compteur ne compte que les relances CONSÉCUTIVES SANS PAROLE (il revient à 0 à chaque phrase reconnue) :
// après environ une minute de silence, l'écoute se met en pause d'elle-même (jamais d'écoute oubliée).
export const RELANCES_MAX = 6;
export function transition(etat: Etat, ev: Evenement, relances = 0): Transition {
  switch (ev.type) {
    case "demarrer": return etat === "inactif" || etat === "termine" ? { etat: "ecoute" } : { etat };
    case "pause": return etat === "ecoute" ? { etat: "pause", sauvegarder: true } : { etat };
    case "reprendre": return etat === "pause" ? { etat: "ecoute" } : { etat };
    case "arreter": return { etat: "termine", sauvegarder: true };
    case "annuler": return { etat: etat === "inactif" ? "inactif" : "termine", jeterEnCours: true, message: "La phrase en cours a été abandonnée. Le texte déjà dicté est conservé." };
    case "fin_moteur":
      if (etat !== "ecoute") return { etat };
      return relances < RELANCES_MAX ? { etat: "ecoute", relancer: true, sauvegarder: true } : { etat: "pause", sauvegarder: true, message: "Pause automatique : je n'entends plus rien depuis un moment. Touchez « Reprendre » pour continuer." };
    case "erreur":
      if (ev.code === "no-speech" && etat === "ecoute" && relances < RELANCES_MAX) return { etat: "ecoute", relancer: true };
      return { etat: etat === "inactif" ? "inactif" : "pause", sauvegarder: true, message: messageErreur(ev.code) };
    case "arriere_plan": return etat === "ecoute" ? { etat: "pause", sauvegarder: true, message: "Écoute mise en pause : l'application est passée en arrière-plan (appel, autre application). Votre texte est gardé." } : { etat, sauvegarder: true };
    case "hors_ligne": return etat === "ecoute" ? { etat: "pause", sauvegarder: true, message: messageErreur("network") } : { etat };
  }
}

// ── Segments (enregistrements longs) ─────────────────────────
export type Segment = { n: number; debut: string; fin?: string; texte: string; moteur: string; chapitre?: number };
/** Découpage d'un enregistrement long en tranches (transcription par morceaux, reprise au bon endroit). */
export function decouper(dureeMs: number, trancheMs = 5 * 60_000): { n: number; debut: number; fin: number }[] {
  const r: { n: number; debut: number; fin: number }[] = []; if (!(dureeMs > 0)) return r;
  for (let d = 0, n = 1; d < dureeMs; d += trancheMs, n++) r.push({ n, debut: d, fin: Math.min(dureeMs, d + trancheMs) });
  return r;
}

// ── Session ──────────────────────────────────────────────────
export type TypeCreation = "texte" | "histoire" | "fiche" | "livre" | "import";
export type SessionVoix = {
  id: string; titre: string; type: TypeCreation; niveau?: string | null; collection?: string | null; statut: string;
  creee_le: string; maj_le: string; auteur: string; mode: Mode; moteur: string;
  doc: DocVoix; segments: Segment[]; enCours: string;          // enCours = résultat provisoire non encore confirmé par le moteur
  audio?: { conserve: boolean; duree_ms?: number; nom?: string } | null;
  projet_id?: string | null; mission_id?: string | null;
  chapitre?: number; personnages?: string[];
  guide?: any;   // accompagnement vocal en cours (assistantGuide.EtatGuide), repris après fermeture
  etape?: string; transmission?: { etat: "en_attente_serveur" | "envoye"; demandee_le: string; envoyee_le?: string | null } | null;
};
export function nouvelleSession(id: string, auteur: string, type: TypeCreation = "texte", titre?: string, date = new Date().toISOString()): SessionVoix {
  const noms: Record<TypeCreation, string> = { texte: "Texte dicté", histoire: "Nouvelle histoire", fiche: "Nouvelle fiche pédagogique", livre: "Nouveau livre", import: "Enregistrement importé" };
  return { id, titre: titre || `${noms[type]} du ${new Date(date).toLocaleDateString("fr-FR")}`, type, statut: "en_cours", etape: "dictee", creee_le: date, maj_le: date, auteur, mode: "dictee", moteur: "", doc: docVide(), segments: [], enCours: "", audio: null };
}
/** Résultat du moteur : provisoire (affiché en direct) ou définitif (ajouté à la transcription originale). */
export function recevoir(s: SessionVoix, texte: string, definitif: boolean, moteur: string, date = new Date().toISOString()): SessionVoix {
  if (!definitif) return { ...s, enCours: texte, maj_le: date };
  const t = texte.trim(); if (!t) return { ...s, enCours: "", maj_le: date };
  const n = s.segments.length + 1;
  return { ...s, enCours: "", moteur, maj_le: date, doc: ajouterOriginal(s.doc, t, s.auteur, "dictee", date), segments: [...s.segments, { n, debut: date, fin: date, texte: t, moteur, chapitre: s.chapitre || 1 }] };
}
/** Avant une sauvegarde d'urgence (arrière-plan, fermeture) : le provisoire est gardé, marqué comme tel. */
export function figerEnCours(s: SessionVoix, date = new Date().toISOString()): SessionVoix {
  if (!s.enCours.trim()) return s;
  const r = recevoir({ ...s, enCours: "" }, s.enCours, true, s.moteur || "provisoire", date);
  return { ...r, segments: r.segments.map((x, i) => i === r.segments.length - 1 ? { ...x, moteur: `${x.moteur} (provisoire)` } : x) };
}

// ── Sauvegarde locale (l'appareil d'abord : aucune perte si le réseau tombe) ──
export const PREFIXE = "bellaia-voix:";
export const cle = (utilisateur: string, id: string) => `${PREFIXE}${utilisateur}:${id}`;
export function serialiser(s: SessionVoix): string { return JSON.stringify({ v: 1, s }); }
export function charger(json: string | null): SessionVoix | null {
  if (!json) return null;
  try {
    const o = JSON.parse(json); const s = o?.s;
    if (o?.v !== 1 || !s || typeof s.id !== "string" || !Array.isArray(s?.doc?.versions)) return null;
    return { ...s, segments: Array.isArray(s.segments) ? s.segments : [], enCours: typeof s.enCours === "string" ? s.enCours : "" };
  } catch { return null; }
}
/** Historique des sessions d'une personne, les plus récentes d'abord ; « à reprendre » = non transmise ni terminée. */
export function historique(entrees: [string, string | null][], utilisateur: string): (SessionVoix & { aReprendre: boolean; mots: number })[] {
  return entrees.filter(([k]) => k.startsWith(`${PREFIXE}${utilisateur}:`))
    .map(([, v]) => charger(v)).filter((s): s is SessionVoix => !!s)
    .map(s => ({ ...s, aReprendre: !["transmis", "valide", "pret_publication", "publie", "archive"].includes(s.statut) && s.transmission?.etat !== "envoye", mots: nbMots(texteDeTravail(s.doc) || s.enCours) }))
    .sort((a, b) => b.maj_le.localeCompare(a.maj_le));
}

// ── Document structuré (gabarit déterministe, rien n'est inventé : les manques restent « à compléter ») ──
import { NIVEAUX } from "./commandes";
import { corrigerDictee } from "./couches";
export const A_COMPLETER = "[à compléter]";
export function structurer(s: SessionVoix, texteSource?: string): string {
  const texte = (texteSource ?? "").trim();
  if (s.type === "fiche") {
    const niv = NIVEAUX.find(n => n[0] === s.niveau);
    return [
      `Titre : ${A_COMPLETER}`,
      `Niveau : ${niv ? `${niv[1]} (${niv[0]})` : A_COMPLETER}`,
      `Âge recommandé : ${niv ? `${niv[2]} (indicatif, à confirmer)` : A_COMPLETER}`,
      `Objectifs pédagogiques : ${A_COMPLETER} (citer la source officielle, ne rien inventer)`,
      "", "Consignes :", texte || A_COMPLETER, "",
      `Exercices : ${A_COMPLETER}`,
      "Lignes d'écriture : modèle en cursive scolaire française, lettres liées (à prévoir)",
      `Éléments à découper : ${A_COMPLETER}`,
      `Illustrations : ${A_COMPLETER} (exactes, contexte guyanais)`,
      "", `Corrigé : document séparé, ${A_COMPLETER}`,
    ].join("\n");
  }
  if (s.type === "histoire" || s.type === "livre") {
    const chapitres = new Map<number, string[]>();
    for (const seg of s.segments) { const c = seg.chapitre || 1; chapitres.set(c, [...(chapitres.get(c) || []), seg.texte]); }
    const corps = chapitres.size > 1 || s.segments.length
      ? [...chapitres.entries()].sort((a, b) => a[0] - b[0]).map(([c, l]) => `Chapitre ${c}\n${corrigerDictee(l.join(" "))}`).join("\n\n")
      : `Chapitre 1\n${texte || A_COMPLETER}`;
    return [
      `Titre : ${A_COMPLETER}`, `Collection : ${s.collection || A_COMPLETER}`,
      `Personnages : ${(s.personnages || []).join(", ") || A_COMPLETER}`, `Synopsis : ${A_COMPLETER}`, `Âge du lecteur : ${A_COMPLETER}`, "", corps,
    ].join("\n");
  }
  return texte;
}

// ── Espace vocal de l'assistante (04/12/2026) : titre, chapitres, avancement, navigation dans les missions ──
/** Donne un titre au travail (dicté). Un titre vide ne change rien. */
export function definirTitre(s: SessionVoix, titre: string | undefined, date = new Date().toISOString()): SessionVoix {
  const t = (titre || "").replace(/\s+/g, " ").trim().slice(0, 200);
  return t ? { ...s, titre: t, maj_le: date } : s;
}
/** Commence un nouveau chapitre : numéro suivant, titre facultatif, repère ajouté à la transcription (nouvelle version, l'historique est gardé). */
export function commencerChapitre(s: SessionVoix, titre?: string, date = new Date().toISOString()): SessionVoix {
  const n = (s.chapitre || 1) + (texteDe(s.doc, "original").trim() || (s.chapitre || 1) > 1 ? 1 : 0);
  const t = (titre || "").replace(/\s+/g, " ").trim().slice(0, 200);
  const repere = `Chapitre ${n}${t ? ` : ${t}` : ""}`;
  const avant = texteDe(s.doc, "original");
  const texte = avant ? `${avant.replace(/\s+$/, "")}\n\n${repere}\n` : `${repere}\n`;
  return { ...s, chapitre: n, maj_le: date, doc: { versions: [...s.doc.versions, { couche: "original", texte, auteur: s.auteur, date, origine: "dictee", note: "repère de chapitre (commande vocale)" } as any] } };
}
/** Bilan d'avancement lisible à voix haute, calculé sur le travail réel (rien n'est supposé). */
export function bilanAvancement(s: SessionVoix): { pourcentage: number; phrase: string } {
  const mots = (t: string) => (t.trim() ? t.trim().split(/\s+/).length : 0);
  const texte = texteDe(s.doc, "corrige") || texteDe(s.doc, "original");
  const a = avancement({ texte_mots: mots(texte), corrige: !!texteDe(s.doc, "corrige"), structure: !!texteDe(s.doc, "structure"), illustrations: 0, illustrations_prevues: 0, mise_en_page: false, audio: false, audio_prevu: false, valide: ["valide", "pret_publication", "publie"].includes(s.statut) } as any);
  const reste = a.detail.filter(d => d.fait !== true).map(d => d.livrable.toLowerCase());
  const phrase = `« ${s.titre} » : ${mots(texte)} mots, chapitre ${s.chapitre || 1}. Avancement estimé : ${a.pourcentage} %.${reste.length ? ` Il reste : ${reste.join(", ")}.` : " Tout est fait."}${s.transmission && s.transmission.etat !== "envoye" ? " Transmission en attente : pas encore envoyée." : ""}`;
  return { pourcentage: a.pourcentage, phrase };
}
/** Mission voisine dans la liste affichée (suivante ou précédente), sans boucler. */
export function missionVoisine<T extends { id: string }>(liste: T[], idCourant: string | null | undefined, sens: 1 | -1): T | null {
  if (!liste.length) return null;
  const i = liste.findIndex(m => m.id === idCourant);
  if (i < 0) return sens === 1 ? liste[0] : null;
  return liste[i + sens] || null;
}
