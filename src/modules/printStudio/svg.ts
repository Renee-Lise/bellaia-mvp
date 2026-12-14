// ═══════════════════════════════════════════════════════════
// Bellaïa Print Studio — rendu vectoriel (SVG en millimètres).
// • Textes et illustrations vectoriels (pas de pixellisation), QR codes vectoriels.
// • Fond perdu configurable (3 mm par défaut), traits de coupe facultatifs, zone sûre.
// • Planche : imposition (imposition.ts) + mire de contrôle « 100 mm » pour imprimer à 100 % sans mise à l'échelle.
// Pur : aucune dépendance au navigateur ; utilisé par l'écran et par le générateur de fichiers.
// ═══════════════════════════════════════════════════════════
import QRCode from "qrcode";
import type { Forme } from "./formats";
import type { Champ, Qr, Element } from "./qualite";
import { imposer, type Feuille, type Options, type Planche } from "./imposition";

export type Support = {
  id: string; marque: string; collection: string; categorie: string; nom: string;
  forme: Forme; largeur: number; hauteur: number; rayon?: number;
  fond: string;                      // couleur étendue au fond perdu
  champs: Champ[]; qr?: Qr | null; telephones?: string[]; textes?: string[]; elements?: Element[]; alimentaire?: boolean;
  dessin: string;                    // contenu SVG en mm, origine = coin haut gauche du format fini
};

export const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const f2 = (n: number) => Math.round(n * 1000) / 1000;

/** QR code vectoriel (chemin unique) dans un carré de `taille` mm, zone calme de 2 modules comprise. */
export function qrSvg(texte: string, x: number, y: number, taille: number, couleur = "#000", fond = "#fff"): string {
  const q = QRCode.create(texte, { errorCorrectionLevel: "M" });
  const n = q.modules.size, total = n + 4, m = taille / total;
  let d = "";
  for (let r = 0; r < n; r++) {
    let c = 0;
    while (c < n) {
      if (q.modules.get(r, c)) { let k = c; while (k < n && q.modules.get(r, k)) k++; d += `M${f2(x + (c + 2) * m)} ${f2(y + (r + 2) * m)}h${f2((k - c) * m)}v${f2(m)}h${f2(-(k - c) * m)}z`; c = k; }
      else c++;
    }
  }
  return `<rect x="${f2(x)}" y="${f2(y)}" width="${f2(taille)}" height="${f2(taille)}" fill="${fond}"/><path d="${d}" fill="${couleur}"/>`;
}

/** Contour du format fini (pour découpe ou masque). */
export function contour(s: Pick<Support, "forme" | "largeur" | "hauteur" | "rayon">): string {
  if (s.forme === "rond") return `<circle cx="${s.largeur / 2}" cy="${s.hauteur / 2}" r="${s.largeur / 2}"/>`;
  const r = s.forme === "arrondi" || s.forme === "suspendue" ? (s.rayon ?? 4) : (s.rayon ?? 0);
  return `<rect x="0" y="0" width="${s.largeur}" height="${s.hauteur}" rx="${r}" ry="${r}"/>`;
}

/** Tracé de coupe circulaire fin (gris), visible sur l'impression : repère de découpe des stickers ronds. */
function contourCoupeRond(s: Pick<Support, "largeur" | "hauteur">): string {
  return `<circle cx="${s.largeur / 2}" cy="${s.hauteur / 2}" r="${s.largeur / 2}" fill="none" stroke="#8a8a8a" stroke-width="0.12" stroke-dasharray="1 0.8" data-role="coupe"/>`;
}

function traitsDeCoupe(L: number, H: number, b: number): string {
  const lg = 5, ec = b + 1, st = `stroke="#000" stroke-width="0.15"`;
  const t: string[] = [];
  for (const [x, y, sx, sy] of [[0, 0, -1, -1], [L, 0, 1, -1], [0, H, -1, 1], [L, H, 1, 1]] as const) {
    t.push(`<line x1="${x + sx * ec}" y1="${y}" x2="${x + sx * (ec + lg)}" y2="${y}" ${st}/>`, `<line x1="${x}" y1="${y + sy * ec}" x2="${x}" y2="${y + sy * (ec + lg)}" ${st}/>`);
  }
  return t.join("");
}

