// ═══════════════════════════════════════════════════════════
// Atelier pédagogique — GABARITS ORIGINAUX V4 et GÉNÉRATEURS (règles pures, 25/12/2026)
// Les gabarits sont des structures pédagogiques ABSTRAITES déduites de l'analyse privée
// des 101 références V4 (compétence, disposition, difficulté) : aucun texte, image, marque
// ni mise en page tierce n'est repris. Les contenus sont générés ici, avec des contextes
// Mo Ti-Péyi (Guyane), et passent tous par controler() avant d'être proposés.
// Les générateurs GS existants (motipy/atelierGS/modeles.ts) restent la source pour
// graphisme, suites, lettres, mots, dénombrement et bande numérique : ils ne sont pas dupliqués.
// Testé : tests/unit/t_atelier_v4.js
// ═══════════════════════════════════════════════════════════
import type { Exercice, Fiche } from "./controleQualite";

export type Collection = "gscp" | "passerelle" | "langues";
export type Gabarit = {
  id: string; domaine: string; chapitre: string; niveaux: string[]; competence: string; disposition: string;
  difficulte: 1 | 2 | 3 | 4 | 5; collection: Collection; generateur: string | null; refsAnalysees: number; vigilance: string;
};

const G = (id: string, domaine: string, chapitre: string, niveaux: string, competence: string, disposition: string, difficulte: Gabarit["difficulte"], collection: Collection, generateur: string | null, refsAnalysees: number, vigilance = ""): Gabarit =>
  ({ id, domaine, chapitre, niveaux: niveaux.split(","), competence, disposition, difficulte, collection, generateur, refsAnalysees, vigilance });

