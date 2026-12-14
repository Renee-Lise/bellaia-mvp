// ═══════════════════════════════════════════════════════════
// Bellaïa Print Studio — collections des pôles (première vague, 14/12/2026) :
// Bella'Food, Vil'Dor Pâtisse, Bella'Odyssée, Bella'Studio Éditions, Mo Ti-Péyi (jeunesse).
// Chaque pôle a sa personnalité (palette du registre src/design/marques.ts, logo officiel existant, ornements propres),
// dans la cohérence Bella'Studio (cadres fins, or travaillé vectoriel, typographie sérif).
// Règles : aucune donnée alimentaire inventée (ingrédients, allergènes, DLC, conservation, valeurs nutritionnelles) :
// champs « à compléter » bloquants tant que la fiche n'est pas validée ; aucun numéro, QR ou prix non vérifié ;
// aucune allégation de santé ; univers jeunesse strictement séparé de BSH ; identités introuvables = brouillon.
// ═══════════════════════════════════════════════════════════
import { esc, type Support } from "../svg";
import type { Champ, Element } from "../qualite";

const r3 = (n: number) => Math.round(n * 1000) / 1000;
const SERIF = "'Cormorant Garamond', Georgia, serif", SCRIPT = "'Pinyon Script', cursive", SANS = "Montserrat, Inter, sans-serif";

export type CodePole = "FOOD" | "VILDOR" | "ODYSSEE" | "EDITIONS" | "MOTIPY";
type Theme = {
  code: CodePole; nom: string; collection: string; fond: [string, string, string]; encre: string; doux: string; accent: string;
  or: [string, string, string]; logo: string | null; logoPx: number; logoFond: string; monogramme?: string; police: string; ornement: "feuilles" | "deco" | "etoiles" | "livre" | "jeu";
};
const OR_CLASSIQUE: [string, string, string] = ["#fbe7a8", "#c9a24f", "#7b5321"];
/** Or « gravé » plus soutenu pour les fonds clairs (lisibilité). */
const OR_CLAIR: [string, string, string] = ["#d9a94a", "#a8761c", "#5e3d0c"];
export const THEMES: Record<CodePole, Theme> = {
  FOOD: { code: "FOOD", nom: "Bella'Food", collection: "Bella'Food — Artisanat tropical", fond: ["#fffaf0", "#f7f1e3", "#ece0c4"], encre: "#2f3a17", doux: "#6b6a4a", accent: "#55632d", or: OR_CLAIR, logo: "/print-studio/food-logo-600.png", logoPx: 600, logoFond: "#f6e6d3", police: SERIF, ornement: "feuilles" },
  VILDOR: { code: "VILDOR", nom: "Vil'Dor Pâtisse", collection: "Vil'Dor Pâtisse — Noir et or", fond: ["#1d150c", "#0d0905", "#000000"], encre: "#f3e3b5", doux: "#cdb98a", accent: "#d4af37", or: ["#fff1b8", "#d4af37", "#7a5a12"], logo: "/print-studio/vildor-logo.png", logoPx: 635, logoFond: "#000000", police: SERIF, ornement: "deco" },
  ODYSSEE: { code: "ODYSSEE", nom: "Bella'Odyssée", collection: "Bella'Odyssée — Beauté", fond: ["#4a1336", "#31001e", "#1c0011"], encre: "#f6e7d6", doux: "#d9b9c4", accent: "#c9ad78", or: OR_CLASSIQUE, logo: "/print-studio/odyssee-logo-600.png", logoPx: 600, logoFond: "#31001e", police: SERIF, ornement: "etoiles" },
  EDITIONS: { code: "EDITIONS", nom: "Bella'Studio Éditions", collection: "Bella'Studio Éditions — Bibliothèque", fond: ["#fffaf3", "#faf5ef", "#efe2d6"], encre: "#3a1229", doux: "#7a5a68", accent: "#5b1a3f", or: OR_CLAIR, logo: null, logoPx: 0, logoFond: "#faf5ef", monogramme: "É", police: SERIF, ornement: "livre" },
  MOTIPY: { code: "MOTIPY", nom: "Mo Ti-Péyi", collection: "Mo Ti-Péyi — Jeunesse", fond: ["#fffef5", "#fbf8ea", "#eef5df"], encre: "#1f3a1c", doux: "#4f6b46", accent: "#ff8a5b", or: ["#f6b54a", "#e07b39", "#a04a1c"], logo: null, logoPx: 0, logoFond: "#fbf8ea", monogramme: "MTP", police: "'Baloo 2', 'Comic Neue', Montserrat, sans-serif", ornement: "jeu" },
};

