// ═══════════════════════════════════════════════════════════
// Atelier pédagogique — CONTRÔLE QUALITÉ MESURÉ (règles pures, 25/12/2026)
// Les 10 contrôles demandés par la fondatrice, mesurés sur les données de la fiche
// (texte, exercices, réponses, mise en page) au lieu d'une case à cocher.
// Verdict possible : « bloquée », « vérification humaine », « prête à valider ».
// JAMAIS « validée » : la validation reste un geste de la fondatrice.
// Déduit de l'analyse privée des 101 références V4 (erreurs relevées : « grenge »,
// sommes hors borne, réponses multiples, durées variables, parts inégales…).
// Testé : tests/unit/t_atelier_v4.js
// ═══════════════════════════════════════════════════════════

export type Gravite = "bloquant" | "a_verifier";
export type Constat = { controle: CleControle; gravite: Gravite; message: string };
export type Verdict = "bloquee" | "verification_humaine" | "prete_a_valider";

export const CONTROLES = [
  ["exactitude", "Exactitude pédagogique"],
  ["ecriture", "Écritures et tracés"],
  ["mot_image", "Correspondance mots-images"],
  ["orthographe", "Orthographe et traductions"],
  ["reponses", "Réponses et corrigés"],
  ["niveau", "Cohérence du niveau"],
  ["consignes", "Consignes claires, exercices réalisables"],
  ["mise_en_page", "Chevauchements et débordements"],
  ["impression", "Qualité d'impression réelle"],
  ["originalite", "Originalité et droits"],
] as const;
export type CleControle = typeof CONTROLES[number][0];
export const libelleControle = (c: string) => CONTROLES.find(x => x[0] === c)?.[1] || c;

// ── Données d'une fiche soumise au contrôle ──────────────────────────────────────
export type Exercice = {
  type: string;                              // addition, comparaison, relier, qcm, labyrinthe, fraction, duree, monnaie, texte…
  consigne: string;
  borne?: number;                            // borne annoncée (« jusqu'à 20 »)
  calculs?: string[];                        // « 7 + 5 », « 12 - 4 »
  reponses?: (string | number)[];            // corrigé, dans l'ordre des calculs ou items
  items?: { libelle: string; image?: string; bonnes: string[] }[]; // relier / QCM : liste des bonnes réponses par item
  grille?: string[];                         // labyrinthe : lignes, « # » mur, « D » départ, « A » arrivée
  fractions?: { numerateur: number; parts: number; partsEgales: boolean }[];
  texte?: string;                            // texte affiché (phrases, mots)
};
export type Fiche = {
  titre: string; niveau: string; langue?: "fr" | "en" | "es" | "gcr"; collection?: "gscp" | "passerelle";
  exercices: Exercice[];
  police?: { ecriture?: string };            // identifiant de police utilisée pour l'écriture liée
  mise_en_page?: { marge_mm: number; format: "A4"; blocs?: { texte: string; taille_pt: number; largeur_mm: number; hauteur_mm?: number }[] };
  illustrations?: { id: string; validee: boolean; source?: string }[];
  texteLibre?: string;                       // tout autre texte visible (titre, pied de page…)
};

