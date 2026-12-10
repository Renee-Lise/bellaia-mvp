// ═══════════════════════════════════════════════════════════
// Bellaïa Import Studio — moteur de RECONNAISSANCE et d'AIGUILLAGE (règles pures, sans IA, 0 €).
// Le Studio n'est PAS une bibliothèque de plus : il analyse chaque fichier puis l'envoie vers l'atelier EXISTANT
// du pôle (file Bella'Food « bibliotheque_fiches », atelier pédagogique « editions_ressources », BSH Edit « ss_* »,
// Bellaïa Documents, boîte à idées…). Tout reste privé ; rien n'est publié, vendu ni transmis.
// Trois niveaux : « certain » (code explicite ou règle validée par la fondatrice) → rangement privé automatique ;
// « probable » → destination proposée à la fondatrice ; « indetermine » → boîte « À classer ».
// Séparation stricte : un indice adulte n'est JAMAIS rangé en jeunesse (et inversement) ; un conflit → « À classer ».
// Données sensibles (allergènes, montants, prix, références comptables) : extraites quand elles sont écrites,
// jamais devinées, toujours marquées « à vérifier ».
// Réutilise : classer() de l'atelier pédagogique, rubriqueParNom() de l'import Bella'Food.
// Testé : tests/unit/t_import_studio.js
// ═══════════════════════════════════════════════════════════
import { classer } from "../../editions/atelier/regles";
import { rubriqueParNom } from "../../food/importLib";

export type Pole = "FOOD" | "ODYSSEE" | "EVENTS" | "BSH" | "BSH_EDIT" | "EDITIONS" | "MOTIPY" | "VILO" | "STRUCTURE" | "INVEST" | "ADMIN" | "VILDOR" | "STUDIO";
export const LIBELLE_POLE: Record<Pole, string> = {
  FOOD: "Bella'Food", ODYSSEE: "Bella'Odyssée", EVENTS: "Bella'Events", BSH: "Bella'Secret Home", BSH_EDIT: "BSH Edit", EDITIONS: "Bella'Studio Éditions",
  MOTIPY: "Mo Ti-Péyi", VILO: "Vilo'Assistance", STRUCTURE: "Bella'Structure", INVEST: "BellaInvest", ADMIN: "Administration", VILDOR: "Vil'Dor Pâtisse (partenaire)", STUDIO: "Bella'Studio",
};
/** Pôles adultes : jamais mélangés avec la jeunesse. */
export const POLES_ADULTES: Pole[] = ["BSH", "BSH_EDIT"];
export const POLES_JEUNESSE: Pole[] = ["MOTIPY", "EDITIONS"];

export type TypeDoc = "recette" | "fiche_pedagogique" | "manuscrit" | "facture" | "devis" | "contrat" | "document_administratif" | "catalogue" | "evenement" | "idee" | "image" | "audio" | "inconnu";
export type Confiance = "certain" | "probable" | "indetermine";
export type Destination = { atelier: string; chemin: string; table?: string };

/** Atelier existant qui reçoit chaque type (aucune bibliothèque parallèle). */
export const DESTINATIONS: Record<string, Destination> = {
  "FOOD:recette": { atelier: "Atelier d'import Bella'Food", chemin: "Bella'Food › Bibliothèque › À valider", table: "bibliotheque_fiches" },
  "VILDOR:recette": { atelier: "Atelier Vil'Dor (organisation partenaire)", chemin: "Vil'Dor Pâtisse › Atelier › Bibliothèque", table: "bibliotheque_fiches" },
  "MOTIPY:fiche_pedagogique": { atelier: "Atelier pédagogique", chemin: "Éditions › Atelier pédagogique › Bibliothèque (collection Mo Ti-Péyi)", table: "editions_ressources" },
  "EDITIONS:fiche_pedagogique": { atelier: "Atelier pédagogique", chemin: "Éditions › Atelier pédagogique › Bibliothèque", table: "editions_ressources" },
  "EDITIONS:manuscrit": { atelier: "Registre éditorial jeunesse", chemin: "Éditions › Éditions & ebooks › Registre", table: "editions_ressources" },
  "BSH_EDIT:manuscrit": { atelier: "BSH Edit (privé, fondatrice)", chemin: "Bella'Secret Home › BSH Edit › Bibliothèque", table: "ss_oeuvres" },
  "ADMIN:facture": { atelier: "Bellaïa Documents", chemin: "Gestion › Documents & factures › Pièces reçues", table: "bellaia_pieces" },
  "ADMIN:devis": { atelier: "Bellaïa Documents", chemin: "Gestion › Documents & factures › Pièces reçues", table: "bellaia_pieces" },
  "ADMIN:contrat": { atelier: "Bellaïa Documents", chemin: "Gestion › Documents & factures › Contrats", table: "bellaia_pieces" },
  "ADMIN:document_administratif": { atelier: "Bellaïa Documents", chemin: "Gestion › Documents & factures › Pièces reçues", table: "bellaia_pieces" },
  "EVENTS:evenement": { atelier: "Bella'Events › Préparation", chemin: "Events › Dossiers › Pièces", table: "events_medias" },
  "idee": { atelier: "Boîte à idées", chemin: "Éditions › Atelier pédagogique › Idées (ou mission de Core)", table: "editions_idees" },
  "catalogue": { atelier: "Catalogue du pôle (brouillon)", chemin: "<pôle> › Catalogue › Propositions à valider", table: "catalogue_produits" },
  "a_classer": { atelier: "Import Studio", chemin: "Core › Importer et classer › À classer" },
};