export type OptionsRendu = { fondPerdu?: number; traitsCoupe?: boolean; contourDecoupe?: boolean; polices?: string; /** remplace les chemins d'images (ex. par des données intégrées) pour un fichier autonome */ images?: Record<string, string> };

/** SVG autonome d'un support. Avec traits de coupe, une marge de 8 mm entoure le fond perdu. */
export function rendreSupport(s: Support, o: OptionsRendu = {}): string {
  const b = o.fondPerdu ?? 0, m = o.traitsCoupe ? b + 8 : b;
  const W = s.largeur + 2 * m, H = s.hauteur + 2 * m;
  const clip = `ps-${s.id}`;
  // Le fond s'étend au fond perdu ; le dessin est découpé au fond perdu (les fonds pleins débordent, le reste non).
  // Rond : le fond perdu suit le cercle (r + fond perdu) ; jamais de fond carré autour d'un sticker rond.
  const rond = s.forme === "rond";
  const fond = rond ? `<circle cx="${s.largeur / 2}" cy="${s.hauteur / 2}" r="${f2(s.largeur / 2 + b)}" fill="${s.fond}"/>`
    : `<rect x="${-b}" y="${-b}" width="${s.largeur + 2 * b}" height="${s.hauteur + 2 * b}" fill="${s.fond}"/>`;
  const zoneClip = rond ? `<circle cx="${s.largeur / 2}" cy="${s.hauteur / 2}" r="${f2(s.largeur / 2 + b)}"/>` : `<rect x="${-b}" y="${-b}" width="${s.largeur + 2 * b}" height="${s.hauteur + 2 * b}"/>`;
  let dessin = s.dessin;
  for (const [chemin, donnees] of Object.entries(o.images || {})) dessin = dessin.split(`href="${chemin}"`).join(`href="${donnees}"`);
  const decoupe = o.contourDecoupe ? `<g fill="none" stroke="#ff00ff" stroke-width="0.1" data-role="decoupe">${contour(s)}</g>` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${f2(W)}mm" height="${f2(H)}mm" viewBox="${f2(-m)} ${f2(-m)} ${f2(W)} ${f2(H)}">`
    + (o.polices ? `<style>${o.polices}</style>` : "")
    + `<title>${esc(s.nom)}</title><defs><clipPath id="${clip}">${zoneClip}</clipPath></defs>`
    + `<g clip-path="url(#${clip})">${fond}${dessin}</g>${decoupe}${o.traitsCoupe ? traitsDeCoupe(s.largeur, s.hauteur, b) + (rond && !o.contourDecoupe ? contourCoupeRond(s) : "") : ""}</svg>`;
}

/** Fichier de découpe d'une planche (Cricut, Silhouette, imprimeur) : uniquement les contours au format fini, même mise en page. */
export function decoupePlanches(pl: Planche, cmd: CommandePlanche, feuille: Feuille = { largeur: 210, hauteur: 297 }, fondPerdu = 0): string[] {
  const parId = new Map(cmd.map(c => [c.support.id, c.support]));
  return Array.from({ length: pl.pages }, (_, p) => {
    const corps = pl.placements.filter(x => x.page === p).map(x => {
      const s = parId.get(x.id)!; const ox = x.x + fondPerdu, oy = x.y + fondPerdu;
      const tr = x.tourne ? `translate(${f2(ox + s.hauteur)} ${f2(oy)}) rotate(90)` : `translate(${f2(ox)} ${f2(oy)})`;
      return `<g transform="${tr}">${contour(s)}</g>`;
    }).join("");
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${feuille.largeur}mm" height="${feuille.hauteur}mm" viewBox="0 0 ${feuille.largeur} ${feuille.hauteur}"><g fill="none" stroke="#ff00ff" stroke-width="0.1" data-role="decoupe">${corps}</g></svg>`;
  });
}

