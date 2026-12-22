// ═══════════════════════════════════════════════════════════
// Bellaïa Core — moteur vocal commun, volet SYNTHÈSE : l'UNIQUE voix de Bellaïa (unification du 16/12/2026).
// Complète moteurVocal.ts (reconnaissance). Synthèse de l'appareil (gratuite) ; aucune voix payante.
//
// Causes du changement de voix constatées (audit du 16/12) :
//  1. Plusieurs écrans (brief, notifications, accueil One, GS-CP, atelier) parlaient SANS choisir de voix → voix par
//     défaut de l'appareil, différente de celle de Bellaïa Voice.
//  2. La voix choisie, absente de l'appareil, était remplacée EN SILENCE par une autre.
//  3. Sur iPhone et Chrome, la liste des voix se charge après coup : la première phrase partait avec la voix par défaut.
// Règles désormais :
//  • une seule identité (voix exacte, langue, vitesse, hauteur, volume, expressivité), lue par TOUS les modules de
//    Bellaïa via direBellaia() ; aucun module ne choisit sa voix ;
//  • jamais « la première voix disponible » : la voix choisie par la fondatrice, sinon la première voix de la liste
//    officielle ordonnée (VOIX_OFFICIELLES) ;
//  • voix indisponible → AUCUN remplacement silencieux : statut « indisponible », la réponse reste écrite ; une voix de
//    secours seulement si la fondatrice l'a autorisée (secoursAutorise) ;
//  • les tons (salutation, alerte…) ne changent que la vitesse et la hauteur, dans des bornes étroites : même voix.
//  • Hors périmètre : narrateurs et personnages des productions (histoires, jeux, livres audio, Moovii).
// Testé : tests/unit/t_voix_identite.js, tests/unit/t_assistant_memoire.js, tests/iphone/t_voix_identite.js.
// ═══════════════════════════════════════════════════════════

export type ReglagesVoix = { vitesse: number; tonalite: number; volume: number; voix?: string | null };
export type IdentiteVocale = ReglagesVoix & {
  langue: "fr-FR";
  /** 0 = neutre, 1 = expressivité maximale autorisée (écarts de ton bornés) */
  expressivite: number;
  /** voix verrouillée : aucun écran ne peut la changer hors de Compte → Réglages → Bellaïa Voice */
  verrouillee: boolean;
  /** voix de secours autorisée explicitement par la fondatrice */
  secoursAutorise: boolean;
  choisieLe?: string | null;
  /** dernière modification (synchronisation : la plus récente l'emporte) */
  majLe?: string | null;
};
/** Paramètres officiels (restaurables). */
export const REGLAGES_OFFICIELS: IdentiteVocale = { langue: "fr-FR", voix: null, vitesse: 1, tonalite: 1, volume: 1, expressivite: 0.5, verrouillee: false, secoursAutorise: false, choisieLe: null };
export const REGLAGES_DEFAUT: ReglagesVoix = { vitesse: REGLAGES_OFFICIELS.vitesse, tonalite: REGLAGES_OFFICIELS.tonalite, volume: REGLAGES_OFFICIELS.volume, voix: null };
/** Clé de stockage (inchangée depuis le 15/12 : les choix déjà faits sont conservés ; protégée lors des réinitialisations). */
export const CLE_IDENTITE = "bellaia_voix_reglages_v1";
/** Texte de démonstration commun aux échantillons. */
export const TEXTE_DEMONSTRATION = "Bonjour, je suis Bellaïa. Aujourd'hui, trois rendez-vous vous attendent, et une commande est prête. Je reste à vos côtés.";