// ── Formats ─────────────────────────────────────────────────
export type Format = { ext: string; exploitable: boolean; conservation: boolean; note: string };
const FORMATS: [RegExp, Format][] = [
  [/\.pdf$/i, { ext: "pdf", exploitable: true, conservation: true, note: "texte extrait (PDF numériques) ; PDF scanné : conservation + OCR à étudier" }],
  [/\.docx$/i, { ext: "docx", exploitable: true, conservation: true, note: "texte extrait" }],
  [/\.(txt|md|markdown)$/i, { ext: "texte", exploitable: true, conservation: true, note: "texte lu" }],
  [/\.csv$/i, { ext: "csv", exploitable: true, conservation: true, note: "lignes lues" }],
  [/\.zip$/i, { ext: "zip", exploitable: true, conservation: true, note: "archive extraite de façon sûre, chaque fichier analysé" }],
  [/\.(png|jpe?g|webp|heic)$/i, { ext: "image", exploitable: true, conservation: true, note: "classement par le nom ; texte de l'image : OCR local à étudier" }],
  [/\.(xlsx|xls)$/i, { ext: "tableur", exploitable: false, conservation: true, note: "conservé ; lecture des cellules à développer" }],
  [/\.doc$/i, { ext: "doc", exploitable: false, conservation: true, note: "ancien Word : conservé, à convertir" }],
  [/\.(m4a|mp3|wav|aac|ogg)$/i, { ext: "audio", exploitable: false, conservation: true, note: "conservé ; transcription locale à étudier (Voice Studio)" }],
];
export function formatDe(nom: string): Format & { accepte: boolean } {
  const f = FORMATS.find(([re]) => re.test(nom))?.[1];
  return f ? { ...f, accepte: true } : { ext: "autre", exploitable: false, conservation: false, note: "type non accepté", accepte: false };
}

// ── Indices ─────────────────────────────────────────────────
const sa = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const INDICES_POLE: [Pole, RegExp][] = [
  ["VILDOR", /vil.?dor/],
  ["BSH_EDIT", /entre deux hommes|bsh.?edit|secret stories|manuscrit (adulte|18)/],
  ["BSH", /\bbsh\b|secret home|secret world|secret games|moovii|boudoir|18 ?\+|adulte|lingerie|sextoy|stimulateur/],
  ["MOTIPY", /mo.?ti.?p[eé]yi|\bmtp[-_ ]/],
  ["FOOD", /bella.?food|recette|ingredients?|cuisson|portions?|colombo|fricass[eé]e|tarte|g[aâ]teau aux|sauce |marinade/],
  ["ODYSSEE", /odyss[eé]e|soin|massage|esth[eé]ti|onglerie|beaut[eé]/],
  ["EVENTS", /bella.?even|[eé]v[eé]nement|mariage|anniversaire|bapt[eê]me|d[eé]coration de salle|traiteur [eé]v/],
  ["VILO", /vilo.?assistance|assistance administrative|secr[eé]tariat/],
  ["STRUCTURE", /bella.?structure|structure/],
  ["INVEST", /bella.?invest|investissement|transformation financi/],
  ["EDITIONS", /bella.?studio [eé]ditions|[eé]ditions|tome ?\d|album jeunesse|ti.?colibri|p.?tit lion/],
  ["ADMIN", /facture|devis|contrat|attestation|urssaf|impots|kbis|siret|bon de commande|avoir|relev[eé] bancaire/],
];
const INDICES_ADULTE = /\b(18 ?\+|adulte|érotique|erotique|sensuel|after.?dark|sextoy|bsh|secret home|entre deux hommes)\b/;
const INDICES_JEUNESSE = /\b(maternelle|enfant|jeunesse|\bgs\b|\bcp\b|\bce1\b|cycle [123]|coloriage|mo.?ti.?p[eé]yi|alphabet|syllabes?)\b/;

