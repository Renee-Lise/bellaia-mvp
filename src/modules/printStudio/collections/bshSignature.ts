// ═══════════════════════════════════════════════════════════
// Bellaïa Print Studio — Bella'Secret Home « Signature » v2 (alignée sur les 6 références du 12/12/2026).
// Emblème OFFICIEL existant (public/bsh-logo.png → public/print-studio/bsh-embleme-*.png), jamais redessiné.
// Satin noir, or travaillé (dégradés + ombres vectorielles), framboise, typographie en capitales.
// Règles : numéro officiel +33 7 69 76 34 97 seulement ; QR uniquement vers des destinations vérifiées ;
// aucune allégation (performance, efficacité, « 100 % naturel ») ; aucun prix non vérifié ; extérieur neutre.
// La v1 (collections/bsh.ts) est conservée dans l'historique.
// ═══════════════════════════════════════════════════════════
import { qrSvg, esc, type Support } from "../svg";
import type { Champ, Element } from "../qualite";

export const SLOGAN = "L'intimité élevée au rang d'art.";
export const TEL = "+33 7 69 76 34 97";
export const URL_BOUTIQUE = "https://bellaia-11-azure.vercel.app/bsh"; // vérifiée (HTTP 200, 12/12/2026)
export const EMBLEME = "/print-studio/bsh-embleme-transparent.png"; // 600 × 408 px
export const LOGO_MEMBERS = "/bsh-members-logo.png";               // 500 × 500 px, fond transparent
const EMB_PX = 600, EMB_RATIO = 408 / 600;

const NOIR = "#050304", CREME = "#f5e9e2", ROSE_TXT = "#e79ab3", FR = "#c43b6c";
const SERIF = "'Cormorant Garamond', Georgia, serif", SCRIPT = "'Pinyon Script', cursive", SANS = "Montserrat, Inter, sans-serif";
const r3 = (n: number) => Math.round(n * 1000) / 1000;

const DEFS = `<defs>
<radialGradient id="sg-nuit" cx="0.32" cy="0.18" r="1.05"><stop offset="0" stop-color="#2b1019"/><stop offset="0.5" stop-color="#12070b"/><stop offset="1" stop-color="${NOIR}"/></radialGradient>
<linearGradient id="sg-satin" x1="0" y1="0" x2="1" y2="0.6"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="0.3" stop-color="#ffd9e6" stop-opacity="0.06"/><stop offset="0.42" stop-color="#fff" stop-opacity="0"/><stop offset="0.62" stop-color="#ffd9e6" stop-opacity="0.05"/><stop offset="0.75" stop-color="#fff" stop-opacity="0"/></linearGradient>
<linearGradient id="sg-or" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0bf"/><stop offset="0.28" stop-color="#e9c46f"/><stop offset="0.55" stop-color="#b8862f"/><stop offset="0.78" stop-color="#e2b85e"/><stop offset="1" stop-color="#7b5321"/></linearGradient>
<linearGradient id="sg-or-h" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7b5321"/><stop offset="0.3" stop-color="#d9aa52"/><stop offset="0.5" stop-color="#fbe5a6"/><stop offset="0.7" stop-color="#d9aa52"/><stop offset="1" stop-color="#7b5321"/></linearGradient>
<linearGradient id="sg-fr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f07aa1"/><stop offset="0.45" stop-color="${FR}"/><stop offset="1" stop-color="#7a1438"/></linearGradient>
<linearGradient id="sg-bande-fr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a42552"/><stop offset="0.5" stop-color="#8c1b45"/><stop offset="1" stop-color="#5e0f2d"/></linearGradient>
<linearGradient id="sg-bande-or" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c99a45"/><stop offset="0.5" stop-color="#a9772d"/><stop offset="1" stop-color="#6e4b1c"/></linearGradient>
<radialGradient id="sg-rose" cx="0.4" cy="0.3" r="0.9"><stop offset="0" stop-color="#e7a1b4"/><stop offset="0.6" stop-color="#cf7a93"/><stop offset="1" stop-color="#a95371"/></radialGradient>
</defs>`;
const OR = "url(#sg-or)", OR_H = "url(#sg-or-h)", FRG = "url(#sg-fr)", OR_TRAIT = "#c9a24f";

type T = "rose" | "or";
const accent = (t: T) => (t === "rose" ? FRG : OR);
const bande = (t: T) => (t === "rose" ? "url(#sg-bande-fr)" : "url(#sg-bande-or)");

/** Texte « gravé » : ombre portée sombre + remplissage (dégradé) + liseré clair — entièrement vectoriel. */
function txt(x: number, y: number, t: string, taille: number, o: { police?: string; fill?: string; ancre?: string; graisse?: number; esp?: number; ital?: boolean; relief?: boolean; opac?: number } = {}): string {
  const attrs = `font-family="${esc(o.police || SERIF)}" font-size="${taille}" text-anchor="${o.ancre || "middle"}"${o.graisse ? ` font-weight="${o.graisse}"` : ""}${o.esp ? ` letter-spacing="${o.esp}"` : ""}${o.ital ? ` font-style="italic"` : ""}`;
  const e = esc(t);
  if (o.relief === false) return `<text x="${r3(x)}" y="${r3(y)}" ${attrs} fill="${o.fill || OR}"${o.opac ? ` opacity="${o.opac}"` : ""}>${e}</text>`;
  const d = Math.max(0.12, taille * 0.045);
  return `<text x="${r3(x + d * 0.3)}" y="${r3(y + d)}" ${attrs} fill="#000" opacity="0.75">${e}</text>`
    + `<text x="${r3(x)}" y="${r3(y)}" ${attrs} fill="${o.fill || OR}">${e}</text>`
    + `<text x="${r3(x)}" y="${r3(y)}" ${attrs} fill="none" stroke="#fff6d6" stroke-opacity="0.22" stroke-width="${r3(taille * 0.012)}">${e}</text>`;
}

export function coeur(cx: number, cy: number, s: number, fill = FRG): string {
  const p = (dx: number, dy: number) => `${r3(cx + dx * s)} ${r3(cy + dy * s)}`;
  return `<path d="M${p(0, 0.42)}C${p(-0.62, 0.02)} ${p(-0.5, -0.5)} ${p(-0.22, -0.42)}C${p(-0.1, -0.38)} ${p(0, -0.27)} ${p(0, -0.2)}C${p(0, -0.27)} ${p(0.1, -0.38)} ${p(0.22, -0.42)}C${p(0.5, -0.5)} ${p(0.62, 0.02)} ${p(0, 0.42)}Z" fill="${fill}"/>`;
}