/** Liste officielle ORDONNÉE des voix féminines françaises gratuites (iOS et macOS d'abord, puis Chrome, Edge). */
export const VOIX_OFFICIELLES: { motif: RegExp; libelle: string }[] = [
  { motif: /^am[eé]lie.*(am[eé]lior|enhanced|premium)/i, libelle: "Amélie (améliorée), iPhone" },
  { motif: /^audrey.*(am[eé]lior|enhanced|premium)/i, libelle: "Audrey (améliorée), iPhone" },
  { motif: /^marie.*(am[eé]lior|enhanced|premium)/i, libelle: "Marie (améliorée), iPhone" },
  { motif: /^am[eé]lie\b/i, libelle: "Amélie, iPhone" },
  { motif: /^audrey\b/i, libelle: "Audrey, iPhone" },
  { motif: /^marie\b/i, libelle: "Marie, iPhone" },
  { motif: /denise.*natural|natural.*denise/i, libelle: "Denise (naturelle), Edge" },
  { motif: /eloise.*natural|éloïse.*natural/i, libelle: "Éloïse (naturelle), Edge" },
  { motif: /^google fran[cç]ais/i, libelle: "Google français, Chrome" },
  { motif: /denise|hortense|julie/i, libelle: "Microsoft (féminine)" },
];

/** Voix féminines françaises connues (iOS, macOS, Android, Windows, Chrome). */
const FEMININES = /(amelie|amélie|audrey|aurelie|aurélie|marie|celine|céline|julie|hortense|denise|eloise|éloïse|lea|léa|virginie|chantal|google français|francais.*female|female)/i;
const MASCULINES = /(thomas|nicolas|daniel|henri|paul|claude|jacques|male\b)/i;
type VoixMin = { name: string; lang: string; localService?: boolean; voiceURI?: string };
const estFr = (v: VoixMin) => /^fr(-|_|$)/i.test(v.lang);

/** Rang d'une voix dans la liste officielle (Infinity si absente). */
export function rangOfficiel(v: VoixMin): number { const i = VOIX_OFFICIELLES.findIndex(o => o.motif.test(v.name)); return i < 0 ? Infinity : i; }

/** Ancienne sélection par score (conservée pour la voix de SECOURS autorisée et la compatibilité des tests). */
export function choisirVoix<V extends VoixMin>(voix: V[], preferee?: string | null): V | null {
  const fr = voix.filter(estFr);
  if (preferee) { const p = fr.find(v => v.name === preferee || v.voiceURI === preferee); if (p) return p; }
  const score = (v: V) => (FEMININES.test(v.name) ? 10 : 0) - (MASCULINES.test(v.name) ? 10 : 0) + (/(enhanced|améliorée|premium|natural|neural)/i.test(v.name) ? 4 : 0) + (/fr-FR/i.test(v.lang) ? 2 : 0) + (v.localService ? 1 : 0);
  return [...fr].sort((a, b) => score(b) - score(a))[0] || null;
}
export function voixFeminines<V extends VoixMin>(voix: V[]): V[] {
  return voix.filter(v => estFr(v) && !MASCULINES.test(v.name)).sort((a, b) => rangOfficiel(a) - rangOfficiel(b) || a.name.localeCompare(b.name));
}
/** Trois échantillons à comparer : les trois premières voix féminines de la liste officielle présentes sur l'appareil. */
export function echantillons<V extends VoixMin>(voix: V[], n = 3): V[] {
  return voixFeminines(voix).filter(v => FEMININES.test(v.name) || rangOfficiel(v) < Infinity).slice(0, n);
}

