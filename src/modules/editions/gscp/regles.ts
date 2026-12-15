// Mon grand cahier GS-CP (Bella'Studio Éditions) : règles pures, sans accès réseau (14/12/2026).
// • Séparation PUBLIC / PRIVÉ par LISTE BLANCHE et par type d'exercice : tout type inconnu ou non transposé
//   devient « pdf » (aucune donnée exposée), jamais l'inverse.
// • Vérification des réponses côté serveur seulement : le client enfant ne reçoit que vrai/faux par élément.
// • Aucune correction automatique inventée pour l'écriture, le graphisme, l'oral ou les réponses libres
//   (« observation » par l'adulte).
// Le dépôt est public : AUCUN contenu du cahier dans ce fichier (les données viennent du dossier privé).

export const COLLECTION_ID = "bellastudio-gscp-v1";
export const NB_FICHES_V1 = 117;

/** Trois parcours (niveaux de la V1). */
export const PARCOURS = [
  { code: "GS", libelle: "Grande section" },
  { code: "GS-CP", libelle: "Passerelle GS-CP" },
  { code: "CP", libelle: "CP" },
] as const;
export type Parcours = typeof PARCOURS[number]["code"];

/** Les 20 domaines demandés (regroupement des activités). */
export const DOMAINES = [
  "alphabet", "phonologie", "lecture", "comprehension", "langage", "ecriture", "graphisme", "numeration", "calcul",
  "problemes", "monnaie", "geometrie", "espace", "grandeurs", "logique", "monde", "jeux", "fetes", "comptines", "evaluations",
] as const;
export type Domaine = typeof DOMAINES[number];
export const LIBELLE_DOMAINE: Record<Domaine, string> = {
  alphabet: "Alphabet", phonologie: "Phonologie", lecture: "Lecture", comprehension: "Compréhension", langage: "Langage",
  ecriture: "Écriture", graphisme: "Graphisme", numeration: "Numération", calcul: "Calcul", problemes: "Problèmes",
  monnaie: "Monnaie", geometrie: "Géométrie", espace: "Espace", grandeurs: "Grandeurs", logique: "Logique",
  monde: "Explorer le monde", jeux: "Jeux", fetes: "Fêtes", comptines: "Comptines", evaluations: "Évaluations",
};