/** Filet orné : trait – point – cœur – point – trait. */
function filet(cx: number, y: number, demi: number, t: T = "rose", coeurAuCentre = true): string {
  return `<line x1="${r3(cx - demi)}" y1="${y}" x2="${r3(cx - 2)}" y2="${y}" stroke="${OR_TRAIT}" stroke-width="0.22"/><line x1="${r3(cx + 2)}" y1="${y}" x2="${r3(cx + demi)}" y2="${y}" stroke="${OR_TRAIT}" stroke-width="0.22"/>`
    + `<circle cx="${r3(cx - demi)}" cy="${y}" r="0.35" fill="${OR}"/><circle cx="${r3(cx + demi)}" cy="${y}" r="0.35" fill="${OR}"/>`
    + (coeurAuCentre ? coeur(cx, y, 2.2, accent(t) === OR ? OR : FRG) : "");
}

/** Volute dorée (ornement de tête ou de pied). */
function volute(cx: number, y: number, l: number): string {
  const q = (dx: number, dy: number) => `${r3(cx + dx)} ${r3(y + dy)}`;
  const g = `M${q(-1.6, 0)}C${q(-l * 0.2, -l * 0.12)} ${q(-l * 0.32, l * 0.1)} ${q(-l * 0.5, 0)}M${q(-l * 0.28, 0.4)}c${r3(-l * 0.05)} ${r3(-l * 0.12)} ${r3(-l * 0.16)} ${r3(-l * 0.1)} ${r3(-l * 0.12)} 0`;
  const d = `M${q(1.6, 0)}C${q(l * 0.2, -l * 0.12)} ${q(l * 0.32, l * 0.1)} ${q(l * 0.5, 0)}M${q(l * 0.28, 0.4)}c${r3(l * 0.05)} ${r3(-l * 0.12)} ${r3(l * 0.16)} ${r3(-l * 0.1)} ${r3(l * 0.12)} 0`;
  return `<path d="${g}${d}" fill="none" stroke="${OR_H}" stroke-width="0.28" stroke-linecap="round"/>` + coeur(cx, y, 2.4);
}

function embleme(cx: number, cy: number, largeur: number): { svg: string; el: Element } {
  const h = largeur * EMB_RATIO;
  return { svg: `<image href="${EMBLEME}" x="${r3(cx - largeur / 2)}" y="${r3(cy - h / 2)}" width="${r3(largeur)}" height="${r3(h)}" preserveAspectRatio="xMidYMid meet"/>`,
    el: { id: "emblème officiel", x: cx - largeur / 2, y: cy - h / 2, l: largeur, h, imagePx: EMB_PX } };
}

/** Logotype : BELLA’SECRET / — · H O M E · — / INTIMITÉ · ÉLÉGANCE · DÉSIR. */
function logotype(cx: number, y: number, k: number, o: { devise?: boolean; t?: T; fill?: string } = {}): string {
  return txt(cx, y, "BELLA’SECRET", 5.6 * k, { graisse: 600, esp: 0.22 * k, fill: o.fill })
    + `<line x1="${r3(cx - 15 * k)}" y1="${r3(y + 3.1 * k)}" x2="${r3(cx - 6.4 * k)}" y2="${r3(y + 3.1 * k)}" stroke="${OR_TRAIT}" stroke-width="${r3(0.18 * k)}"/><line x1="${r3(cx + 6.4 * k)}" y1="${r3(y + 3.1 * k)}" x2="${r3(cx + 15 * k)}" y2="${r3(y + 3.1 * k)}" stroke="${OR_TRAIT}" stroke-width="${r3(0.18 * k)}"/>`
    + txt(cx, y + 4.0 * k, "HOME", 2.6 * k, { graisse: 600, esp: 1.4 * k, fill: o.fill === "#2a0d17" ? "#2a0d17" : FRG, relief: false })
    + (o.devise ? txt(cx, y + 7.4 * k, "INTIMITÉ · ÉLÉGANCE · DÉSIR", 1.75 * Math.max(1, k * 0.85), { police: SANS, graisse: 600, esp: 0.3 * k, fill: o.fill === "#2a0d17" ? "#2a0d17" : ROSE_TXT, relief: false }) : "");
}

const fondNuit = (l: number, h: number) => `<rect x="-5" y="-5" width="${l + 10}" height="${h + 10}" fill="url(#sg-nuit)"/><rect x="-5" y="-5" width="${l + 10}" height="${h + 10}" fill="url(#sg-satin)"/>`;
function cadre(l: number, h: number, i = 2.2, rayon = 2.4, t: T = "rose"): string {
  return `<rect x="${i}" y="${i}" width="${r3(l - 2 * i)}" height="${r3(h - 2 * i)}" rx="${rayon}" fill="none" stroke="${OR_H}" stroke-width="0.45"/>`
    + `<rect x="${r3(i + 1)}" y="${r3(i + 1)}" width="${r3(l - 2 * i - 2)}" height="${r3(h - 2 * i - 2)}" rx="${Math.max(0, rayon - 1)}" fill="none" stroke="${accent(t)}" stroke-width="0.18" stroke-opacity="0.8"/>`;
}
function cercles(c: number, r: number, t: T = "rose"): string {
  return `<circle cx="${c}" cy="${c}" r="${r3(r - 0.9)}" fill="none" stroke="${OR_H}" stroke-width="0.55"/><circle cx="${c}" cy="${c}" r="${r3(r - 2.1)}" fill="none" stroke="${accent(t)}" stroke-width="0.3"/><circle cx="${c}" cy="${c}" r="${r3(r - 2.8)}" fill="none" stroke="${OR_H}" stroke-width="0.15"/>`;
}
/** Ruban satiné (décor de coin), vectoriel. */
function ruban(x: number, y: number, l: number, t: T = "rose", angle = 0): string {
  return `<g transform="translate(${x} ${y}) rotate(${angle})"><path d="M0 0 C ${r3(l * 0.25)} ${r3(-l * 0.18)} ${r3(l * 0.5)} ${r3(l * 0.16)} ${l} 0 L ${l} ${r3(l * 0.1)} C ${r3(l * 0.5)} ${r3(l * 0.26)} ${r3(l * 0.25)} ${r3(-l * 0.08)} 0 ${r3(l * 0.1)} Z" fill="${bande(t)}"/><path d="M0 ${r3(l * 0.03)} C ${r3(l * 0.25)} ${r3(-l * 0.15)} ${r3(l * 0.5)} ${r3(l * 0.19)} ${l} ${r3(l * 0.03)}" fill="none" stroke="#ffd0de" stroke-opacity="0.35" stroke-width="0.25"/></g>`;
}

type Opt = { champs?: Champ[]; qr?: Support["qr"]; telephones?: string[]; textes?: string[]; elements?: Element[]; fond?: string };
function S(id: string, nom: string, categorie: string, collection: string, forme: Support["forme"], l: number, h: number, dessin: string, o: Opt = {}): Support {
  return { id: `bshs_${id}`, marque: "BSH", collection, categorie, nom, forme, largeur: l, hauteur: h, rayon: forme === "arrondi" || forme === "suspendue" ? 3 : 0,
    fond: o.fond || NOIR, champs: o.champs || [], qr: o.qr ?? null, telephones: o.telephones || [], textes: o.textes || [SLOGAN], elements: o.elements || [], dessin: DEFS + dessin };
}
const SIGN = "Bella'Secret Home — Signature v2";
const pointilles = (x1: number, x2: number, y: number) => `<line x1="${r3(x1)}" y1="${r3(y)}" x2="${r3(x2)}" y2="${r3(y)}" stroke="${OR_TRAIT}" stroke-width="0.25" stroke-dasharray="0.25 0.9" stroke-linecap="round"/>`;

