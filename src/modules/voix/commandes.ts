// ═══════════════════════════════════════════════════════════
// Bellaïa Voice Studio — commandes vocales (règles pures, tests : tests/unit/t_voix.js)
// Deux modes STRICTEMENT séparés :
//  • DICTÉE : tout ce qui est prononcé devient du texte. Une seule exception, prononcée SEULE et précédée du nom
//    « Bellaïa » : « Bellaïa, mode commande » (ou « Bellaïa, arrête la dictée »). Une phrase d'histoire comme
//    « Léa dit : crée une histoire » reste donc du texte.
//  • COMMANDE : la phrase est interprétée comme une action. Rien n'est ajouté au texte.
// Les actions sensibles (transmettre, ajouter à Mo Ti-Péyi, nouveau document qui remplacerait l'écran) demandent une
// confirmation explicite (« oui » / bouton).
// ═══════════════════════════════════════════════════════════

export type Mode = "dictee" | "commande";
export type Niveau = "PS" | "MS" | "GS" | "CP" | "CE1" | "CE2" | "CM1" | "CM2";
export const NIVEAUX: [Niveau, string, string][] = [
  ["PS", "Petite section", "3-4 ans"], ["MS", "Moyenne section", "4-5 ans"], ["GS", "Grande section", "5-6 ans"], ["CP", "CP", "6-7 ans"],
  ["CE1", "CE1", "7-8 ans"], ["CE2", "CE2", "8-9 ans"], ["CM1", "CM1", "9-10 ans"], ["CM2", "CM2", "10-11 ans"],
];
export type Action =
  | "creer_histoire" | "creer_fiche" | "creer_livre" | "ouvrir_dernier" | "ajouter_personnage" | "nouveau_chapitre"
  | "corriger" | "reformuler" | "simplifier" | "relire" | "repeter_phrase" | "annuler" | "enregistrer"
  | "rechercher_livre" | "ajouter_motipy" | "transmettre_validation" | "mode_dictee" | "mode_commande" | "pause" | "arreter"
  | "ouvrir_derniere_mission" | "lire_corrections" | "accompagner"
  | "definir_titre" | "mission_suivante" | "mission_precedente" | "lister_missions" | "ou_j_en_suis" | "tutoriel" | "tuto_suivant" | "tuto_precedent";
export type Intention = { action: Action; libelle: string; sensible: boolean; niveau?: Niveau; recherche?: string; nom?: string; age?: number; matiere?: string };
export type Resultat = { type: "texte"; texte: string } | { type: "commande"; intention: Intention } | { type: "inconnue"; phrase: string };

