// Mo Ti-Péyi — planche A4 imprimable des cartes (recto + verso pour impression recto verso, bord long).
// 9 cartes de 63 × 88 mm par page, traits de coupe, impression à 100 %. Vectoriel (pdf-lib), mêmes chemins que l'écran.
// Fonctionne dans le navigateur (bouton « Planche A4 ») et en script. Tests : tests/unit/t_motipy_cartes.js
import { PDFDocument, StandardFonts, rgb, LineCapStyle, type PDFPage, type PDFFont } from "pdf-lib";
import { CARTES, ICONES, familleDe, couperLignes, serieDe, type CarteSerie } from "./cartesSerie1";

const MM = 72 / 25.4;
export const CARTE_MM = { l: 63, h: 88 };
const A4 = { l: 595.28, h: 841.89 };
const CL = CARTE_MM.l * MM, CH = CARTE_MM.h * MM;
const OX = (A4.l - 3 * CL) / 2, OY = (A4.h - 3 * CH) / 2;
const S = CL / 630; // 1 unité de dessin = 0,1 mm

const hex = (h: string) => rgb(parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255);
/** Tourne un chemin (commandes M, L, C, Z en absolu) autour de (50, 50). */
export function tournerChemin(d: string, deg: number): string {
  if (!deg) return d;
  const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  if (/[Aa]/.test(d)) return d;
  const nums = d.match(/-?\d+(\.\d+)?/g) || []; const out: string[] = [];
  for (let i = 0; i < nums.length; i += 2) { const x = Number(nums[i]) - 50, y = Number(nums[i + 1]) - 50; out.push(`${(x * c - y * s + 50).toFixed(2)} ${(x * s + y * c + 50).toFixed(2)}`); }
  let k = 0; return d.replace(/-?\d+(\.\d+)?\s*,?\s*-?\d+(\.\d+)?/g, () => out[k++]);
}
const rectArrondi = (l: number, h: number, r: number) => `M${r} 0 L${l - r} 0 Q${l} 0 ${l} ${r} L${l} ${h - r} Q${l} ${h} ${l - r} ${h} L${r} ${h} Q0 ${h} 0 ${h - r} L0 ${r} Q0 0 ${r} 0 Z`;

type Polices = { n: PDFFont; g: PDFFont };
function texteCentre(p: PDFPage, t: string, cx: number, y: number, taille: number, f: PDFFont, couleur: ReturnType<typeof rgb>) {
  p.drawText(t, { x: cx - f.widthOfTextAtSize(t, taille) / 2, y, size: taille, font: f, color: couleur });
}

function dessinerRecto(p: PDFPage, c: CarteSerie, x0: number, yHaut: number, P: Polices) {
  const f = familleDe(c.famille); const X = (u: number) => x0 + u * S, Y = (v: number) => yHaut - v * S;
  p.drawSvgPath(rectArrondi(630, 880, 38), { x: x0, y: yHaut, scale: S, color: hex(f.couleur) });
  p.drawSvgPath(rectArrondi(586, 836, 28), { x: X(22), y: Y(22), scale: S, color: hex(f.clair) });
  p.drawSvgPath(`M28 0 L558 0 Q586 0 586 28 L586 104 L0 104 L0 28 Q0 0 28 0 Z`, { x: X(22), y: Y(22), scale: S, color: hex(f.couleur) });
  p.drawText(f.nom.toUpperCase(), { x: X(58), y: Y(90), size: 40 * S, font: P.g, color: rgb(1, 1, 1) });
  c.niveaux.forEach((n, k) => { const cx = 560 - (c.niveaux.length - 1 - k) * 62;
    p.drawCircle({ x: X(cx), y: Y(74), size: 26 * S, color: rgb(1, 1, 1) }); texteCentre(p, n, X(cx), Y(84), 26 * S, P.g, hex(f.fonce)); });
  p.drawCircle({ x: X(315), y: Y(380), size: 200 * S, color: rgb(1, 1, 1), borderColor: hex(f.couleur), borderWidth: 12 * S });
  const ic = ICONES[c.icone]; const sc = 3 * S, ix = X(165), iy = Y(230);
  ic.pleins.forEach(d => p.drawSvgPath(tournerChemin(d, c.rotation || 0), { x: ix, y: iy, scale: sc, color: hex(f.fonce), borderColor: hex(f.fonce), borderWidth: 2 * sc }));
  (ic.clairs || []).forEach(d => p.drawSvgPath(d, { x: ix, y: iy, scale: sc, color: rgb(1, 1, 1), opacity: 0.85 }));
  ic.traits.forEach(d => p.drawSvgPath(tournerChemin(d, c.rotation || 0), { x: ix, y: iy, scale: sc, borderColor: hex(f.fonce), borderWidth: 9 * sc, borderLineCap: LineCapStyle.Round }));
  if (c.nombre) { p.drawCircle({ x: X(500), y: Y(210), size: 66 * S, color: hex(f.couleur), borderColor: rgb(1, 1, 1), borderWidth: 10 * S }); texteCentre(p, `×${c.nombre}`, X(500), Y(234), 64 * S, P.g, rgb(1, 1, 1)); }
  texteCentre(p, c.titre, X(315), Y(660), 52 * S, P.g, hex(f.fonce));
  couperLignes(c.consigne, 26).slice(0, 3).forEach((l, k) => texteCentre(p, l, X(315), Y(716 + k * 42), 31 * S, P.n, rgb(0.17, 0.17, 0.17)));
  p.drawText(`Mo Ti-Péyi · Série ${serieDe(c)}`, { x: X(58), y: Y(836), size: 22 * S, font: P.n, color: hex(f.fonce) });
  p.drawText(c.id, { x: X(572) - P.n.widthOfTextAtSize(c.id, 22 * S), y: Y(836), size: 22 * S, font: P.n, color: hex(f.fonce) });
}

