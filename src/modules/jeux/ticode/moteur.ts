// ═══════════════════════════════════════════════════════════
// Ti-Code Péyi — moteur de jeu (règles pures, sans réseau, sans IA).
// Apprentissage de la programmation : séquences, boucles (« répète »), débogage (« trouve et corrige l'erreur »).
// Le plateau est un chemin dans un décor (forêt, fleuve, village…) ; Ti-Colibri suit les instructions de l'enfant.
// ═══════════════════════════════════════════════════════════

export type Direction = "haut" | "bas" | "gauche" | "droite";
export type Instruction = { type: "avance"; dir: Direction } | { type: "repete"; fois: number; corps: Instruction[] };
export type Case = "chemin" | "obstacle" | "eau" | "fleur" | "nid" | "depart" | "vide";
export type Niveau = {
  id: string; titre: string; consigne: string; notion: "sequence" | "boucle" | "debogage";
  decor: "foret" | "fleuve" | "village" | "mangrove" | "plage" | "jardin";
  grille: string[];               // D départ, N nid, . chemin, # obstacle, ~ eau, * fleur à butiner, espace = hors chemin
  maxInstructions: number;        // cible pour 3 étoiles
  programmeBugge?: Instruction[];  // débogage : programme fourni avec une erreur à trouver
  boucleAutorisee?: boolean;
};

export const DELTA: Record<Direction, [number, number]> = { haut: [0, -1], bas: [0, 1], gauche: [-1, 0], droite: [1, 0] };
const av = (dir: Direction): Instruction => ({ type: "avance", dir });

export const NIVEAUX: Niveau[] = [
  { id: "foret-1", titre: "Le premier vol", notion: "sequence", decor: "foret", maxInstructions: 3,
    consigne: "Aide Ti-Colibri à rejoindre son nid : place les flèches dans le bon ordre.",
    grille: ["D..N"] },
  { id: "foret-2", titre: "Le grand fromager", notion: "sequence", decor: "foret", maxInstructions: 4,
    consigne: "Contourne le grand arbre pour retrouver le nid.",
    grille: ["D.#", " ..", "  N"] },
  { id: "fleuve-1", titre: "Au bord du fleuve", notion: "sequence", decor: "fleuve", maxInstructions: 6,
    consigne: "Évite l'eau et butine la fleur avant d'arriver au nid.",
    grille: ["D.~~", " .* ", " ...N"] },
  { id: "foret-3", titre: "Le long sentier", notion: "boucle", decor: "foret", maxInstructions: 2, boucleAutorisee: true,
    consigne: "Le chemin est long ! Utilise « Répète » pour écrire un programme plus court.",
    grille: ["D.....N"] },
  { id: "village-1", titre: "Trouve et corrige l'erreur", notion: "debogage", decor: "village", maxInstructions: 4,
    consigne: "Le programme de Ti-Colibri contient une erreur. Trouve-la et corrige-la !",
    grille: ["D..", "  .", "  N"],
    programmeBugge: [av("droite"), av("droite"), av("bas"), av("droite")] },
];

export type Pos = { x: number; y: number };
export function lireGrille(n: Niveau) {
  let depart: Pos = { x: 0, y: 0 }, nid: Pos = { x: 0, y: 0 }; const fleurs: Pos[] = [];
  n.grille.forEach((ligne, y) => [...ligne].forEach((c, x) => {
    if (c === "D") depart = { x, y }; if (c === "N") nid = { x, y }; if (c === "*") fleurs.push({ x, y });
  }));
  return { depart, nid, fleurs, largeur: Math.max(...n.grille.map(l => l.length)), hauteur: n.grille.length };
}
export function caseEn(n: Niveau, p: Pos): Case {
  const c = n.grille[p.y]?.[p.x];
  return c === "D" ? "depart" : c === "N" ? "nid" : c === "." ? "chemin" : c === "#" ? "obstacle" : c === "~" ? "eau" : c === "*" ? "fleur" : "vide";
}