const id = (T: Theme, s: string) => `${T.code.toLowerCase()}-${s}`;
function defs(T: Theme): string {
  const [f0, f1, f2] = T.fond, [o0, o1, o2] = T.or;
  return `<defs><radialGradient id="${id(T, "fond")}" cx="0.3" cy="0.2" r="1.1"><stop offset="0" stop-color="${f0}"/><stop offset="0.55" stop-color="${f1}"/><stop offset="1" stop-color="${f2}"/></radialGradient>`
    + `<linearGradient id="${id(T, "or")}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${o0}"/><stop offset="0.45" stop-color="${o1}"/><stop offset="0.7" stop-color="${o0}"/><stop offset="1" stop-color="${o2}"/></linearGradient>`
    + `<linearGradient id="${id(T, "orh")}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${o2}"/><stop offset="0.5" stop-color="${o0}"/><stop offset="1" stop-color="${o2}"/></linearGradient></defs>`;
}
const OR = (T: Theme) => `url(#${id(T, "or")})`;
const ORH = (T: Theme) => `url(#${id(T, "orh")})`;
const sombre = (T: Theme) => T.code === "VILDOR" || T.code === "ODYSSEE";

/** Texte vectoriel avec léger relief (ombre + liseré) sur les fonds sombres. */
function tx(T: Theme, x: number, y: number, t: string, taille: number, o: { police?: string; fill?: string; ancre?: string; graisse?: number; esp?: number; relief?: boolean } = {}): string {
  const a = `font-family="${esc(o.police || T.police)}" font-size="${r3(taille)}" text-anchor="${o.ancre || "middle"}"${o.graisse ? ` font-weight="${o.graisse}"` : ""}${o.esp ? ` letter-spacing="${r3(o.esp)}"` : ""}`;
  const e = esc(t), fill = o.fill || OR(T);
  if (o.relief === false) return `<text x="${r3(x)}" y="${r3(y)}" ${a} fill="${fill}">${e}</text>`;
  const d = Math.max(0.1, taille * 0.04);
  return `<text x="${r3(x + d * 0.3)}" y="${r3(y + d)}" ${a} fill="#000" opacity="${sombre(T) ? 0.7 : 0.18}">${e}</text><text x="${r3(x)}" y="${r3(y)}" ${a} fill="${fill}">${e}</text>`;
}
/** Taille de police ajustée à la largeur disponible (estimation par famille ; jamais sous 1,6 mm). */
const largeurCar = (police: "script" | "serif" | "caps") => (police === "script" ? 0.43 : police === "serif" ? 0.47 : 0.78);
function ajuste(t: string, base: number, maxW: number, police: "script" | "serif" | "caps", esp = 0): number {
  return r3(Math.max(1.6, Math.min(base, (maxW - t.length * esp) / (t.length * largeurCar(police)))));
}
const filet = (T: Theme, cx: number, y: number, l: number) => `<line x1="${r3(cx - l)}" y1="${r3(y)}" x2="${r3(cx - 1.6)}" y2="${r3(y)}" stroke="${T.or[1]}" stroke-width="0.3"/><line x1="${r3(cx + 1.6)}" y1="${r3(y)}" x2="${r3(cx + l)}" y2="${r3(y)}" stroke="${T.or[1]}" stroke-width="0.3"/><path d="M${r3(cx)} ${r3(y - 1)}l1 1-1 1-1-1z" fill="${OR(T)}"/>`;
const pointilles = (T: Theme, x1: number, x2: number, y: number) => `<line x1="${r3(x1)}" y1="${r3(y)}" x2="${r3(x2)}" y2="${r3(y)}" stroke="${T.or[1]}" stroke-width="0.25" stroke-dasharray="0.3 0.9" stroke-linecap="round"/>`;
const cadre = (T: Theme, l: number, h: number, m = 2.4) => `<rect x="${m}" y="${m}" width="${r3(l - 2 * m)}" height="${r3(h - 2 * m)}" rx="1.4" fill="none" stroke="${OR(T)}" stroke-width="0.5"/><rect x="${m + 1.1}" y="${m + 1.1}" width="${r3(l - 2 * m - 2.2)}" height="${r3(h - 2 * m - 2.2)}" rx="1" fill="none" stroke="${T.or[1]}" stroke-width="0.18" stroke-opacity="0.8"/>`;
const fondR = (T: Theme, l: number, h: number) => `<rect x="-5" y="-5" width="${l + 10}" height="${h + 10}" fill="url(#${id(T, "fond")})"/>`;
const fondC = (T: Theme, c: number, r: number) => `<circle cx="${c}" cy="${c}" r="${r + 3}" fill="url(#${id(T, "fond")})"/>`;