function dessinerVerso(p: PDFPage, x0: number, yHaut: number, P: Polices) {
  const X = (u: number) => x0 + u * S, Y = (v: number) => yHaut - v * S; const or = hex("#c9a96e");
  p.drawSvgPath(rectArrondi(630, 880, 38), { x: x0, y: yHaut, scale: S, color: hex("#0f5f51") });
  p.drawSvgPath(rectArrondi(586, 836, 28), { x: X(22), y: Y(22), scale: S, borderColor: or, borderWidth: 6 * S });
  p.drawCircle({ x: X(315), y: Y(440), size: 150 * S, color: hex("#0f5f51"), borderColor: or, borderWidth: 6 * S });
  const k = 4 * S, cx = X(315), cy = Y(440);
  const corps: [string, string][] = [["M-2 -6 C -26 -34, -40 -20, -30 -4 C -22 4, -10 0, -2 -6 Z", "#7fd3c4"], ["M-17 2 C -17 -5 -9 -10 0 -10 C 9 -10 17 -5 17 2 C 17 9 9 14 0 14 C -9 14 -17 9 -17 2 Z", "#1fa58c"],
    ["M-6 6 C -6 2 -1 -1 4 -1 C 9 -1 14 2 14 6 C 14 10 9 13 4 13 C -1 13 -6 10 -6 6 Z", "#e8f6ee"], ["M6 -2 C 10 6, 16 8, 18 4 C 16 -2, 10 -4, 6 -2 Z", "#e2456b"],
    ["M3 -8 C 3 -13 7 -17 12 -17 C 17 -17 21 -13 21 -8 C 21 -3 17 1 12 1 C 7 1 3 -3 3 -8 Z", "#1fa58c"], ["M20 -8 L 40 -6 L 20 -5 Z", "#3b2b20"]];
  corps.forEach(([d, c]) => p.drawSvgPath(d, { x: cx, y: cy, scale: k, color: hex(c) }));
  p.drawCircle({ x: cx + 15 * k, y: cy + 10 * k, size: 2.6 * k, color: hex("#132a26") });
  texteCentre(p, "Mo Ti-Péyi", X(315), Y(680), 54 * S, P.g, hex("#f5ecdb"));
  texteCentre(p, "CARTES DE PROGRAMMATION", X(315), Y(728), 26 * S, P.n, or);
}

function traitsDeCoupe(p: PDFPage) {
  const g = rgb(0.55, 0.55, 0.55), L = 5 * MM;
  for (let i = 0; i <= 3; i++) {
    const x = OX + i * CL, y = OY + i * CH;
    p.drawLine({ start: { x, y: OY - 1.5 * MM }, end: { x, y: OY - 1.5 * MM - L }, thickness: 0.4, color: g });
    p.drawLine({ start: { x, y: OY + 3 * CH + 1.5 * MM }, end: { x, y: OY + 3 * CH + 1.5 * MM + L }, thickness: 0.4, color: g });
    p.drawLine({ start: { x: OX - 1.5 * MM, y }, end: { x: OX - 1.5 * MM - L, y }, thickness: 0.4, color: g });
    p.drawLine({ start: { x: OX + 3 * CL + 1.5 * MM, y }, end: { x: OX + 3 * CL + 1.5 * MM + L, y }, thickness: 0.4, color: g });
  }
}

/** Positions (coin haut gauche) des 9 emplacements ; verso en miroir horizontal pour le recto verso bord long. */
export function emplacements(verso = false): { x: number; y: number }[] {
  const r: { x: number; y: number }[] = [];
  for (let lig = 0; lig < 3; lig++) for (let col = 0; col < 3; col++) r.push({ x: OX + (verso ? 2 - col : col) * CL, y: A4.h - OY - lig * CH });
  return r;
}

export async function genererPlanche(cartes: CarteSerie[] = CARTES, { verso = true } = {}): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle("Mo Ti-Péyi — cartes de programmation, séries 1 et 2"); doc.setAuthor("Bella'Studio"); doc.setCreator("Bellaïa"); doc.setProducer("Bellaïa (pdf-lib)");
  const P: Polices = { n: await doc.embedFont(StandardFonts.Helvetica), g: await doc.embedFont(StandardFonts.HelveticaBold) };
  const pages = Math.ceil(cartes.length / 9);
  for (let i = 0; i < pages; i++) {
    const lot = cartes.slice(i * 9, i * 9 + 9);
    const r = doc.addPage([A4.l, A4.h]);
    r.drawText(`Mo Ti-Péyi · cartes de programmation · planche ${i + 1}/${pages} (recto) · imprimer à 100 %, sans ajustement à la page`, { x: OX, y: A4.h - 22, size: 8, font: P.n, color: rgb(0.4, 0.4, 0.4) });
    const pos = emplacements(false); lot.forEach((c, k) => dessinerRecto(r, c, pos[k].x, pos[k].y, P)); traitsDeCoupe(r);
    if (verso) { const v = doc.addPage([A4.l, A4.h]);
      v.drawText(`Verso de la planche ${i + 1}/${pages} · recto verso, retournement bord long`, { x: OX, y: A4.h - 22, size: 8, font: P.n, color: rgb(0.4, 0.4, 0.4) });
      const pv = emplacements(true); lot.forEach((_, k) => dessinerVerso(v, pv[k].x, pv[k].y, P)); traitsDeCoupe(v); }
  }
  return doc.save();
}