// ── Référentiels ─────────────────────────────────────────────────────────────────
/** Mots proscrits dans les consignes destinées aux enfants (cahier des charges Mo Ti-Péyi). */
export const CONSIGNES_PROSCRITES: [RegExp, string][] = [
  [/\bmod[eè]les?\b/i, "« modèle » → « Observe l'exemple » ou « Regarde »"],
  [/\brepass(e|er|es|ez)\b/i, "« repasse » → « Suis le tracé » ou « Trace en suivant les points »"],
  [/\brecopi(e|er|es|ez)\b/i, "« recopie » → « Écris à ton tour »"],
  [/\bcontinue[sz]? seul/i, "« continue seul » → « À toi ! » ou « Termine la ligne »"],
];
/** Police d'écriture liée vérifiée (licence OFL 1.1 lue le 23/12/2026). Toute autre police « cursive » est refusée. */
export const POLICE_CURSIVE_VERIFIEE = "PlaywriteFRTrad";
const POLICES_SUBSTITUTS = /italic|oblique|script(?!_mtp)|cursive|brush|comic|dancing|pacifico|handwriting|great.?vibes|lobster/i;
/** Corrections orthographiques connues (relevées dans les références). */
export const CORRECTIONS_CONNUES: [RegExp, string][] = [
  [/\bgrenge\b/i, "green"], [/\bpommedeterre\b/i, "pomme de terre"], [/\bbarredechocolat\b/i, "barre de chocolat"],
  [/\b(\d+)´(\d{2})\b/, "virgule décimale française (18,50 €)"], [/\bWaw\b/, "Waouh"],
];
/** Produits exclus des supports commercialisés (règle permanente) — FR, EN, ES, créole. */
export const PRODUITS_EXCLUS = /\b(porcs?|cochons?|jambons?|lardons?|lard|saucisses?|saucissons?|bacon|ham|pork|pigs?|sausages?|cerdos?|jam[oó]n|canards?|ducks?|patos?|foie gras|rhums?|rum|vins?|wine|bi[eè]res?|beer|alcools?|alcohol|champagne|ti-?punch|punch)\b/i;
/** Laïcité : fêtes et figures religieuses à faire vérifier (aucun blocage automatique, décision humaine). */
const RELIGIEUX = /\b(no[eë]l|p[eè]re no[eë]l|santa|christmas|navide[ñn]|p[aâ]ques|easter|ramadan|a[iï]d|hanoukk?a|diwali|j[ée]sus|dieu|ange|[ée]glise|mosqu[ée]e|synagogue|pri[eè]re)\b/i;
/** Marques et sources tierces relevées dans les références : leur présence bloque (pas de reprise). */
export const MARQUES_TIERCES = /\b(nathan|hachette|retz|magnard|bordas|rue des [ée]coles|liveworksheets|ma ?maternelle|maitre ?lucas|ma[iî]tre lucas|pomme ?& ?crayon|taalim ?24|supercroco|popmeninges|i-profs|pass-education|educatifenfants|sheets database|pathways|jardin de vicky|recreatisse|elblogdesami|aprendiendodesamysan|art4apps|lepetitmondedemel|apprendrealire|colorise|atelier des mots|puzzles-et-petits|elemay)\b/i;
/** Durées variables : « 1 mois = 30 jours », « 1 an = 365 jours » doivent être nuancées au corrigé. */
const DUREE_VARIABLE = /\b1\s*mois\b|\b1\s*an\b|\bun\s+mois\b|\bune?\s+ann[ée]e\b/i;
/** Niveaux concernés par la passerelle CE1-CE2 (fractions, conversions, multiplications complexes). */
const NIVEAU_PRINCIPAL = new Set(["PS", "MS", "GS", "CP"]);
const TYPES_PASSERELLE = new Set(["fraction", "conversion", "multiplication", "duree", "contenance"]);

// ── Outils de calcul ─────────────────────────────────────────────────────────────
/** Évalue une chaîne d'additions et de soustractions (« 20 + 5 + 2 », « 12 - 4 ») ou un produit / quotient entier (« 3 × 4 », « 12 : 3 »). null si non reconnue. */
export function evaluer(expr: string): number | null {
  const s = String(expr).replace(/\s+/g, "").replace(/x|\*/gi, "×").replace(/÷|\//g, ":").replace(/−/g, "-");
  let m = s.match(/^(\d+)([×:])(\d+)$/);
  if (m) { const a = +m[1], b = +m[3]; if (m[2] === "×") return a * b; return b === 0 || a % b ? null : a / b; }
  if (!/^\d+([+-]\d+)+$/.test(s)) return null;
  const termes: string[] = s.match(/[+-]?\d+/g) || [];
  return termes.reduce((t: number, x: string) => t + Number(x), 0);
}
/** Labyrinthe : existe-t-il un chemin de D à A (déplacements orthogonaux, « # » = mur) ? Renvoie sa longueur ou -1. */
export function cheminLabyrinthe(grille: string[]): number {
  const h = grille.length, w = Math.max(0, ...grille.map(l => l.length)); let d: [number, number] | null = null;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (grille[y][x] === "D") d = [x, y];
  if (!d) return -1;
  const vu = new Set([d.join()]); let front: [number, number][] = [d]; let pas = 0;
  while (front.length) {
    const suivant: [number, number][] = [];
    for (const [x, y] of front) {
      if (grille[y][x] === "A") return pas;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy, k = nx + "," + ny;
        if (ny < 0 || ny >= h || nx < 0 || nx >= (grille[ny]?.length || 0) || grille[ny][nx] === "#" || vu.has(k)) continue;
        vu.add(k); suivant.push([nx, ny]);
      }
    }
    front = suivant; pas++;
  }
  return -1;
}
/** Largeur approximative d'un texte (mm) : 0,52 × corps (pt → mm 0,3528) par caractère. Prudente (majorée). */
export const largeurTexteMm = (texte: string, taillePt: number) => texte.length * taillePt * 0.3528 * 0.52;