// ── Sceaux et stickers ──
function sceauOfficiel(d = 60): Support {
  const c = d / 2, k = d / 60, e = embleme(c, c - 8 * k, 34 * k);
  const arc = `<path id="sg-arc-${d}" d="M${r3(c - 26.2 * k)} ${c}A${r3(26.2 * k)} ${r3(26.2 * k)} 0 0 0 ${r3(c + 26.2 * k)} ${c}" fill="none"/>`;
  return S(`sceau_officiel_${d}`, `Sceau officiel (${d} mm)`, "sceau", SIGN, "rond", d, d,
    `<circle cx="${c}" cy="${c}" r="${c + 3}" fill="url(#sg-nuit)"/>` + cercles(c, c) + volute(c, 6.4 * k, 14 * k) + e.svg
    + logotype(c, c + 9.8 * k, 1.05 * k)
    + txt(c, c + 17.6 * k, "L’INTIMITÉ ÉLEVÉE AU RANG D’ART.", 1.85 * k, { police: SERIF, fill: ROSE_TXT, esp: 0.18 * k, relief: false, graisse: 600 })
    + `<defs>${arc}</defs><text font-family="${esc(SERIF)}" font-size="${r3(2)}" fill="${OR}" font-weight="600" letter-spacing="${r3(0.5 * k)}" text-anchor="middle"><textPath href="#sg-arc-${d}" startOffset="50%">INTIMITÉ • ÉLÉGANCE • DÉSIR</textPath></text>`,
    { elements: [e.el] });
}
function stickerRond(variante: "noir" | "rose", d = 50): Support {
  const c = d / 2, k = d / 50, rose = variante === "rose";
  const e = embleme(c, c - 8.2 * k, 33 * k);
  const serrure = rose ? `<ellipse cx="${r3(c - 0.6 * k)}" cy="${r3(c - 8.6 * k)}" rx="${r3(1.5 * k)}" ry="${r3(2.7 * k)}" fill="#14060b"/>` : "";
  return S(`sticker_rond_${variante}`, `Sticker rond ${rose ? "vieux rose" : "noir"} (${d} mm)`, "sticker_logo", SIGN, "rond", d, d,
    (rose ? `<circle cx="${c}" cy="${c}" r="${c + 3}" fill="url(#sg-rose)"/><circle cx="${c}" cy="${c}" r="${r3(c - 1.4)}" fill="none" stroke="#2a0d17" stroke-width="0.25"/>`
      : `<circle cx="${c}" cy="${c}" r="${c + 3}" fill="url(#sg-nuit)"/>` + cercles(c, c))
    + serrure + e.svg
    + logotype(c, c + 9.6 * k, 0.95 * k, { devise: !rose, fill: rose ? "#2a0d17" : undefined })
    + (rose ? txt(c, c + 16.6 * k, "Merci pour votre confiance", 2.9 * k, { police: SCRIPT, fill: "#2a0d17", relief: false }) : ""),
    { elements: [e.el], fond: rose ? "#cf7a93" : NOIR });
}
function stickerCarre(c = 50): Support {
  const e = embleme(c / 2, 17 * c / 50, 32 * c / 50);
  return S("sticker_carre", `Sticker carré (${c} × ${c} mm)`, "sticker_logo", SIGN, "arrondi", c, c,
    fondNuit(c, c) + cadre(c, c, 1.8, 3.2) + e.svg + logotype(c / 2, 33.4 * c / 50, 0.88 * c / 50, { devise: true }), { elements: [e.el] });
}
function stickerRect(): Support {
  const e = embleme(17, 18.5, 27);
  return S("sticker_rect", "Sticker rectangulaire (70 × 40 mm)", "sticker_logo", SIGN, "arrondi", 70, 40,
    fondNuit(70, 40) + cadre(70, 40, 1.8, 3) + e.svg + logotype(49, 16, 0.78, { devise: true }) + txt(49, 32.6, SLOGAN, 2.5, { police: SCRIPT, fill: ROSE_TXT, relief: false }), { elements: [e.el] });
}
function monogramme(d = 40): Support {
  const c = d / 2, k = d / 40;
  return S("sticker_monogramme", `Sticker monogramme BSH (${d} mm)`, "sticker_logo", SIGN, "rond", d, d,
    `<circle cx="${c}" cy="${c}" r="${c + 3}" fill="url(#sg-nuit)"/>` + cercles(c, c)
    + txt(c - 5.2 * k, c + 4.6 * k, "B", 17 * k, { graisse: 600 }) + txt(c + 0.2 * k, c + 7.6 * k, "S", 14 * k, { graisse: 600, fill: FRG }) + txt(c + 6.2 * k, c + 4.6 * k, "H", 17 * k, { graisse: 600 })
    + volute(c, c + 11.2 * k, 12 * k), { textes: [] });
}
function stickerCadenas(d = 30): Support {
  const c = d / 2, e = embleme(c, c + 0.3, d * 0.78);
  return S("sticker_cadenas", `Sticker cadenas (${d} mm)`, "sticker_fermeture", SIGN, "rond", d, d,
    `<circle cx="${c}" cy="${c}" r="${c + 3}" fill="url(#sg-nuit)"/>` + cercles(c, c) + e.svg, { textes: [], elements: [e.el] });
}
function stickerExterieurNeutre(d = 40): Support {
  const c = d / 2;
  return S("sticker_exterieur_neutre", `Sticker extérieur neutre (${d} mm)`, "sticker_exterieur", SIGN, "rond", d, d,
    `<circle cx="${c}" cy="${c}" r="${c + 3}" fill="#0b0b0c"/><circle cx="${c}" cy="${c}" r="${r3(c - 1.4)}" fill="none" stroke="${OR_H}" stroke-width="0.4"/>` + coeur(c, c, 9, OR), { textes: [] });
}
function etiquetteFragile(): Support {
  return S("etiquette_fragile", "Étiquette fragile (70 × 40 mm)", "etiquette_fragile", SIGN, "arrondi", 70, 40,
    `<rect x="-5" y="-5" width="80" height="50" fill="#0b0b0c"/>` + cadre(70, 40, 1.8, 3, "or")
    + txt(35, 15.4, "CONTENU FRAGILE", 4.6, { graisse: 600, esp: 0.4 }) + txt(35, 20.8, "ET PRÉCIEUX", 3.4, { graisse: 600, esp: 0.4, fill: FRG })
    + filet(35, 24.6, 12) + txt(35, 31.6, "Merci de manipuler avec douceur", 3.6, { police: SCRIPT, fill: "#f0d9c4", relief: false }), { textes: [] });
}
function etiquetteFermeture(): Support {
  return S("etiquette_fermeture", "Étiquette de fermeture (100 × 25 mm)", "etiquette_fermeture", SIGN, "arrondi", 100, 25,
    fondNuit(100, 25) + `<rect x="-5" y="8.2" width="110" height="8.6" fill="url(#sg-bande-fr)"/><line x1="-5" y1="8.2" x2="105" y2="8.2" stroke="${OR_TRAIT}" stroke-width="0.35"/><line x1="-5" y1="16.8" x2="105" y2="16.8" stroke="${OR_TRAIT}" stroke-width="0.35"/>`
    + embleme(50, 12.5, 15).svg + txt(23, 14.2, "BELLA’SECRET HOME", 3, { graisse: 600, esp: 0.25 }) + txt(77, 14.2, "Préparé avec soin", 3.6, { police: SCRIPT, fill: CREME, relief: false }),
    { elements: [embleme(50, 12.5, 15).el] });
}

