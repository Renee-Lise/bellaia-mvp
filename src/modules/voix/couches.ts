// ═══════════════════════════════════════════════════════════
// Bellaïa Voice Studio — couches de texte (règles pures, tests : tests/unit/t_voix.js)
// 1. transcription originale  2. texte corrigé  3. texte reformulé  4. document structuré  5. version validée.
// Principe : l'historique est en AJOUT SEUL. La transcription originale ne peut que s'allonger (dictée, import) :
// elle n'est jamais remplacée, ni silencieusement ni volontairement. Corriger, reformuler, structurer crée une
// nouvelle version dans la couche concernée ; « annuler » ajoute une version qui reprend la précédente (traçable).
// ═══════════════════════════════════════════════════════════

export type NomCouche = "original" | "corrige" | "reformule" | "structure" | "valide";
export const COUCHES: [NomCouche, string, string][] = [
  ["original", "Transcription originale", "Ce que la voix a dicté, jamais modifié"],
  ["corrige", "Texte corrigé", "Fautes et ponctuation corrigées"],
  ["reformule", "Texte reformulé", "Phrases reformulées ou simplifiées"],
  ["structure", "Document structuré", "Titres, chapitres, consignes, exercices"],
  ["valide", "Version validée", "Validée par la fondatrice"],
];
export type Origine = "dictee" | "clavier" | "import" | "correction_auto" | "correction_manuelle" | "reformulation" | "structuration" | "validation" | "annulation";
export type Version = { couche: NomCouche; texte: string; auteur: string; date: string; origine: Origine; note?: string };
export type DocVoix = { versions: Version[] };

export const docVide = (): DocVoix => ({ versions: [] });
export function derniere(doc: DocVoix, couche: NomCouche): Version | null {
  for (let i = doc.versions.length - 1; i >= 0; i--) if (doc.versions[i].couche === couche) return doc.versions[i];
  return null;
}
export const texteDe = (doc: DocVoix, couche: NomCouche) => derniere(doc, couche)?.texte ?? "";

/** Ajoute un passage dicté ou importé à la transcription originale (ajout en fin de texte uniquement). */
export function ajouterOriginal(doc: DocVoix, passage: string, auteur: string, origine: "dictee" | "import" | "clavier" = "dictee", date = new Date().toISOString()): DocVoix {
  const p = passage.replace(/\s+/g, " ").trim(); if (!p) return doc;
  const avant = texteDe(doc, "original");
  const texte = avant ? `${avant}${/[\n]$/.test(avant) ? "" : " "}${p}` : p;
  return { versions: [...doc.versions, { couche: "original", texte, auteur, date, origine }] };
}

export type Refus = { ok: false; raison: string };
/** Nouvelle version d'une couche dérivée. Refuse : la couche originale, la validation sans droit, un texte identique. */
export function modifier(doc: DocVoix, couche: NomCouche, texte: string, auteur: string, origine: Origine, opts: { peutValider?: boolean; note?: string; date?: string } = {}): { ok: true; doc: DocVoix } | Refus {
  if (couche === "original") return { ok: false, raison: "La transcription originale n'est jamais remplacée : la correction s'enregistre dans « Texte corrigé »." };
  if (couche === "valide" && !opts.peutValider) return { ok: false, raison: "Seule la fondatrice valide une version." };
  if (texte === texteDe(doc, couche)) return { ok: false, raison: "Aucun changement." };
  return { ok: true, doc: { versions: [...doc.versions, { couche, texte, auteur, date: opts.date || new Date().toISOString(), origine, note: opts.note }] } };
}

/** Annuler la dernière modification d'une couche dérivée : ajoute une version qui reprend l'avant-dernière. */
export function annuler(doc: DocVoix, couche: NomCouche, auteur: string, date = new Date().toISOString()): { ok: true; doc: DocVoix } | Refus {
  if (couche === "original") return { ok: false, raison: "La dictée ne s'annule pas : elle reste dans la transcription originale. Corrigez dans « Texte corrigé »." };
  if (couche === "valide") return { ok: false, raison: "Une version validée ne s'annule pas ici." };
  // Pile des états : chaque modification empile, chaque annulation dépile ; annuler plusieurs fois remonte l'historique.
  const pile: string[] = [];
  for (const v of doc.versions) if (v.couche === couche) { if (v.origine === "annulation") pile.pop(); else pile.push(v.texte); }
  if (!pile.length) return { ok: false, raison: "Rien à annuler." };
  const precedent = pile.length >= 2 ? pile[pile.length - 2] : "";
  return { ok: true, doc: { versions: [...doc.versions, { couche, texte: precedent, auteur, date, origine: "annulation", note: "Annulation de la dernière modification" }] } };
}

