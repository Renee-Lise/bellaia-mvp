// ═══════════════════════════════════════════════════════════
// Bellaïa Print Studio — collection Bella'Secret Home, phase 1.
// Univers : noir profond, or métallique (rendu en dégradé ; une vraie dorure = fichier séparé pour l'imprimeur),
// vieux rose, bordeaux ; cadenas en cœur, clé, dentelle, ornements — illustrations ORIGINALES, vectorielles.
// Données : slogan validé ; numéro officiel +33 7 69 76 34 97 ; QR uniquement vers des destinations vérifiées ;
// produit d'exemple lu dans le catalogue public réel. Aucune allégation de performance ou de composition.
// ═══════════════════════════════════════════════════════════
import { qrSvg, esc, type Support } from "../svg";

export const BSH_SLOGAN = "L'intimité élevée au rang d'art.";
export const BSH_TELEPHONE = "+33 7 69 76 34 97";
/** Destination vérifiée le 12/12/2026 (HTTP 200, page « Bella'Secret Home » de l'application officielle). */
export const BSH_URL_BOUTIQUE = "https://bellaia-11-azure.vercel.app/bsh";

const NOIR = "#0b0709", BORDEAUX = "#3a0f1c", ROSE = "#d39aa8", OR_PLEIN = "#c6a15b", CREME = "#f6ece6";
const SERIF = "'Cormorant Garamond', 'Playfair Display', Georgia, serif", SCRIPT = "'Pinyon Script', 'Great Vibes', cursive", SANS = "Montserrat, Inter, 'Helvetica Neue', sans-serif";
const OR = "url(#bsh-or)";
const DEFS = `<defs><linearGradient id="bsh-or" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8c6a2f"/><stop offset="0.42" stop-color="#e9cf8a"/><stop offset="0.55" stop-color="#f6e3a8"/><stop offset="1" stop-color="#a8823d"/></linearGradient>`
  + `<radialGradient id="bsh-nuit" cx="0.75" cy="0.15" r="1"><stop offset="0" stop-color="#4a1424"/><stop offset="0.55" stop-color="#1a070d"/><stop offset="1" stop-color="${NOIR}"/></radialGradient></defs>`;
const r3 = (n: number) => Math.round(n * 1000) / 1000;

/** Cadenas en forme de cœur (anse + cœur + serrure). */
export function coeurCadenas(cx: number, cy: number, s: number, couleur = OR, serrure = NOIR): string {
  const p = (dx: number, dy: number) => `${r3(cx + dx * s)} ${r3(cy + dy * s)}`;
  return `<g><path d="M${p(-0.27, -0.12)}V${r3(cy - 0.36 * s)}A${r3(0.27 * s)} ${r3(0.27 * s)} 0 0 1 ${p(0.27, -0.36)}V${r3(cy - 0.12 * s)}" fill="none" stroke="${couleur}" stroke-width="${r3(0.085 * s)}" stroke-linecap="round"/>`
    + `<path d="M${p(0, 0.62)}C${p(-0.66, 0.2)} ${p(-0.6, -0.26)} ${p(-0.3, -0.26)}C${p(-0.11, -0.26)} ${p(0, -0.13)} ${p(0, -0.05)}C${p(0, -0.13)} ${p(0.11, -0.26)} ${p(0.3, -0.26)}C${p(0.6, -0.26)} ${p(0.66, 0.2)} ${p(0, 0.62)}Z" fill="${couleur}"/>`
    + `<circle cx="${r3(cx)}" cy="${r3(cy + 0.1 * s)}" r="${r3(0.075 * s)}" fill="${serrure}"/><path d="M${p(-0.035, 0.13)}L${p(-0.065, 0.34)}L${p(0.065, 0.34)}L${p(0.035, 0.13)}Z" fill="${serrure}"/></g>`;
}