/** Ornements propres à chaque pôle (vectoriels, originaux). */
function feuille(x: number, y: number, s: number, a: number, c: string): string {
  return `<g transform="translate(${r3(x)} ${r3(y)}) rotate(${a}) scale(${r3(s)})"><path d="M0 0C3-4 9-5 14-2C9 1 3 3 0 0Z" fill="${c}"/><path d="M0 0C5-1.6 9-1.8 13.5-2" stroke="#fffaf0" stroke-opacity="0.5" stroke-width="0.25" fill="none"/></g>`;
}
function ornements(T: Theme, l: number, h: number): string {
  switch (T.ornement) {
    case "feuilles": return feuille(3.2, h - 4, 0.75, -30, "#55632d") + feuille(4, h - 3, 0.6, -70, "#7d8f45") + feuille(l - 3.2, 4.2, 0.75, 150, "#55632d") + feuille(l - 4, 3.4, 0.6, 110, "#7d8f45");
    case "deco": { const c = (x: number, y: number, sx: number, sy: number) => `<g transform="translate(${x} ${y}) scale(${sx} ${sy})" fill="none" stroke="${T.or[1]}" stroke-width="0.25"><path d="M0 6V0h6"/><path d="M1.6 7.5V1.6h5.9"/><circle cx="1.6" cy="1.6" r="0.6" fill="${T.or[1]}"/></g>`; return c(4.2, 4.2, 1, 1) + c(l - 4.2, 4.2, -1, 1) + c(4.2, h - 4.2, 1, -1) + c(l - 4.2, h - 4.2, -1, -1); }
    case "etoiles": { const e = (x: number, y: number, s: number) => `<path d="M${r3(x)} ${r3(y - s)}L${r3(x + s * 0.25)} ${r3(y - s * 0.25)}L${r3(x + s)} ${r3(y)}L${r3(x + s * 0.25)} ${r3(y + s * 0.25)}L${r3(x)} ${r3(y + s)}L${r3(x - s * 0.25)} ${r3(y + s * 0.25)}L${r3(x - s)} ${r3(y)}L${r3(x - s * 0.25)} ${r3(y - s * 0.25)}Z" fill="${OR(T)}"/>`; return e(l - 7, 7, 1.4) + e(l - 10.5, 9.5, 0.7) + e(7, h - 7, 1.1) + e(10, h - 9, 0.55); }
    case "livre": return `<g fill="none" stroke="${T.or[1]}" stroke-width="0.3"><path d="M${r3(l - 16)} 9.4q3-1.6 6 0q3-1.6 6 0"/><path d="M${r3(l - 10)} 9.4v-2.6"/></g>`;
    case "jeu": { let s = ""; const pts = [[5, 5, "#ff8a5b"], [l - 6, 6, "#f2b33d"], [6, h - 6, "#7cc4a0"], [l - 5, h - 5, "#ff8a5b"]] as const; for (const [x, y, c] of pts) s += `<circle cx="${x}" cy="${y}" r="1.3" fill="${c}"/><circle cx="${x + 2.6}" cy="${y + 1.2}" r="0.6" fill="${c}" opacity="0.7"/>`; return s + feuille(l / 2 - 14, 4.4, 0.45, 10, "#2f5d2a") + feuille(l / 2 + 14, 4.4, 0.45, 170, "#2f5d2a"); }
  }
}

/** Logo officiel en médaillon (cercle doré) ou monogramme typographique si aucun logo n'existe. */
function medaillon(T: Theme, cx: number, cy: number, d: number): { svg: string; el: Element | null } {
  const r = d / 2, cid = id(T, `clip-${r3(cx)}-${r3(cy)}`.replace(/\./g, "_"));
  if (T.logo) return {
    svg: `<defs><clipPath id="${cid}"><circle cx="${r3(cx)}" cy="${r3(cy)}" r="${r3(r)}"/></clipPath></defs><circle cx="${r3(cx)}" cy="${r3(cy)}" r="${r3(r + 0.2)}" fill="${T.logoFond}"/><image href="${T.logo}" x="${r3(cx - r * 1.08)}" y="${r3(cy - r * 1.08)}" width="${r3(d * 1.08)}" height="${r3(d * 1.08)}" clip-path="url(#${cid})" preserveAspectRatio="xMidYMid slice"/><circle cx="${r3(cx)}" cy="${r3(cy)}" r="${r3(r)}" fill="none" stroke="${OR(T)}" stroke-width="0.6"/><circle cx="${r3(cx)}" cy="${r3(cy)}" r="${r3(r + 0.9)}" fill="none" stroke="${T.or[1]}" stroke-width="0.2"/>`,
    el: { id: `logo ${T.nom}`, x: cx - r * 1.08, y: cy - r * 1.08, l: d * 1.08, h: d * 1.08, imagePx: T.logoPx },
  };
  const m = T.monogramme || T.nom[0];
  return { svg: `<circle cx="${r3(cx)}" cy="${r3(cy)}" r="${r3(r)}" fill="${T.code === "MOTIPY" ? "#2f5d2a" : T.accent}"/><circle cx="${r3(cx)}" cy="${r3(cy)}" r="${r3(r - 0.8)}" fill="none" stroke="${OR(T)}" stroke-width="0.4"/>` + tx(T, cx, cy + d * (m.length > 2 ? 0.12 : 0.2), m, d * (m.length > 2 ? 0.32 : 0.55), { fill: OR(T), graisse: 600 }), el: null };
}

