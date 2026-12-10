// ═══════════════════════════════════════════════════════════
// Bellaïa Core — moteur vocal commun, volet SYNTHÈSE (voix de Bellaïa). Complète moteurVocal.ts (reconnaissance) :
// même moteur, pas un troisième. Synthèse de l'appareil (gratuite) ; aucune voix payante sans autorisation.
// Voix : féminine, française, la plus naturelle disponible sur l'appareil (voix « améliorées » d'iOS en priorité).
// Testé : tests/unit/t_assistant_memoire.js (choix de la voix).
// ═══════════════════════════════════════════════════════════

export type ReglagesVoix = { vitesse: number; tonalite: number; volume: number; voix?: string | null };
export const REGLAGES_DEFAUT: ReglagesVoix = { vitesse: 1, tonalite: 1.05, volume: 1, voix: null };

/** Voix féminines françaises connues (iOS, macOS, Android, Windows, Chrome). */
const FEMININES = /(amelie|amélie|audrey|aurelie|aurélie|marie|celine|céline|julie|hortense|denise|eloise|éloïse|lea|léa|virginie|chantal|google français|francais.*female|female)/i;
const MASCULINES = /(thomas|nicolas|daniel|henri|paul|claude|jacques|male\b)/i;

export function choisirVoix<V extends { name: string; lang: string; localService?: boolean }>(voix: V[], preferee?: string | null): V | null {
  const fr = voix.filter(v => /^fr(-|_|$)/i.test(v.lang));
  if (preferee) { const p = fr.find(v => v.name === preferee); if (p) return p; }
  const score = (v: V) => (FEMININES.test(v.name) ? 10 : 0) - (MASCULINES.test(v.name) ? 10 : 0) + (/(enhanced|améliorée|premium|natural|neural)/i.test(v.name) ? 4 : 0) + (/fr-FR/i.test(v.lang) ? 2 : 0) + (v.localService ? 1 : 0);
  return fr.sort((a, b) => score(b) - score(a))[0] || null;
}
export function voixFeminines<V extends { name: string; lang: string }>(voix: V[]): V[] { return voix.filter(v => /^fr/i.test(v.lang) && !MASCULINES.test(v.name)); }

/** Prépare le texte pour l'oral : puces, symboles et abréviations lus correctement. */
export function texteOral(t: string): string {
  return t.replace(/[•·]/g, ",").replace(/›/g, ", puis").replace(/\n+/g, ". ").replace(/€/g, " euros").replace(/\s+/g, " ").replace(/\(\s*\)/g, "").trim();
}

export class SyntheseVocale {
  private w: any;
  constructor(fenetre?: any) { this.w = fenetre ?? (typeof window !== "undefined" ? window : null); }
  get disponible() { return !!this.w?.speechSynthesis && typeof this.w?.SpeechSynthesisUtterance === "function"; }
  voix(): any[] { try { return this.w?.speechSynthesis?.getVoices?.() || []; } catch { return []; } }
  /** Parle ; surFin est appelé à la fin ou à l'interruption. Retourne false si la synthèse est absente. */
  parler(texte: string, r: ReglagesVoix, surDebut?: () => void, surFin?: () => void): boolean {
    if (!this.disponible || !texte.trim()) { surFin?.(); return false; }
    const s = this.w.speechSynthesis; s.cancel();
    const u = new this.w.SpeechSynthesisUtterance(texteOral(texte)); u.lang = "fr-FR";
    const v = choisirVoix(this.voix(), r.voix); if (v) u.voice = v;
    u.rate = Math.min(1.6, Math.max(0.6, r.vitesse)); u.pitch = Math.min(1.6, Math.max(0.6, r.tonalite)); u.volume = Math.min(1, Math.max(0, r.volume));
    u.onstart = () => surDebut?.(); u.onend = () => surFin?.(); u.onerror = () => surFin?.();
    s.speak(u); return true;
  }
  /** Interrompt immédiatement Bellaïa. */
  interrompre() { try { this.w?.speechSynthesis?.cancel(); } catch { /* rien */ } }
}