/** Clé ancienne (anneau orné, tige, panneton) ; angle en degrés. */
export function cle(x: number, y: number, longueur: number, angle = 0, couleur = OR): string {
  const L = longueur, r = L * 0.14, w = L * 0.035;
  return `<g transform="translate(${r3(x)} ${r3(y)}) rotate(${angle})" fill="${couleur}">`
    + `<circle cx="${r3(r)}" cy="0" r="${r3(r)}" fill="none" stroke="${couleur}" stroke-width="${r3(w)}"/><circle cx="${r3(r)}" cy="0" r="${r3(r * 0.38)}" fill="none" stroke="${couleur}" stroke-width="${r3(w * 0.6)}"/>`
    + `<rect x="${r3(2 * r - w / 2)}" y="${r3(-w / 2)}" width="${r3(L - 2 * r)}" height="${r3(w)}"/>`
    + `<rect x="${r3(L * 0.78)}" y="${r3(w / 2)}" width="${r3(L * 0.07)}" height="${r3(L * 0.12)}"/><rect x="${r3(L * 0.9)}" y="${r3(w / 2)}" width="${r3(L * 0.1)}" height="${r3(L * 0.16)}"/></g>`;
}

/** Dentelle festonnée circulaire (pétales + points). */
export function dentelleRonde(cx: number, cy: number, r: number, n: number, couleur = OR, ep = 0.25): string {
  const a = (2 * Math.PI) / n, rs = r * Math.sin(a / 2) * 1.02;
  let s = `<g fill="none" stroke="${couleur}" stroke-width="${ep}">`;
  for (let i = 0; i < n; i++) {
    const t = i * a, x = cx + r * Math.cos(t), y = cy + r * Math.sin(t);
    s += `<path d="M${r3(cx + (r - rs) * Math.cos(t - a / 2))} ${r3(cy + (r - rs) * Math.sin(t - a / 2))}A${r3(rs)} ${r3(rs)} 0 0 1 ${r3(cx + (r - rs) * Math.cos(t + a / 2))} ${r3(cy + (r - rs) * Math.sin(t + a / 2))}"/>`;
    s += `<circle cx="${r3(x)}" cy="${r3(y)}" r="${r3(rs * 0.22)}" fill="${couleur}" stroke="none"/>`;
  }
  return s + `<circle cx="${cx}" cy="${cy}" r="${r3(r - rs)}"/></g>`;
}

/** Cadre double à angles ornés (volutes et losanges). */
export function cadreOrne(L: number, H: number, i: number, couleur = OR, ep = 0.3): string {
  const v = (x: number, y: number, sx: number, sy: number) => {
    const q = (dx: number, dy: number) => `${r3(x + sx * dx)} ${r3(y + sy * dy)}`;
    return `<path d="M${q(0, 7)}Q${q(0, 0)} ${q(7, 0)}M${q(2.2, 7.5)}Q${q(1.4, 2.2)} ${q(7.5, 2.2)}" fill="none" stroke="${couleur}" stroke-width="${ep}"/>`
      + `<path d="M${q(2.6, 2.6)}l${r3(sx * 1.3)} ${r3(sy * -1.3)}l${r3(sx * 1.3)} ${r3(sy * 1.3)}l${r3(sx * -1.3)} ${r3(sy * 1.3)}z" fill="${couleur}"/>`;
  };
  return `<rect x="${i}" y="${i}" width="${r3(L - 2 * i)}" height="${r3(H - 2 * i)}" fill="none" stroke="${couleur}" stroke-width="${ep}"/>`
    + `<rect x="${r3(i + 1.4)}" y="${r3(i + 1.4)}" width="${r3(L - 2 * i - 2.8)}" height="${r3(H - 2 * i - 2.8)}" fill="none" stroke="${couleur}" stroke-width="${r3(ep * 0.5)}"/>`
    + v(i, i, 1, 1) + v(L - i, i, -1, 1) + v(i, H - i, 1, -1) + v(L - i, H - i, -1, -1);
}

const texte = (x: number, y: number, t: string, taille: number, o: { police?: string; couleur?: string; ancre?: "start" | "middle" | "end"; graisse?: number; espacement?: number; italique?: boolean } = {}) =>
  `<text x="${r3(x)}" y="${r3(y)}" font-family="${esc(o.police || SERIF)}" font-size="${taille}" fill="${o.couleur || OR}" text-anchor="${o.ancre || "middle"}"${o.graisse ? ` font-weight="${o.graisse}"` : ""}${o.espacement ? ` letter-spacing="${o.espacement}"` : ""}${o.italique ? ` font-style="italic"` : ""}>${esc(t)}</text>`;

