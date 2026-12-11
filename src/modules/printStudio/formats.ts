// ═══════════════════════════════════════════════════════════
// Bellaïa Print Studio — formats d'impression (règles pures, testées : tests/unit/t_print_studio.js).
// Toutes les dimensions sont en millimètres et restent modifiables : les gabarits de découpe DÉFINITIFS
// ne sont proposés que lorsque les dimensions réelles de l'emballage sont connues (voir `dimensionsReelles`).
// ═══════════════════════════════════════════════════════════

export type Forme = "rond" | "carre" | "rect" | "arrondi" | "suspendue" | "page";
export type Format = { id: string; libelle: string; forme: Forme; largeur: number; hauteur: number };

const rond = (d: number): Format => ({ id: `rond_${d}`, libelle: `Rond ${d} mm`, forme: "rond", largeur: d, hauteur: d });
const carre = (c: number): Format => ({ id: `carre_${c}`, libelle: `Carré ${c} × ${c} mm`, forme: "carre", largeur: c, hauteur: c });
const rect = (l: number, h: number): Format => ({ id: `rect_${l}x${h}`, libelle: `${l} × ${h} mm`, forme: "rect", largeur: l, hauteur: h });

export const FORMATS_RONDS = [25, 30, 40, 50, 60, 70, 80, 100].map(rond);
export const FORMATS_CARRES = [30, 40, 50, 60, 80].map(carre);
export const FORMATS_RECTS = [[50, 30], [60, 40], [70, 40], [80, 50], [85, 55], [90, 50], [100, 70], [100, 150]].map(([l, h]) => rect(l, h));
export const FORMATS_PAPIER: Format[] = [
  { id: "A3", libelle: "A3", forme: "page", largeur: 297, hauteur: 420 },
  { id: "A4", libelle: "A4", forme: "page", largeur: 210, hauteur: 297 },
  { id: "A5", libelle: "A5", forme: "page", largeur: 148, hauteur: 210 },
  { id: "A6", libelle: "A6", forme: "page", largeur: 105, hauteur: 148 },
];
export const TOUS_FORMATS: Format[] = [...FORMATS_RONDS, ...FORMATS_CARRES, ...FORMATS_RECTS, ...FORMATS_PAPIER];

/** Supports papier proposés pour les planches. */
export const PAPIERS = [
  { id: "autocollant", libelle: "Papier autocollant" },
  { id: "cartonne", libelle: "Papier cartonné (cartes)" },
  { id: "standard", libelle: "Papier standard" },
] as const;

export const FOND_PERDU_DEFAUT = 3;   // mm, configurable (imprimeur)
export const ZONE_SURE_DEFAUT = 3;    // mm à l'intérieur du format fini
export const DPI_CIBLE = 300;

export function formatPersonnalise(largeur: number, hauteur: number, forme: Forme = "rect"): Format | null {
  if (!(largeur >= 10 && hauteur >= 10 && largeur <= 1000 && hauteur <= 1000)) return null;
  const l = Math.round(largeur * 10) / 10, h = Math.round(hauteur * 10) / 10;
  return { id: `perso_${forme}_${l}x${h}`, libelle: `Personnalisé ${l} × ${h} mm`, forme, largeur: l, hauteur: h };
}

/** Pixels nécessaires pour une image matricielle à 300 dpi sur la dimension réelle (fond perdu compris). */
export function pixelsRequis(largeurMm: number, hauteurMm: number, fondPerdu = 0, dpi = DPI_CIBLE) {
  const pouces = (mm: number) => mm / 25.4;
  return { l: Math.ceil(pouces(largeurMm + 2 * fondPerdu) * dpi), h: Math.ceil(pouces(hauteurMm + 2 * fondPerdu) * dpi) };
}

/** Une image source suffit-elle pour 300 dpi ? (sinon : signalée « pixellisée à l'impression »). */
export function resolutionSuffisante(pxL: number, pxH: number, largeurMm: number, hauteurMm: number, fondPerdu = 0) {
  const r = pixelsRequis(largeurMm, hauteurMm, fondPerdu);
  return pxL >= r.l && pxH >= r.h;
}
