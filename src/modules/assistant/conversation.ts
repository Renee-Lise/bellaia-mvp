// ═══════════════════════════════════════════════════════════
// Bellaïa Voice : contexte de conversation limité (15/12/2026, dossier de corrections, P1 Voice).
// « Détaille », « continue », « répète », « commence par les commandes », « et les stocks ? » s'appuient sur la DERNIÈRE
// réponse utile (le « fil »), conservé 10 minutes et uniquement en mémoire de l'écran (jamais enregistré, jamais envoyé).
// Règles pures, sans IA ni crédit. Testé : tests/unit/t_conversation.js
// Distingue aussi une demande non comprise (ce n'est pas une panne) d'une erreur technique (réseau, lecture, exception).
// ═══════════════════════════════════════════════════════════

/** Rubriques reconnues à la voix (mêmes clés que les rubriques du brief). */
export type CleRubrique = "nouveautes" | "rendez_vous" | "commandes" | "missions" | "echeances" | "retards" | "stocks" | "anomalies" | "decisions" | "opportunites";
export const LIBELLE_RUBRIQUE: Record<CleRubrique, string> = {
  nouveautes: "les nouveautés", rendez_vous: "les rendez-vous", commandes: "les commandes", missions: "les missions", echeances: "les échéances",
  retards: "les retards", stocks: "les stocks", anomalies: "les anomalies", decisions: "les décisions", opportunites: "les opportunités",
};
const RUBRIQUES: [RegExp, CleRubrique][] = [
  [/\b(nouveautes?|notifications?|nouveaux comptes?|nouveaux inscrits?|candidatures?)\b/, "nouveautes"],
  [/\b(rendez ?vous|rdv|agenda|reservations?)\b/, "rendez_vous"],
  [/\bcommandes?\b/, "commandes"],
  [/\bretards?\b|\ben retard\b/, "retards"],
  [/\bmissions?\b|\btaches?\b/, "missions"],
  [/\becheances?\b|\bdates? limites?\b/, "echeances"],
  [/\bstocks?\b|\bruptures?\b/, "stocks"],
  [/\banomalies?\b|\bproblemes?\b/, "anomalies"],
  [/\bdecisions?\b|\bpriorites?\b|\burgences?\b/, "decisions"],
  [/\bopportunites?\b/, "opportunites"],
];
/** Rubrique citée dans une phrase déjà normalisée (minuscules, sans accents). */
export function rubriqueDe(s: string): CleRubrique | null { return RUBRIQUES.find(([re]) => re.test(s))?.[1] ?? null; }

export type NatureSuite = "detailler" | "continuer" | "repeter" | "commencer_par" | "seulement";
export type DemandeSuite = { nature: NatureSuite; rubrique?: CleRubrique };

/** Reconnaît une relance qui dépend de la réponse précédente. Phrase déjà normalisée, sans l'appel « Bellaïa ». */
export function demandeSuite(s: string): DemandeSuite | null {
  if (/^(repete|repetes|redis|redit|tu peux repeter|peux tu repeter|repete s il te plait|redis le|pardon|comment|quoi|j ai pas compris|je n ai pas compris|je n ai pas entendu)$/.test(s)) return { nature: "repeter" };
  // Formulations plus libres (recette iPhone du 21/12) : « Tu peux répéter s'il te plaît ? », « Redis-moi ça », « Encore une fois », « Reprends ».
  if (s.split(" ").length <= 7 && /^(?:(?:est ce que )?(?:tu )?(?:peux|pourrais|veux)(?: tu)? (?:me )?)?(?:repete[rsz]?|redi[rst]e?|reprend[s]?|reprendre|encore une fois|une fois de plus)\b(?! (?:la liste|tout|les?|la|des) )/.test(s)) return { nature: "repeter" };
  if (/^(detaille|detailles|detailler|developpe|precise|plus de details?|donne (moi )?(plus de |les )?details?|en detail|dis m en plus|dis moi en plus|explique|explique moi|c est a dire|lesquel(le)?s|lesquels|tout|lis tout|lis moi tout|la liste complete|tout le detail)$/.test(s)) return { nature: "detailler" };
  if (/^(continue|continues|la suite|et la suite|et ensuite|et apres|ensuite|suivant|suite|encore|vas y|vas y continue|continue s il te plait|quoi d autre|autre chose|et quoi d autre)$/.test(s)) return { nature: "continuer" };
  const debut = s.match(/^(?:commence|commencons|commencer|on commence|tu commences?|d abord|en premier)\s+(?:par\s+)?(.+)$/);
  if (debut) { const r = rubriqueDe(debut[1]); if (r) return { nature: "commencer_par", rubrique: r }; }
  // « Et les commandes ? », « seulement les stocks », « juste les rendez-vous », « parle-moi des missions »
  const seul = s.match(/^(?:et|seulement|juste|uniquement|que|parle moi|dis moi|lis moi|lis)?\s*(?:des |de |les |la |le |mes |du )?(.{3,40})$/);
  if (seul && /^(et|seulement|juste|uniquement|que|parle moi|dis moi|lis moi|lis)\b/.test(s)) {
    const r = rubriqueDe(seul[1]); if (r && seul[1].split(" ").length <= 4) return { nature: "seulement", rubrique: r };
  }
  return null;
}

