// ═══════════════════════════════════════════════════════════
// Bellaïa Print Studio — planche d'impression intelligente (règle pure, testée).
// Place un ou plusieurs modèles (quantités, dimensions différentes) sur des feuilles A4/A3/personnalisées
// en limitant le gaspillage : tri par hauteur décroissante, rangées (« étagères »), rotation de 90° autorisée
// quand elle fait tenir davantage d'exemplaires. Chaque pièce occupe son format + 2 × fond perdu.
// ═══════════════════════════════════════════════════════════

export type Piece = { id: string; largeur: number; hauteur: number; quantite: number; rotationPermise?: boolean };
export type Feuille = { largeur: number; hauteur: number };
export type Options = { marge: number; espacement: number; fondPerdu: number };
export type Placement = { id: string; page: number; x: number; y: number; largeur: number; hauteur: number; tourne: boolean };
export type Planche = { pages: number; placements: Placement[]; nonPlaces: { id: string; quantite: number; motif: string }[]; tauxUtilisation: number };

export const OPTIONS_DEFAUT: Options = { marge: 8, espacement: 4, fondPerdu: 0 };

/** Nombre maximal d'exemplaires d'un format sur une feuille (grille simple), avec ou sans rotation. */
export function capacite(p: { largeur: number; hauteur: number }, f: Feuille, o: Options = OPTIONS_DEFAUT): { n: number; tourne: boolean } {
  const utileL = f.largeur - 2 * o.marge, utileH = f.hauteur - 2 * o.marge;
  const n = (w: number, h: number) => {
    const W = w + 2 * o.fondPerdu, H = h + 2 * o.fondPerdu;
    if (W > utileL || H > utileH) return 0;
    return Math.floor((utileL + o.espacement) / (W + o.espacement)) * Math.floor((utileH + o.espacement) / (H + o.espacement));
  };
  const droit = n(p.largeur, p.hauteur), tourne = n(p.hauteur, p.largeur);
  return tourne > droit ? { n: tourne, tourne: true } : { n: droit, tourne: false };
}

export function imposer(pieces: Piece[], f: Feuille, o: Options = OPTIONS_DEFAUT): Planche {
  const utileL = f.largeur - 2 * o.marge, utileH = f.hauteur - 2 * o.marge;
  const nonPlaces: Planche["nonPlaces"] = [];
  // Exemplaires unitaires, orientés au mieux, triés par hauteur décroissante.
  const unites: { id: string; w: number; h: number; tourne: boolean }[] = [];
  for (const p of pieces) {
    const q = Math.max(0, Math.floor(p.quantite || 0)); if (!q) continue;
    const c = capacite(p, f, o);
    if (c.n === 0) { nonPlaces.push({ id: p.id, quantite: q, motif: "Format plus grand que la zone imprimable de la feuille." }); continue; }
    const tourne = p.rotationPermise !== false && c.tourne;
    const w = (tourne ? p.hauteur : p.largeur) + 2 * o.fondPerdu, h = (tourne ? p.largeur : p.hauteur) + 2 * o.fondPerdu;
    for (let i = 0; i < q; i++) unites.push({ id: p.id, w, h, tourne });
  }
  unites.sort((a, b) => b.h - a.h || b.w - a.w);
  const placements: Placement[] = [];
  type Etagere = { y: number; h: number; x: number };
  const pagesEtageres: Etagere[][] = [];
  for (const u of unites) {
    let place = false;
    for (let pg = 0; pg < pagesEtageres.length && !place; pg++) {
      const et = pagesEtageres[pg];
      for (const e of et) if (u.h <= e.h && e.x + u.w <= utileL + 1e-9) { placements.push({ id: u.id, page: pg, x: o.marge + e.x, y: o.marge + e.y, largeur: u.w, hauteur: u.h, tourne: u.tourne }); e.x += u.w + o.espacement; place = true; break; }
      if (!place) {
        const bas = et.length ? et[et.length - 1].y + et[et.length - 1].h + o.espacement : 0;
        if (bas + u.h <= utileH + 1e-9) { et.push({ y: bas, h: u.h, x: u.w + o.espacement }); placements.push({ id: u.id, page: pg, x: o.marge, y: o.marge + bas, largeur: u.w, hauteur: u.h, tourne: u.tourne }); place = true; }
      }
    }
    if (!place) { pagesEtageres.push([{ y: 0, h: u.h, x: u.w + o.espacement }]); placements.push({ id: u.id, page: pagesEtageres.length - 1, x: o.marge, y: o.marge, largeur: u.w, hauteur: u.h, tourne: u.tourne }); }
  }
  const pages = pagesEtageres.length;
  const surfacePieces = placements.reduce((s, p) => s + p.largeur * p.hauteur, 0);
  return { pages, placements, nonPlaces, tauxUtilisation: pages ? Math.round((surfacePieces / (pages * f.largeur * f.hauteur)) * 1000) / 10 : 0 };
}

/** Aucun chevauchement et tout reste dans la zone imprimable (contrôle utilisé par les tests et avant export). */
export function planchesValides(pl: Planche, f: Feuille, o: Options = OPTIONS_DEFAUT): boolean {
  for (const a of pl.placements) {
    if (a.x < o.marge - 1e-6 || a.y < o.marge - 1e-6 || a.x + a.largeur > f.largeur - o.marge + 1e-6 || a.y + a.hauteur > f.hauteur - o.marge + 1e-6) return false;
  }
  for (let i = 0; i < pl.placements.length; i++) for (let j = i + 1; j < pl.placements.length; j++) {
    const a = pl.placements[i], b = pl.placements[j]; if (a.page !== b.page) continue;
    if (a.x < b.x + b.largeur - 1e-6 && b.x < a.x + a.largeur - 1e-6 && a.y < b.y + b.hauteur - 1e-6 && b.y < a.y + a.hauteur - 1e-6) return false;
  }
  return true;
}

/**
 * Remplit la place restante de la DERNIÈRE page en ajoutant des exemplaires des mêmes modèles (à tour de rôle),
 * sans jamais créer de page supplémentaire. Renvoie les quantités ajustées (proposition : la fondatrice garde la main).
 */
export function completerDernierePage(pieces: Piece[], f: Feuille, o: Options = OPTIONS_DEFAUT, maxAjouts = 200): Piece[] {
  let courant = pieces.map(p => ({ ...p }));
  const pages = imposer(courant, f, o).pages; if (!pages) return courant;
  let ajoutes = 0, progression = true;
  while (progression && ajoutes < maxAjouts) {
    progression = false;
    for (let i = 0; i < courant.length && ajoutes < maxAjouts; i++) {
      const essai = courant.map((p, j) => j === i ? { ...p, quantite: p.quantite + 1 } : p);
      if (imposer(essai, f, o).pages === pages && imposer(essai, f, o).nonPlaces.length === 0) { courant = essai; ajoutes++; progression = true; }
    }
  }
  return courant;
}