export const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[’']/g, " ").replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
// « Bellaïa » tel que les moteurs le transcrivent souvent : bellaia, bella ia, bella ya, bel aya, belaya…
const APPEL = /^(?:ok |dis |he |eh )?(?:bellaia|bella ia|bella ya|bella i a|bel aya|belaya|bellaya|bella yah?)\b\s*/;

const SENSIBLES: Action[] = ["transmettre_validation", "ajouter_motipy", "creer_histoire", "creer_fiche", "creer_livre"];
const LIBELLES: Record<Action, string> = {
  creer_histoire: "Créer une histoire", creer_fiche: "Créer une fiche pédagogique", creer_livre: "Créer un livre", ouvrir_dernier: "Ouvrir mon dernier document",
  ajouter_personnage: "Ajouter un personnage", nouveau_chapitre: "Créer un nouveau chapitre", corriger: "Corriger les fautes", reformuler: "Reformuler",
  simplifier: "Simplifier le vocabulaire", relire: "Relire le texte à voix haute", repeter_phrase: "Répéter la dernière phrase", annuler: "Annuler la dernière modification",
  enregistrer: "Enregistrer mon travail", rechercher_livre: "Rechercher un livre", ajouter_motipy: "Ajouter cette création à Mo Ti-Péyi",
  transmettre_validation: "Transmettre pour validation", mode_dictee: "Passer en mode dictée", mode_commande: "Passer en mode commande", pause: "Mettre en pause", arreter: "Arrêter l'écoute",
  ouvrir_derniere_mission: "Ouvrir ma dernière mission", lire_corrections: "Lire les corrections de la fondatrice", accompagner: "M'accompagner pas à pas",
  definir_titre: "Donner un titre", mission_suivante: "Ouvrir la mission suivante", mission_precedente: "Ouvrir la mission précédente", lister_missions: "Lire la liste de mes missions",
  ou_j_en_suis: "Dire où j'en suis", tutoriel: "Lancer le tutoriel vocal", tuto_suivant: "Étape suivante du tutoriel", tuto_precedent: "Étape précédente du tutoriel",
};
/** Texte libre dicté après un mot-clé (titre, chapitre…), repris dans la phrase ORIGINALE pour garder accents et majuscules. */
export function apres(brut: string, motCle: RegExp): string | undefined {
  const m = brut.match(motCle); if (!m || m.index === undefined) return undefined;
  const t = brut.slice(m.index + m[0].length).replace(/^[\s:,«"']+|[\s.!?»"']+$/g, "").trim();
  return t ? t.charAt(0).toUpperCase() + t.slice(1) : undefined;
}
const NOMBRES_AGE: Record<string, number> = { deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10, onze: 11, douze: 12 };
function ageCommande(p: string): number | undefined {
  const m = p.match(/\b(\d{1,2}) ans?\b/); if (m) return Number(m[1]);
  const w = p.match(/\b(deux|trois|quatre|cinq|six|sept|huit|neuf|dix|onze|douze) ans?\b/); return w ? NOMBRES_AGE[w[1]] : undefined;
}
const MATIERES_CMD: [RegExp, string][] = [[/math|calcul|nombre/, "Mathématiques"], [/francais|lecture|grammaire|conjugaison/, "Français"], [/graphisme|ecriture/, "Graphisme et écriture"], [/decouverte du monde|sciences?/, "Découverte du monde"], [/anglais/, "Anglais"]];
const matiereCommande = (p: string) => MATIERES_CMD.find(([re]) => re.test(p))?.[1];
const inten = (action: Action, extra: Partial<Intention> = {}): Intention => ({ action, libelle: LIBELLES[action], sensible: SENSIBLES.includes(action), ...extra });

const NIV: [RegExp, Niveau][] = [
  [/\bpetite section\b|\bps\b/, "PS"], [/\bmoyenne section\b|\bms\b/, "MS"], [/\bgrande section\b|\bgs\b/, "GS"], [/\bcp\b|\bcours preparatoire\b/, "CP"],
  [/\bce ?1\b|\bce un\b/, "CE1"], [/\bce ?2\b|\bce deux\b/, "CE2"], [/\bcm ?1\b|\bcm un\b/, "CM1"], [/\bcm ?2\b|\bcm deux\b/, "CM2"],
];
export function niveauDe(phrase: string): Niveau | undefined { const p = norm(phrase); return NIV.find(([re]) => re.test(p))?.[1]; }

// Motifs de commande (après normalisation, appel « Bellaïa » retiré). Ordre = priorité.
const MOTIFS: [RegExp, (m: RegExpMatchArray, p: string, brut: string) => Intention][] = [
  [/^(?:passe en |mode )?dictee$|^je (?:veux )?dicte|^reprends? la dictee$/, () => inten("mode_dictee")],
  [/^(?:mets? (?:en )?)?pause$/, () => inten("pause")],
  [/^(?:arrete|stop|arrete d ecouter|arrete l ecoute)$/, () => inten("arreter")],
  [/^(?:cree|creer|fais|nouvelle?) (?:une |un )?fiche\b/, (_m, p) => inten("creer_fiche", { niveau: niveauDe(p), matiere: matiereCommande(p) })],
  [/^(?:cree|creer|fais|nouvelle?) (?:une )?histoire\b/, (_m, p) => inten("creer_histoire", { age: ageCommande(p) })],
  [/^ouvre (?:ma |la )?derniere mission\b|^ouvre mes missions\b/, () => inten("ouvrir_derniere_mission")],
  [/^(?:lis|relis)(?: moi)? (?:les )?(?:corrections|commentaires)\b/, () => inten("lire_corrections")],
  [/^(?:lance |ouvre |demarre |montre moi )?(?:le )?tutoriel\b|^comment (?:ca marche|on fait|faire)\b|^explique moi (?:le studio|comment)/, () => inten("tutoriel")],
  [/^(?:etape )?suivante?$|^etape suivante$/, () => inten("tuto_suivant")],
  [/^(?:etape )?precedente?$|^etape precedente$|^reviens$/, () => inten("tuto_precedent")],
  [/^accompagne moi\b|^aide moi\b|^guide moi\b/, () => inten("accompagner")],
  [/^(?:ouvre |passe a )?(?:la )?mission suivante\b/, () => inten("mission_suivante")],
  [/^(?:ouvre |reviens a )?(?:la )?mission precedente\b/, () => inten("mission_precedente")],
  [/^(?:lis|liste|quelles sont|dis moi)(?: moi)? (?:mes |les )?missions\b/, () => inten("lister_missions")],
  [/^ou (?:j en suis|en est (?:mon|ce) travail|en suis je)\b|^(?:quel est )?(?:mon )?avancement\b/, () => inten("ou_j_en_suis")],
  [/^(?:le )?titre (?:est|sera|c est)\b|^(?:mets|donne|appelle)(?: lui)? (?:le |comme |pour )?titre\b|^(?:intitule|appelle) (?:le |ce |cette |mon |ma )?(?:texte|histoire|fiche|livre)\b/,
    (_m, _p, brut) => inten("definir_titre", { nom: apres(brut, /(?:titre\s+(?:est|sera|c['’]est)|titre|intitul[ée]e?\s+(?:le|ce|cette|mon|ma)?\s*(?:texte|histoire|fiche|livre)|appelle\s+(?:le|ce|cette|mon|ma)?\s*(?:texte|histoire|fiche|livre))\s*/i) })],
  [/^(?:cree|creer|fais|nouveau) (?:un )?livre\b/, () => inten("creer_livre")],
  [/^ouvre (?:mon |le )?dernier (?:document|travail|texte)/, () => inten("ouvrir_dernier")],
  [/^ajoute (?:un )?personnage(?: (?:qui s appelle |nomme |appele )?(.+))?$/, m => inten("ajouter_personnage", { nom: m[1]?.trim() || undefined })],
  [/^(?:cree |ajoute |nouveau |commence )(?:un )?(?:nouveau )?chapitre\b/, (_m, _p, brut) => inten("nouveau_chapitre", { nom: apres(brut, /chapitre\s*(?:intitul[ée]\s*|appel[ée]\s*|qui s['’]appelle\s*|:)?\s*/i) })],
  [/^corrige (?:les |mes )?(?:fautes|le texte|mon texte)?/, () => inten("corriger")],
  [/^reformule\b/, () => inten("reformuler")],
  [/^simplifie\b/, () => inten("simplifier")],
  [/^(?:relis|lis)(?: moi)? (?:le |mon |ma )?(?:texte|histoire|fiche)|^relis moi\b|^lis moi\b/, () => inten("relire")],
  [/^repete (?:la )?derniere phrase/, () => inten("repeter_phrase")],
  [/^annule\b/, () => inten("annuler")],
  [/^(?:enregistre|sauvegarde)\b/, () => inten("enregistrer")],
  [/^(?:recherche|cherche|trouve) (?:un |le )?livre(?: (.+))?$/, m => inten("rechercher_livre", { recherche: m[1]?.trim() || undefined })],
  [/^ajoute (?:cette creation |ce travail |cette fiche |ca )?a mo ti ?peyi\b/, () => inten("ajouter_motipy")],
  [/^(?:transmets|envoie|soumets)\b.*\b(?:validation|valider|fondatrice)\b/, () => inten("transmettre_validation")],
];

/** Interprète une phrase reconnue selon le mode. Ne déclenche jamais d'action en mode dictée hors appel explicite. */
export function interpreter(phrase: string, mode: Mode): Resultat {
  const brut = phrase.trim(); if (!brut) return { type: "inconnue", phrase };
  const p = norm(brut);
  if (mode === "dictee") {
    const m = p.match(APPEL);
    if (m) {
      const reste = p.slice(m[0].length);
      if (/^(?:passe en |active le )?mode commande$|^commande$|^arrete (?:la )?dictee$|^stop dictee$/.test(reste)) return { type: "commande", intention: inten("mode_commande") };
    }
    return { type: "texte", texte: brut };
  }
  const reste = p.replace(APPEL, "").trim();
  for (const [re, f] of MOTIFS) { const m = reste.match(re); if (m) return { type: "commande", intention: f(m, reste, brut) }; }
  return { type: "inconnue", phrase: brut };
}

/** Réponse à une demande de confirmation (voix ou bouton). */
export function confirmation(phrase: string): "oui" | "non" | null {
  const p = norm(phrase);
  if (/^(?:oui|oui oui|confirme|je confirme|d accord|vas y|valide)$/.test(p)) return "oui";
  if (/^(?:non|annule|annuler|pas maintenant|stop)$/.test(p)) return "non";
  return null;
}

export const AIDE_CONVERSATION = [
  "Bellaïa, crée une histoire pour un enfant de cinq ans", "Bellaïa, crée une fiche de mathématiques", "Bellaïa, relis mon histoire", "Bellaïa, corrige mes fautes",
  "Bellaïa, ajoute un personnage", "Bellaïa, simplifie cette consigne", "Bellaïa, ouvre ma dernière mission", "Bellaïa, lis-moi les corrections de la fondatrice",
  "Bellaïa, enregistre mon travail", "Bellaïa, transmets mon travail pour validation", "Bellaïa, accompagne-moi",
  "Bellaïa, le titre est Le voyage de Ti-Colibri", "Bellaïa, nouveau chapitre intitulé La forêt", "Bellaïa, lis mes missions", "Bellaïa, mission suivante",
  "Bellaïa, où j'en suis ?", "Bellaïa, lance le tutoriel",
];
export const AIDE_COMMANDES = [
  "Bellaïa, crée une histoire", "Crée une fiche de Grande Section", "Ouvre mon dernier document", "Ajoute un personnage", "Crée un nouveau chapitre",
  "Corrige les fautes", "Reformule ce paragraphe", "Simplifie le vocabulaire", "Relis-moi le texte", "Répète la dernière phrase",
  "Annule la dernière modification", "Enregistre mon travail", "Recherche un livre", "Ajoute cette création à Mo Ti-Péyi", "Transmets cette fiche pour validation",
];