const filet = (x1: number, x2: number, y: number, couleur = OR) => `<line x1="${r3(x1)}" y1="${r3(y)}" x2="${r3(x2)}" y2="${r3(y)}" stroke="${couleur}" stroke-width="0.2"/><path d="M${r3((x1 + x2) / 2 - 1)} ${r3(y)}l1 -1l1 1l-1 1z" fill="${couleur}"/>`;

const base = (id: string, nom: string, categorie: string, forme: Support["forme"], l: number, h: number, dessin: string, extra: Partial<Support> = {}): Support =>
  ({ id: `bsh_${id}`, marque: "BSH", collection: "Bella'Secret Home — Signature", categorie, nom, forme, largeur: l, hauteur: h, fond: NOIR, champs: [], textes: [BSH_SLOGAN], dessin: DEFS + dessin, ...extra });

// ── 1. Sceau officiel (rond 40 mm) ──
function sceauOfficiel(): Support {
  const c = 20;
  const arc = `<path id="bsh-arc-sceau" d="M${c} ${c}m-13.2 0a13.2 13.2 0 1 1 26.4 0a13.2 13.2 0 1 1 -26.4 0" fill="none"/>`;
  return base("sceau_officiel", "Sceau officiel BSH", "sceau", "rond", 40, 40,
    `<circle cx="${c}" cy="${c}" r="20" fill="url(#bsh-nuit)"/>` + dentelleRonde(c, c, 18.6, 36, OR, 0.22)
    + `<circle cx="${c}" cy="${c}" r="10.4" fill="none" stroke="${OR}" stroke-width="0.25"/>` + `<defs>${arc}</defs>`
    + `<text font-family="${esc(SANS)}" font-size="2.15" fill="${OR}" font-weight="600"><textPath href="#bsh-arc-sceau" startOffset="0" textLength="81.5" lengthAdjust="spacing">BELLA'SECRET HOME · L'INTIMITÉ ÉLEVÉE AU RANG D'ART ·</textPath></text>`
    + coeurCadenas(c, c - 0.4, 10.6),
    { elements: [{ id: "texte circulaire", x: 5, y: 5, l: 30, h: 30, tailleTexteMm: 2.15 }] });
}

// ── 2. Sticker monogramme / logo (rond 50 mm) ──
function stickerLogo(): Support {
  const c = 25;
  return base("sticker_logo", "Sticker logo BSH", "sticker_logo", "rond", 50, 50,
    `<circle cx="${c}" cy="${c}" r="25" fill="url(#bsh-nuit)"/><circle cx="${c}" cy="${c}" r="22.6" fill="none" stroke="${OR}" stroke-width="0.35"/><circle cx="${c}" cy="${c}" r="21.6" fill="none" stroke="${OR}" stroke-width="0.15"/>`
    + coeurCadenas(c, 12.4, 6)
    + texte(c, 28.6, "BSH", 12.5, { graisse: 600, espacement: 1.2 })
    + texte(c, 34.4, "Bella'Secret Home", 4.2, { police: SCRIPT })
    + `<defs><path id="bsh-arc-logo" d="M${c - 20.2} ${c}A20.2 20.2 0 0 0 ${c + 20.2} ${c}" fill="none"/></defs>`
    + `<text font-family="${esc(SANS)}" font-size="1.75" fill="${OR}" font-weight="600" letter-spacing="0.16" text-anchor="middle"><textPath href="#bsh-arc-logo" startOffset="50%">L'INTIMITÉ ÉLEVÉE AU RANG D'ART</textPath></text>`,
    { elements: [{ id: "slogan (arc)", x: 8, y: 38, l: 34, h: 6, tailleTexteMm: 1.75 }, { id: "monogramme", x: 14, y: 7, l: 22, h: 29 }] });
}

// ── 3. Sticker cœur et cadenas (rond 30 mm) ──
function stickerCoeur(): Support {
  return base("sticker_coeur_cadenas", "Sticker cœur et cadenas", "sticker_fermeture", "rond", 30, 30,
    `<circle cx="15" cy="15" r="15" fill="${BORDEAUX}"/>` + dentelleRonde(15, 15, 13.6, 24, OR, 0.2) + coeurCadenas(15, 14.6, 13.5),
    { textes: [], elements: [{ id: "cadenas", x: 6, y: 6, l: 18, h: 18 }] });
}

