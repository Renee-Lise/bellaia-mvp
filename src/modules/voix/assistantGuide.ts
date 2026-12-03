// ═══════════════════════════════════════════════════════════
// Bellaïa Voice Studio — accompagnement vocal guidé (règles pures, tests : tests/unit/t_voix.js)
// Bellaïa pose les questions une par une (lues à voix haute), l'assistante répond à la voix ou au clavier.
// • Aucune intelligence artificielle : Bellaïa ne « répond » pas, elle QUESTIONNE et RANGE les réponses.
//   Rien n'est inventé : une réponse absente reste « à compléter ».
// • Chaque réponse est marquée comme IDÉE DE L'ASSISTANTE ; la rubrique « propositions de l'IA » reste vide
//   tant qu'aucun moteur d'IA n'est autorisé.
// • Sécurité : une réponse est toujours du TEXTE. Une phrase comme « Bellaïa, transmets mon travail » prononcée
//   pendant l'accompagnement est rangée comme réponse, jamais exécutée.
// ═══════════════════════════════════════════════════════════
import { norm, NIVEAUX } from "./commandes";

export type Question = { cle: string; question: string; aide: string; facultatif?: boolean; type?: "age" | "texte" | "liste" };
export const SCRIPTS: Record<"histoire" | "fiche", { titre: string; questions: Question[] }> = {
  histoire: {
    titre: "Création d'une histoire",
    questions: [
      { cle: "age", question: "Pour quel âge est cette histoire ?", aide: "Par exemple : cinq ans.", type: "age" },
      { cle: "personnages", question: "Qui sont les personnages ?", aide: "Dites leurs noms et qui ils sont.", type: "liste" },
      { cle: "lieu", question: "Où se passe l'histoire ?", aide: "Par exemple : dans un village de Guyane, au bord du fleuve." },
      { cle: "theme", question: "De quoi parle l'histoire ? Quel est son thème ?", aide: "Par exemple : l'amitié, le partage, la peur du noir." },
      { cle: "deroulement", question: "Racontez le déroulement : que se passe-t-il ?", aide: "Le début, le problème, ce que font les personnages." },
      { cle: "dialogues", question: "Voulez-vous ajouter des dialogues ? Dites ce que disent les personnages.", aide: "Vous pouvez dire « passe ».", facultatif: true },
      { cle: "chapitres", question: "Combien de chapitres, ou quelles grandes parties ?", aide: "Par exemple : trois chapitres.", facultatif: true },
      { cle: "fin", question: "Comment se termine l'histoire ?", aide: "La fin, et ce que l'enfant retient." },
      { cle: "titre", question: "Quel titre donnez-vous à l'histoire ?", aide: "Vous pourrez le changer plus tard." },
      { cle: "illustrations", question: "Quelles illustrations imaginez-vous ?", aide: "Les scènes à dessiner. Vous pouvez dire « passe ».", facultatif: true },
      { cle: "narration", question: "Faut-il prévoir une narration audio ?", aide: "Oui ou non. Vous pouvez dire « passe ».", facultatif: true },
    ],
  },
  fiche: {
    titre: "Création d'une fiche pédagogique",
    questions: [
      { cle: "niveau", question: "Pour quel niveau ? De la petite section au CM2.", aide: "Par exemple : grande section." },
      { cle: "matiere", question: "Quelle matière ou quel domaine ?", aide: "Par exemple : mathématiques, graphisme, découverte du monde." },
      { cle: "objectif", question: "Quel est l'objectif de la fiche ?", aide: "Ce que l'élève doit savoir faire. Ne citez une compétence officielle que si vous avez la source." },
      { cle: "consigne", question: "Dictez la consigne pour l'élève.", aide: "Une phrase courte, adaptée à l'âge." },
      { cle: "exercices", question: "Décrivez les exercices.", aide: "Par exemple : relier, colorier, compter, écrire." },
      { cle: "illustrations", question: "Quelles illustrations faut-il ?", aide: "Elles doivent être exactes. Vous pouvez dire « passe ».", facultatif: true },
      { cle: "decoupage", question: "Y a-t-il des éléments à découper ?", aide: "Vous pouvez dire « passe ».", facultatif: true },
      { cle: "ecriture", question: "Faut-il des lignes d'écriture ?", aide: "En cursive scolaire, lettres liées. Vous pouvez dire « passe ».", facultatif: true },
      { cle: "corrige", question: "Dictez le corrigé. Il sera rangé à part.", aide: "Vous pouvez dire « passe » et le faire plus tard.", facultatif: true },
      { cle: "titre", question: "Quel titre donnez-vous à la fiche ?", aide: "Vous pourrez le changer plus tard." },
    ],
  },
};

export type Reponse = { texte: string; origine: "assistante"; date: string };
export type EtatGuide = { script: "histoire" | "fiche"; index: number; reponses: Record<string, Reponse>; passees: string[]; termine: boolean };

const NOMBRES: Record<string, number> = { deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10, onze: 11, douze: 12 };
export function ageDe(texte: string): number | null {
  const p = norm(texte);
  const m = p.match(/\b(\d{1,2})\s*ans?\b/) || p.match(/\b(\d{1,2})\b/); if (m) { const n = Number(m[1]); return n >= 2 && n <= 18 ? n : null; }
  for (const [mot, n] of Object.entries(NOMBRES)) if (new RegExp(`\\b${mot}\\b`).test(p)) return n;
  return null;
}
const MATIERES: [RegExp, string][] = [
  [/math|calcul|nombre|compter|numeration/, "Mathématiques"], [/francais|lecture|lire|conjugaison|grammaire|vocabulaire/, "Français"], [/graphisme|ecriture|ecrire/, "Graphisme et écriture"],
  [/decouverte du monde|questionner le monde|sciences?/, "Découverte du monde"], [/anglais/, "Anglais"], [/arts?|dessin|coloriage|plastique/, "Arts plastiques"], [/musique|chant/, "Musique"],
];
export function matiereDe(texte: string): string | null { const p = norm(texte); return MATIERES.find(([re]) => re.test(p))?.[1] || null; }