export type StatutVoix = "choisie" | "officielle" | "secours" | "indisponible";
export type Resolution<V> = { voix: V | null; statut: StatutVoix; motif: string };
/** Résout LA voix de Bellaïa. Jamais la première voix venue, jamais un remplacement silencieux. */
export function resoudreVoix<V extends VoixMin>(voix: V[], id: Pick<IdentiteVocale, "voix" | "secoursAutorise">): Resolution<V> {
  const fr = voix.filter(estFr);
  if (id.voix) {
    const exacte = fr.find(v => v.name === id.voix || v.voiceURI === id.voix);
    if (exacte) return { voix: exacte, statut: "choisie", motif: `Voix choisie : ${exacte.name}` };
    if (id.secoursAutorise) { const s = choisirVoix(fr.filter(v => !MASCULINES.test(v.name))); if (s) return { voix: s, statut: "secours", motif: `Voix « ${id.voix} » absente de cet appareil : voix de secours autorisée (${s.name})` }; }
    return { voix: null, statut: "indisponible", motif: `La voix officielle « ${id.voix} » n'est pas disponible sur cet appareil. Réponse écrite affichée.` };
  }
  const off = [...fr].filter(v => rangOfficiel(v) < Infinity).sort((a, b) => rangOfficiel(a) - rangOfficiel(b))[0];
  if (off) return { voix: off, statut: "officielle", motif: `Voix officielle : ${off.name}` };
  if (id.secoursAutorise) { const s = choisirVoix(fr.filter(v => !MASCULINES.test(v.name))); if (s) return { voix: s, statut: "secours", motif: `Aucune voix officielle sur cet appareil : voix de secours autorisée (${s.name})` }; }
  return { voix: null, statut: "indisponible", motif: "Aucune voix officielle de Bellaïa n'est disponible sur cet appareil. Réponse écrite affichée." };
}

// ── Adaptation émotionnelle : même voix, seules la vitesse et la hauteur varient (bornées) ──
export type Ton = "salutation" | "encouragement" | "gestion" | "alerte" | "conversation" | "explication";
export const TONS: Record<Ton, { vitesse: number; hauteur: number; libelle: string }> = {
  salutation: { vitesse: -0.03, hauteur: 0.04, libelle: "Douce et chaleureuse" },
  encouragement: { vitesse: 0.05, hauteur: 0.05, libelle: "Dynamique" },
  gestion: { vitesse: 0, hauteur: 0, libelle: "Professionnelle" },
  alerte: { vitesse: -0.05, hauteur: -0.04, libelle: "Sérieuse" },
  conversation: { vitesse: 0, hauteur: 0.02, libelle: "Naturelle" },
  explication: { vitesse: -0.07, hauteur: 0, libelle: "Calme" },
};
const borne = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
export function parametresPourTon(id: Pick<IdentiteVocale, "vitesse" | "tonalite" | "volume" | "expressivite">, ton: Ton = "conversation") {
  const t = TONS[ton]; const e = borne(id.expressivite ?? 0.5, 0, 1) * 2; // 0.5 → écarts nominaux ; 1 → doublés (au plus ±0,14)
  return { rate: borne(id.vitesse + t.vitesse * e, 0.6, 1.6), pitch: borne(id.tonalite + t.hauteur * e, 0.6, 1.6), volume: borne(id.volume, 0, 1) };
}

// ── Persistance (survit à la fermeture, à la reconnexion, aux mises à jour ; clé protégée par pwa.ts) ──
type Stockage = { getItem(k: string): string | null; setItem(k: string, v: string): void } | null | undefined;
export function lireIdentite(st?: Stockage): IdentiteVocale {
  try { const s = st === undefined ? (typeof localStorage !== "undefined" ? localStorage : null) : st; return { ...REGLAGES_OFFICIELS, ...JSON.parse(s?.getItem(CLE_IDENTITE) || "{}"), langue: "fr-FR" }; }
  catch { return { ...REGLAGES_OFFICIELS }; }
}
export function ecrireIdentite(id: Partial<IdentiteVocale>, st?: Stockage): IdentiteVocale {
  const s = st === undefined ? (typeof localStorage !== "undefined" ? localStorage : null) : st;
  const n = { ...lireIdentite(s), ...id, langue: "fr-FR" as const };
  try { s?.setItem(CLE_IDENTITE, JSON.stringify(n)); } catch { /* stockage indisponible */ }
  return n;
}