// ── Cartes 85 × 55 ──
const L = 85, H = 55;
function carteMerci(): Support {
  const e = embleme(42.5, 14, 30);
  return S("carte_remerciement", "Carte de remerciement", "carte_remerciement", SIGN, "rect", L, H,
    fondNuit(L, H) + cadre(L, H) + ruban(-3, 44, 30, "rose", -8) + e.svg
    + txt(42.5, 33, "Merci", 11, { police: SCRIPT, fill: FRG }) + txt(42.5, 37.4, "POUR VOTRE CONFIANCE", 2.4, { graisse: 600, esp: 0.45 })
    + coeur(42.5, 40.2, 2) + txt(42.5, 44.2, "Votre plaisir, votre secret,", 2.5, { fill: CREME, relief: false }) + txt(42.5, 47.4, "notre promesse.", 2.5, { fill: CREME, relief: false })
    + txt(42.5, 51.2, "BELLA’SECRET HOME", 1.9, { graisse: 600, esp: 0.35, relief: false }), { elements: [e.el] });
}
function panneauGauche(titre: string, sous: string, t: T = "rose"): string {
  return embleme(17.5, 12.4, 25).svg + txt(17.5, 26.2, "BELLA’SECRET", 3, { graisse: 600, esp: 0.15 }) + txt(17.5, 28.8, "HOME", 1.7, { esp: 0.8, graisse: 600, fill: FRG, relief: false })
    + txt(17.5, 35, titre, 2.1, { graisse: 600, esp: 0.15, fill: accent(t), relief: false }) + txt(17.5, 37.8, sous, 2.1, { graisse: 600, esp: 0.15, fill: accent(t), relief: false })
    + coeur(17.5, 40.8, 1.8) + `<line x1="34.6" y1="7" x2="34.6" y2="48" stroke="${OR_TRAIT}" stroke-width="0.25"/>`;
}
function carteComposition(coffret?: Coffret): Support {
  const t: T = coffret?.theme || "rose"; let lignes = "";
  for (let i = 0; i < 5; i++) lignes += coeur(40.6, 16.6 + i * 5.6, 2, FRG) + pointilles(43.2, 77, 17.4 + i * 5.6);
  return S(coffret ? `coffret_${coffret.code}_composition` : "carte_composition", coffret ? `${coffret.nom} — carte de composition` : "Carte de composition", "carte_composition", coffret ? `Coffrets — ${coffret.nom}` : SIGN, "rect", L, H,
    fondNuit(L, H) + cadre(L, H, 2.2, 2.4, t) + panneauGauche(coffret ? "COFFRET" : "COMPOSITION", coffret ? coffret.nom.toUpperCase() : "DE VOTRE COFFRET", t)
    + txt(17.5, 46.4, "Offert avec passion", 3, { police: SCRIPT, relief: false })
    + txt(59, 10.8, "VOTRE SÉLECTION", 2.6, { graisse: 600, esp: 0.45 }) + lignes
    + txt(59, 48.4, "PRÉPARÉ AVEC SOIN POUR VOUS", 1.9, { graisse: 600, esp: 0.3, fill: ROSE_TXT, relief: false }),
    { elements: [embleme(17.5, 12.4, 25).el], champs: coffret ? [{ cle: "composition", libelle: "Composition vérifiée dans le catalogue", valeur: coffret.compositionVerifiee || null, obligatoire: false }] : [] });
}
function carteInfos(): Support {
  const rangs = [["USAGE", "selon la notice officielle du produit"], ["PRÉCAUTIONS", "selon la fiche officielle du produit"], ["CONSERVATION", "selon la fiche officielle du produit"]];
  let r = ""; rangs.forEach(([t, s], i) => { const y = 18.6 + i * 9.4; r += `<circle cx="11" cy="${y - 1}" r="2.6" fill="none" stroke="${OR_H}" stroke-width="0.3"/>` + coeur(11, y - 1, 2.2) + txt(16, y - 1.6, t, 2.1, { ancre: "start", graisse: 600, esp: 0.3, fill: ROSE_TXT, relief: false }) + pointilles(16, 77, y + 2.4) + txt(77, y - 1.6, s, 1.7, { ancre: "end", police: SANS, fill: "#b99aa4", relief: false }); });
  return S("carte_informations", "Carte informations & précautions (personnalisable par produit)", "carte_informations", SIGN, "rect", L, H,
    fondNuit(L, H) + cadre(L, H) + txt(42.5, 10.4, "INFORMATIONS & PRÉCAUTIONS", 3, { graisse: 600, esp: 0.4, fill: FRG }) + coeur(42.5, 12.8, 1.8) + r
    + txt(42.5, 49.4, `Pour toute question : ${TEL}`, 2.2, { fill: CREME, relief: false, police: SANS }),
    { telephones: [TEL], champs: [{ cle: "produit", libelle: "Produit concerné et textes de sa fiche officielle", valeur: null, obligatoire: true }] });
}
function carteContact(): Support {
  const e = embleme(17.5, 13, 25);
  return S("carte_contact", "Carte contact", "carte_contact", SIGN, "rect", L, H,
    fondNuit(L, H) + cadre(L, H) + e.svg + txt(17.5, 26.8, "BELLA’SECRET", 3, { graisse: 600, esp: 0.15 }) + txt(17.5, 29.4, "HOME", 1.7, { esp: 0.8, graisse: 600, fill: FRG, relief: false })
    + txt(17.5, 36.4, "ENTREZ DANS", 2.1, { graisse: 600, esp: 0.3, fill: FRG, relief: false }) + txt(17.5, 39.2, "NOTRE UNIVERS", 2.1, { graisse: 600, esp: 0.3, fill: FRG, relief: false }) + coeur(17.5, 42.2, 1.8)
    + `<line x1="34.6" y1="7" x2="34.6" y2="48" stroke="${OR_TRAIT}" stroke-width="0.25"/>`
    + txt(38.6, 13.4, "COMMANDES & CONSEILS", 1.9, { ancre: "start", graisse: 600, esp: 0.3, fill: ROSE_TXT, relief: false }) + txt(38.6, 18.6, TEL, 3.6, { ancre: "start", graisse: 600, fill: CREME, relief: false })
    + txt(38.6, 26.4, "BOUTIQUE", 1.9, { ancre: "start", graisse: 600, esp: 0.3, fill: ROSE_TXT, relief: false }) + txt(38.6, 28.9, "EN LIGNE", 1.9, { ancre: "start", graisse: 600, esp: 0.3, fill: ROSE_TXT, relief: false }) + txt(38.6, 32.6, "Scannez le code", 2.4, { ancre: "start", fill: CREME, relief: false, ital: true })
    + `<rect x="60.6" y="22.6" width="19" height="19" rx="1.2" fill="${CREME}"/>` + qrSvg(URL_BOUTIQUE, 61.1, 23.1, 18, "#14060b", CREME)
    + txt(42.5, 49.6, SLOGAN, 2.4, { police: SCRIPT, relief: false }),
    { qr: { destination: URL_BOUTIQUE, verifie: true, libelle: "Boutique Bella'Secret Home" }, telephones: [TEL], elements: [e.el, { id: "QR", x: 60.6, y: 22.6, l: 19, h: 19 }] });
}
export type ProgrammeFidelite = "tampons" | "points" | "vip" | "qr" | "numerique" | "prestation";
export function carteFidelite(mode: ProgrammeFidelite = "tampons", n: 5 | 10 | 15 | 20 = 10, o: { prestation?: string; qrProgramme?: string | null } = {}): Support {
  const e = embleme(13.5, 11.8, 18);
  let corps = "";
  if (mode === "tampons" || mode === "prestation" || mode === "qr") {
    const cols = n <= 5 ? 5 : n <= 10 ? 5 : n <= 15 ? 5 : 10, rows = Math.ceil(n / cols), larg = mode === "qr" ? 46 : 70;
    // 3 rangées : grille resserrée pour laisser la ligne « Votre récompense » libre (contrôle visuel du 12/12).
    const pasY = rows >= 3 ? 8.6 : 26 / rows, pas = larg / cols, r = Math.min(pas * 0.42, pasY * 0.42), x0 = 42.5 - (mode === "qr" ? 15 : 0) - larg / 2 + pas / 2, y0 = rows >= 3 ? 23.8 : 26 + (rows === 1 ? 4 : 0);
    for (let i = 0; i < n; i++) { const cx = x0 + (i % cols) * pas, cy = y0 + Math.floor(i / cols) * pasY; corps += coeur(cx, cy, r * 2.1, "none").replace('fill="none"', `fill="none" stroke="${OR_H}" stroke-width="0.3"`) + txt(cx, cy + r * 0.32, String(i + 1), r * 0.9, { graisse: 600, relief: false }); }
  }
  if (mode === "points") { corps += txt(42.5, 27, "POINTS CUMULÉS", 2.4, { graisse: 600, esp: 0.4, fill: ROSE_TXT, relief: false }); for (let i = 0; i < 6; i++) corps += `<rect x="${r3(12 + i * 10.6)}" y="30" width="9.2" height="9" rx="1" fill="none" stroke="${OR_H}" stroke-width="0.3"/>` + txt(12 + i * 10.6 + 4.6, 43, `Date`, 1.7, { police: SANS, fill: "#b99aa4", relief: false }); }
  if (mode === "vip") corps += txt(42.5, 31, "MEMBRE VIP", 6.4, { graisse: 600, esp: 0.8 }) + filet(42.5, 34.6, 16) + txt(10, 41.8, "Nom : ……………………………………", 2.4, { ancre: "start", fill: CREME, relief: false }) + txt(75, 41.8, "N° ……………", 2.4, { ancre: "end", fill: CREME, relief: false });
  if (mode === "numerique") corps += txt(42.5, 30, "Carte de fidélité numérique", 4.6, { police: SCRIPT, relief: false }) + txt(42.5, 35.6, "Votre carte vous attend dans votre espace cliente", 2.2, { fill: CREME, relief: false });
  const qrZone = mode === "qr" ? (o.qrProgramme ? `<rect x="58" y="21" width="19" height="19" rx="1" fill="${CREME}"/>` + qrSvg(o.qrProgramme, 58.5, 21.5, 18, "#14060b", CREME)
    : `<rect x="58" y="21" width="19" height="19" rx="1" fill="none" stroke="${ROSE_TXT}" stroke-width="0.25" stroke-dasharray="1 0.8"/>` + txt(67.5, 29.8, "QR activé quand", 1.7, { police: SANS, fill: ROSE_TXT, relief: false }) + txt(67.5, 32, "le programme est", 1.7, { police: SANS, fill: ROSE_TXT, relief: false }) + txt(67.5, 34.2, "ouvert et vérifié", 1.7, { police: SANS, fill: ROSE_TXT, relief: false })) : "";
  const titre = mode === "vip" ? "CARTE MEMBRE" : mode === "prestation" ? `FIDÉLITÉ — ${(o.prestation || "PRESTATION").toUpperCase()}` : "CARTE FIDÉLITÉ";
  const nom = mode === "tampons" ? `Carte de fidélité ${n} tampons` : mode === "points" ? "Carte de fidélité à points" : mode === "vip" ? "Carte membre VIP" : mode === "qr" ? `Carte de fidélité QR (${n} tampons)` : mode === "numerique" ? "Carte de fidélité numérique (aperçu écran)" : `Carte de fidélité par prestation (${n})`;
  return S(`fidelite_${mode}${["tampons", "prestation", "qr"].includes(mode) ? "_" + n : ""}`, nom, "carte_fidelite", "Bella'Secret Home — Fidélité", "rect", L, H,
    fondNuit(L, H) + cadre(L, H) + e.svg + txt(53, 9.8, "BELLA’SECRET", 3.4, { graisse: 600, esp: 0.2 }) + txt(53, 12.6, "HOME", 1.8, { esp: 0.9, graisse: 600, fill: FRG, relief: false })
    + txt(53, 17.6, titre, mode === "prestation" ? 2.6 : 3.4, { graisse: 600, esp: 0.3, fill: FRG }) + corps + qrZone
    + (mode !== "vip" && mode !== "numerique" ? txt(42.5, 47.8, "Votre récompense : ……………………………………………", 2.3, { fill: CREME, relief: false }) : "")
    + txt(42.5, 51.6, "MERCI POUR VOTRE CONFIANCE", 1.8, { graisse: 600, esp: 0.35, fill: ROSE_TXT, relief: false }),
    { qr: mode === "qr" ? { destination: o.qrProgramme || null, verifie: !!o.qrProgramme, libelle: "Programme Bellaïa Loyalty" } : null, elements: [e.el],
      champs: [{ cle: "recompense", libelle: "Récompense (configurée dans Bellaïa Loyalty)", valeur: null, obligatoire: false }] });
}
function carteMembers(): Support {
  return S("carte_members", "Carte BSH Members", "carte_membre", "BSH Members", "rect", L, H,
    fondNuit(L, H) + cadre(L, H, 2.2, 2.4, "or") + `<image href="${LOGO_MEMBERS}" x="4.5" y="7.5" width="34" height="34" preserveAspectRatio="xMidYMid meet"/>`
    + txt(61.5, 15, "CARTE MEMBRE", 3.2, { graisse: 600, esp: 0.5, fill: FRG }) + filet(61.5, 18.4, 13)
    + txt(44, 26.6, "Nom : …………………………", 2.4, { ancre: "start", fill: CREME, relief: false }) + txt(44, 32.6, "N° membre : ………………", 2.4, { ancre: "start", fill: CREME, relief: false }) + txt(44, 38.6, "Valable jusqu'au : ………", 2.4, { ancre: "start", fill: CREME, relief: false })
    + txt(42.5, 49.4, "Exclusivité · Privilèges · Accès réservé aux adultes", 2.1, { police: SANS, fill: ROSE_TXT, relief: false }),
    { elements: [{ id: "logo BSH Members", x: 4.5, y: 7.5, l: 34, h: 34, imagePx: 500 }] });
}
function carteScript(id: string, nom: string, titre: string, lignes: string[], champs: string[] = []): Support {
  const e = embleme(42.5, 11.6, 22);
  let y = 32.2, corps = "";
  for (const l of lignes) { corps += txt(42.5, y, l, 2.5, { fill: CREME, relief: false }); y += 3.6; }
  for (const c of champs) { corps += txt(14, y + 1.4, c, 2.4, { ancre: "start", fill: CREME, relief: false }) + pointilles(14 + c.length * 1.05, 71, y + 1.6); y += 4.8; }
  return S(id, nom, id.replace(/^carte_/, "carte_"), SIGN, "rect", L, H,
    fondNuit(L, H) + cadre(L, H) + ruban(60, 48, 30, "rose", -12) + e.svg + txt(42.5, 27.4, titre, 8.4, { police: SCRIPT, fill: FRG }) + corps
    + txt(42.5, 51.4, "BELLA’SECRET HOME", 1.9, { graisse: 600, esp: 0.35, relief: false }), { elements: [e.el] });
}
const carteCadeau = () => carteScript("carte_cadeau", "Carte cadeau", "Carte cadeau", [], ["Offerte à :", "De la part de :", "Valeur :", "Valable jusqu'au :"]);
const cartePerso = () => carteScript("carte_personnalisable", "Carte personnalisable", "Pour toi…", [], ["", "", ""]);
const carteBienvenue = () => carteScript("carte_bienvenue", "Carte de bienvenue", "Bienvenue", ["dans l'univers Bella’Secret Home.", "Emballage discret · Service à votre écoute", "Collections sélectionnées avec soin"]);
const carteParrainage = () => carteScript("carte_parrainage", "Carte de parrainage", "Parrainage", ["Partagez votre secret avec une amie."], ["Code parrain :", "Avantage : selon le programme en vigueur"]);
const carteEntretien = () => carteScript("carte_entretien", "Carte d'entretien et de conseils", "Conseils & entretien", ["Selon la notice du fabricant de votre produit :"], ["", ""]);