/** 32 gabarits, rangés par domaine et chapitre du cahier (intégration par chapitre, jamais en fin de cahier). */
export const GABARITS_V4: Gabarit[] = [
  // Graphisme / motricité
  G("g_formes_lignes", "Graphisme", "Lignes et formes", "MS,GS", "Tracer ronds, boucles, ponts, vagues, cannes, spirales entre deux lignes", "Bandes horizontales avec départ marqué (point vert) et flèche de sens", 2, "gscp", "graphisme", 8, "Sens de rotation indiqué par une flèche"),
  G("g_quadrillage", "Graphisme", "Reproduction et repérage", "GS,CP", "Reproduire une figure sur quadrillage ou réseau de points", "Deux grilles côte à côte : exemple à gauche, grille vide à droite", 3, "gscp", null, 2, "Nombre de carreaux comptable"),
  G("g_symetrie", "Graphisme", "Symétrie", "CP,CE1", "Compléter une figure par symétrie axiale", "Demi-figure + axe vertical en tirets", 3, "gscp", null, 1, "Sommets sur les nœuds du quadrillage"),
  G("g_symetrie_obliques", "Graphisme", "Symétrie", "CE2", "Symétrie de figures à obliques", "Demi-figures complexes", 5, "passerelle", null, 1),
  G("g_parcours_fleches", "Graphisme", "Repérage", "GS,CP", "Coder et décoder un déplacement (flèches)", "Quadrillage, départ, arrivée, suite de flèches", 3, "gscp", "labyrinthe", 1, "Parcours réellement réalisable"),
  // Écriture
  G("e_lettre_cursive", "Écriture", "Lettres cursives", "GS,CP", "Écrire une lettre en cursive liée (départ, sens, liaisons)", "Lettre agrandie avec étapes numérotées, ligne guidée, ligne semi-guidée, ligne autonome (Seyès progressif)", 3, "gscp", null, 4, "Police liée vérifiée uniquement"),
  G("e_capitale", "Écriture", "Capitales d'imprimerie", "GS,CP", "Repérer, tracer et utiliser une capitale dans un mot et une phrase", "Repérage parmi des lettres, ligne guidée, mot, phrase à compléter", 2, "gscp", null, 8),
  G("e_chiffre", "Écriture", "Chiffres", "GS,CP", "Écrire un chiffre et le retrouver dans des nombres", "Repérage dans des étiquettes, chiffre agrandi, lignes guidée puis libre", 2, "gscp", "numeration", 3, "Une seule convention de tracé par chiffre"),
  // Français
  G("f_lettres_mobiles", "Français", "Mots et lettres", "GS,CP", "Reconstituer un mot à partir de ses lettres", "Image non ambiguë, cases = nombre de lettres, lettres mélangées", 2, "gscp", "lettresMobiles", 1),
  G("f_premiere_lettre", "Français", "Phonologie", "GS", "Trouver la lettre initiale d'un mot illustré", "Image + case vide + fin du mot", 1, "gscp", null, 1),
  G("f_son", "Français", "Phonologie", "GS,CP", "Discriminer un son (a, i, o, ou…)", "Images + cases sons à colorier ; mots à trou ; intrus", 2, "gscp", null, 1, "Un seul intrus par ligne"),
  G("f_bon_mot", "Français", "Lecture de mots", "GS,CP", "Choisir le mot qui correspond à l'image (paronymes)", "Image + 3 ou 4 mots proches", 3, "gscp", null, 4, "Une seule bonne réponse"),
  G("f_phrase_image", "Français", "Compréhension", "CP", "Associer une phrase à une image", "Images à gauche, phrases à droite", 2, "gscp", null, 1),
  G("f_determinants", "Français", "Grammaire", "GS,CP", "Choisir un/une, le/la", "Cartes image + étiquettes", 1, "gscp", null, 2),
  G("f_prepositions", "Français", "Grammaire", "CP", "Situer avec une préposition d'après une scène", "Grande scène + phrases à trous + banque de mots", 3, "gscp", null, 1, "Position univoque dans la scène"),
  G("f_ponctuation", "Français", "Ponctuation", "CP", "Choisir le point adapté", "Tableau de phrases + colonne réponse", 3, "gscp", null, 1, "Accepter plusieurs ponctuations justes au corrigé"),
  G("f_alphabet", "Français", "Ordre alphabétique", "CP", "Compléter et ranger des lettres", "Suites à trous, lettres à ranger dans des cases", 3, "gscp", null, 2),
  G("f_verbes", "Français", "Conjugaison", "CE1,CE2", "Repérer le verbe, trouver l'infinitif, conjuguer être/avoir", "Phrases numérotées + case réponse", 4, "passerelle", null, 4),
  // Mathématiques
  G("m_additions_bornees", "Mathématiques", "Calcul", "CP", "Additionner et soustraire dans une borne annoncée", "Colonnes de calculs + bande numérique d'appui", 2, "gscp", "additionsBornees", 3, "Aucun résultat au-delà de la borne"),
  G("m_comparer", "Mathématiques", "Numération", "GS,CP", "Comparer des nombres (<, >, =)", "Paires de nombres avec case centrale", 2, "gscp", "comparer", 3),
  G("m_droite", "Mathématiques", "Numération", "CP", "Compléter et placer des nombres sur une droite graduée", "Droites graduées régulières", 2, "gscp", "droiteNumerique", 1, "Graduations régulières"),
  G("m_dizaines", "Mathématiques", "Numération", "CP", "Lire dizaines et unités sur du matériel", "Barres de dix + cubes", 2, "gscp", null, 1),
  G("m_probleme_3_etapes", "Mathématiques", "Problèmes", "CP", "Résoudre un problème additif ou soustractif", "Départ / transformation / état final à dessiner + calcul", 2, "gscp", "probleme3Etapes", 1),
  G("m_monnaie", "Mathématiques", "Monnaie", "CP", "Compter une somme en euros (billets et pièces réalistes)", "Lignes de billets et pièces dessinés + case montant", 3, "gscp", "monnaie", 4, "Dessins conformes, jamais de photographies de billets"),
  G("m_rendre_monnaie", "Mathématiques", "Monnaie", "CE1,CE2", "Rendre la monnaie, prix décimaux", "Prix, billet donné, rendu", 5, "passerelle", null, 2),
  G("m_heure", "Mathématiques", "Heure", "CP,CE1", "Lire l'heure (pleine, demie, quart)", "Horloges dessinées exactement + case", 3, "gscp", "heure", 2, "Aiguille des heures à sa position exacte"),
  G("m_mesure", "Mathématiques", "Mesures", "CE1", "Mesurer avec une règle graduée", "Objet posé à partir de 0", 2, "passerelle", null, 1),
  G("m_labyrinthe_calculs", "Mathématiques", "Calcul", "CP,CE1", "Suivre un chemin de résultats", "Grille de nombres + calculs", 4, "gscp", "labyrinthe", 1, "Chemin continu et unique"),
  G("m_multiplications", "Mathématiques", "Calcul", "CE1,CE2", "Tables de multiplication", "Colonnes de produits", 3, "passerelle", null, 2),
  G("m_fractions", "Mathématiques", "Fractions", "CE2", "Colorier une fraction d'une figure partagée en parts égales", "Figures partagées + fraction", 4, "passerelle", "fractions", 1, "Parts égales, dénominateur = nombre de parts"),
  // Découverte du monde
  G("d_vivant", "Découverte du monde", "Le vivant", "GS,CP", "Classer les animaux selon leur déplacement", "Cartes animaux + cases", 2, "gscp", null, 2, "Réponses multiples signalées (un animal peut nager et voler)"),
  // Langues (modules séparés)
  G("l_imagier", "Langues", "Imagiers", "GS,CP,CE1", "Découvrir du vocabulaire (anglais, espagnol, créole guyanais)", "Imagier thématique bilingue, comptine originale, audio", 1, "langues", "imagier", 19, "Créole vérifié par une personne créolophone ; saisons adaptées à la Guyane"),
];

