// ═══════════════════════════════════════════════════════════
// Bellaïa Core — moteur vocal COMMUN (reconnaissance du navigateur), réutilisable par tous les pôles :
// Voice Studio (Éditions), dictée de recettes (Food), agenda (BSH), assistant (Core)…
// • Une seule responsabilité : ouvrir / fermer la reconnaissance et remonter les résultats.
//   La politique (pause sur interruption, relances, sauvegarde) reste dans la session du module appelant
//   (src/modules/voix/session.ts) ; les commandes dans sa grammaire (src/modules/voix/commandes.ts).
// • Jamais démarré sans appel explicite (geste de l'utilisatrice) ; « arreter » coupe sans relance.
// • Aucune dépense : n'utilise que la reconnaissance fournie par le navigateur. Tests : tests/unit/t_voix.js
// ═══════════════════════════════════════════════════════════

export type RappelsMoteur = {
  /** Texte reconnu : provisoire (affichage en direct, peut être vide) ou définitif (phrase confirmée). */
  resultat: (texte: string, definitif: boolean) => void;
  /** Code d'erreur de la Web Speech API (« not-allowed », « network », « no-speech »…). */
  erreur: (code: string) => void;
  /** Fin de l'écoute décidée par le moteur (silence, limite) — pas par un appel à arreter(). */
  fin: () => void;
};

export function constructeurReconnaissance(w: any = typeof window !== "undefined" ? window : null): any {
  return w?.SpeechRecognition || w?.webkitSpeechRecognition || null;
}

export class MoteurVocal {
  private rec: any = null;
  constructor(private rappels: RappelsMoteur, private langue = "fr-FR", private fenetre?: any) {}
  private get w() { return this.fenetre ?? (typeof window !== "undefined" ? window : null); }
  get disponible(): boolean { return !!constructeurReconnaissance(this.w); }
  get actif(): boolean { return !!this.rec; }

  /** Ouvre une écoute. Retourne false si la reconnaissance est absente ou refuse de démarrer. */
  demarrer(): boolean {
    const SR = constructeurReconnaissance(this.w); if (!SR) return false;
    this.arreter();
    const rec = new SR(); rec.lang = this.langue; rec.continuous = true; rec.interimResults = true; rec.maxAlternatives = 1;
    rec.onresult = (e: any) => {
      // Définitifs : seulement les nouveaux (depuis resultIndex). Provisoire : TOUS les segments non définitifs de la liste,
      // car Safari iOS laisse les segments précédents provisoires (sinon le début de la phrase était perdu, P0 du 21/12).
      for (let i = e.resultIndex; i < e.results.length; i++) { const r = e.results[i]; if (r?.isFinal) this.rappels.resultat(r?.[0]?.transcript || "", true); }
      let provisoire = "";
      for (let i = 0; i < e.results.length; i++) { const r = e.results[i]; if (!r?.isFinal) provisoire += (provisoire && !/^\s/.test(r?.[0]?.transcript || "") ? " " : "") + (r?.[0]?.transcript || ""); }
      this.rappels.resultat(provisoire.replace(/\s+/g, " ").trim(), false);
    };
    rec.onerror = (e: any) => this.rappels.erreur(e?.error || "inconnue");
    rec.onend = () => { if (this.rec === rec) { this.rec = null; this.rappels.fin(); } };
    this.rec = rec;
    try { rec.start(); return true; } catch { this.rec = null; return false; }
  }

  /** Ferme l'écoute sans déclencher « fin » (aucune relance). */
  arreter(): void {
    const r = this.rec; this.rec = null; if (!r) return;
    r.onend = null; r.onresult = null; r.onerror = null;
    try { r.stop(); } catch { try { r.abort?.(); } catch {} }
  }
}