// ── Lecture naturelle : marques, montants, dates, heures (règles pures, testées ; lexique à valider à l'oreille) ──
/** Prononciation des marques : écriture → forme lue. Chaque entrée se valide à l'écoute sur l'iPhone. */
export const PRONONCIATIONS: [RegExp, string][] = [
  [/Bella[’']\s*Studio/gi, "Bella Studio"],
  [/Bella[’']\s*Odyss[ée]e/gi, "Bella Odyssée"],
  [/Bella[’']\s*Secret\s+Home/gi, "Bella Secret Home"],
  [/Bella[’']\s*Food/gi, "Bella Food"],
  [/Bella[’']\s*Even[’']?s/gi, "Bella Events"],
  [/Vil[’']\s*Dor/gi, "Vil d'Or"],
  [/Vilo[’']\s*Assistance/gi, "Vilo Assistance"],
  [/Mo\s+Ti[- ]P[ée]yi/gi, "Mo Ti Péyi"],
  [/Ti[- ]Colibri/gi, "Ti Colibri"],
  [/Ti[- ]Code/gi, "Ti Code"],
  [/\bBSH\b/g, "B S H"],
  [/\bGS[- ]CP\b/g, "G S, C P"],
];
const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
/** Montants, dates et heures lus naturellement ; marques prononcées selon le lexique. */
export function normaliserOral(t: string): string {
  let x = t;
  for (const [re, rep] of PRONONCIATIONS) x = x.replace(re, rep);
  // montants : « 1 250,50 € » → « 1250 euros 50 » ; « 12 € » → « 12 euros »
  x = x.replace(/(\d{1,3}(?:[  .]\d{3})+|\d+)(?:,(\d{1,2}))?\s?€/g, (_m, e: string, c?: string) => {
    const ent = e.replace(/[  .]/g, ""); const cts = c ? (c.length === 1 ? c + "0" : c) : "";
    if (ent === "0" && cts) return `${+cts} centimes`;
    return `${ent} ${ent === "1" || ent === "0" ? "euro" : "euros"}${cts && cts !== "00" ? " " + cts : ""}`;
  });
  // dates : « 16/12/2026 » → « 16 décembre 2026 » ; « 1/12 » → « 1er décembre »
  x = x.replace(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?\b/g, (m, j: string, mo: string, a?: string) => {
    const jn = +j, mn = +mo; if (jn < 1 || jn > 31 || mn < 1 || mn > 12) return m;
    return `${jn === 1 ? "1er" : jn} ${MOIS[mn - 1]}${a ? " " + a : ""}`;
  });
  // heures : « 14h30 », « 14 h 30 », « 14:30 » → « 14 heures 30 » ; « 8h » → « 8 heures » ; « 12h00 » → « 12 heures »
  x = x.replace(/\b([01]?\d|2[0-3])\s?(?:h|H|:)\s?([0-5]\d)?\b(?!\s?%)/g, (_m, h: string, mi?: string) => `${+h} ${+h <= 1 ? "heure" : "heures"}${mi && mi !== "00" ? " " + mi : ""}`);
  return x;
}

/** Prépare le texte pour l'oral : puces, symboles et abréviations lus correctement. */
export function texteOral(t: string): string {
  return normaliserOral(t).replace(/[•·]/g, ",").replace(/›/g, ", puis").replace(/\n+/g, ". ").replace(/€/g, " euros").replace(/\s+/g, " ").replace(/\(\s*\)/g, "").trim();
}

export type ResultatParole = { statut: StatutVoix | "synthese_absente" | "texte_vide"; voix: string | null; motif: string };

export class SyntheseVocale {
  private w: any;
  /** Dernière erreur de lecture signalée par le navigateur (ex. « not-allowed » sur iPhone si le son n'a pas été débloqué). */
  derniereErreur: string | null = null;
  private deverrouillee = false;
  constructor(fenetre?: any) { this.w = fenetre ?? (typeof window !== "undefined" ? window : null); }
  get disponible() { return !!this.w?.speechSynthesis && typeof this.w?.SpeechSynthesisUtterance === "function"; }
  voix(): any[] { try { return this.w?.speechSynthesis?.getVoices?.() || []; } catch { return []; } }
  /** Attend la liste des voix (chargée après coup sur iPhone et Chrome), au plus `delai` ms. */
  chargerVoix(delai = 1500): Promise<any[]> {
    const deja = this.voix(); if (deja.length || !this.disponible) return Promise.resolve(deja);
    return new Promise(res => {
      let fini = false; const s = this.w.speechSynthesis;
      const fin = () => { if (fini) return; fini = true; try { s.removeEventListener?.("voiceschanged", fin); } catch { /* rien */ } res(this.voix()); };
      try { s.addEventListener?.("voiceschanged", fin); } catch { /* rien */ }
      setTimeout(fin, delai);
    });
  }
  /** Parle avec LA voix de Bellaïa. Voix indisponible et secours non autorisé : ne parle pas (statut « indisponible »). */
  async parler(texte: string, r: Partial<IdentiteVocale> & ReglagesVoix, surDebut?: () => void, surFin?: () => void, ton: Ton = "conversation"): Promise<ResultatParole> {
    if (!this.disponible) { surFin?.(); return { statut: "synthese_absente", voix: null, motif: "La synthèse vocale n'est pas disponible sur cet appareil. Réponse écrite affichée." }; }
    if (!texte.trim()) { surFin?.(); return { statut: "texte_vide", voix: null, motif: "" }; }
    const id = { ...REGLAGES_OFFICIELS, ...r };
    const res = resoudreVoix(await this.chargerVoix(), id);
    if (!res.voix) { surFin?.(); return { statut: "indisponible", voix: null, motif: res.motif }; }
    const s = this.w.speechSynthesis; s.cancel();
    const u = new this.w.SpeechSynthesisUtterance(texteOral(texte)); u.lang = "fr-FR"; u.voice = res.voix;
    const p = parametresPourTon(id, ton); u.rate = p.rate; u.pitch = p.pitch; u.volume = p.volume;
    this.derniereErreur = null;
    u.onstart = () => surDebut?.(); u.onend = () => surFin?.();
    u.onerror = (e: any) => { const c = e?.error || "inconnue"; if (c !== "interrupted" && c !== "canceled") this.derniereErreur = c; surFin?.(); };
    s.speak(u); return { statut: res.statut, voix: res.voix.name, motif: res.motif };
  }
  /** iPhone (Safari et application installée) : la synthèse ne parle qu'après un premier énoncé lancé PENDANT un geste.
   *  À appeler de façon synchrone dans le gestionnaire du toucher (micro, sphère, envoi). Énoncé muet, une seule fois. */
  deverrouiller() {
    if (this.deverrouillee || !this.disponible) return;
    try { const u = new this.w.SpeechSynthesisUtterance(" "); u.volume = 0; u.lang = "fr-FR"; this.w.speechSynthesis.speak(u); this.deverrouillee = true; } catch { /* rien */ }
  }
  /** Interrompt immédiatement Bellaïa. */
  interrompre() { try { this.w?.speechSynthesis?.cancel(); } catch { /* rien */ } }
}

let instance: SyntheseVocale | null = null;
/** Point d'entrée UNIQUE des modules de Bellaïa : identité enregistrée, ton adapté, aucune voix choisie localement. */
export function direBellaia(texte: string, o: { ton?: Ton; surDebut?: () => void; surFin?: () => void; fenetre?: any; stockage?: Stockage } = {}): Promise<ResultatParole> {
  const s = o.fenetre ? new SyntheseVocale(o.fenetre) : (instance = instance || new SyntheseVocale());
  return s.parler(texte, lireIdentite(o.stockage), o.surDebut, o.surFin, o.ton);
}
export function interrompreBellaia() { (instance = instance || new SyntheseVocale()).interrompre(); }
/** iPhone : à appeler pendant le toucher, avant une lecture lancée par un module (même instance que direBellaia). */
export function deverrouillerBellaia() { (instance = instance || new SyntheseVocale()).deverrouiller(); }