/** Références analysées sans gabarit dédié à ce stade (raison donnée) : 89 + 12 = 101 références V4. */
export const REFERENCES_NON_CONVERTIES: { motif: string; nombre: number }[] = [
  { motif: "Mots mêlés : lisibilité insuffisante au CP, gabarit futur pour la passerelle", nombre: 3 },
  { motif: "Couverture de manuel commercial : contexte seulement", nombre: 1 },
  { motif: "Vocabulaire (contraires, paires nom-verbe, un mot par lettre) : gabarit « relier » à créer", nombre: 3 },
  { motif: "Pronoms personnels : niveau CE1, à rattacher à la passerelle", nombre: 1 },
  { motif: "Forces et mouvements : consigne ambiguë (vivant / objet) à reformuler", nombre: 1 },
  { motif: "Évaluation de période : grille non officielle, servira au module évaluations", nombre: 1 },
  { motif: "Prix en dollars : converti en euros dans le gabarit monnaie", nombre: 1 },
  { motif: "Contenances (ml, L) : passerelle CE2, gabarit futur", nombre: 1 },
];

export const gabaritsDe = (collection: Collection) => GABARITS_V4.filter(g => g.collection === collection);
export const chapitres = (collection: Collection) => [...new Set(gabaritsDe(collection).map(g => `${g.domaine} › ${g.chapitre}`))];