/** Déplie les boucles (limite de sécurité contre les programmes infinis). */
export function deplier(p: Instruction[], limite = 200): Direction[] {
  const out: Direction[] = [];
  const aplatir = (l: Instruction[]) => { for (const i of l) { if (out.length > limite) return; if (i.type === "avance") out.push(i.dir); else for (let k = 0; k < Math.min(i.fois, 20); k++) aplatir(i.corps); } };
  aplatir(p); return out.slice(0, limite);
}
export const tailleProgramme = (p: Instruction[]): number => p.reduce((s, i) => s + (i.type === "avance" ? 1 : 1 + tailleProgramme(i.corps)), 0);

export type Etape = { pos: Pos; dir: Direction; etat: "ok" | "obstacle" | "eau" | "hors_chemin" };
export type Resultat = { etapes: Etape[]; reussi: boolean; erreur: null | { indice: number; motif: string }; fleursButinees: number; etoiles: 0 | 1 | 2 | 3 };

/** Exécute le programme pas à pas ; s'arrête à la première erreur (message adapté aux enfants). */
export function executer(n: Niveau, programme: Instruction[]): Resultat {
  const g = lireGrille(n); let pos = { ...g.depart }; const etapes: Etape[] = []; const butinees = new Set<string>();
  const mouvements = deplier(programme);
  for (let i = 0; i < mouvements.length; i++) {
    const [dx, dy] = DELTA[mouvements[i]]; const suiv = { x: pos.x + dx, y: pos.y + dy }; const c = caseEn(n, suiv);
    if (c === "obstacle") { etapes.push({ pos, dir: mouvements[i], etat: "obstacle" }); return fin(false, { indice: i, motif: "Oh non ! Un arbre bloque le passage. Essaie un autre chemin." }); }
    if (c === "eau") { etapes.push({ pos, dir: mouvements[i], etat: "eau" }); return fin(false, { indice: i, motif: "Attention, c'est l'eau du fleuve ! Ti-Colibri doit rester sur le sentier." }); }
    if (c === "vide") { etapes.push({ pos, dir: mouvements[i], etat: "hors_chemin" }); return fin(false, { indice: i, motif: "Ti-Colibri est sorti du sentier. Regarde bien le chemin." }); }
    pos = suiv; etapes.push({ pos, dir: mouvements[i], etat: "ok" });
    if (c === "fleur") butinees.add(`${pos.x},${pos.y}`);
  }
  const surNid = pos.x === g.nid.x && pos.y === g.nid.y;
  if (!surNid) return fin(false, { indice: mouvements.length, motif: mouvements.length ? "Ti-Colibri n'est pas encore arrivé au nid. Ajoute des flèches !" : "Place des flèches pour guider Ti-Colibri." });
  if (butinees.size < g.fleurs.length) return fin(false, { indice: mouvements.length, motif: "Tu as oublié de butiner la fleur !" });
  return fin(true, null);
  function fin(reussi: boolean, erreur: Resultat["erreur"]): Resultat {
    const t = tailleProgramme(programme);
    const etoiles = !reussi ? 0 : t <= n.maxInstructions ? 3 : t <= n.maxInstructions + 2 ? 2 : 1;
    return { etapes, reussi, erreur, fleursButinees: butinees.size, etoiles: etoiles as Resultat["etoiles"] };
  }
}

// ── Progression (sauvegarde locale ; synchronisation en base prévue avec Bellaïa Play) ──
export type Progression = { etoiles: Record<string, number>; dernierNiveau: string | null; maj: string };
export const progressionVide = (): Progression => ({ etoiles: {}, dernierNiveau: null, maj: new Date(0).toISOString() });
export function enregistrerReussite(p: Progression, niveauId: string, etoiles: number, quand = new Date()): Progression {
  return { etoiles: { ...p.etoiles, [niveauId]: Math.max(p.etoiles[niveauId] || 0, etoiles) }, dernierNiveau: niveauId, maj: quand.toISOString() };
}
/** Un niveau est ouvert si c'est le premier ou si le précédent est réussi. */
export const niveauOuvert = (p: Progression, index: number) => index === 0 || (p.etoiles[NIVEAUX[index - 1].id] || 0) > 0;
export const totalEtoiles = (p: Progression) => Object.values(p.etoiles).reduce((s, e) => s + e, 0);