function expedition(): Support {
  const ch = (y: number, l: string) => txt(8, y, l, 2.3, { police: SANS, ancre: "start", fill: "#1d1d1f", graisse: 600, esp: 0.25, relief: false }) + `<line x1="8" y1="${y + 6}" x2="92" y2="${y + 6}" stroke="#8a8a8a" stroke-width="0.2"/>`;
  return { id: "bshs_expedition", marque: "BSH", collection: "Bella'Secret Home — Discrétion", categorie: "etiquette_expedition", nom: "Étiquette d'expédition neutre (100 × 150 mm)", forme: "rect", largeur: 100, hauteur: 150, fond: "#ffffff",
    champs: ["expediteur", "adresse_retour", "destinataire", "adresse_livraison", "reference_commande", "code_suivi"].map(k => ({ cle: k, libelle: k.replace(/_/g, " "), valeur: null, obligatoire: false })), textes: [], telephones: [],
    dessin: `<rect x="3" y="3" width="94" height="144" fill="none" stroke="#1d1d1f" stroke-width="0.35"/>` + ch(12, "EXPÉDITEUR") + ch(26, "ADRESSE DE RETOUR") + `<line x1="8" y1="38" x2="92" y2="38" stroke="#8a8a8a" stroke-width="0.2"/>`
      + `<line x1="3" y1="46" x2="97" y2="46" stroke="#1d1d1f" stroke-width="0.35"/>` + ch(56, "DESTINATAIRE") + ch(72, "ADRESSE DE LIVRAISON") + `<line x1="8" y1="86" x2="92" y2="86" stroke="#8a8a8a" stroke-width="0.2"/><line x1="8" y1="94" x2="92" y2="94" stroke="#8a8a8a" stroke-width="0.2"/>`
      + `<line x1="3" y1="104" x2="97" y2="104" stroke="#1d1d1f" stroke-width="0.35"/>` + ch(114, "RÉFÉRENCE DE COMMANDE") + ch(128, "CODE DE SUIVI") + txt(92, 143, "Colis personnel", 2, { police: SANS, ancre: "end", fill: "#555", relief: false }),
    elements: [] };
}