type Opt = { champs?: Champ[]; textes?: string[]; elements?: Element[]; alimentaire?: boolean; telephones?: string[] };
function S(T: Theme, ident: string, nom: string, categorie: string, forme: Support["forme"], l: number, h: number, dessin: string, o: Opt = {}): Support {
  return { id: `${T.code.toLowerCase()}_${ident}`, marque: T.code, collection: T.collection, categorie, nom, forme, largeur: l, hauteur: h, rayon: forme === "arrondi" ? 3 : 0,
    fond: T.fond[1], champs: o.champs || [], qr: null, telephones: o.telephones || [], textes: o.textes || [], elements: (o.elements || []).filter(Boolean), alimentaire: !!o.alimentaire, dessin: defs(T) + dessin };
}
const champ = (cle: string, libelle: string, valeur: string | null = null, obligatoire = false, source?: string): Champ => ({ cle, libelle, valeur, obligatoire, ...(source ? { source } : {}) });

// ── Modèles génériques (déclinés par pôle) ──
/** Carte 85 × 55 : médaillon, titre script, lignes de texte, champs à remplir. */
function carte(T: Theme, ident: string, nom: string, titre: string, lignes: string[], champs: string[] = [], o: { categorie?: string; sous?: string } = {}): Support {
  const L = 85, H = 55, m = medaillon(T, 15, 15, 17);
  let y = 30, corps = "";
  for (const l of lignes) { corps += tx(T, 50, y, l, 2.4, { fill: T.encre, relief: false, police: SANS }); y += 3.6; }
  for (const c of champs) { corps += tx(T, 29, y + 1.5, c, 2.4, { ancre: "start", fill: T.encre, relief: false, police: SANS }) + pointilles(T, 29 + Math.max(4, c.length * 1.05), 77, y + 1.7); y += 4.8; }
  return S(T, ident, nom, o.categorie || "carte", "rect", L, H,
    fondR(T, L, H) + cadre(T, L, H) + ornements(T, L, H) + m.svg + tx(T, 53, 15, titre, ajuste(titre, 8, 52, "script"), { police: SCRIPT })
    + (o.sous ? tx(T, 53, 20.6, o.sous.toUpperCase(), ajuste(o.sous, 2.1, 52, "caps", 0.5), { esp: 0.5, graisse: 600, fill: T.code === "MOTIPY" ? T.accent : T.or[1], relief: false, police: SANS }) : "") + filet(T, 53, 23.4, 14) + corps
    + tx(T, 42.5, 50.8, T.nom.toUpperCase(), ajuste(T.nom, 1.9, 60, "caps", 0.5), { esp: 0.5, graisse: 600, fill: T.or[1], relief: false, police: SANS }),
    { elements: [m.el!].filter(Boolean) as Element[], champs: champs.map(c => champ(c.replace(/\W+/g, "_").toLowerCase().replace(/^_|_$/g, "") || "ligne", c || "Texte libre")) });
}
/** Sticker rond (fermeture, merci, marque). */
function rond(T: Theme, ident: string, nom: string, d: number, haut: string, bas: string): Support {
  const c = d / 2, m = medaillon(T, c, c - d * 0.08, d * 0.5);
  return S(T, ident, nom, "sticker", "rond", d, d,
    fondC(T, c, c) + `<circle cx="${c}" cy="${c}" r="${r3(c - 1.2)}" fill="none" stroke="${OR(T)}" stroke-width="0.5"/><circle cx="${c}" cy="${c}" r="${r3(c - 2.2)}" fill="none" stroke="${T.or[1]}" stroke-width="0.15"/>` + m.svg
    + (haut ? tx(T, c, c + d * 0.29, haut, ajuste(haut, d * 0.075, 2 * Math.sqrt(Math.max(0, (c - 3) ** 2 - (d * 0.27) ** 2)), "caps", d * 0.006), { graisse: 600, esp: d * 0.006, police: SANS, fill: sombre(T) ? OR(T) : T.encre, relief: sombre(T) }) : "")
    + (bas ? tx(T, c, c + d * 0.4, bas, ajuste(bas, d * 0.06, 2 * Math.sqrt(Math.max(0, (c - 2.6) ** 2 - (d * 0.38) ** 2)), "caps", d * 0.005), { police: SANS, fill: T.or[1], relief: false, esp: d * 0.005 }) : ""),
    { elements: [m.el!].filter(Boolean) as Element[] });
}
/** Étiquette produit alimentaire : graphisme prêt, mentions obligatoires reliées à la fiche recette (jamais inventées). */
function etiquetteAlimentaire(T: Theme, ident: string, nom: string, produit: string, format: { l: number; h: number; contenance?: string | null }, recette: string | null, o: { categorie?: string; sousTitre?: string } = {}): Support {
  const { l: L, h: H } = format, m = medaillon(T, 13, H / 2, Math.min(19, H - 10));
  const x0 = 26, xt = (x0 + L - 4) / 2;
  const mentions = ["Ingrédients", "Allergènes", "À consommer jusqu'au", "Conservation", "Lot"];
  let y = H / 2 + 2.4, corps = "";
  for (const mn of mentions) { corps += tx(T, x0, y, mn + " :", 1.75, { ancre: "start", fill: T.encre, relief: false, police: SANS, graisse: 600 }) + pointilles(T, x0 + mn.length * 0.85 + 3, L - 5, y + 0.2); y += 2.7; }
  return S(T, ident, nom, o.categorie || "etiquette_alimentaire", "rect", L, H,
    fondR(T, L, H) + cadre(T, L, H) + ornements(T, L, H) + m.svg
    + tx(T, xt, 10.5, produit, ajuste(produit, 5.4, L - x0 - 8, "script"), { police: SCRIPT }) + (o.sousTitre ? tx(T, xt, 14.4, o.sousTitre.toUpperCase(), ajuste(o.sousTitre, 1.9, L - x0 - 8, "caps", 0.45), { esp: 0.45, graisse: 600, fill: T.accent, relief: false, police: SANS }) : "")
    + filet(T, xt, 16.8, 12) + (format.contenance ? tx(T, L - 5, H - 4, format.contenance, 2.6, { ancre: "end", graisse: 600, fill: T.encre, relief: false, police: SANS }) : "") + corps
    + tx(T, x0, H - 4, "Fait maison · " + T.nom, 1.7, { ancre: "start", fill: T.doux, relief: false, police: SANS }),
    { alimentaire: true, elements: [m.el!].filter(Boolean) as Element[], champs: [
      champ("denomination", "Dénomination", produit, true, recette ? `Fiche recette « ${recette} »` : undefined),
      champ("ingredients", "Liste des ingrédients (fiche recette validée)", null, true, recette ? `Fiche recette « ${recette} » : formulation d'essai non validée` : "Aucune fiche recette"),
      champ("allergenes", "Allergènes (fiche allergènes validée)", null, true),
      champ("quantite_nette", "Quantité nette", format.contenance || null, true),
      champ("date_limite", "Date limite (DLC/DDM)", null, true), champ("conservation", "Conditions de conservation", null, true),
      champ("lot", "Numéro de lot", null, true), champ("coordonnees", "Nom et adresse de l'exploitant", null, true),
    ] });
}
/** Marque-page (50 × 160 par défaut). */
function marquePage(T: Theme, ident: string, nom: string, titre: string, citation: string, l = 50, h = 160): Support {
  const m = medaillon(T, l / 2, 24, 22);
  return S(T, ident, nom, "marque_page", "rect", l, h,
    fondR(T, l, h) + cadre(T, l, h) + ornements(T, l, h) + m.svg + tx(T, l / 2, 48, titre, ajuste(titre, 6.4, l - 10, "script"), { police: SCRIPT }) + filet(T, l / 2, 53, 10)
    + tx(T, l / 2, 61, citation, ajuste(citation, 2.4, l - 10, "serif"), { fill: T.encre, relief: false, police: SANS })
    + [0, 1, 2, 3, 4].map(i => `<path d="M${r3(l / 2)} ${r3(74 + i * 11)}l2.2 2.2-2.2 2.2-2.2-2.2z" fill="none" stroke="${T.or[1]}" stroke-width="0.3"/><line x1="${r3(l / 2 - 14)}" y1="${r3(76.2 + i * 11)}" x2="${r3(l / 2 - 3.4)}" y2="${r3(76.2 + i * 11)}" stroke="${T.or[1]}" stroke-width="0.2"/><line x1="${r3(l / 2 + 3.4)}" y1="${r3(76.2 + i * 11)}" x2="${r3(l / 2 + 14)}" y2="${r3(76.2 + i * 11)}" stroke="${T.or[1]}" stroke-width="0.2"/>`).join("")
    + tx(T, 7, h - 24, "Ma page :", 2.4, { ancre: "start", fill: T.encre, relief: false, police: SANS }) + pointilles(T, 19, l - 7, h - 23.8)
    + `<circle cx="${l / 2}" cy="${h - 12}" r="1.8" fill="none" stroke="${T.or[1]}" stroke-width="0.3"/>` + tx(T, l / 2, h - 5.5, T.nom.toUpperCase(), ajuste(T.nom, 1.8, l - 10, "caps", 0.4), { esp: 0.4, graisse: 600, fill: T.or[1], relief: false, police: SANS }),
    { elements: [m.el!].filter(Boolean) as Element[] });
}
/** Bandeau (coffret, emballage livre, barquette). */
function bandeau(T: Theme, ident: string, nom: string, l: number, h: number, titre: string, sous: string, champs: Champ[] = [], o: { alimentaire?: boolean; categorie?: string } = {}): Support {
  const m = medaillon(T, h * 0.62, h / 2, h * 0.72);
  return S(T, ident, nom, o.categorie || "bandeau", "rect", l, h,
    fondR(T, l, h) + cadre(T, l, h, 1.8) + ornements(T, l, h) + m.svg + tx(T, (h * 1.15 + l) / 2, h * 0.5, titre, ajuste(titre, Math.min(h * 0.3, 7.5), l - h * 1.15 - 6, "script"), { police: SCRIPT })
    + tx(T, (h * 1.15 + l) / 2, h * 0.5 + Math.min(h * 0.22, 4.4), sous.toUpperCase(), ajuste(sous, Math.min(h * 0.08, 2.1), l - h * 1.15 - 6, "caps", 0.5), { esp: 0.5, graisse: 600, fill: T.accent, relief: false, police: SANS }),
    { elements: [m.el!].filter(Boolean) as Element[], champs, alimentaire: o.alimentaire });
}