// ── 4. Étiquette produit (70 × 40 mm, angles arrondis) ──
function etiquetteProduit(p = { nom: "Bas jarretières nœuds", variante: "Noir, taille unique", categorie: "Lingerie & Tenues", prix: "12,90 €" }): Support {
  return base("etiquette_produit", "Étiquette produit BSH", "etiquette_produit", "arrondi", 70, 40,
    `<rect width="70" height="40" fill="url(#bsh-nuit)"/>` + cadreOrne(70, 40, 2.6, OR, 0.28)
    + coeurCadenas(35, 9.6, 5.2)
    + texte(35, 18.6, p.nom, 4.4, { graisse: 600, couleur: CREME })
    + texte(35, 23.4, p.variante, 2.8, { couleur: ROSE, italique: true })
    + filet(22, 48, 26.4)
    + texte(35, 31.4, p.prix, 5, { graisse: 700 })
    + texte(35, 34.5, p.categorie.toUpperCase(), 1.7, { police: SANS, espacement: 0.3, couleur: ROSE, graisse: 600 }),
    { champs: [{ cle: "denomination", libelle: "Nom du produit", valeur: p.nom, obligatoire: true, source: "catalogue public (12/12/2026)" }, { cle: "prix", libelle: "Prix", valeur: p.prix, obligatoire: true, source: "catalogue public (12/12/2026)" }],
      elements: [{ id: "nom", x: 10, y: 14, l: 50, h: 6, tailleTexteMm: 4.4 }, { id: "catégorie", x: 18, y: 33, l: 34, h: 2, tailleTexteMm: 1.7 }] });
}

// ── 5. Carte de remerciement (85 × 55 mm) ──
function carteRemerciement(): Support {
  return base("carte_remerciement", "Carte de remerciement BSH", "carte_remerciement", "rect", 85, 55,
    `<rect width="85" height="55" fill="url(#bsh-nuit)"/>` + cadreOrne(85, 55, 3.2, OR, 0.3)
    + texte(42.5, 21, "Merci", 15, { police: SCRIPT })
    + filet(28, 57, 25.6)
    + texte(42.5, 31.2, "pour votre confiance.", 3.6, { couleur: CREME, italique: true })
    + texte(42.5, 36.6, "Votre commande a été préparée avec soin", 2.6, { couleur: CREME })
    + texte(42.5, 40.2, "et en toute discrétion.", 2.6, { couleur: CREME })
    + coeurCadenas(42.5, 44.6, 3.6)
    + texte(42.5, 50, BSH_SLOGAN, 2.3, { police: SERIF, couleur: ROSE, italique: true }),
    { elements: [{ id: "texte", x: 12, y: 8, l: 61, h: 43, tailleTexteMm: 2.3 }] });
}

// ── 6. Carte de fidélité (85 × 55 mm, 10 tampons cœur) ──
function carteFidelite(): Support {
  let tampons = "";
  for (let i = 0; i < 10; i++) { const x = 12.5 + (i % 5) * 9.4, y = 27 + Math.floor(i / 5) * 10.4; tampons += `<circle cx="${r3(x)}" cy="${y}" r="3.7" fill="none" stroke="${OR}" stroke-width="0.25"/>` + coeurCadenas(x, y, 3.8, i === 9 ? OR : "rgba(198,161,91,0.35)", i === 9 ? NOIR : "rgba(11,7,9,0.85)"); }
  return base("carte_fidelite", "Carte de fidélité BSH", "carte_fidelite", "rect", 85, 55,
    `<rect width="85" height="55" fill="url(#bsh-nuit)"/>` + cadreOrne(85, 55, 3.2, OR, 0.3)
    + texte(31, 15.4, "Carte de fidélité", 5.6, { police: SCRIPT, ancre: "middle" })
    + texte(31, 19.6, "BELLA'SECRET HOME", 1.9, { police: SANS, espacement: 0.4, graisse: 600 })
    + tampons
    + `<rect x="62" y="22" width="16" height="16" fill="none" stroke="${ROSE}" stroke-width="0.25" stroke-dasharray="1 0.8"/>`
    + texte(70, 29.2, "QR du", 1.8, { police: SANS, couleur: ROSE }) + texte(70, 31.6, "programme", 1.8, { police: SANS, couleur: ROSE }) + texte(70, 34, "à relier", 1.8, { police: SANS, couleur: ROSE })
    + texte(12, 47.8, "Prénom : ……………………………", 2.4, { couleur: CREME, ancre: "start" })
    + texte(73, 47.8, "10ᵉ tampon : avantage", 2.1, { couleur: ROSE, ancre: "end", italique: true }),
    { qr: { destination: null, verifie: false, libelle: "Programme Bellaïa Loyalty (non encore ouvert)" },
      champs: [{ cle: "avantage", libelle: "Avantage du 10ᵉ tampon (validé par la fondatrice)", valeur: null, obligatoire: true }],
      elements: [{ id: "tampons", x: 8.8, y: 23.3, l: 45.4, h: 18.1 }, { id: "QR", x: 62, y: 22, l: 16, h: 16 }] });
}