// ── Coffrets ──
export type Coffret = { code: string; nom: string; prefixe: string; titre: string; sous: string; theme: T; provisoire?: string; compositionVerifiee?: string | null; composition?: CompositionCoffret | null };
/** Accroches neutres (sans allégation). « Secret Duo » et « Secret Couple » : modèles graphiques provisoires distincts, un seul article au catalogue tant que ce n'est pas tranché. */
export const COFFRETS: Coffret[] = [
  { code: "secret_elle", nom: "Secret Elle", prefixe: "Coffret", titre: "SECRET ELLE", sous: "POUR ELLE", theme: "rose" },
  { code: "secret_lui", nom: "Secret Lui", prefixe: "Coffret", titre: "SECRET LUI", sous: "POUR LUI", theme: "or" },
  { code: "secret_duo", nom: "Secret Duo", prefixe: "Coffret", titre: "SECRET DUO", sous: "POUR LE COUPLE", theme: "rose", provisoire: "Même coffret que Secret Couple ? À confirmer avant toute création au catalogue." },
  { code: "secret_couple", nom: "Secret Couple", prefixe: "Coffret", titre: "SECRET COUPLE", sous: "POUR PARTAGER L’ESSENTIEL", theme: "rose", provisoire: "Même coffret que Secret Duo ? À confirmer avant toute création au catalogue." },
  { code: "nuit_secrete", nom: "Nuit Secrète", prefixe: "Coffret", titre: "NUIT SECRÈTE", sous: "EXPÉRIENCE À DEUX", theme: "or" },
  { code: "ecrin_signature", nom: "Écrin Signature", prefixe: "Coffret", titre: "ÉCRIN SIGNATURE", sous: "EXPÉRIENCE PREMIUM", theme: "rose" },
  { code: "compose_ton_secret", nom: "Compose ton Secret", prefixe: "Compose", titre: "TON SECRET", sous: "VOTRE COFFRET, VOTRE CHOIX", theme: "or" },
];
/** Composition d'un coffret : données modifiables, INDÉPENDANTES du visuel (le modèle graphique est réutilisable avec une autre composition).
 *  Aucun prix, produit ou avantage n'est publié automatiquement : tout passe par la validation et par le contrôle Guardian. */