// ── Hasard reproductible (même graine = même fiche) ─────────────────────────────
export function hasard(graine: number) { let a = graine >>> 0 || 1; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const entre = (r: () => number, a: number, b: number) => a + Math.floor(r() * (b - a + 1));
function melanger<T>(xs: T[], r: () => number): T[] { const a = [...xs]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

/** Contextes locaux originaux (Guyane) : aucun produit exclu, aucun personnage tiers. */
export const CONTEXTES = [
  { qui: "Maïa", il: "elle", objet: "mangues", lieu: "au marché de Cayenne" }, { qui: "Elio", il: "il", objet: "coquillages", lieu: "sur la plage" },
  { qui: "Nayla", il: "elle", objet: "graines de wassaï", lieu: "dans le jardin" }, { qui: "Noa", il: "il", objet: "ananas", lieu: "au marché" },
  { qui: "Sali", il: "elle", objet: "colibris dessinés", lieu: "à l'école" }, { qui: "Kenzo", il: "il", objet: "pirogues en bois", lieu: "au bord du fleuve" },
  { qui: "Lina", il: "elle", objet: "papayes", lieu: "chez sa grand-mère" }, { qui: "Yanis", il: "il", objet: "billes", lieu: "dans la cour" },
];

// ── Générateurs ─────────────────────────────────────────────────────────────────
export function additionsBornees(o: { borne: number; nombre: number; operation?: "+" | "-" | "mixte"; graine: number }): Exercice {
  const r = hasard(o.graine); const calculs: string[] = []; const reponses: number[] = []; const vus = new Set<string>();
  for (let essai = 0; calculs.length < o.nombre && essai < 2000; essai++) {
    const op = o.operation === "mixte" ? (r() < 0.5 ? "+" : "-") : (o.operation || "+");
    const total = entre(r, 2, o.borne); const a = entre(r, 1, total - 1);
    const k = op === "+" ? `${a} + ${total - a}` : `${total} - ${a}`; if (vus.has(k)) continue;
    vus.add(k); calculs.push(k); reponses.push(op === "+" ? total : total - a);
  }
  return { type: "addition", consigne: `Calcule. Les résultats ne dépassent pas ${o.borne}.`, borne: o.borne, calculs, reponses };
}

export function comparer(o: { max: number; nombre: number; graine: number }): Exercice {
  const r = hasard(o.graine); const items: Exercice["items"] = [];
  for (let i = 0; i < o.nombre; i++) { const a = entre(r, 0, o.max), b = i % 6 === 5 ? a : entre(r, 0, o.max); items.push({ libelle: `${a} … ${b}`, bonnes: [a < b ? "<" : a > b ? ">" : "="] }); }
  return { type: "comparaison", consigne: "Écris <, > ou = entre les deux nombres.", items };
}

export function droiteNumerique(o: { debut: number; fin: number; manquants: number; graine: number }): Exercice & { graduations: (number | null)[] } {
  const r = hasard(o.graine); const tous = Array.from({ length: o.fin - o.debut + 1 }, (_, i) => o.debut + i);
  const caches = new Set(melanger(tous.slice(1, -1), r).slice(0, Math.min(o.manquants, tous.length - 2)));
  return { type: "droite", consigne: "Écris les nombres qui manquent sur la droite.", graduations: tous.map(n => caches.has(n) ? null : n), items: [...caches].sort((a, b) => a - b).map(n => ({ libelle: `case ${n - o.debut + 1}`, bonnes: [String(n)] })) };
}

export function probleme3Etapes(o: { nombre: number; max: number; graine: number }): Exercice & { problemes: { texte: string; depart: number; change: number; signe: "+" | "-"; resultat: number }[] } {
  const r = hasard(o.graine); const problemes = melanger(CONTEXTES, r).slice(0, o.nombre).map((c, i) => {
    const signe: "+" | "-" = i % 2 ? "-" : "+"; const depart = entre(r, 2, o.max - 1);
    const change = signe === "+" ? entre(r, 1, o.max - depart) : entre(r, 1, depart - 1);
    const resultat = signe === "+" ? depart + change : depart - change;
    const Il = c.il === "il" ? "Il" : "Elle";
    const texte = signe === "+" ? `${c.qui} a ${depart} ${c.objet} ${c.lieu}. On lui en donne ${change}. Combien en a-t-${c.il} maintenant ?`
      : `${c.qui} a ${depart} ${c.objet} ${c.lieu}. ${Il} en donne ${change}. Combien lui en reste-t-il ?`;
    return { texte, depart, change, signe, resultat };
  });
  return { type: "probleme", consigne: "Lis, dessine la fin de l'histoire, puis calcule.", borne: o.max, problemes, calculs: problemes.map(p => `${p.depart} ${p.signe} ${p.change}`), reponses: problemes.map(p => p.resultat) };
}

/** Valeurs réelles des euros (centimes exclus en CP). */
export const VALEURS_EUROS = [1, 2, 5, 10, 20, 50];
export function monnaie(o: { max: number; nombre: number; graine: number }): Exercice & { lignes: { valeurs: number[]; total: number }[] } {
  const r = hasard(o.graine); const lignes: { valeurs: number[]; total: number }[] = [];
  while (lignes.length < o.nombre) {
    const n = entre(r, 2, 4); const valeurs: number[] = []; let total = 0;
    for (let i = 0; i < n; i++) { const possibles = VALEURS_EUROS.filter(v => total + v <= o.max); if (!possibles.length) break; const v = possibles[Math.floor(r() * possibles.length)]; valeurs.push(v); total += v; }
    if (valeurs.length >= 2) lignes.push({ valeurs: valeurs.sort((a, b) => b - a), total });
  }
  return { type: "monnaie", consigne: "Compte l'argent et écris la somme.", borne: o.max, lignes, calculs: lignes.map(l => l.valeurs.join(" + ")), reponses: lignes.map(l => l.total) };
}

/** Labyrinthe creusé par parcours aléatoire : un chemin existe toujours (vérifié par cheminLabyrinthe). */
export function labyrinthe(o: { largeur: number; hauteur: number; graine: number }): Exercice {
  const r = hasard(o.graine); const W = o.largeur * 2 + 1, H = o.hauteur * 2 + 1;
  const g = Array.from({ length: H }, () => Array(W).fill("#")); const pile: [number, number][] = [[1, 1]]; g[1][1] = " ";
  while (pile.length) {
    const [x, y] = pile[pile.length - 1];
    const voisins = melanger([[2, 0], [-2, 0], [0, 2], [0, -2]], r).map(([dx, dy]) => [x + dx, y + dy, x + dx / 2, y + dy / 2]).filter(([nx, ny]) => nx > 0 && ny > 0 && nx < W - 1 && ny < H - 1 && g[ny][nx] === "#");
    if (!voisins.length) { pile.pop(); continue; }
    const [nx, ny, mx, my] = voisins[0]; g[my][mx] = " "; g[ny][nx] = " "; pile.push([nx, ny]);
  }
  g[1][1] = "D"; g[H - 2][W - 2] = "A";
  return { type: "labyrinthe", consigne: "Trace le chemin du départ jusqu'à l'arrivée.", grille: g.map(l => l.join("")) };
}

export function lettresMobiles(o: { mots: string[]; graine: number }): Exercice & { cartes: { mot: string; lettres: string[] }[] } {
  const r = hasard(o.graine);
  const cartes = o.mots.map(m => { const l = m.split(""); let s = melanger(l, r); for (let i = 0; i < 50 && s.join("") === m && l.length > 1; i++) s = melanger(l, r); return { mot: m, lettres: s }; });
  return { type: "lettres_mobiles", consigne: "Remets les lettres dans l'ordre pour écrire le mot.", cartes, items: cartes.map(c => ({ libelle: c.lettres.join(" "), image: c.mot, bonnes: [c.mot] })) };
}

/** Heures : angles exacts des aiguilles (degrés depuis midi), pour un dessin juste. */
export function angleAiguilles(h: number, m: number) { return { heures: ((h % 12) + m / 60) * 30, minutes: m * 6 }; }
export function heure(o: { mode: "pleine" | "demie" | "quart"; nombre: number; graine: number }): Exercice & { horloges: { h: number; m: number; heures: number; minutes: number }[] } {
  const r = hasard(o.graine); const mins = o.mode === "pleine" ? [0] : o.mode === "demie" ? [0, 30] : [0, 15, 30, 45]; const vus = new Set<string>(); const horloges: any[] = [];
  while (horloges.length < o.nombre) { const h = entre(r, 1, 12), m = mins[Math.floor(r() * mins.length)]; if (vus.has(h + ":" + m)) continue; vus.add(h + ":" + m); horloges.push({ h, m, ...angleAiguilles(h, m) }); }
  return { type: "heure", consigne: "Écris l'heure indiquée par chaque horloge.", horloges, items: horloges.map(x => ({ libelle: "horloge", bonnes: [`${x.h} h ${String(x.m).padStart(2, "0")}`] })) };
}

export function fractions(o: { nombre: number; graine: number }): Exercice {
  const r = hasard(o.graine); const fr: Exercice["fractions"] = [];
  for (let i = 0; i < o.nombre; i++) { const parts = entre(r, 2, 8); fr.push({ numerateur: entre(r, 1, parts), parts, partsEgales: true }); }
  return { type: "fraction", consigne: "Colorie la fraction indiquée sous chaque figure.", fractions: fr };
}

// ── Imagiers de langues (modules séparés) ────────────────────────────────────────
/** Lexique original. Le créole guyanais est une PROPOSITION non vérifiée (gcrVerifie = false) : jamais validé sans relecture créolophone. */
export const LEXIQUE: Record<string, { fr: string; en: string; es: string; gcr: string; gcrVerifie: boolean }[]> = {
  fruits: [
    { fr: "la mangue", en: "a mango", es: "el mango", gcr: "mango", gcrVerifie: false },
    { fr: "l'ananas", en: "a pineapple", es: "la piña", gcr: "zannanna", gcrVerifie: false },
    { fr: "la banane", en: "a banana", es: "el plátano", gcr: "fig", gcrVerifie: false },
    { fr: "la papaye", en: "a papaya", es: "la papaya", gcr: "papay", gcrVerifie: false },
    { fr: "la noix de coco", en: "a coconut", es: "el coco", gcr: "koko", gcrVerifie: false },
    { fr: "le citron", en: "a lemon", es: "el limón", gcr: "sitron", gcrVerifie: false },
  ],
  nature: [
    { fr: "le soleil", en: "the sun", es: "el sol", gcr: "solèy", gcrVerifie: false },
    { fr: "la pluie", en: "the rain", es: "la lluvia", gcr: "lapli", gcrVerifie: false },
    { fr: "l'arbre", en: "a tree", es: "el árbol", gcr: "pyé-bwa", gcrVerifie: false },
    { fr: "le fleuve", en: "the river", es: "el río", gcr: "larivyè", gcrVerifie: false },
    { fr: "la forêt", en: "the forest", es: "el bosque", gcr: "bwa", gcrVerifie: false },
    { fr: "la mer", en: "the sea", es: "el mar", gcr: "lanmè", gcrVerifie: false },
  ],
  couleurs: [
    { fr: "rouge", en: "red", es: "rojo", gcr: "rouj", gcrVerifie: false }, { fr: "jaune", en: "yellow", es: "amarillo", gcr: "jòn", gcrVerifie: false },
    { fr: "vert", en: "green", es: "verde", gcr: "vèr", gcrVerifie: false }, { fr: "bleu", en: "blue", es: "azul", gcr: "blé", gcrVerifie: false },
    { fr: "orange", en: "orange", es: "naranja", gcr: "oranj", gcrVerifie: false }, { fr: "noir", en: "black", es: "negro", gcr: "nwè", gcrVerifie: false },
  ],
};
export function imagier(o: { theme: keyof typeof LEXIQUE | string; langue: "en" | "es" | "gcr" }): Exercice & { langue: string; mots: { fr: string; cible: string; aVerifier: boolean }[] } {
  const mots = (LEXIQUE[o.theme] || []).map(x => ({ fr: x.fr, cible: x[o.langue], aVerifier: o.langue === "gcr" ? !x.gcrVerifie : true }));
  return { type: "imagier", consigne: "Regarde, écoute et dis le mot.", langue: o.langue, mots, items: mots.map(m => ({ libelle: m.fr, bonnes: [m.cible] })) };
}

/** Fiche prête pour le contrôle qualité, à partir d'un gabarit et d'un ou plusieurs exercices générés. */
export function ficheDepuis(g: Gabarit, titre: string, niveau: string, exercices: Exercice[], extra: Partial<Fiche> = {}): Fiche {
  return { titre, niveau, collection: g.collection === "langues" ? undefined : g.collection, exercices, mise_en_page: { marge_mm: 12, format: "A4" }, ...extra };
}