function typeDe(s: string, fmt: Format): TypeDoc {
  if (/\b(facture|fact[-_ ]?\d|fac-\d)/.test(s)) return "facture";
  if (/\bdevis\b/.test(s)) return "devis";
  if (/\bcontrat|convention|cgv|cgu\b/.test(s)) return "contrat";
  if (/\b(attestation|kbis|urssaf|impots|releve bancaire|bon de commande|avoir)\b/.test(s)) return "document_administratif";
  if (/\b(tome|saison|chapitre|episode|manuscrit|roman)(?=\b|\d)/.test(s)) return "manuscrit";
  if (/\b(fiche|exercice|coloriage|syllabe|addition|alphabet|cursive|lecture|ecriture|compter|nombres?|lettres?|sons?|suites? numeriques)\b/.test(s)) return "fiche_pedagogique";
  if (/\b(recette|ingredients?|cuisson|portions?|preparation)\b/.test(s)) return "recette";
  if (/\bcatalogue|tarifs?|liste de prix|references? produits?\b/.test(s)) return "catalogue";
  if (/\b(evenement|mariage|anniversaire|bapteme|plan de table|deroule)\b/.test(s)) return "evenement";
  if (/\b(idee|inspiration|a creer|projet)\b/.test(s)) return "idee";
  if (fmt.ext === "audio") return "audio";
  if (fmt.ext === "image") return "image";
  return "inconnu";
}

// ── Extraction métier (seulement ce qui est écrit) ─────────
export type Extraction = Record<string, unknown> & { aVerifier: string[] };
export function extraire(type: TypeDoc, texte = ""): Extraction {
  const t = texte || ""; const s = sa(t); const aVerifier: string[] = [];
  const dates = [...t.matchAll(/\b(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})\b/g)].map(m => `${m[3].length === 2 ? "20" + m[3] : m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`);
  const montants = [...t.matchAll(/(\d{1,6}(?:[ .]\d{3})*(?:,\d{2})?)\s?(?:€|eur\b)/gi)].map(m => Number(m[1].replace(/[ .]/g, "").replace(",", ".")));
  if (type === "recette") {
    const portions = s.match(/pour (\d+) (?:personnes?|parts?|portions?)/)?.[1];
    const cuisson = s.match(/cuisson\s*:?\s*(\d+)\s*(min|h)/);
    const ingredients = t.split(/\n/).map(l => l.trim()).filter(l => /^[-•*]?\s*\d+([,.]\d+)?\s*(g|kg|ml|cl|l|c\.? ?à ?s|c\.? ?à ?c|pincée|œufs?|oeufs?)\b/i.test(l)).map(l => l.replace(/^[-•*]\s*/, ""));
    const allergenesEcrits = ["gluten", "lait", "oeuf", "arachide", "fruits a coque", "soja", "poisson", "crustace", "celeri", "moutarde", "sesame", "sulfite", "lupin", "mollusque"].filter(a => s.includes(a));
    if (allergenesEcrits.length) aVerifier.push("allergènes (relevés dans le texte, à confirmer fiche par fiche)");
    if (montants.length) aVerifier.push("coûts (montants relevés dans le texte)");
    const interdits = ["porc", "alcool", "rhum", "vin ", "canard", "foie gras"].filter(x => s.includes(x));
    if (interdits.length) aVerifier.push(`ingrédient exclu de la commercialisation : ${interdits.join(", ").trim()}`);
    return { portions: portions ? +portions : null, cuisson: cuisson ? `${cuisson[1]} ${cuisson[2]}` : null, ingredients, allergenesEcrits, couts: montants, aVerifier };
  }
  if (type === "manuscrit") {
    const num = (re: RegExp) => { const m = s.match(re); return m ? +m[1] : null; };
    return { tome: num(/tome\s*(\d+)/), saison: num(/saison\s*(\d+)/), chapitre: num(/chapitre\s*(\d+)/), episode: num(/episode\s*(\d+)/), aVerifier };
  }
  if (["facture", "devis", "contrat", "document_administratif"].includes(type)) {
    const reference = t.match(/\b(?:n[°o]\.?|ref(?:erence)?\.?|num[ée]ro)\s*:?\s*([A-Z0-9][A-Z0-9/-]{2,})/i)?.[1] || null;
    const ttc = t.match(/total\s*ttc\s*:?\s*(\d[\d .]*,\d{2})/i)?.[1];
    if (montants.length || ttc) aVerifier.push("montants (relevés, à vérifier avant toute écriture comptable)");
    return { reference, dates, montants, totalTTC: ttc ? Number(ttc.replace(/[ .]/g, "").replace(",", ".")) : null, aVerifier };
  }
  if (type === "catalogue") {
    const lignes = t.split(/\n/).map(l => l.trim()).filter(l => /\d+([,.]\d{2})\s?€/.test(l)).slice(0, 500);
    if (lignes.length) aVerifier.push("prix (relevés ; tout prix reste une proposition jusqu'à validation)");
    return { lignesAvecPrix: lignes.length, aVerifier };
  }
  return { dates, aVerifier };
}

