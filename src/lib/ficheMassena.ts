// ═══════════════════════════════════════════════════════════
// Lecture SANS IA d'une fiche technique structurée (modèle Massena
// Formations et fiches similaires : Matériel / Ingrédients / Durée /
// Progression / Astuce du chef / Bon à savoir).
// Règle : rien n'est inventé. Ce qui n'est pas trouvé reste null et
// figure dans « manquant ». Les allergènes ne sont jamais déduits.
// Renvoie null si la structure n'est pas reconnue (→ IA si autorisée).
// ═══════════════════════════════════════════════════════════

const PIED = /(massena|sasu\b|siret|rcs\b|naf\b|rue saint-antoine|75004|administration@|t[ée]l\.?\s*0\d|capital de|^\s*paris\s*$|formation fiche)/i;
const TITRES: [string, RegExp][] = [
  ["poste", /^pr[ée]paration (du )?poste de travail( et mat[ée]riel)?\s*:?/i],
  ["materiel", /^mat[ée]riels?\s*:?/i],
  ["ingredients", /^ingr[ée]dients?\s*:?/i],
  ["duree", /^dur[ée]es? de (pr[ée]paration|r[ée]alisation)\s*:?/i],
  ["progression", /^(progression|d[ée]roulement|[ée]tapes?|m[ée]thode|r[ée]alisation)\s*:?/i],
  ["astuce", /^astuces? d[eu] chef\s*:?/i],
  ["savoir", /^bon [àa] savoir\s*:?/i],
  ["conservation", /^conservation\s*:?/i],
  ["allergenes", /^allerg[èe]nes?\s*:?/i],
];
const UNITES = "kg|g|gr|mg|cl|ml|dl|l|litres?|c\\.?\\s?[àa]\\s?(?:soupe|caf[ée])|cuill[eè]res? [àa] (?:soupe|caf[ée])|cs|cc|sachets?|pinc[ée]es?|feuilles?|gousses?|branches?|tranches?|bottes?|pi[eè]ces?|pots?|bo[iî]tes?|zestes?|morceaux?";
const RE_INGR = new RegExp(`^(\\d+(?:[.,]\\d+)?(?:\\s*[\\/à-]\\s*\\d+(?:[.,]\\d+)?)?|½|¼|¾|une?|deux|trois|quelques)\\s*(${UNITES})?\\.?\\s*(?:d['’]\\s*|de\\s+|du\\s+|des\\s+)?(.+)$`, "i");
const DEBUT_ITEM = new RegExp(`(?=(?:^|\\s)(?:\\d+(?:[.,]\\d+)?\\s*(?:${UNITES})\\b|\\d+\\s+(?:[œo]e?ufs?|jaunes?|blancs?)\\b|\\d+\\s+sachets?\\b))`, "i");

const DUREE_LIGNE = /^(→\s*)?(pr[ée]paration|cuisson|repos|temps|pousse|cong[ée]lation|r[ée]frig[ée]ration|marinade|s[ée]chage|infusion)\b[^.]{0,70}\d/i;
export type FicheLue = { rubrique: string; confiance: number; resume: string; plat_represente: null; recette: any; manquant: string[]; contradictions: { sujet: string; extraits: string[] }[] };

function minutes(t: string): number | null {
  const h = /(\d+)\s*h(?:eures?)?\s*(\d+)?/i.exec(t); if (h) return Number(h[1]) * 60 + (Number(h[2]) || 0);
  const m = /(\d+)\s*(?:min|mn|minutes?)/i.exec(t); return m ? Number(m[1]) : null;
}