// ── Le contrôle ──────────────────────────────────────────────────────────────────
export function controler(f: Fiche): { constats: Constat[]; verdict: Verdict; resume: string } {
  const c: Constat[] = [];
  const add = (controle: CleControle, gravite: Gravite, message: string) => c.push({ controle, gravite, message });
  const textes = [f.titre, f.texteLibre || "", ...f.exercices.flatMap(e => [e.consigne, e.texte || "", ...(e.items || []).map(i => i.libelle), ...(e.items || []).flatMap(i => i.bonnes)])].join("\n");

  // 7. Consignes : mots proscrits, une seule tâche courte
  f.exercices.forEach((e, i) => {
    for (const [re, conseil] of CONSIGNES_PROSCRITES) if (re.test(e.consigne)) add("consignes", "bloquant", `Exercice ${i + 1} : ${conseil}.`);
    if (!e.consigne.trim()) add("consignes", "bloquant", `Exercice ${i + 1} : consigne absente.`);
    else if (e.consigne.split(/\s+/).length > 22) add("consignes", "a_verifier", `Exercice ${i + 1} : consigne longue (${e.consigne.split(/\s+/).length} mots) ; viser une seule tâche courte.`);
  });

  // 4. Orthographe et traductions
  for (const [re, bon] of CORRECTIONS_CONNUES) if (re.test(textes)) add("orthographe", "bloquant", `Graphie fautive relevée : attendu ${bon}.`);
  if (f.langue === "gcr") add("orthographe", "a_verifier", "Créole guyanais : vérification linguistique par une personne créolophone obligatoire avant validation.");
  if (f.langue === "en" || f.langue === "es") add("orthographe", "a_verifier", `Traduction (${f.langue}) : relecture humaine des mots et de la prononciation audio.`);

  // 5. Réponses et corrigés + 1. exactitude
  f.exercices.forEach((e, i) => {
    const n = `Exercice ${i + 1}`;
    if (e.calculs?.length) {
      if (!e.reponses || e.reponses.length !== e.calculs.length) add("reponses", "bloquant", `${n} : corrigé incomplet (${e.reponses?.length || 0}/${e.calculs.length}).`);
      e.calculs.forEach((k, j) => {
        const v = evaluer(k);
        if (v === null) { add("exactitude", "a_verifier", `${n} : calcul « ${k} » non vérifiable automatiquement.`); return; }
        if (v < 0) add("exactitude", "bloquant", `${n} : « ${k} » donne un résultat négatif.`);
        if (e.borne != null && v > e.borne) add("exactitude", "bloquant", `${n} : « ${k} = ${v} » dépasse la borne annoncée (${e.borne}).`);
        if (e.reponses && e.reponses[j] != null && Number(e.reponses[j]) !== v) add("reponses", "bloquant", `${n} : corrigé faux pour « ${k} » (${e.reponses[j]} au lieu de ${v}).`);
      });
    }
    if (e.items?.length) e.items.forEach(it => {
      if (!it.bonnes?.length) add("reponses", "bloquant", `${n} : « ${it.libelle} » sans réponse au corrigé.`);
      else if (it.bonnes.length > 1 && !/(toutes?|plusieurs)/i.test(e.consigne)) add("consignes", "bloquant", `${n} : « ${it.libelle} » admet ${it.bonnes.length} réponses (${it.bonnes.join(", ")}) ; réponse unique exigée ou consigne « plusieurs réponses ».`);
    });
    if (e.items && e.type === "relier") {
      const cibles = e.items.flatMap(i => i.bonnes); const doubles = cibles.filter((x, k) => cibles.indexOf(x) !== k);
      if (doubles.length) add("reponses", "bloquant", `${n} : une même étiquette sert plusieurs fois (${[...new Set(doubles)].join(", ")}).`);
    }
    if (e.grille) { const l = cheminLabyrinthe(e.grille); if (l < 0) add("consignes", "bloquant", `${n} : labyrinthe sans chemin du départ à l'arrivée.`); }
    if (e.fractions) e.fractions.forEach(fr => {
      if (!fr.partsEgales) add("exactitude", "bloquant", `${n} : figure partagée en parts inégales pour ${fr.numerateur}/${fr.parts}.`);
      if (fr.numerateur > fr.parts) add("exactitude", "bloquant", `${n} : ${fr.numerateur}/${fr.parts} impossible à colorier sur ${fr.parts} parts.`);
    });
    if (e.type === "duree" || DUREE_VARIABLE.test(e.texte || "")) add("exactitude", "a_verifier", `${n} : durée variable (28 à 31 jours, années bissextiles) à préciser au corrigé.`);
  });

  // 6. Niveau : la passerelle reçoit fractions, conversions, multiplications
  const principal = NIVEAU_PRINCIPAL.has(f.niveau);
  f.exercices.forEach((e, i) => { if (principal && TYPES_PASSERELLE.has(e.type)) add("niveau", "bloquant", `Exercice ${i + 1} (${e.type}) : relève de « Défis et perfectionnement – Passerelle CE1-CE2 », pas du niveau ${f.niveau}.`); });
  if (f.collection === "gscp" && !["GS", "CP"].includes(f.niveau)) add("niveau", "a_verifier", `Niveau ${f.niveau} dans le cahier principal GS-CP.`);

  // 2. Écritures et tracés : police liée vérifiée seulement
  const pol = f.police?.ecriture;
  if (pol && pol !== POLICE_CURSIVE_VERIFIEE && POLICES_SUBSTITUTS.test(pol)) add("ecriture", "bloquant", `Police « ${pol} » : substitut penché ou décoratif refusé ; utiliser l'écriture liée vérifiée.`);
  if (f.exercices.some(e => /cursive|attach[ée]e|lettres? li[ée]es/i.test(e.consigne)) && pol !== POLICE_CURSIVE_VERIFIEE) add("ecriture", "bloquant", "Écriture cursive demandée sans la police liée vérifiée.");
  if (pol === POLICE_CURSIVE_VERIFIEE) add("ecriture", "a_verifier", "Tracés cursifs : sens, points de départ et liaisons à contrôler à l'œil sur l'épreuve imprimée.");

  // 3. Mots-images : chaque item illustré doit avoir une illustration validée
  const ill = new Map((f.illustrations || []).map(x => [x.id, x]));
  f.exercices.forEach((e, i) => (e.items || []).forEach(it => {
    if (!it.image) return; const x = ill.get(it.image);
    if (!x) add("mot_image", "a_verifier", `Exercice ${i + 1} : image « ${it.image} » absente de la banque.`);
    else if (!x.validee) add("mot_image", "a_verifier", `Exercice ${i + 1} : image « ${it.image} » non encore validée.`);
  }));

  // 8. Mise en page : débordement des blocs de texte
  for (const b of f.mise_en_page?.blocs || []) {
    const w = largeurTexteMm(b.texte, b.taille_pt);
    if (w > b.largeur_mm * (b.hauteur_mm ? Math.max(1, Math.floor(b.hauteur_mm / (b.taille_pt * 0.3528 * 1.3))) : 1)) add("mise_en_page", "bloquant", `Texte « ${b.texte.slice(0, 40)} » trop long pour son cadre (${Math.round(w)} mm pour ${b.largeur_mm} mm).`);
  }

  // 9. Impression
  if (f.mise_en_page) {
    if (f.mise_en_page.format !== "A4") add("impression", "bloquant", "Format autre que A4.");
    if (f.mise_en_page.marge_mm < 10) add("impression", "bloquant", `Marge de ${f.mise_en_page.marge_mm} mm (minimum 10 mm).`);
    if ((f.mise_en_page.blocs || []).some(b => b.taille_pt < 12) && NIVEAU_PRINCIPAL.has(f.niveau)) add("impression", "a_verifier", "Corps de texte inférieur à 12 pt pour un jeune lecteur.");
  } else add("impression", "a_verifier", "Mise en page non mesurée : épreuve imprimée à contrôler.");

  // 10. Originalité et droits + règles permanentes
  if (MARQUES_TIERCES.test(textes)) add("originalite", "bloquant", `Mention d'une source tierce (« ${textes.match(MARQUES_TIERCES)![0]} ») : aucune reprise autorisée.`);
  if (/\bQR\b|qr ?code/i.test(textes)) add("originalite", "a_verifier", "QR code mentionné : uniquement un QR original pointant vers une ressource Bella'Studio.");
  if ((f.illustrations || []).some(x => x.source && !/bella|mo ?ti|original/i.test(x.source))) add("originalite", "bloquant", "Illustration de source externe dans la fiche.");
  if (PRODUITS_EXCLUS.test(textes)) add("exactitude", "bloquant", `Produit exclu des supports (« ${textes.match(PRODUITS_EXCLUS)![0]} »).`);
  if (RELIGIEUX.test(textes)) add("exactitude", "a_verifier", `Laïcité : référence à vérifier (« ${textes.match(RELIGIEUX)![0]} »).`);

  const verdict: Verdict = c.some(x => x.gravite === "bloquant") ? "bloquee" : c.length ? "verification_humaine" : "prete_a_valider";
  const nb = (g: Gravite) => c.filter(x => x.gravite === g).length;
  const resume = verdict === "bloquee" ? `Bloquée : ${nb("bloquant")} point(s) à corriger, ${nb("a_verifier")} à vérifier.`
    : verdict === "verification_humaine" ? `Vérification humaine : ${nb("a_verifier")} point(s). Jamais validée automatiquement.`
    : "Prête à valider par la fondatrice (aucune anomalie mesurée).";
  return { constats: c, verdict, resume };
}

