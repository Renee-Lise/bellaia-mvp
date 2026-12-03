// ═══════════════════════════════════════════════════════════
// Bellaïa Voice Studio — lexique éditorial personnalisable (règles pures, testées).
// Rétablit l'orthographe des noms propres et des termes guyanais que la reconnaissance vocale déforme souvent,
// dans la couche « Texte corrigé » uniquement (l'original n'est jamais touché).
// Langues : français d'abord ; créole guyanais, anglais et portugais brésilien prévus. AUCUN mot créole n'est
// fourni d'office : chaque entrée créole est ajoutée par la fondatrice ou une relectrice et reste « à vérifier »
// tant qu'elle n'est pas validée. Toute forme incertaine est SIGNALÉE, jamais traduite automatiquement.
// ═══════════════════════════════════════════════════════════

export type Langue = "fr" | "gcr" | "en" | "pt-BR";
export const LANGUES: [Langue, string, string, boolean][] = [
  ["fr", "Français", "fr-FR", true], ["gcr", "Créole guyanais", "fr-FR", false], ["en", "Anglais", "en-US", false], ["pt-BR", "Portugais brésilien", "pt-BR", false],
];   // 4e colonne : activée. Le créole guyanais n'a pas de code de reconnaissance propre : relecture humaine obligatoire.

export type Entree = { forme: string; variantes: string[]; categorie: "collection" | "personnage" | "lieu" | "terme_guyanais" | "creole" | "autre"; langue: Langue; verifie: boolean };

/** Lexique de départ : noms des collections et lieux de Guyane (noms officiels), termes courants vérifiables. */
export const LEXIQUE_INITIAL: Entree[] = [
  { forme: "Bellaïa", variantes: ["bella ia", "bella ya", "belaya", "bellaya"], categorie: "autre", langue: "fr", verifie: true },
  { forme: "Ti-Colibri", variantes: ["ti colibri", "tic colibri", "petit colibri"], categorie: "collection", langue: "fr", verifie: true },
  { forme: "P’tit Lion", variantes: ["p'tit lion", "ptit lion", "petit lion"], categorie: "collection", langue: "fr", verifie: true },
  { forme: "Mo Ti-Péyi", variantes: ["mo ti péyi", "mo ti pays", "mo ti peyi", "mot ti péyi"], categorie: "collection", langue: "fr", verifie: true },
  { forme: "Cayenne", variantes: [], categorie: "lieu", langue: "fr", verifie: true },
  { forme: "Kourou", variantes: ["courou"], categorie: "lieu", langue: "fr", verifie: true },
  { forme: "Saint-Laurent-du-Maroni", variantes: ["saint laurent du maroni"], categorie: "lieu", langue: "fr", verifie: true },
  { forme: "Rémire-Montjoly", variantes: ["rémire montjoly", "remire montjoly"], categorie: "lieu", langue: "fr", verifie: true },
  { forme: "Matoury", variantes: ["matouri"], categorie: "lieu", langue: "fr", verifie: true },
  { forme: "Maripasoula", variantes: ["mari pasoula"], categorie: "lieu", langue: "fr", verifie: true },
  { forme: "Oyapock", variantes: ["oyapoc", "oyapoque"], categorie: "lieu", langue: "fr", verifie: true },
  { forme: "Maroni", variantes: [], categorie: "lieu", langue: "fr", verifie: true },
  { forme: "Sinnamary", variantes: ["sinamari", "sinnamari"], categorie: "lieu", langue: "fr", verifie: true },
  { forme: "couac", variantes: ["kwak", "couaque"], categorie: "terme_guyanais", langue: "fr", verifie: true },
  { forme: "cassave", variantes: ["kassav", "cassav"], categorie: "terme_guyanais", langue: "fr", verifie: true },
  { forme: "awara", variantes: ["awarah", "a warra"], categorie: "terme_guyanais", langue: "fr", verifie: true },
  { forme: "wassaï", variantes: ["wassai", "wasaï", "wassaille"], categorie: "terme_guyanais", langue: "fr", verifie: true },
  { forme: "carbet", variantes: ["carbé", "carbay"], categorie: "terme_guyanais", langue: "fr", verifie: true },
  { forme: "abattis", variantes: ["abati"], categorie: "terme_guyanais", langue: "fr", verifie: true },
];

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const bord = "(^|[^\\p{L}\\p{N}])", finBord = "(?=$|[^\\p{L}\\p{N}])";

/** Applique le lexique : remplace les variantes par la forme de référence ; signale les entrées non vérifiées
 *  présentes dans le texte (créole notamment). Retourne le texte et la liste des signalements. */
export function appliquerLexique(texte: string, lexique: Entree[] = LEXIQUE_INITIAL): { texte: string; remplacements: { de: string; vers: string }[]; aVerifier: string[] } {
  let t = texte; const remplacements: { de: string; vers: string }[] = []; const aVerifier = new Set<string>();
  // Variantes les plus longues d'abord (« saint laurent du maroni » avant « maroni »)
  const paires = lexique.flatMap(e => e.variantes.map(v => ({ v, e }))).sort((a, b) => b.v.length - a.v.length);
  for (const { v, e } of paires) {
    const re = new RegExp(`${bord}(${esc(v)})${finBord}`, "giu");
    t = t.replace(re, (_m, avant, trouve) => { if (trouve !== e.forme) remplacements.push({ de: trouve, vers: e.forme }); return avant + e.forme; });
  }
  for (const e of lexique) if (!e.verifie && new RegExp(`${bord}${esc(e.forme)}${finBord}`, "iu").test(t)) aVerifier.add(e.forme);
  return { texte: t, remplacements, aVerifier: [...aVerifier] };
}

/** Ajout d'une entrée personnalisée : une entrée créole ou ajoutée par une autre personne que la fondatrice reste à vérifier. */
export function ajouterEntree(lexique: Entree[], e: Omit<Entree, "verifie">, parFondatrice: boolean): Entree[] {
  const forme = e.forme.trim(); if (!forme) return lexique;
  const autre = lexique.filter(x => x.forme.toLowerCase() !== forme.toLowerCase());
  return [...autre, { ...e, forme, variantes: e.variantes.map(v => v.trim()).filter(Boolean), verifie: parFondatrice && e.categorie !== "creole" }];
}