// ── Bella'Food ──
/** Déclinaisons par parfum et contenance : uniquement les produits et recettes RÉELS du catalogue (relevé du 14/12/2026). */
export const JUS_FOOD: { produit: string; recette: string | null; formats: { code: string; l: number; h: number; contenance: string | null }[]; catalogue: boolean }[] = [
  { produit: "Jus de canne à sucre", recette: "Jus de canne fraîche", catalogue: true, formats: [{ code: "33cl", l: 100, h: 50, contenance: "33 cl" }, { code: "1l", l: 120, h: 60, contenance: "1 L" }, { code: "timbale", l: 70, h: 40, contenance: null }] },
  { produit: "Jus de groseille", recette: "Boisson de groseille pays", catalogue: true, formats: [{ code: "33cl", l: 100, h: 50, contenance: null }] },
  { produit: "Jus de mangue", recette: "Boisson artisanale à la mangue", catalogue: false, formats: [{ code: "33cl", l: 100, h: 50, contenance: null }] },
  { produit: "Jus de pitaya", recette: "Boisson au pitaya", catalogue: false, formats: [{ code: "33cl", l: 100, h: 50, contenance: null }] },
];
export function collectionFood(): Support[] {
  const T = THEMES.FOOD, out: Support[] = [];
  for (const j of JUS_FOOD) for (const f of j.formats) {
    const s = etiquetteAlimentaire(T, `jus_${j.produit.replace(/^Jus de /, "").normalize("NFD").replace(/[^a-zA-Z]+/g, "_").toLowerCase()}_${f.code}`, `${j.produit} — étiquette ${f.code === "timbale" ? "timbale" : f.contenance || f.code}`, j.produit, f, j.recette, { sousTitre: "Boisson artisanale", categorie: "etiquette_bouteille" });
    if (!j.catalogue) s.champs.push(champ("catalogue", "Produit absent du catalogue Bella'Food : à créer avant toute vente", null, true));
    out.push(s);
  }
  out.push(bandeau(T, "barquette", "Étiquette de barquette (100 × 40 mm)", 100, 40, "Plat du jour", "Fait maison", [champ("denomination", "Nom du plat", null, true), champ("allergenes", "Allergènes", null, true), champ("date_limite", "Date limite", null, true), champ("conservation", "Conservation", null, true), champ("lot", "Lot", null, true), champ("ingredients", "Ingrédients", null, true), champ("quantite_nette", "Poids net", null, true), champ("coordonnees", "Exploitant", null, true)], { alimentaire: true, categorie: "etiquette_barquette" }));
  out.push(carte(T, "menu_enfant", "Étiquette menu enfant", "Menu enfant", ["Préparé avec soin pour les petits gourmands"], ["Plat :", "Dessert :", "Boisson :"], { sous: "Bella'Food", categorie: "etiquette_menu" }));
  out.push(etiquetteAlimentaire(T, "dessert", "Étiquette de dessert (70 × 45 mm)", "Dessert maison", { l: 70, h: 45, contenance: null }, null, { categorie: "etiquette_dessert" }));
  out.push(etiquetteAlimentaire(T, "pot", "Étiquette de pot (80 × 45 mm)", "Sauce maison", { l: 80, h: 45, contenance: null }, null, { categorie: "etiquette_pot", sousTitre: "Recette Bella'Food" }));
  out.push(carte(T, "composition", "Carte de composition", "Composition", [], ["", "", ""], { sous: "Votre commande" }));
  out.push(carte(T, "merci", "Carte de remerciement", "Merci !", ["Merci d'avoir choisi Bella'Food.", "Cuisiné avec passion, servi avec le sourire."]));
  out.push(rond(T, "sticker_fermeture", "Sticker de fermeture (40 mm)", 40, "FAIT MAISON", "Bella'Food"));
  out.push(carte(T, "fidelite", "Carte de fidélité", "Fidélité", [], ["Nom :", "Votre récompense :"], { sous: "1 2 3 4 5 6 7 8 9 10" }));
  out.push(bandeau(T, "conservation", "Étiquette de conservation (70 × 30 mm)", 70, 30, "À conserver", "Selon la fiche produit", [champ("conservation", "Conditions de conservation (fiche validée)", null, true), champ("date_limite", "Date limite", null, true)], { categorie: "etiquette_conservation" }));
  return out;
}