// ── 7. Carte contact (85 × 55 mm, QR vers la boutique vérifiée) ──
function carteContact(): Support {
  return base("carte_contact", "Carte contact BSH", "carte_contact", "rect", 85, 55,
    `<rect width="85" height="55" fill="url(#bsh-nuit)"/>` + cadreOrne(85, 55, 3.2, OR, 0.3)
    + coeurCadenas(26, 14.6, 6.4)
    + texte(26, 25.6, "Bella'Secret Home", 5.2, { police: SCRIPT })
    + filet(12, 40, 28.6)
    + texte(26, 33.8, "Commandes & conseils", 2.4, { couleur: ROSE, italique: true })
    + texte(26, 39.2, BSH_TELEPHONE, 3.4, { couleur: CREME, graisse: 600 })
    + texte(26, 46.2, BSH_SLOGAN, 2.2, { couleur: ROSE, italique: true })
    + `<rect x="53.4" y="12.4" width="22.2" height="22.2" rx="1.2" fill="${CREME}"/>` + qrSvg(BSH_URL_BOUTIQUE, 54, 13, 21, NOIR, CREME)
    + texte(64.5, 39.6, "Boutique en ligne", 2.1, { police: SANS, couleur: CREME, graisse: 600 }),
    { qr: { destination: BSH_URL_BOUTIQUE, verifie: true, libelle: "Boutique Bella'Secret Home" }, telephones: [BSH_TELEPHONE],
      elements: [{ id: "QR", x: 53.4, y: 12.4, l: 22.2, h: 22.2 }, { id: "téléphone", x: 12, y: 36, l: 28, h: 4, tailleTexteMm: 3.4 }] });
}

// ── 8. Étiquette de coffret (80 × 50 mm, ruban et clé) ──
function etiquetteCoffret(): Support {
  return base("etiquette_coffret", "Étiquette de coffret BSH", "etiquette_coffret", "arrondi", 80, 50,
    `<rect width="80" height="50" fill="url(#bsh-nuit)"/>`
    + `<path d="M-3 33 Q20 29 40 33 T83 33 V39 Q60 35 40 39 T-3 39Z" fill="${BORDEAUX}" stroke="${OR}" stroke-width="0.25"/>`
    + cadreOrne(80, 50, 2.8, OR, 0.28)
    + texte(40, 14.4, "Votre coffret", 3, { couleur: ROSE, italique: true })
    + texte(40, 24.2, "Bella'Secret Home", 8.2, { police: SCRIPT })
    + cle(27, 36, 26, 0, OR)
    + texte(40, 45.4, "SECRET · ÉLÉGANCE · ÉMOTION", 1.8, { police: SANS, espacement: 0.35, couleur: CREME, graisse: 600 }),
    { elements: [{ id: "titre", x: 12, y: 16, l: 56, h: 10 }, { id: "devise", x: 20, y: 44, l: 40, h: 2, tailleTexteMm: 1.8 }] });
}