// ── Statuts demandés (9) ↔ circuit existant (0159, sans migration) ───────────────
export const STATUTS_V4 = [
  ["importe", "Importé"], ["a_analyser", "À analyser"], ["a_creer", "À créer"], ["a_corriger", "À corriger"], ["a_verifier", "À vérifier"],
  ["a_valider", "À valider"], ["valide", "Validé"], ["pret_commercialiser", "Prêt à commercialiser"], ["publie", "Publié"],
] as const;
export type StatutV4 = typeof STATUTS_V4[number][0];
/** Statut affiché à partir du statut enregistré (circuit 0159) et du verdict du contrôle. « À vérifier » = à valider avec points humains. */
export function statutAffiche(circuit: string, verdict?: Verdict | null): StatutV4 | "archive" {
  switch (circuit) {
    case "idee": return "importe";
    case "a_etudier": return "a_analyser";
    case "a_produire": case "en_cours": return "a_creer";
    case "a_corriger": return "a_corriger";
    case "a_valider": return verdict === "bloquee" ? "a_corriger" : verdict === "prete_a_valider" ? "a_valider" : "a_verifier";
    case "valide": return "valide";
    case "pret_publier": return "pret_commercialiser";
    case "publie": return "publie";
    default: return "archive";
  }
}
export const libelleStatutV4 = (s: string) => STATUTS_V4.find(x => x[0] === s)?.[1] || (s === "archive" ? "Archivé" : s);