// ── Vil'Dor Pâtisse ──
export function collectionVildor(): Support[] {
  const T = THEMES.VILDOR, ali = (ident: string, nom: string, p: string, l: number, h: number) => etiquetteAlimentaire(T, ident, nom, p, { l, h, contenance: null }, null, { sousTitre: "Pâtisserie artisanale" });
  return [
    ali("macarons", "Étiquette boîte de macarons (90 × 45 mm)", "Macarons", 90, 45),
    ali("kontes", "Étiquette de kontès (80 × 45 mm)", "Kontès", 80, 45),
    ali("biscuits", "Étiquette de biscuits (80 × 45 mm)", "Biscuits", 80, 45),
    ali("gateau", "Étiquette de gâteau (100 × 50 mm)", "Gâteau", 100, 50),
    ali("petits_fours", "Étiquette de petits fours (80 × 45 mm)", "Petits fours", 80, 45),
    carte(T, "degustation", "Carte de dégustation", "Dégustation", ["Laissez reposer quelques minutes", "à température ambiante avant de déguster."], [], { sous: "Conseil du pâtissier" }),
    carte(T, "composition", "Carte de composition", "Composition", [], ["", "", ""], { sous: "Votre boîte" }),
    bandeau(T, "coffret_gourmand", "Bandeau coffret gourmand (150 × 45 mm)", 150, 45, "Coffret gourmand", "Composition personnalisable", [champ("composition", "Composition (produits conformes et fiches validées)", null, true), champ("prix", "Prix vérifié", null, false)], { categorie: "coffret" }),
    rond(T, "sticker", "Sticker Vil'Dor (40 mm)", 40, "VIL'DOR", "Pâtisse"),
    carte(T, "merci", "Carte de remerciement", "Merci", ["Merci pour votre confiance.", "Chaque douceur est préparée à la main."]),
  ];
}