/** Une rubrique gardée dans le fil : ses lignes complètes et combien ont déjà été lues. */
export type SectionFil = { cle: string; titre: string; lignes: string[]; lues: number; indisponible?: boolean };
export type Fil = {
  origine: "brief" | "consulter";
  titre: string;
  texte: string;                 // texte effectivement lu
  sections?: SectionFil[];       // brief : toutes les lignes, même celles non lues
  ouvrir?: { page: string; libelle: string };
  le: number;                    // horodatage (ms) de la dernière relance
  lu?: number;                   // horodatage (ms) de la lecture des données
};
export const DUREE_FIL_MS = 10 * 60 * 1000;
export function filValide(f: Fil | null | undefined, maintenant: number): f is Fil { return !!f && maintenant - f.le >= 0 && maintenant - f.le <= DUREE_FIL_MS; }

const puce = (l: string[]) => "• " + l.join("\n• ");
function texteSection(s: SectionFil, depuis = 0): string {
  if (s.indisponible) return `${s.titre} : données indisponibles (lecture impossible ; ce n'est pas « zéro »).`;
  const reste = s.lignes.slice(depuis);
  if (!s.lignes.length) return `${s.titre} : rien dans les données lues.`;
  if (!reste.length) return `${s.titre} : tout a déjà été lu.`;
  return `${s.titre} :\n${puce(reste)}`;
}

export type ReponseSuite = { texte: string; fil?: Fil; ouvrir?: { page: string; libelle: string }; sansContexte?: boolean };

/**
 * Répond à une relance à partir du fil. Renvoie `sansContexte` quand rien de récent ne permet d'y répondre :
 * l'appelant peut alors recalculer le brief (rubrique citée) ou le dire honnêtement.
 */