// ── 9. Carte cadeau (85 × 55 mm, champs à remplir à la main) ──
function carteCadeau(): Support {
  return base("carte_cadeau", "Carte cadeau BSH", "carte_cadeau", "rect", 85, 55,
    `<rect width="85" height="55" fill="url(#bsh-nuit)"/>`
    + `<rect x="58" y="-3" width="6" height="61" fill="${BORDEAUX}"/><rect x="58" y="-3" width="0.4" height="61" fill="${OR}"/><rect x="63.6" y="-3" width="0.4" height="61" fill="${OR}"/>`
    + cadreOrne(85, 55, 3.2, OR, 0.3) + coeurCadenas(61, 27.5, 9.5)
    + texte(30, 16, "Carte cadeau", 7.4, { police: SCRIPT })
    + texte(30, 20.6, "BELLA'SECRET HOME", 1.9, { police: SANS, espacement: 0.4, graisse: 600 })
    + texte(12, 28.6, "Offerte à : …………………………", 2.5, { couleur: CREME, ancre: "start" })
    + texte(12, 34, "De la part de : ……………………", 2.5, { couleur: CREME, ancre: "start" })
    + texte(12, 39.4, "Valeur : …………… €", 2.5, { couleur: CREME, ancre: "start" })
    + texte(12, 44.8, "Valable jusqu'au : ………………", 2.5, { couleur: CREME, ancre: "start" }),
    { elements: [{ id: "champs", x: 12, y: 26, l: 42, h: 20, tailleTexteMm: 2.5 }] });
}

// ── 10. Étiquette d'expédition neutre (100 × 70 mm) — discrétion maximale : ni marque, ni nature du contenu ──
function expeditionNeutre(): Support {
  const l = (y: number) => `<line x1="8" y1="${y}" x2="92" y2="${y}" stroke="#9a9a9a" stroke-width="0.2"/>`;
  return { id: "bsh_expedition_neutre", marque: "BSH", collection: "Bella'Secret Home — Discrétion", categorie: "etiquette_expedition", nom: "Étiquette d'expédition neutre", forme: "rect", largeur: 100, hauteur: 70, fond: "#ffffff",
    champs: [{ cle: "adresse_retour", libelle: "Adresse de retour (sans nom de marque)", valeur: null, obligatoire: true }], textes: [],
    dessin: `<rect width="100" height="70" fill="#fff"/><rect x="4" y="4" width="92" height="62" fill="none" stroke="#2b2b2b" stroke-width="0.3"/>`
      + texte(8, 11, "EXPÉDITEUR", 2.2, { police: SANS, couleur: "#2b2b2b", ancre: "start", graisse: 600, espacement: 0.3 }) + l(16) + l(21)
      + texte(8, 30, "DESTINATAIRE", 2.6, { police: SANS, couleur: "#111", ancre: "start", graisse: 700, espacement: 0.3 }) + l(37) + l(44) + l(51) + l(58)
      + texte(92, 63, "Colis personnel", 2, { police: SANS, couleur: "#555", ancre: "end" }),
    elements: [{ id: "cadre", x: 4, y: 4, l: 92, h: 62 }] };
}

// ── 11. Sticker de confidentialité (rond 40 mm, à l'intérieur du colis) ──
function stickerConfidentialite(): Support {
  return base("sticker_confidentialite", "Sticker « Personnel & confidentiel »", "etiquette_confidentialite", "rond", 40, 40,
    `<circle cx="20" cy="20" r="20" fill="url(#bsh-nuit)"/><circle cx="20" cy="20" r="18.2" fill="none" stroke="${OR}" stroke-width="0.3"/>`
    + cle(10.5, 13.6, 19, 0, OR)
    + texte(20, 23.4, "Personnel", 4.6, { police: SCRIPT })
    + texte(20, 28, "& CONFIDENTIEL", 2.2, { police: SANS, espacement: 0.35, graisse: 600 })
    + texte(20, 32.4, "à ouvrir par la destinataire", 1.8, { couleur: ROSE, italique: true }),
    { textes: [], elements: [{ id: "texte", x: 7, y: 19, l: 26, h: 15, tailleTexteMm: 1.8 }] });
}

export function collectionBsh(): Support[] {
  return [sceauOfficiel(), stickerLogo(), stickerCoeur(), etiquetteProduit(), carteRemerciement(), carteFidelite(), carteContact(), etiquetteCoffret(), carteCadeau(), expeditionNeutre(), stickerConfidentialite()];
}
export { etiquetteProduit as etiquetteProduitBsh };