const sansAccent = (s: string) => (s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Domaines d'une fiche, à partir du domaine éditorial et des types d'exercices (plusieurs domaines possibles). */
export function domainesFiche(domaineEditorial: string, types: string[]): Domaine[] {
  const d = sansAccent(domaineEditorial), s = new Set<Domaine>();
  const si = (re: RegExp, x: Domaine) => { if (re.test(d)) s.add(x); };
  si(/alphabet|lettres mobiles/, "alphabet"); si(/phonolog|syllabe/, "phonologie"); si(/lecture|encodage/, "lecture");
  si(/comprehension/, "comprehension"); si(/langage|francais/, "langage"); si(/ecriture/, "ecriture"); si(/graphisme|motricite/, "graphisme");
  si(/numeration/, "numeration"); si(/nombres et calcul/, "calcul"); si(/monnaie/, "monnaie"); si(/geometrie/, "geometrie");
  si(/espace/, "espace"); si(/grandeur/, "grandeurs"); si(/logique/, "logique"); si(/explorer le monde/, "monde");
  si(/jeux/, "jeux"); si(/fetes/, "fetes"); si(/comptine/, "comptines"); si(/evaluation/, "evaluations");
  for (const t of types) {
    if (/^(probleme|problemes_monnaie)$/.test(t)) s.add("problemes");
    if (/^(calcul|des|complement|double|moitie)$/.test(t)) s.add("calcul");
    if (/^(denombrement|quantite|suite_numerique|ordre_nombres|comparaison|dizaines_unites|nombre)$/.test(t)) s.add("numeration");
    if (/^(syllabes_orales|selection_grapheme|combinatoire)$/.test(t)) s.add("phonologie");
    if (/^(comprehension)$/.test(t)) s.add("comprehension");
    if (/^(dictee|dictee_mots|dictee_lettres|ecriture|ecriture_mots|ecriture_cursive_accompagnee)$/.test(t)) s.add("ecriture");
    if (/^(comptine_originale)$/.test(t)) s.add("comptines");
    if (/^(mots_meles|jeu_de|message_code)$/.test(t)) s.add("jeux");
  }
  return DOMAINES.filter(x => s.has(x));
}

/** Formulations à proscrire dans les consignes destinées aux enfants (cahier des charges, § 3). */
export const MOTS_PROSCRITS = /\b(mod[eè]le|repasse|recopie|continue seul)\b/i;
export const consigneConforme = (c: string) => !MOTS_PROSCRITS.test(c || "");

export type ModeExercice = "interactif" | "adulte" | "observation" | "pdf";
export type ExerciceSource = { numero: number; type: string; consigne: string; donnees: unknown; corrige: unknown };
export type ExercicePublic = { numero: number; type: string; consigne: string; mode: ModeExercice; donnees: unknown };
export type ExercicePrive = { numero: number; type: string; corrige: unknown; donnees_adulte?: unknown };

/** Morceaux dans l'ordre de l'auteur (déjà mélangé) ; s'il reconstitue la solution, décalage d'un cran. Déterministe. */
const desordre = (morceaux: string[], solution: string, sep: string): string[] => {
  const j = (l: string[]) => l.join(sep).replace(/\s+/g, " ").trim();
  if (morceaux.length > 1 && j(morceaux) === String(solution).replace(/[.\s]+$/, "").replace(/\s+/g, " ").trim()) return [...morceaux.slice(1), morceaux[0]];
  return morceaux;
};
const tableau = (x: unknown): any[] => (Array.isArray(x) ? x : []);

/**
 * Séparation d'un exercice. Seuls les champs listés ici passent dans la partie publique.
 * « interactif » : vérifiable par le serveur ; « adulte » : l'adulte lit ou dicte (données adultes privées) ;
 * « observation » : geste, oral ou réponse libre, jamais corrigé automatiquement ; « pdf » : non transposé.
 */
export function separerExercice(e: ExerciceSource): { public: ExercicePublic; prive: ExercicePrive } {
  const base = { numero: e.numero, type: e.type, consigne: e.consigne };
  const prive: ExercicePrive = { numero: e.numero, type: e.type, corrige: e.corrige };
  const pub = (mode: ModeExercice, donnees: unknown = null) => ({ public: { ...base, mode, donnees }, prive });
  const d: any = e.donnees;
  switch (e.type) {
    // Grilles et listes dont la solution n'apparaît pas dans les données.
    case "selection": return pub("interactif", tableau(d).map(l => tableau(l).map(String)));
    case "association": {
      // Corrigé normalisé en correspondances { gauche: droite } (la V1 utilise parfois une liste alignée sur « gauche »).
      const g = tableau(d?.gauche).map(String);
      const corr = Array.isArray(e.corrige) ? Object.fromEntries(g.map((k, i) => [k, String((e.corrige as any[])[i] ?? "")])) : e.corrige;
      return { public: { ...base, mode: "interactif", donnees: { gauche: g, droite: tableau(d?.droite).map(String) } }, prive: { ...prive, corrige: corr } };
    }
    case "calcul": return pub("interactif", tableau(d).map(x => [Number(x[0]), Number(x[1]), String(x[2])]));
    case "comparaison": case "des": case "double": case "complement":
      return pub("interactif", tableau(d).map(x => tableau(x).map(Number)));
    case "ordre_nombres": return pub("interactif", tableau(d).map(x => tableau(x).map(Number)));
    case "suite_numerique": return pub("interactif", tableau(d).map(l => tableau(l).map(v => (v === "" ? "" : String(v)))));
    case "lettre_manquante": case "lettres_manquantes": return pub("interactif", tableau(d).map(String));
    case "determinant": case "compte_mots": case "nombre": return pub("interactif", tableau(d).map(String));
    case "dizaines_unites": return pub("interactif", tableau(d).map(Number));
    case "monnaie_jeu": return pub("interactif", tableau(d).map(x => tableau(x).map(Number)));
    // La solution figure dans les données sources : on la retire.
    case "combinatoire": return pub("interactif", tableau(d).map(x => tableau(x).slice(0, -1).map(String)));
    case "ordre_syllabes": return pub("interactif", tableau(d).map(x => desordre(tableau(x[0]).map(String), String(x[1] ?? ""), "")));
    case "ordre_phrase": return pub("interactif", tableau(d).map(x => desordre(tableau(x[0]).map(String), String(x[1] ?? ""), " ")));
    // L'adulte dicte : le nombre d'éléments seulement côté enfant ; la liste reste privée.
    case "dictee": case "dictee_mots": case "dictee_lettres":
      return { public: { ...base, mode: "adulte", donnees: { nombre: Number(d?.nombre) || tableau(d?.liste_adulte).length } }, prive: { ...prive, donnees_adulte: tableau(d?.liste_adulte).map(String) } };
    // Le mot écrit révèle la réponse (première lettre) : l'adulte le dit ou une image le remplace (à produire).
    case "choix": return { public: { ...base, mode: "adulte", donnees: { lettres: tableau(d?.lettres).map(String) } }, prive: { ...prive, donnees_adulte: d?.mot != null ? { mot: String(d.mot) } : undefined } };
    // Écriture, geste, oral, création : observation humaine, aucune correction automatique.
    case "ecriture": case "ecriture_chiffres": case "ecriture_mots": case "ecriture_cursive_accompagnee": case "graphisme":
    case "reproduction": case "lecture_orale": case "jeu_de": case "oral_corps": case "comptine_originale": case "syllabes_orales":
    case "lettres_mobiles": case "decoupage": case "dessin": case "expression_libre": case "coloriage_libre":
      return pub("observation");
    // Tout le reste : PDF seulement tant qu'une transposition n'est pas validée (aucune donnée exposée).
    default: return pub("pdf");
  }
}

/** Liste blanche des champs d'une fiche publique (tout autre champ est ignoré). */
export const CHAMPS_FICHE_PUBLICS = ["id", "collection_id", "niveau", "titre", "domaine_editorial", "domaines", "ordre", "pdf_page", "statut", "version"] as const;

export type FicheSource = { id: string; titre: string; niveau: string; domaine: string; page_pdf: number; exercices: ExerciceSource[] };
export type CatalogueSource = { collection_id: string; titre: string; version: string; nombre_fiches: number; fiches: FicheSource[] };

/** Contrôles d'intégrité du catalogue avant import (cahier des charges, § 7). */
export function controlerCatalogue(c: CatalogueSource, nbPagesPdf?: number): { ok: boolean; erreurs: string[]; constats: string[] } {
  const erreurs: string[] = [], constats: string[] = [];
  const F = Array.isArray(c?.fiches) ? c.fiches : [];
  if (c?.collection_id !== COLLECTION_ID) erreurs.push(`identifiant de collection inattendu : ${c?.collection_id}`);
  if (F.length !== NB_FICHES_V1) erreurs.push(`${F.length} fiches au lieu de ${NB_FICHES_V1}`);
  const ids = F.map(f => f.id);
  if (new Set(ids).size !== ids.length) erreurs.push("identifiants de fiches en double");
  const attendus = Array.from({ length: NB_FICHES_V1 }, (_, i) => String(i + 1).padStart(3, "0"));
  const manquants = attendus.filter(x => !ids.includes(x)); if (manquants.length) erreurs.push(`identifiants manquants : ${manquants.join(", ")}`);
  const pages = F.map(f => f.page_pdf);
  if (new Set(pages).size !== pages.length) erreurs.push("deux fiches sur la même page du PDF");
  if (nbPagesPdf && pages.some(p => !(p >= 1 && p <= nbPagesPdf))) erreurs.push("page de fiche hors du PDF");
  for (const f of F) {
    if (!PARCOURS.some(p => p.code === f.niveau)) erreurs.push(`fiche ${f.id} : niveau inconnu ${f.niveau}`);
    for (const e of f.exercices || []) if (!consigneConforme(e.consigne)) constats.push(`fiche ${f.id}, exercice ${e.numero} : formulation à revoir`);
  }
  return { ok: erreurs.length === 0, erreurs, constats };
}

const egal = (a: unknown, b: unknown) => sansAccent(String(a ?? "")).replace(/\s+/g, " ").trim() === sansAccent(String(b ?? "")).replace(/\s+/g, " ").trim();

/**
 * Vérification serveur d'une réponse d'enfant. Renvoie seulement vrai/faux par élément (jamais la solution).
 * null = exercice non vérifiable automatiquement (observation, adulte, pdf, réponse libre).
 */
export function verifierReponse(type: string, corrige: unknown, reponse: unknown): boolean[] | null {
  const c: any = corrige, r: any = reponse;
  switch (type) {
    case "selection": { const attendu = new Set(tableau(c).map(Number)), donne = new Set(tableau(r).map(Number));
      return [attendu.size === donne.size && [...attendu].every(x => donne.has(x))]; }
    case "association": return Object.keys(c || {}).map(k => egal((r || {})[k], c[k]));
    case "calcul": case "des": case "double": case "complement": case "nombre": case "compte_mots": case "monnaie_jeu": case "probleme":
      return tableau(c).length ? tableau(c).map((v, i) => Number(tableau(r)[i]) === Number(v)) : [Number(r) === Number(c)];
    case "comparaison": case "determinant": case "lettre_manquante": case "lettres_manquantes": case "combinatoire": case "ordre_syllabes": case "ordre_phrase":
      return tableau(c).map((v, i) => egal(tableau(r)[i], v));
    case "ordre_nombres": case "suite_numerique": case "dizaines_unites":
      return tableau(c).map((l, i) => JSON.stringify(tableau(l).map(Number)) === JSON.stringify(tableau(tableau(r)[i]).map(Number)));
    default: return null;
  }
}

/** Statuts éditoriaux (publication manuelle par la fondatrice uniquement). */
export const STATUTS_FICHE = ["brouillon", "a_controler", "a_corriger", "valide", "publie", "archive"] as const;
export type StatutFiche = typeof STATUTS_FICHE[number];
export function transitionFiche(de: StatutFiche, vers: StatutFiche, fondatrice: boolean): boolean {
  const permis: Record<StatutFiche, StatutFiche[]> = {
    brouillon: ["a_controler", "archive"], a_controler: ["a_corriger", "valide"], a_corriger: ["a_controler"],
    valide: ["publie", "a_corriger"], publie: ["archive", "a_corriger"], archive: ["brouillon"],
  };
  if (de === vers) return true;
  if (!permis[de]?.includes(vers)) return false;
  return fondatrice; // toute transition éditoriale est réservée à la fondatrice
}