export type CompositionCoffret = {
  produits: { nom: string; reference?: string | null; quantite?: number | null; pole?: "BSH" | "VILDOR" | "FOOD" | string }[];
  description?: string | null; photo?: string | null; prix?: string | null;
  /** Collaboration future (ex. Vil'Dor Pâtisse) : produits alimentaires conformes, fiches recettes à l'appui. */
  partenaire?: string | null;
  valideePar?: string | null;
};
const champsCoffret = (c: Coffret): Champ[] => {
  const k = c.composition;
  return [
    { cle: "produits", libelle: "Produits du coffret (remplaçables)", valeur: k?.produits?.length ? k.produits.map(p => p.nom).join(" ; ") : null, obligatoire: false },
    { cle: "description", libelle: "Description commerciale (sans allégation)", valeur: k?.description || null, obligatoire: false },
    { cle: "photo_coffret", libelle: "Photographie réelle", valeur: k?.photo || null, obligatoire: false },
    { cle: "prix", libelle: "Prix vérifié au catalogue", valeur: k?.prix || null, obligatoire: false },
    { cle: "composition", libelle: "Composition vérifiée au catalogue", valeur: c.compositionVerifiee || null, obligatoire: false },
    { cle: "partenaire", libelle: "Partenaire (ex. Vil'Dor Pâtisse)", valeur: k?.partenaire || null, obligatoire: false },
  ];
};
/** Applique une composition à un coffret sans toucher à son modèle graphique (nouvelle instance). */
export const avecComposition = (c: Coffret, composition: CompositionCoffret): Coffret => ({ ...c, composition });
const titreCoffret = (c: Coffret, x: number, y: number, k: number) => txt(x, y, c.prefixe, 5.6 * k, { police: SCRIPT, fill: accent(c.theme) }) + txt(x, y + 6.8 * k, c.titre, (c.titre.length > 13 ? 5 : 6.2) * k, { graisse: 600, esp: 0.15 * k, fill: accent(c.theme) });