/** Mire de contrôle : un trait de 100 mm et un carré de 20 mm, à mesurer après impression. */
export function mire(x: number, y: number): string {
  return `<g font-family="Montserrat, Inter, sans-serif" fill="#000"><line x1="${x}" y1="${y}" x2="${x + 100}" y2="${y}" stroke="#000" stroke-width="0.25"/>`
    + `<line x1="${x}" y1="${y - 1.5}" x2="${x}" y2="${y + 1.5}" stroke="#000" stroke-width="0.25"/><line x1="${x + 100}" y1="${y - 1.5}" x2="${x + 100}" y2="${y + 1.5}" stroke="#000" stroke-width="0.25"/>`
    + `<text x="${x + 50}" y="${y - 1.6}" font-size="2.2" text-anchor="middle">Contrôle : ce trait mesure 100 mm — imprimer à 100 %, sans mise à l'échelle</text>`
    + `<rect x="${x + 106}" y="${y - 10}" width="20" height="20" fill="none" stroke="#000" stroke-width="0.25"/><text x="${x + 116}" y="${y + 13}" font-size="2" text-anchor="middle">20 × 20 mm</text></g>`;
}

export type CommandePlanche = { support: Support; quantite: number }[];

/** Planches complètes (une chaîne SVG par page) prêtes à imprimer, avec traits de coupe facultatifs et mire. */
export function rendrePlanches(cmd: CommandePlanche, feuille: Feuille = { largeur: 210, hauteur: 297 }, o: Partial<Options> & { traitsCoupe?: boolean; polices?: string; titre?: string; images?: Record<string, string> } = {}): { pages: string[]; planche: Planche } {
  const opts: Options = { marge: o.marge ?? 10, espacement: o.espacement ?? (o.traitsCoupe ? 6 : 4), fondPerdu: o.fondPerdu ?? (o.traitsCoupe ? 2 : 0) };
  const pieces = cmd.map(c => ({ id: c.support.id, largeur: c.support.largeur, hauteur: c.support.hauteur, quantite: c.quantite }));
  // Réserve 22 mm en bas de page pour la mire et la légende.
  const pl = imposer(pieces, { largeur: feuille.largeur, hauteur: feuille.hauteur - 22 }, opts);
  const parId = new Map(cmd.map(c => [c.support.id, c.support]));
  const pages: string[] = [];
  for (let p = 0; p < pl.pages; p++) {
    const corps = pl.placements.filter(x => x.page === p).map(x => {
      const s = parId.get(x.id)!; const b = opts.fondPerdu;
      const inner = rendreSupport(s, { fondPerdu: b, images: o.images }).replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "");
      const coupe = o.traitsCoupe ? (s.forme === "rond" ? contourCoupeRond(s) : traitsDeCoupe(s.largeur, s.hauteur, b)) : "";
      const ox = x.x + b, oy = x.y + b;
      const tr = x.tourne ? `translate(${f2(ox + s.hauteur)} ${f2(oy)}) rotate(90)` : `translate(${f2(ox)} ${f2(oy)})`;
      return `<g transform="${tr}">${inner.replace(/id="ps-/g, `id="ps-${p}-${f2(x.x)}-${f2(x.y)}-`).replace(/url\(#ps-/g, `url(#ps-${p}-${f2(x.x)}-${f2(x.y)}-`)}${coupe}</g>`;
    }).join("");
    const legende = `<text x="${opts.marge}" y="${feuille.hauteur - 4}" font-family="Montserrat, Inter, sans-serif" font-size="2.2" fill="#555">${esc(o.titre || "Bellaïa Print Studio")} — page ${p + 1}/${pl.pages} — ${feuille.largeur} × ${feuille.hauteur} mm${opts.fondPerdu ? ` — fond perdu ${opts.fondPerdu} mm` : ""}</text>`;
    pages.push(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${feuille.largeur}mm" height="${feuille.hauteur}mm" viewBox="0 0 ${feuille.largeur} ${feuille.hauteur}">${o.polices ? `<style>${o.polices}</style>` : ""}<rect width="${feuille.largeur}" height="${feuille.hauteur}" fill="#fff"/>${corps}${mire(opts.marge, feuille.hauteur - 14)}${legende}</svg>`);
  }
  return { pages, planche: pl };
}