/** Texte de travail : la couche la plus avancée qui contient du texte (sans jamais perdre l'original). */
export function coucheDeTravail(doc: DocVoix): NomCouche {
  for (const c of ["valide", "structure", "reformule", "corrige"] as NomCouche[]) if (texteDe(doc, c)) return c;
  return "original";
}
export const texteDeTravail = (doc: DocVoix) => texteDe(doc, coucheDeTravail(doc));
export const nbMots = (t: string) => (t.trim().match(/[\p{L}\p{N}'’-]+/gu) || []).length;

// ── Correction déterministe de la dictée (sans IA, 0 €) ──────────
// Ne convertit que les mots de ponctuation dictés explicitement (jamais le nom commun « point » seul).
const PONCTUATION: [RegExp, string][] = [
  [/\s*\b(point à la ligne|nouveau paragraphe|à la ligne)\b\s*/gi, ".\n"],
  [/\s*\bpoint d['’]interrogation\b/gi, " ?"],
  [/\s*\bpoint d['’]exclamation\b/gi, " !"],
  [/\s*\bpoints de suspension\b/gi, "…"],
  [/\s*\bpoint final\b/gi, "."],
  [/\s*\bpoint[- ]virgule\b/gi, " ;"],
  [/\s*\bdeux[- ]points\b/gi, " :"],
  [/\s*\bvirgule\b/gi, ","],
  [/\s*\bouvrez? les guillemets\b\s*/gi, " « "],
  [/\s*\bfermez? les guillemets\b/gi, " »"],
];
export function corrigerDictee(texte: string): string {
  let t = ` ${texte} `;
  for (const [re, r] of PONCTUATION) t = t.replace(re, r);
  t = t.replace(/[ \t]+/g, " ")
    .replace(/ +([,.…])/g, "$1")
    .replace(/\s*([;:!?»])/g, " $1").replace(/«\s*/g, "« ")    // typographie française : espace fine insécable
    .replace(/\.\n\s*\./g, ".\n").replace(/([.!?…])\.(\n|$)/g, "$1$2")
    .replace(/,(?=\S)/g, ", ").replace(/\.(?=[A-Za-zÀ-ÿ])/g, ". ")
    .replace(/ *\n */g, "\n").trim();
  // Majuscule en début de texte et après une fin de phrase
  t = t.replace(/(^|[.!?…] ?\s+|\n)([a-zà-ÿ])/g, (_m, a, b) => a + b.toUpperCase());
  return t;
}

/** Différences mot à mot (affichage « avant / après », aucune modification implicite). */
export function difference(avant: string, apres: string): { type: "egal" | "ajout" | "retrait"; texte: string }[] {
  const a = avant.split(/(\s+)/).filter(Boolean), b = apres.split(/(\s+)/).filter(Boolean);
  const n = a.length, m = b.length; if (n * m > 4_000_000) return [{ type: "retrait", texte: avant }, { type: "ajout", texte: apres }];
  const L = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const r: { type: "egal" | "ajout" | "retrait"; texte: string }[] = []; let i = 0, j = 0;
  const pousser = (type: "egal" | "ajout" | "retrait", x: string) => { const d = r[r.length - 1]; if (d && d.type === type) d.texte += x; else r.push({ type, texte: x }); };
  while (i < n && j < m) { if (a[i] === b[j]) { pousser("egal", a[i]); i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) pousser("retrait", a[i++]); else pousser("ajout", b[j++]); }
  while (i < n) pousser("retrait", a[i++]); while (j < m) pousser("ajout", b[j++]);
  return r;
}

/** Dernière phrase (commande « répète la dernière phrase »). */
export function dernierePhrase(t: string): string {
  const p = t.trim().split(/(?<=[.!?…])\s+|\n+/).map(x => x.trim()).filter(Boolean);
  return p[p.length - 1] || "";
}