export function demarrer(script: "histoire" | "fiche", prerempli: Record<string, string> = {}, date = new Date().toISOString()): EtatGuide {
  const reponses: Record<string, Reponse> = {};
  for (const [k, v] of Object.entries(prerempli)) if (v) reponses[k] = { texte: v, origine: "assistante", date };
  const e: EtatGuide = { script, index: 0, reponses, passees: [], termine: false };
  return avancer(e);
}
function avancer(e: EtatGuide): EtatGuide {
  const q = SCRIPTS[e.script].questions; let i = e.index;
  while (i < q.length && e.reponses[q[i].cle]) i++;
  return { ...e, index: i, termine: i >= q.length };
}
export function questionCourante(e: EtatGuide): Question | null { return e.termine ? null : SCRIPTS[e.script].questions[e.index] || null; }
export const progression = (e: EtatGuide) => ({ n: Math.min(e.index + 1, SCRIPTS[e.script].questions.length), total: SCRIPTS[e.script].questions.length });

export type Effet = "enregistre" | "passe" | "precedent" | "repete" | "termine" | "refus_passer" | "vide";
/** Traite une réponse (voix ou clavier). Mots de pilotage : « passe », « précédent », « répète », « termine ». */
export function repondre(e: EtatGuide, texte: string, date = new Date().toISOString()): { etat: EtatGuide; effet: Effet } {
  const q = questionCourante(e); const p = norm(texte);
  if (!q) return { etat: e, effet: "termine" };
  if (!p) return { etat: e, effet: "vide" };
  if (/^(repete|redis|repete la question)$/.test(p)) return { etat: e, effet: "repete" };
  if (/^(precedent|reviens|retour|question precedente)$/.test(p)) {
    const i = Math.max(0, e.index - 1); const cle = SCRIPTS[e.script].questions[i].cle; const reponses = { ...e.reponses }; delete reponses[cle];
    return { etat: { ...e, index: i, reponses, termine: false }, effet: "precedent" };
  }
  if (/^(termine|c est fini|fini|j ai fini|stop)$/.test(p)) return { etat: { ...e, termine: true }, effet: "termine" };
  if (/^(passe|je passe|suivant|je ne sais pas|plus tard)$/.test(p)) {
    if (!q.facultatif) {
      // Une réponse obligatoire peut aussi être laissée « à compléter » : on avance, en le notant.
      return { etat: avancer({ ...e, passees: [...e.passees, q.cle], reponses: { ...e.reponses, [q.cle]: { texte: "", origine: "assistante", date } } }), effet: "refus_passer" };
    }
    return { etat: avancer({ ...e, passees: [...e.passees, q.cle], reponses: { ...e.reponses, [q.cle]: { texte: "", origine: "assistante", date } } }), effet: "passe" };
  }
  return { etat: avancer({ ...e, reponses: { ...e.reponses, [q.cle]: { texte: texte.trim(), origine: "assistante", date } } }), effet: "enregistre" };
}

export const A_COMPLETER = "[à compléter]";
/** Document structuré : idées de l'assistante (marquées), manques signalés, aucune proposition d'IA inventée. */
export function plan(e: EtatGuide): string {
  const v = (k: string) => e.reponses[k]?.texte?.trim() || A_COMPLETER;
  const lignes: string[] = [];
  if (e.script === "histoire") {
    const age = ageDe(e.reponses.age?.texte || "");
    lignes.push(`Titre : ${v("titre")}`, `Âge du lecteur : ${age ? `${age} ans` : v("age")}`, `Personnages : ${v("personnages")}`, `Lieu : ${v("lieu")}`, `Thème : ${v("theme")}`,
      "", "Déroulement :", v("deroulement"), "", `Dialogues : ${v("dialogues")}`, `Chapitres : ${v("chapitres")}`, "", "Fin :", v("fin"),
      "", `Illustrations : ${v("illustrations")}`, `Narration audio : ${v("narration")}`);
  } else {
    const niv = NIVEAUX.find(n => norm(e.reponses.niveau?.texte || "").includes(norm(n[1])) || norm(e.reponses.niveau?.texte || "").split(" ").includes(n[0].toLowerCase()));
    lignes.push(`Titre : ${v("titre")}`, `Niveau : ${niv ? `${niv[1]} (${niv[0]}) · âge indicatif ${niv[2]}` : v("niveau")}`, `Matière : ${matiereDe(e.reponses.matiere?.texte || "") || v("matiere")}`,
      `Objectif : ${v("objectif")} (source officielle à citer si une compétence est mentionnée)`, "", "Consigne :", v("consigne"), "", "Exercices :", v("exercices"),
      "", `Illustrations : ${v("illustrations")}`, `Éléments à découper : ${v("decoupage")}`, `Lignes d'écriture : ${e.reponses.ecriture?.texte ? `${e.reponses.ecriture.texte} (cursive scolaire, lettres liées)` : A_COMPLETER}`,
      "", `Corrigé (document séparé) : ${v("corrige")}`);
  }
  lignes.push("", "— Provenance —", "Idées de l'assistante : toutes les réponses ci-dessus (dictées ou écrites).", "Propositions de l'intelligence artificielle : aucune (aucun moteur d'IA activé).");
  return lignes.join("\n");
}