// ── Bella'Odyssée ──
export function collectionOdyssee(): Support[] {
  const T = THEMES.ODYSSEE;
  return [
    carte(T, "rendez_vous", "Carte de rendez-vous", "Rendez-vous", [], ["Prestation :", "Le :", "À :"], { sous: "Votre prochain moment" }),
    carte(T, "fidelite_prestation", "Carte de fidélité par prestation", "Fidélité", [], ["Prestation :", "Votre récompense :"], { sous: "1 2 3 4 5 6 7 8 9 10" }),
    carte(T, "entretien_cils", "Carte d'entretien des extensions de cils", "Vos cils", ["Suivez les consignes remises", "par votre technicienne."], ["", ""], { sous: "Entretien" }),
    carte(T, "conseils", "Carte de conseils après prestation", "Conseils", ["Recommandations personnalisées :"], ["", "", ""], { sous: "Après votre prestation" }),
    bandeau(T, "etiquette_produit", "Étiquette de produit (70 × 35 mm)", 70, 35, "Produit", "Bella'Odyssée", [champ("produit", "Nom et référence du produit", null, true), champ("composition", "Composition (fiche fabricant)", null, true)], { categorie: "etiquette_produit" }),
    bandeau(T, "etiquette_parfum", "Étiquette de parfum (55 × 30 mm)", 55, 30, "Parfum", "Note olfactive", [champ("produit", "Nom du parfum", null, true)], { categorie: "etiquette_parfum" }),
    bandeau(T, "coffret_beaute", "Bandeau coffret beauté (150 × 45 mm)", 150, 45, "Coffret beauté", "Composition personnalisable", [champ("composition", "Composition vérifiée", null, true), champ("prix", "Prix vérifié", null, false)], { categorie: "coffret" }),
    carte(T, "bon_cadeau", "Bon cadeau", "Bon cadeau", [], ["Offert à :", "De la part de :", "Prestation :", "Valable jusqu'au :"]),
    carte(T, "parrainage", "Carte de parrainage", "Parrainage", ["Partagez votre moment beauté."], ["Code :", "Avantage : selon le programme"]),
    rond(T, "sticker_fermeture", "Sticker de fermeture (40 mm)", 40, "BELLA'ODYSSÉE", "La beauté, un voyage"),
  ];
}