// ── Règles apprises (validées par la fondatrice) ───────────
export type RegleApprise = { motif: string; pole: Pole; type: TypeDoc; collection?: string; validee: boolean };
/** Mémorise une correction de destination : un motif simple (préfixe de nom ou mot du dossier), jamais une phrase entière. */
export function regleDepuisCorrection(nom: string, chemin: string, pole: Pole, type: TypeDoc, collection?: string): RegleApprise {
  const dossier = sa(chemin.split("/").slice(0, -1).pop() || "");
  const prefixe = sa(nom).match(/^[a-z]{2,}[-_ ]?[a-z0-9]{0,6}/)?.[0] || sa(nom).slice(0, 8);
  return { motif: dossier && dossier.length >= 3 ? `dossier:${dossier}` : `prefixe:${prefixe}`, pole, type, collection, validee: true };
}
function regleApplicable(r: RegleApprise, nom: string, chemin: string) {
  if (!r.validee) return false;
  const [k, v] = [r.motif.slice(0, r.motif.indexOf(":")), r.motif.slice(r.motif.indexOf(":") + 1)];
  return k === "dossier" ? sa(chemin).split("/").slice(0, -1).includes(v) : sa(nom).startsWith(v);
}

// ── Analyse ─────────────────────────────────────────────────
export type Analyse = {
  nom: string; format: ReturnType<typeof formatDe>; pole: Pole | null; type: TypeDoc; confiance: Confiance;
  destination: Destination; collection: string | null; titre: string; niveau?: string | null; matiere?: string | null;
  raisons: string[]; manquants: string[]; extraction: Extraction; droits: string; alerte?: string;
};
export function analyser(e: { nom: string; chemin?: string; texte?: string; entreprise?: string }, regles: RegleApprise[] = []): Analyse {
  const chemin = e.chemin || e.nom; const fmt = formatDe(e.nom);
  const s = sa(`${chemin.replace(/[_-]+/g, " ")} ${e.texte?.slice(0, 20000) || ""}`);
  const raisons: string[] = []; const manquants: string[] = [];
  const titre = e.nom.replace(/\.[a-z0-9]{2,5}$/i, "").replace(/[_-]+/g, " ").trim();
  const sortie = (pole: Pole | null, type: TypeDoc, confiance: Confiance, extra: Partial<Analyse> = {}): Analyse => {
    const cle = pole ? `${pole}:${type}` : "";
    const destination = confiance === "indetermine" || !pole ? DESTINATIONS.a_classer : DESTINATIONS[cle] || (type === "idee" ? DESTINATIONS.idee : type === "catalogue" ? { ...DESTINATIONS.catalogue, chemin: DESTINATIONS.catalogue.chemin.replace("<pôle>", LIBELLE_POLE[pole]) } : DESTINATIONS.a_classer);
    const droits = pole && POLES_ADULTES.includes(pole) ? "fondatrice uniquement (contenu adulte)" : pole === "VILDOR" ? "membres de l'organisation Vil'Dor uniquement" : pole === "ADMIN" ? "fondatrice (documents administratifs)" : "fondatrice et personnes autorisées du pôle";
    if (destination === DESTINATIONS.a_classer && confiance !== "indetermine") { confiance = "indetermine"; raisons.push("aucun atelier existant pour ce type dans ce pôle : à classer"); }
    return { nom: e.nom, format: fmt, pole, type, confiance, destination, collection: null, titre, raisons, manquants, extraction: extraire(type, e.texte), droits, ...extra };
  };
  if (!fmt.accepte) { raisons.push("type de fichier non accepté"); return sortie(null, "inconnu", "indetermine"); }
  // Séparation jeunesse / adulte : un conflit n'est jamais tranché automatiquement
  const adulte = INDICES_ADULTE.test(s), jeunesse = INDICES_JEUNESSE.test(s);
  if (adulte && jeunesse) { raisons.push("indices adulte ET jeunesse : classement manuel obligatoire"); return sortie(null, typeDe(s, fmt), "indetermine", { alerte: "séparation jeunesse / adulte" }); }
  // 1. Règle validée par la fondatrice
  const r = regles.find(x => regleApplicable(x, e.nom, chemin));
  if (r && !(POLES_JEUNESSE.includes(r.pole) && adulte) && !(POLES_ADULTES.includes(r.pole) && jeunesse)) {
    raisons.push(`règle validée « ${r.motif} »`); return sortie(r.pole, r.type, "certain", { collection: r.collection || null });
  }
  const type = typeDe(s, fmt);
  // 2. Codes explicites (certains)
  if (/\bmtp[-_ ](l\d+|hs|pil|\d{3})/i.test(chemin) || /\bmtp-\d{3}\b/i.test(chemin)) {
    const c = classer({ nom: e.nom, chemin, texte: e.texte }); raisons.push("code Mo Ti-Péyi dans le nom", ...c.raisons);
    if (!c.niveau) manquants.push("niveau"); if (!c.matiere) manquants.push("matière");
    return sortie("MOTIPY", "fiche_pedagogique", "certain", { collection: "mo-ti-peyi", niveau: c.niveau, matiere: c.matiere });
  }
  if (/\bfac(ture)?[-_ ]?\d{3,}/i.test(chemin)) { raisons.push("numéro de facture dans le nom"); return sortie(e.entreprise === "VILDOR" ? "VILDOR" : "ADMIN", "facture", "certain"); }
  // 3. Mots-clés : un seul pôle = probable ; plusieurs ou aucun = indéterminé
  let poles = [...new Set(INDICES_POLE.filter(([, re]) => re.test(s)).map(([p]) => p))];
  if (poles.includes("BSH_EDIT")) poles = poles.filter(p => p !== "BSH");
  if (poles.includes("VILDOR")) poles = poles.filter(p => p !== "FOOD");
  if (poles.includes("MOTIPY")) poles = poles.filter(p => p !== "EDITIONS");
  if (poles.length > 1 && poles.includes("ADMIN") && ["facture", "devis", "contrat", "document_administratif"].includes(type)) poles = ["ADMIN"];
  if (type === "recette" && poles.every(p => ["FOOD", "VILDOR"].includes(p)) && !poles.length) poles = ["FOOD"];
  if (type === "fiche_pedagogique" && !poles.length && jeunesse) poles = ["EDITIONS"];
  if (type === "manuscrit" && adulte) poles = ["BSH_EDIT"];
  if (poles.length !== 1) { raisons.push(poles.length ? `plusieurs pôles possibles : ${poles.map(p => LIBELLE_POLE[p]).join(", ")}` : "aucun indice vérifiable"); return sortie(null, type, "indetermine"); }
  const pole = poles[0];
  raisons.push(`pôle « ${LIBELLE_POLE[pole]} » d'après les mots-clés`, `type « ${type} »`);
  if (type === "fiche_pedagogique") { const c = classer({ nom: e.nom, chemin, texte: e.texte }); if (!c.niveau) manquants.push("niveau"); return sortie(pole, type, "probable", { niveau: c.niveau, matiere: c.matiere }); }
  if (type === "recette" && pole === "FOOD") raisons.push(`rubrique Bella'Food proposée : ${rubriqueParNom(e.nom, chemin)}`);
  if (type === "inconnu" || type === "image" || type === "audio") manquants.push("type de document");
  return sortie(pole, type, "probable");
}

/** Récapitulatif d'un lot : compte par niveau de confiance et par pôle, doublons par empreinte. */
export function recapituler(analyses: (Analyse & { sha256?: string })[]) {
  const par = (k: (a: Analyse) => string) => analyses.reduce<Record<string, number>>((m, a) => { const c = k(a); m[c] = (m[c] || 0) + 1; return m; }, {});
  const vus = new Map<string, string>(); const doublons: { nom: string; memeQue: string }[] = [];
  for (const a of analyses) if (a.sha256) { if (vus.has(a.sha256)) doublons.push({ nom: a.nom, memeQue: vus.get(a.sha256)! }); else vus.set(a.sha256, a.nom); }
  return { total: analyses.length, parConfiance: par(a => a.confiance), parPole: par(a => a.pole ? LIBELLE_POLE[a.pole] : "À classer"), doublons, alertes: analyses.filter(a => a.alerte).map(a => `${a.nom} : ${a.alerte}`) };
}