export function repondreSuite(d: DemandeSuite, fil: Fil | null | undefined, dernier: string | null | undefined, maintenant: number): ReponseSuite {
  if (d.nature === "repeter") {
    if (dernier) return { texte: dernier };
    return { texte: "Je n'ai encore rien dit à répéter.", sansContexte: true };
  }
  if (!filValide(fil, maintenant)) {
    return { texte: "Je n'ai pas de réponse récente à poursuivre (au-delà de 10 minutes, je repars de zéro). Dites par exemple « mon brief », « commandes en cours » ou « aide ».", sansContexte: true };
  }
  const maj = (f: Fil): Fil => ({ ...f, le: maintenant });
  if (fil.origine === "brief" && fil.sections) {
    const secs = fil.sections;
    if (d.rubrique) {
      const s = secs.find(x => x.cle === d.rubrique);
      const autres = secs.filter(x => x !== s && !x.indisponible && x.lignes.length > 0);
      if (!s) return { texte: `${cap(LIBELLE_RUBRIQUE[d.rubrique])} ne font pas partie du brief.`, fil: maj(fil) };
      const lu = heureCayenne(fil.lu ?? fil.le);
      const corps = texteSection(s) + (lu && fil.texte ? `\n(Données lues à ${lu}.)` : "");
      const suite = d.nature === "commencer_par" && autres.length ? `\n\nEnsuite : ${autres.map(x => `${x.titre} (${x.lignes.length})`).join(", ")}. Dites « continue » pour la suite.` : "";
      // « Commence par » : les autres rubriques sont remises à zéro pour être lues ensuite en entier
      const apres = secs.map(x => (x === s ? { ...x, lues: x.lignes.length } : d.nature === "commencer_par" ? { ...x, lues: 0 } : x));
      return { texte: corps + suite, fil: maj({ ...fil, sections: apres, texte: corps + suite }) };
    }
    // détailler / continuer : ce qui n'a pas encore été lu
    const restantes = secs.filter(x => !x.indisponible && x.lignes.length > x.lues);
    if (!restantes.length) return { texte: d.nature === "detailler" ? `J'ai déjà tout lu : le brief ne contient pas d'autre élément.${fil.ouvrir ? ` Je peux ouvrir ${fil.ouvrir.libelle}.` : ""}` : "C'est tout pour le brief.", fil: maj(fil) };
    const texte = restantes.map(x => texteSection(x, x.lues)).join("\n\n");
    const sections = secs.map(x => ({ ...x, lues: x.lignes.length }));
    return { texte, fil: maj({ ...fil, sections, texte }) };
  }
  // Consultation : le moteur interne a déjà tout lu ; on ne fabrique pas de détail.
  if (d.rubrique) return { texte: "", sansContexte: true };
  if (d.nature === "detailler") return { texte: `${fil.titre} : je vous ai donné tout ce que j'ai lu.${fil.ouvrir ? ` Pour le détail complet, j'ouvre ${fil.ouvrir.libelle} si vous le souhaitez.` : ""}`, ouvrir: fil.ouvrir, fil: maj(fil) };
  return { texte: `C'est tout pour ${fil.titre.toLowerCase()}.`, fil: maj(fil) };
}
const heureCayenne = (ms: number) => { try { return new Intl.DateTimeFormat("fr-FR", { timeZone: "America/Cayenne", hour: "2-digit", minute: "2-digit" }).format(new Date(ms)).replace(":", " h "); } catch { return ""; } };
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/** Fil d'un brief : chaque rubrique garde toutes ses lignes ; `max` lignes ont été lues par rubrique. */
export function filDuBrief(sections: { cle: string; titre: string; etat: string; elements: { texte: string }[] }[], texte: string, max: number, maintenant: number): Fil {
  return {
    origine: "brief", titre: "Brief du jour", texte, le: maintenant, lu: maintenant, ouvrir: { page: "brief", libelle: "le brief du jour" },
    sections: sections.map(s => ({ cle: s.cle, titre: s.titre, lignes: s.elements.map(e => e.texte), lues: Math.min(max, s.elements.length), ...(s.etat === "indisponible" ? { indisponible: true } : {}) })),
  };
}

// ─── Demande non comprise ≠ erreur technique ───
/** Réponse à une demande non comprise : ce n'est PAS une panne ; aucune mention de budget. */
export function texteIncompris(phrase: string): string {
  const p = phrase.trim().replace(/\s+/g, " ").slice(0, 80);
  return `Je n'ai pas compris${p ? ` « ${p} »` : " cette demande"}. Ce n'est pas une panne : cette demande ne fait pas encore partie de ce que je sais faire. Essayez par exemple « mon brief », « commandes en cours », « ouvre BSH », ou dites « aide ».`;
}
/** Message d'erreur technique (réseau, lecture, exception) : jamais présenté comme une incompréhension. */
export function texteErreurTechnique(e: unknown, enLigne: boolean): string {
  if (!enLigne) return "Problème de connexion : l'appareil est hors ligne. Votre demande est bien comprise, mais je ne peux pas lire les données. Rien n'a été modifié ; réessayez une fois la connexion revenue.";
  const m = String((e as any)?.message || e || "").toLowerCase();
  if (/401|403|jwt|session|autoris/.test(m)) return "Problème technique : votre session a expiré ou n'a pas les droits de lecture. Reconnectez-vous puis réessayez. Rien n'a été modifié.";
  if (/fetch|network|reseau|réseau|timeout|failed to|load failed|5\d\d/.test(m)) return "Problème technique : le serveur n'a pas répondu. Votre demande est bien comprise ; rien n'a été modifié. Réessayez dans un instant.";
  return "Problème technique : une erreur interne m'a empêchée de répondre. Votre demande n'est pas en cause ; rien n'a été modifié. Réessayez, et si cela persiste, ouvrez Paramètres → Diagnostic.";
}

// ── Relance courte qui complète la demande précédente (« Et demain ? » après « Quels sont mes rendez-vous aujourd'hui ? ») ──
const PERIODES = /\b(aujourd hui|ce jour|apres demain|demain|hier|ce soir|ce matin|cet apres midi|cette semaine|la semaine prochaine|semaine prochaine|ce mois ci|ce mois|le mois prochain|ce week end|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)\b/;
const PERIODES_ECRITES = /\b(aujourd['’ ]hui|ce jour|apr[eè]s[- ]demain|demain|hier|ce soir|ce matin|cet apr[eè]s[- ]midi|cette semaine|la semaine prochaine|semaine prochaine|ce mois[- ]ci|ce mois|le mois prochain|ce week[- ]end|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)\b/i;
const ECRITURE: Record<string, string> = { "aujourd hui": "aujourd'hui", "apres demain": "après-demain", "cet apres midi": "cet après-midi", "ce mois ci": "ce mois-ci", "ce week end": "ce week-end", "semaine prochaine": "la semaine prochaine" };
/** `precedente` : la demande précédente TELLE QU'ÉCRITE (accents, traits d'union conservés) ; `relance` : phrase normalisée.
 *  Renvoie la demande précédente avec la nouvelle période, ou null si la relance ne s'y prête pas (aucune invention). */
export function completerRelance(precedente: string | null | undefined, relance: string): string | null {
  if (!precedente) return null;
  const m = relance.match(/^et (?:pour |pour la |pour le |la |le |les )?(.{3,40})$/); if (!m) return null;
  const nouveau = m[1].trim(); if (nouveau.split(" ").length > 4) return null;
  const per = nouveau.match(PERIODES); if (!per) return null;
  const ecrit = ECRITURE[per[1]] || per[1];
  const base = precedente.replace(/\s*[?.!]+\s*$/, "");
  return PERIODES_ECRITES.test(base) ? base.replace(PERIODES_ECRITES, ecrit) : `${base} ${ecrit}`;
}