function coffretRond(c: Coffret, d = 70): Support {
  const m = d / 2, k = d / 70, e = embleme(m, 13 * k, 26 * k);
  const arc = `<path id="sg-arc-${c.code}" d="M${r3(m - 28 * k)} ${m}A${r3(28 * k)} ${r3(28 * k)} 0 0 0 ${r3(m + 28 * k)} ${m}" fill="none"/>`;
  return S(`coffret_${c.code}_rond`, `${c.nom} — étiquette ronde (${d} mm)`, "etiquette_coffret", `Coffrets — ${c.nom}`, "rond", d, d,
    `<circle cx="${m}" cy="${m}" r="${m + 3}" fill="url(#sg-nuit)"/>` + cercles(m, m, c.theme) + e.svg + txt(m, 28.6 * k, "BELLA’SECRET HOME", 2.4 * k, { graisse: 600, esp: 0.3 * k })
    + titreCoffret(c, m, 37.8 * k, k) + filet(m, 48.6 * k, 15 * k, c.theme) + txt(m, 53.6 * k, c.sous, 2.2 * k, { graisse: 600, esp: 0.35 * k, fill: CREME, relief: false })
    + `<defs>${arc}</defs><text font-family="${esc(SERIF)}" font-size="${r3(1.9 * k)}" fill="${OR}" font-weight="600" letter-spacing="${r3(0.7 * k)}" text-anchor="middle"><textPath href="#sg-arc-${c.code}" startOffset="50%">INTIMITÉ • ÉLÉGANCE • DÉSIR</textPath></text>`,
    { elements: [e.el], champs: champsCoffret(c) });
}
function coffretRect(c: Coffret): Support {
  const e = embleme(19, 21, 28);
  return S(`coffret_${c.code}_rect`, `${c.nom} — étiquette rectangulaire (90 × 50 mm)`, "etiquette_coffret", `Coffrets — ${c.nom}`, "arrondi", 90, 50,
    fondNuit(90, 50) + cadre(90, 50, 2, 3, c.theme) + e.svg + txt(19, 37.4, "BELLA’SECRET", 2.6, { graisse: 600, esp: 0.15 }) + txt(19, 40, "HOME", 1.6, { esp: 0.7, graisse: 600, fill: FRG, relief: false })
    + `<line x1="37" y1="8" x2="37" y2="42" stroke="${OR_TRAIT}" stroke-width="0.25"/>` + titreCoffret(c, 62.5, 18.6, 0.92) + filet(62.5, 31.4, 14, c.theme) + txt(62.5, 36.6, c.sous, 2.1, { graisse: 600, esp: 0.3, fill: CREME, relief: false }),
    { elements: [e.el], champs: champsCoffret(c) });
}
function coffretSuspendu(c: Coffret): Support {
  const l = 55, h = 95, e = embleme(l / 2, 22, 34);
  const forme = `M7 0 H${l - 7} L${l} 7 V${h - 7} L${l - 7} ${h} H7 L0 ${h - 7} V7 Z`;
  return S(`coffret_${c.code}_suspendue`, `${c.nom} — étiquette suspendue (55 × 95 mm)`, "etiquette_coffret", `Coffrets — ${c.nom}`, "suspendue", l, h,
    `<path d="${forme}" fill="url(#sg-nuit)"/><path d="${forme}" fill="url(#sg-satin)"/>` + `<path d="M8.6 2.4 H${l - 8.6} L${l - 2.4} 8.6 V${h - 8.6} L${l - 8.6} ${h - 2.4} H8.6 L2.4 ${h - 8.6} V8.6 Z" fill="none" stroke="${OR_H}" stroke-width="0.45"/>`
    + `<circle cx="${l / 2}" cy="7" r="2.4" fill="#fff" stroke="${OR_H}" stroke-width="0.5"/>` + e.svg + txt(l / 2, 38.6, "BELLA’SECRET", 3.6, { graisse: 600, esp: 0.18 }) + txt(l / 2, 41.8, "HOME", 2, { esp: 1, graisse: 600, fill: FRG, relief: false })
    + titreCoffret(c, l / 2, 51.6, c.titre.length > 13 ? 0.66 : 0.78) + filet(l / 2, 63.2, 12, c.theme) + txt(l / 2, 68.6, c.sous, 2, { graisse: 600, esp: 0.25, fill: CREME, relief: false })
    + `<rect x="2.6" y="74" width="${l - 5.2}" height="12.6" fill="${bande(c.theme)}"/><line x1="2.6" y1="74" x2="${l - 2.6}" y2="74" stroke="${OR_TRAIT}" stroke-width="0.35"/><line x1="2.6" y1="86.6" x2="${l - 2.6}" y2="86.6" stroke="${OR_TRAIT}" stroke-width="0.35"/>`
    + txt(l / 2, 81.8, "Plaisir à offrir", 4.2, { police: SCRIPT, fill: CREME, relief: false }) + volute(l / 2, 90.6, 13),
    { elements: [e.el], champs: champsCoffret(c), fond: NOIR });
}
function coffretSceau(c: Coffret, d = 40): Support {
  const m = d / 2, k = d / 40, e = embleme(m, 13 * k, 20 * k);
  return S(`coffret_${c.code}_sceau`, `${c.nom} — sceau de fermeture (${d} mm)`, "sceau", `Coffrets — ${c.nom}`, "rond", d, d,
    `<circle cx="${m}" cy="${m}" r="${m + 3}" fill="url(#sg-nuit)"/>` + cercles(m, m, c.theme) + e.svg + txt(m, 27.4 * k, c.nom, 5.4 * k, { police: SCRIPT, fill: accent(c.theme) }) + txt(m, 32 * k, "BELLA’SECRET HOME", 1.8 * k, { graisse: 600, esp: 0.3 * k, relief: false }),
    { elements: [e.el] });
}
function coffretCartePerso(c: Coffret): Support {
  const s = carteScript(`coffret_${c.code}_carte_perso`, `${c.nom} — carte personnalisée`, "Pour toi…", [`Ton coffret ${c.nom}`], ["", ""]);
  return { ...s, collection: `Coffrets — ${c.nom}`, categorie: "carte_personnalisable" };
}
function coffretPresentation(c: Coffret): Support {
  const l = 148, h = 105, e = embleme(30, 22, 40);
  return S(`coffret_${c.code}_presentation`, `${c.nom} — présentation commerciale (A6 paysage)`, "presentation_commerciale", `Coffrets — ${c.nom}`, "rect", l, h,
    fondNuit(l, h) + cadre(l, h, 3, 3, c.theme) + e.svg + logotype(30, 41, 0.9, { devise: true })
    + `<rect x="60" y="10" width="78" height="46" rx="2" fill="none" stroke="${ROSE_TXT}" stroke-width="0.3" stroke-dasharray="1.2 1"/>` + txt(99, 32, "Photo du coffret à fournir", 3, { fill: ROSE_TXT, relief: false, ital: true }) + txt(99, 36.4, "(vraie photo, pas d'image générée)", 2, { police: SANS, fill: "#b99aa4", relief: false })
    + titreCoffret(c, 30, 62, 1) + txt(30, 77.6, c.sous, 2.2, { graisse: 600, esp: 0.3, fill: CREME, relief: false })
    + txt(70, 64.6, "COMPOSITION", 2.6, { ancre: "start", graisse: 600, esp: 0.4, fill: FRG, relief: false }) + [0, 1, 2, 3].map(i => coeur(71.2, 70 + i * 5.4, 1.8) + pointilles(74, 136, 70.8 + i * 5.4)).join("")
    + `<rect x="60" y="90" width="78" height="9" rx="4.5" fill="${bande(c.theme)}"/>` + txt(99, 96, "Prix : à confirmer au catalogue", 2.6, { fill: CREME, relief: false })
    + txt(30, 98, SLOGAN, 3.2, { police: SCRIPT, relief: false }),
    { elements: [e.el], champs: [{ cle: "photo", libelle: "Photo réelle du coffret", valeur: null, obligatoire: true }, ...champsCoffret(c).map(x => ({ ...x, obligatoire: true }))] });
}
function coffretMaquette(c: Coffret): Support {
  const l = 150, h = 110, rond = coffretRond(c, 70);
  const interieur = rond.dessin;
  return S(`coffret_${c.code}_maquette`, `${c.nom} — maquette du packaging`, "maquette_packaging", `Coffrets — ${c.nom}`, "rect", l, h,
    `<rect x="-5" y="-5" width="${l + 10}" height="${h + 10}" fill="#efe7e3"/><ellipse cx="75" cy="98" rx="62" ry="6" fill="#000" opacity="0.18"/>`
    + `<path d="M20 40 L75 24 L130 40 L75 56 Z" fill="#1a0f13"/><path d="M20 40 L75 56 L75 100 L20 84 Z" fill="#0c0709"/><path d="M130 40 L75 56 L75 100 L130 84 Z" fill="#140b0e"/>`
    + `<path d="M44 33 L99 49 L99 93 L95 92 L95 50.5 L40 34.4 Z" fill="${bande(c.theme)}"/><path d="M104 32.2 L49 48.2 L49 92.6 L53 91.4 L53 49.4 L108 33.4 Z" fill="${bande(c.theme)}"/>`
    + `<g transform="translate(57 18) scale(0.26) skewY(0)">${interieur}</g>`
    + txt(75, 107, `Maquette indicative — dimensions réelles de la boîte à fournir`, 2.4, { police: SANS, fill: "#5a4a50", relief: false }),
    { elements: [], textes: [], fond: "#efe7e3", champs: [{ cle: "dimensions_boite", libelle: "Dimensions réelles de la boîte", valeur: null, obligatoire: true }] });
}

export function supportsCoffret(c: Coffret): Support[] {
  const tous = [coffretRond(c), coffretRect(c), coffretSuspendu(c), carteComposition(c), coffretSceau(c), coffretCartePerso(c), coffretPresentation(c), coffretMaquette(c)];
  // La composition accompagne CHAQUE support du coffret, pour que le contrôle Guardian s'applique partout (sceau et maquette compris).
  const ref = champsCoffret(c);
  for (const x of tous) for (const ch of ref) if (!x.champs.some(k => k.cle === ch.cle)) x.champs.push({ ...ch });
  return tous;
}

export function collectionBshSignature(): Support[] {
  return [sceauOfficiel(60), stickerRond("noir"), stickerRond("rose"), stickerCarre(), stickerRect(), monogramme(), stickerCadenas(), stickerExterieurNeutre(),
    etiquetteFragile(), etiquetteFermeture(), carteMerci(), carteComposition(), carteInfos(), carteContact(), carteFidelite("tampons", 10), carteMembers(),
    carteCadeau(), cartePerso(), carteBienvenue(), carteParrainage(), carteEntretien(), expedition()];
}
export function collectionFideliteBsh(): Support[] {
  return [carteFidelite("tampons", 5), carteFidelite("tampons", 10), carteFidelite("tampons", 15), carteFidelite("tampons", 20), carteFidelite("points"), carteFidelite("vip"), carteFidelite("qr", 10), carteFidelite("numerique"), carteFidelite("prestation", 10)];
}
export function collectionCoffretsBsh(): Support[] { return COFFRETS.flatMap(supportsCoffret); }