// ── Bella'Studio Éditions ──
export function collectionEditions(): Support[] {
  const T = THEMES.EDITIONS;
  return [
    marquePage(T, "marque_page", "Marque-page (50 × 160 mm)", "Bonne lecture", "Chaque page est un voyage."),
    carte(T, "ex_libris", "Ex-libris", "Ex-libris", ["Ce livre appartient à"], [""], { sous: "Bibliothèque" }),
    carte(T, "carte_auteur", "Carte d'auteur", "L'autrice", [], ["Titre :", "Dédicace :"], { sous: "Bella'Studio Éditions" }),
    carte(T, "carte_lecture", "Carte de lecture", "Ma lecture", [], ["Titre :", "Commencé le :", "Mon avis :"]),
    bandeau(T, "etiquette_livre", "Étiquette de livre (60 × 25 mm)", 60, 25, "Titre", "Collection", [champ("titre", "Titre de l'ouvrage", null, true)], { categorie: "etiquette_livre" }),
    bandeau(T, "etiquette_collection", "Étiquette de collection (70 × 30 mm)", 70, 30, "Collection", "Bella'Studio Éditions", [champ("collection", "Nom de la collection", null, true)], { categorie: "etiquette_collection" }),
    rond(T, "sticker", "Sticker Éditions (40 mm)", 40, "ÉDITIONS", "Bella'Studio"),
    carte(T, "merci", "Carte de remerciement", "Merci", ["Merci de faire vivre nos histoires."]),
    bandeau(T, "emballage_livre", "Bandeau d'emballage de livre (210 × 40 mm)", 210, 40, "Une histoire pour vous", "Bella'Studio Éditions", [], { categorie: "emballage" }),
    carte(T, "carte_qr", "Carte avec accès aux contenus (QR à activer)", "Contenus", ["QR code activé uniquement quand la page", "du contenu est en ligne et vérifiée."], [], { sous: "Lire · écouter" }),
  ];
}

// ── Mo Ti-Péyi (jeunesse) ──
/** Identités Ti-Colibri et Le P'tit Lion : introuvables (recherche du 14/12/2026) → supports Mo Ti-Péyi en brouillon, sans logo inventé. */
export const IDENTITES_JEUNESSE = { TICOLIBRI: "a_confirmer", PTITLION: "a_confirmer" } as const;
export function collectionMotipy(): Support[] {
  const T = THEMES.MOTIPY;
  const certificat = (): Support => { const L = 210, H = 148, m = medaillon(T, L / 2, 30, 26);
    return S(T, "certificat", "Certificat personnalisable (A5 paysage)", "certificat", "rect", L, H, fondR(T, L, H) + cadre(T, L, H, 5) + ornements(T, L, H) + m.svg
      + tx(T, L / 2, 62, "Bravo !", 16, { police: SCRIPT, fill: "#ff8a5b" }) + tx(T, L / 2, 74, "CE CERTIFICAT EST DÉCERNÉ À", 3.4, { esp: 0.8, graisse: 600, fill: T.encre, relief: false, police: SANS })
      + pointilles(T, 55, 155, 88) + tx(T, L / 2, 100, "pour", 3.6, { fill: T.encre, relief: false, police: SANS }) + pointilles(T, 45, 165, 112)
      + tx(T, 50, 132, "Date :", 3, { fill: T.encre, relief: false, police: SANS }) + pointilles(T, 60, 95, 132.3) + tx(T, 125, 132, "Signature :", 3, { fill: T.encre, relief: false, police: SANS }) + pointilles(T, 140, 175, 132.3),
      { champs: [champ("prenom", "Prénom de l'enfant"), champ("motif", "Motif")] }); };
  return [
    bandeau(T, "etiquette_scolaire", "Étiquette scolaire (70 × 25 mm)", 70, 25, "Mon nom", "Mo Ti-Péyi", [champ("prenom", "Prénom")], { categorie: "etiquette_scolaire" }),
    marquePage(T, "marque_page", "Marque-page illustré (50 × 160 mm)", "Je lis !", "Une page, un pays, une aventure."),
    carte(T, "recompense", "Carte de récompense", "Bravo !", ["Pour tes beaux efforts"], ["Prénom :"]),
    rond(T, "autocollant", "Autocollant pédagogique (40 mm)", 40, "SUPER !", "Mo Ti-Péyi"),
    bandeau(T, "etiquette_cahier", "Étiquette de cahier (90 × 45 mm)", 90, 45, "Mon cahier", "Matière", [champ("prenom", "Prénom"), champ("matiere", "Matière")], { categorie: "etiquette_cahier" }),
    bandeau(T, "etiquette_classeur", "Étiquette de classeur (150 × 40 mm)", 150, 40, "Mon classeur", "Matière", [champ("matiere", "Matière")], { categorie: "etiquette_classeur" }),
    carte(T, "carte_lecture", "Carte de lecture", "Je lis", [], ["Titre :", "Ce que j'ai aimé :"]),
    certificat(),
  ];
}

export const COLLECTIONS_POLES: { code: CodePole; titre: string; supports: () => Support[] }[] = [
  { code: "FOOD", titre: "Bella'Food — Artisanat tropical", supports: collectionFood },
  { code: "VILDOR", titre: "Vil'Dor Pâtisse — Noir et or", supports: collectionVildor },
  { code: "ODYSSEE", titre: "Bella'Odyssée — Beauté", supports: collectionOdyssee },
  { code: "EDITIONS", titre: "Bella'Studio Éditions — Bibliothèque", supports: collectionEditions },
  { code: "MOTIPY", titre: "Mo Ti-Péyi — Jeunesse (brouillon)", supports: collectionMotipy },
];