// En-têtes de page et mentions de série : jamais un nom de recette.
const ENTETE = /^(p[âa]tisserie\s*·\s*fiches?\s*recettes?\s*\d*|fiches?\s*recettes?(\s*\d+(\.\d+)?)?|formation\s+(p[âa]tisserie|cuisine|boulangerie)|\d{1,3}|recette)$/i;
export function titreIndesirable(t?: string | null): boolean {
  const x = String(t || "").replace(/\s+/g, " ").trim();
  return !x || ENTETE.test(x) || /fiche\s*recette\s*$/i.test(x) || /,\s*$/.test(x) || /\b(une?|du|de|des|la|le|les|aux?|et)$/i.test(x);
}
function casse(t: string): string {
  const lettres = t.replace(/[^A-Za-zÀ-ÖØ-öø-ÿŒœ]/g, "");
  if (!lettres || lettres !== lettres.toUpperCase()) return t;
  return t.toLowerCase().replace(/(^|[-«/(]\s?)([a-zà-öø-ÿœ])/g, (_m, a, b) => a + b.toUpperCase());
}
/** Nom de la fiche lu dans l'en-tête (avant « Préparation poste… »), sans les mentions de série. */
export function titreDeFiche(texte: string): { nom: string | null; code: string | null } {
  const tete: string[] = []; let code: string | null = null;
  for (const brute of texte.split(/\n+/)) {
    let l = brute.replace(/\s+/g, " ").trim(); if (!l) continue;
    if (/^pr[ée]paration (du )?poste|^pour (environ |une? )?\d|^pour une? |^ingr[ée]dients?$|^mat[ée]riels?$|^base pour|^\d+\s*(entremets?|pi[èe]ces?|parts?|personnes?|portions?|tartes?|cercles?)\b/i.test(l)) break; // rendement : jamais dans le titre
    const c = /^fiches?\s*recettes?\s*(\d+(?:\.\d+)?)$/i.exec(l); if (c) { code = "FR" + c[1]; continue; }
    l = l.replace(/\s*fiche\s*recette\s*$/i, "").trim();
    if (!l || ENTETE.test(l) || PIED.test(l)) continue;
    tete.push(l); if (tete.length >= 4) break;
  }
  const nom = tete.join(" ").replace(/\s+/g, " ").replace(/([a-zà-ÿ])([A-ZÀ-Ý]{2,})/g, "$1 $2").trim();
  return { nom: nom ? casse(nom).replace(/([a-zà-ÿ]{3,}[ée]e?s?)(à)(?= )/g, "$1 $2").slice(0, 120) : null, code };
}

export function lireFicheStructuree(texte: string, meta: { titre?: string | null; code?: string | null; categorie?: string | null } = {}): FicheLue | null {
  // Puces « → » : un élément par ligne ; intitulés de rubrique collés à la ligne précédente : détachés.
  texte = texte.replace(/\s*→\s*/g, "\n→")
    .replace(/(\S)[ \t]*(Progression|Ingr[ée]dients|Mat[ée]riel|Astuces? du chef|Bon [àa] savoir|Dur[ée]e de pr[ée]paration)[ \t]*$/gm, "$1\n$2");
  const lignes = texte.split(/\n+/).map(l => l.replace(/\s+/g, " ").trim()).filter(l => l && !PIED.test(l));
  // Doublons de pied de page répétés (« 55 55 55 rue rue rue … ») : ignorés
  const propres = lignes.filter(l => !/^(\S+)( \1){2,}/.test(l));
  const sections: Record<string, string[]> = { tete: [] };
  let cour = "tete";
  for (const l of propres) {
    // Nouvelle page (« PÂTISSERIE · FICHES RECETTES2 ») : le contenu qui suit n'appartient plus à la rubrique précédente.
    if (/^p[âa]tisserie\s*·\s*fiches?\s*recettes?\s*\d*$/i.test(l)) { if (cour !== "tete") { cour = "suite"; sections.suite = sections.suite || []; } continue; }
    // Tableau « Matières premières / Valorisation » (coûts de l'organisme de formation) : jamais lu comme
    // ingrédients ni comme prix Bella'Food. Tout ce qui suit jusqu'à la rubrique suivante est ignoré.
    if (/^mati[èe]res premi[èe]res|valorisation$|^ingr[ée]dients?\s*u\s*\d|pu\s*ht|pt\s*ht|^economat|^co[ûu]t (t\.?\s*ht|ttc|portion)/i.test(l)) { cour = "valorisation"; continue; }
    if (/^d[ée]finition/i.test(l)) { cour = "definition"; continue; } // encadré « Définition » : ni ingrédient ni étape
    const t = TITRES.find(([, re]) => re.test(l));
    // Mise en page « étapes avant l'intitulé Progression » : les phrases sans puce qui précèdent l'intitulé sont les étapes.
    //  (uniquement après la rubrique Durée ou en début de page suivante ; les lignes de durée restent des durées)
    //  (encadrés « Astuce » / « Bon à savoir » : leurs puces d'abord, puis la première ligne sans puce ouvre les étapes)
    if (t && t[0] === "progression" && ["duree", "suite", "astuce", "savoir"].includes(cour) && !(sections.progression || []).some(x => x.length > 3)) {
      const sec = sections[cour] || []; let k = 0;
      if (cour === "duree") while (k < sec.length && DUREE_LIGNE.test(sec[k]) && sec[k].length < 90) k++;
      if (cour === "astuce" || cour === "savoir") { while (k < sec.length && sec[k].startsWith("→")) k++; if (k === 0 || k >= sec.length - 1) k = sec.length; }
      if (k < sec.length) sections.avant = sec.splice(k);
    }
    if (t) { cour = t[0]; const reste = l.replace(t[1], "").trim(); sections[cour] = sections[cour] || []; if (reste) sections[cour].push(reste); }
    else (sections[cour] = sections[cour] || []).push(l);
  }
  // Mise en page « étapes en page 2, intitulé Progression après coup » : la suite de page tient lieu de progression.
  if (!(sections.progression || []).some(x => x.length > 3)) {
    if ((sections.avant || []).length) sections.progression = sections.avant;
    else if ((sections.suite || []).length && /progression/i.test(texte)) sections.progression = sections.suite;
  }
  const ingrBrut = (sections.ingredients || []).join(" ").replace(/→/g, " ");
  // Une puce « → » ouvre une étape ; une ligne sans puce est la suite visuelle (retour à la ligne du PDF).
  const progBrut = (sections.progression || []).map(l => l.startsWith("→") ? "¶ " + l : l).join(" ");
  const sansIngredients = !ingrBrut && /mat[ée]riel/i.test(texte); // fiche de technique (ex. cornet) : pas d'ingrédients sur la fiche
  if ((!ingrBrut && !sansIngredients) || !progBrut.replace(/[¶→\s]/g, "")) return null; // structure non reconnue

  // Ingrédients : un élément par quantité. Fiches à puces « → » : une ligne sans puce est un
  // intitulé de partie (« Pâte », « Dorure ») — gardé en note, jamais compté comme ingrédient.
  const lignesIngr = sections.ingredients || [];
  const aPuces = lignesIngr.some(l => l.startsWith("→"));
  const items: { it: string; partie: string | null }[] = []; let partie: string | null = null;
  for (const l of lignesIngr) {
    if (aPuces && !l.startsWith("→")) { partie = l; continue; }
    for (const it of l.replace(/→/g, " ").split(DEBUT_ITEM).map(x => x.trim()).filter(Boolean)) items.push({ it, partie });
  }
  const ingredients = items.map(({ it, partie }) => {
    const r = lireIngredient(it);
    return partie ? { ...r, notes: [`partie : ${partie}`, r.notes].filter(Boolean).join(" · ") } : r;
  });
  function lireIngredient(it: string) {
    const m = RE_INGR.exec(it);
    if (!m) return { nom: it, quantite: null, unite: null, notes: "quantité non lue — à vérifier" };
    const q = m[1].replace(",", "."); const num = /^\d+(\.\d+)?$/.test(q) ? Number(q) : null;
    let unite = (m[2] || "").toLowerCase().replace(/^gr$/, "g") || null;
    let nom = m[3].trim().replace(/[.;,]$/, "");
    if (!unite && /^(?:[œo]e?ufs?|jaunes?|blancs?)/i.test(nom)) unite = "pièce";
    return { nom, quantite: num, unite, notes: num == null ? `quantité d'origine : « ${m[1]} »` : null };
  }

  // Durées
  const dureeTxt = (sections.duree || []).join(" ") + " " + (sections.tete || []).join(" ");
  const prep = /pr[ée]paration\s*:?\s*([^A-Z]*?(?:\d+\s*h(?:eures?)?\s*\d*|\d+\s*(?:min|mn|minutes?)))/i.exec(dureeTxt);
  const cuis = /cuisson\s*:?\s*([^A-Z]*?(?:\d+\s*h(?:eures?)?\s*\d*|\d+\s*(?:min|mn|minutes?)))/i.exec(dureeTxt);
  const repos = /repos(?:er)?\b[^.]{0,40}?(\d+\s*h(?:eures?)?\s*\d*|\d+\s*(?:min|mn|minutes?))/i.exec(dureeTxt + " " + progBrut);
  const temps_prepa = prep ? minutes(prep[1]) : null;
  const temps_cuisson = cuis ? minutes(cuis[1]) : null;
  const temps_repos = repos ? minutes(repos[1]) : null;
  const tempM = /(\d{2,3})\s*°\s*C/i.exec(progBrut);

  // Rendement
  const tete = (sections.tete || []).join(" ");
  const rend = /pour (?:environ )?([\d\s\-–àa]+\s*(?:pi[eè]ces?|personnes?|parts?|portions?|pers\.?|gâteaux?|g[âa]teaux?|cercles?|moules?|tartes?|plaques?|pots?|verrines?|kg|g)\b)/i.exec(tete + " " + dureeTxt);

  // Étapes : phrases de la progression
  const etapes = progBrut.split(/\s*¶\s*|(?<=[.!])\s+(?=[A-ZÀÂÉÈÊÎÔÛÇ→])|(?<=[.!])\s*(?=\d{1,2}\.\s)/).map(s => s.replace(/^(→|\d{1,2}\.)\s*/, "").trim()).filter(s => s.length > 3);
  const materiel: string[] = [];
  for (const morceau of (sections.materiel || []).join(" ").split(/(?=\b\d+\s+[a-zàâéèêîôûç])/i).map(x => x.trim()).filter(Boolean)) {
    const der = materiel[materiel.length - 1];
    if (der && (der.split("(").length > der.split(")").length)) materiel[materiel.length - 1] = der + " " + morceau; else materiel.push(morceau);
  }
  const astuces = [...(sections.astuce || []), ...(sections.savoir || [])].join(" ").trim();
  const conservation = (sections.conservation || []).join(" ").trim() || null;
  const allergenes = (sections.allergenes || []).join(" ").trim() || null;

  // Contradictions (extraits exacts)
  const contradictions: { sujet: string; extraits: string[] }[] = [];
  const cuisProg = /cuisson[^.]*?(\d+)\s*(?:[àa-]\s*(\d+))?\s*(?:mn|min)/i.exec(progBrut);
  if (cuisProg && temps_cuisson != null) {
    const a = Number(cuisProg[1]), b = Number(cuisProg[2] || cuisProg[1]);
    if (temps_cuisson < a || temps_cuisson > b) contradictions.push({ sujet: "Temps de cuisson", extraits: [`« ${cuis![0].trim()} »`, `« ${cuisProg[0].trim()} »`] });
  }
  const tempsTous = Array.from(progBrut.matchAll(/(\d{2,3})\s*°\s*C/gi)).map(x => Number(x[1]));
  const fours = Array.from(progBrut.matchAll(/(?:four|cuisson)[^.]{0,40}?(\d{2,3})\s*°\s*C/gi)).map(x => Number(x[1]));
  if (new Set(fours).size > 1) contradictions.push({ sujet: "Température du four", extraits: Array.from(new Set(fours)).map(t => `« ${t} °C »`) });

  const manquant: string[] = [];
  if (!rend) manquant.push("rendement / nombre de parts");
  if (temps_prepa == null) manquant.push("temps de préparation");
  if (temps_cuisson == null && /cuisson|four/i.test(progBrut)) manquant.push("temps de cuisson");
  if (!allergenes) manquant.push("allergènes (non indiqués sur la fiche)");
  if (!conservation) manquant.push("conservation");
  if (ingredients.some(i => i.quantite == null)) manquant.push("certaines quantités d'ingrédients");
  if (!ingredients.length) manquant.push("ingrédients (aucun sur la fiche : fiche de technique)");

  const cat = String(meta.categorie || "").toLowerCase();
  const categorie = /g[âa]teau|biscuit|p[âa]tisserie|viennoiserie|tarte|entremet|cr[èe]me|macaron|chocolat/.test(cat) ? "patisserie"
    : /dessert/.test(cat) ? "dessert" : /boisson|cocktail/.test(cat) ? "boisson" : /sauce/.test(cat) ? "sauce" : /plat|cuisine|viande|poisson/.test(cat) ? "plat" : "autre";
  const lu = titreDeFiche(texte);
  const nom = (!titreIndesirable(meta.titre) ? String(meta.titre).trim() : null) || lu.nom || (sections.tete || []).find(l => l.length > 2 && !titreIndesirable(l)) || null;
  const lus = [ingredients.length >= 2, etapes.length >= 1, !!rend, temps_prepa != null].filter(Boolean).length;
  return {
    rubrique: categorie === "patisserie" ? "patisserie" : categorie === "dessert" ? "dessert" : categorie === "boisson" ? "boisson" : categorie === "sauce" ? "sauce" : categorie === "plat" ? "plat" : "recette",
    confiance: Math.min(0.95, 0.55 + lus * 0.1), resume: `Fiche technique lue sans IA (${ingredients.length} ingrédients, ${etapes.length} étapes).`, plat_represente: null,
    recette: { nom, code: meta.code || lu.code || null, categorie, rendement: rend ? rend[1].replace(/\s+/g, " ").trim() : null, nb_parts: null, temps_prepa, temps_cuisson, temps_repos, temperature: tempM ? Number(tempM[1]) : null,
      ingredients, etapes, astuces: astuces ? [astuces] : [], materiel, conservation, allergenes_fiche: allergenes },
    manquant, contradictions,
  };
}
