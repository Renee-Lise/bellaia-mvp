// ═══════════════════════════════════════════════════════════
// Administratif — factures importées depuis un PDF d'origine
// • Contrôles avant validation (champs obligatoires, blocage sanitaire,
//   date réelle d'émission) : règles pures, testées.
// • Facture définitive « au modèle d'origine » : le PDF source (logo,
//   couleurs, mise en page de l'enseigne) est complété avec le numéro
//   attribué PAR LE SERVEUR, la date réelle d'émission et les champs
//   vérifiés ; la mention « BROUILLON / NON ÉMIS » est retirée.
//   Le PDF source n'est jamais modifié (copie en mémoire) et son
//   empreinte SHA-256 doit correspondre à celle enregistrée à l'import.
// Aucune numérotation ici : le numéro vient de bellaia_numeroter_piece().
// ═══════════════════════════════════════════════════════════
import { referencesSurveillees } from "../../lib/guardian/conformiteProduits";
import { PDFDocument, StandardFonts, PDFName, PDFRawStream, decodePDFRawStream } from "pdf-lib";

export type Gabarit = {
  id: string;
  hauteurPage: number;
  champs: { numero: string; vente: string; adresse: string; ville: string; reglement: string; echeance: string };
  /** Texte du brouillon à retirer réellement du flux de la page (pas un simple cache visuel). */
  mentionBrouillon: RegExp;
  poles: string[];
};

/** Gabarit des factures « Bella » (A4, 6 champs de formulaire). Mesuré sur les PDF d'origine. */
export const GABARITS: Record<string, Gabarit> = {
  "bella-facture-v1": {
    id: "bella-facture-v1",
    hauteurPage: 842,
    champs: { numero: "Numero", vente: "Vente", adresse: "Adresse", ville: "Ville", reglement: "Reglement", echeance: "Echeance" },
    mentionBrouillon: /\(BROUILLON[^()]*\) Tj/g,
    poles: ["ODYSSEE", "BSH"],
  },
};

export type Controle = { cle: string; message: string; bloquant: boolean };

const vide = (v: any) => v === undefined || v === null || String(v).trim() === "";
export const dateFrCourte = (d?: string | null) => { if (!d) return ""; const [y, m, j] = String(d).slice(0, 10).split("-"); return y && m && j ? `${j}/${m}/${y}` : String(d); };

/**
 * Contrôles avant « Valider et numéroter » d'une facture importée (ou de toute facture).
 * `aujourdhui` : date réelle (AAAA-MM-JJ, heure de Cayenne).
 */
/** Lignes portant une référence sous surveillance sanitaire (Guardian), même offertes. */
export function lignesSurveillees(p: any): string[] {
  return (p?.lignes || []).filter((l: any) => referencesSurveillees(`${l?.designation || ""} ${l?.detail || ""}`).length > 0).map((l: any) => String(l.designation));
}

/** Opération passée documentée : produits déjà remis, références et lots vérifiés (aucune nouvelle vente). */
export function operationPasseeValide(p: any, aujourdhui: string): boolean {
  const o = p?.champs?.operation_passee;
  return !!(o && o.attestation === true && /^\d{4}-\d{2}-\d{2}$/.test(String(o.date_remise || "")) && String(o.date_remise) <= aujourdhui && !vide(o.references_lots));
}

/**
 * Contrôles avant « Valider et numéroter » (appliqués à l'écran ET par la route serveur de validation).
 * `aujourdhui` : date réelle (AAAA-MM-JJ, heure de Cayenne). `derniereDateSerie` : date de la dernière facture
 * numérotée de la même série (continuité chronologique), si connue.
 */
export function controlesAvantValidation(p: any, aujourdhui: string, derniereDateSerie?: string | null): Controle[] {
  const out: Controle[] = [];
  const imp = p?.champs?.import;
  if (!["facture", "facture_acompte"].includes(p?.type)) return out;
  const surveillees = lignesSurveillees(p);
  const passee = operationPasseeValide(p, aujourdhui);
  if ((surveillees.length || p?.champs?.blocage_sanitaire) && !passee) out.push({ cle: "sanitaire", bloquant: true, message: `Référence sous surveillance sanitaire${surveillees.length ? " (" + surveillees.join(", ") + ")" : ""} : aucune nouvelle vente ni distribution, même offerte. Si les produits ont déjà été remis, documentez l'opération passée (date de remise, référence et lot exacts vérifiés).` });
  if ((surveillees.length || p?.champs?.blocage_sanitaire) && passee) out.push({ cle: "sanitaire_mesures", bloquant: false, message: "Opération passée documentée : la facture retrace une remise déjà effectuée, sans nouvelle vente. Mesures à examiner : information de la cliente, retrait des produits, signalement aux autorités si nécessaire." });
  if (vide(p?.destinataire?.nom)) out.push({ cle: "client", bloquant: true, message: "Nom de la cliente ou du client manquant." });
  if (vide(p?.destinataire?.adresse) || vide(p?.destinataire?.ville)) out.push({ cle: "adresse", bloquant: true, message: "Adresse de facturation et commune de la cliente à renseigner (mention obligatoire)." });
  if (vide(p?.champs?.date_prestation)) out.push({ cle: "vente", bloquant: true, message: "Date de la vente / livraison à renseigner." });
  if (vide(p?.date_echeance)) out.push({ cle: "echeance", bloquant: false, message: "Échéance non renseignée (à défaut : paiement à réception)." });
  if (!vide(p?.champs?.numero_origine_prevu)) out.push({ cle: "numero_origine", bloquant: true, message: `Numéro d'origine prévu ${p.champs.numero_origine_prevu} : confirmez d'abord si cette facture a déjà été émise (importez alors l'original, son numéro sera conservé) ou non (la série à utiliser doit être décidée).` });
  const date = String(p?.date_document || "").slice(0, 10);
  if (imp && date !== aujourdhui) out.push({ cle: "date", bloquant: true, message: `Date d'émission : la facture sera émise le ${dateFrCourte(aujourdhui)}. Mettez la date du document à aujourd'hui (la date du brouillon d'origine, ${dateFrCourte(imp.date_emission_source)}, reste dans l'historique).` });
  if (date > aujourdhui) out.push({ cle: "date_future", bloquant: true, message: "La date d'émission ne peut pas être dans le futur." });
  if (derniereDateSerie && date && date < String(derniereDateSerie).slice(0, 10)) out.push({ cle: "chronologie", bloquant: true, message: `Continuité chronologique : une facture de la même série est déjà datée du ${dateFrCourte(derniereDateSerie)}. La date d'émission doit être égale ou postérieure.` });
  if (!((p?.lignes || []).length)) out.push({ cle: "lignes", bloquant: true, message: "Aucune ligne." });
  return out;
}
export const peutValider = (p: any, aujourdhui: string, derniereDateSerie?: string | null) => !controlesAvantValidation(p, aujourdhui, derniereDateSerie).some(c => c.bloquant);

/** Le PDF d'origine imprime ses lignes et son total : il n'est utilisable que si le contenu n'a pas changé. */
export function contenuIdentiqueALaSource(p: any): boolean {
  const imp = p?.champs?.import;
  if (!imp || imp.total_source === undefined || !Array.isArray(imp.lignes_source)) return false;
  const cle = (l: any) => [String(l.designation).trim(), Number(l.qte), Number(l.pu), Number(l.remise_pct) || 0].join("|");
  const a = (p.lignes || []).map(cle), b = imp.lignes_source.map(cle);
  return Math.abs(Number(p.total_ttc) - Number(imp.total_source)) < 0.005 && a.length === b.length && a.every((x: string, i: number) => x === b[i]);
}

export async function sha256Hex(octets: ArrayBuffer | Uint8Array): Promise<string> {
  const buf = octets instanceof Uint8Array ? octets : new Uint8Array(octets);
  const h = await (globalThis.crypto as Crypto).subtle.digest("SHA-256", buf as unknown as BufferSource);
  return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, "0")).join("");
}

const latin1 = (b: Uint8Array) => { let s = ""; for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]); return s; };
const octets = (s: string) => { const b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i) & 255; return b; };

/**
 * Modifie le flux de contenu de la page : la mention « BROUILLON / NON ÉMIS » est supprimée et
 * la date imprimée du brouillon est remplacée par la date réelle d'émission (même police, même place).
 * Refuse si l'un des deux textes n'est pas trouvé exactement une fois (jamais de cache visuel trompeur).
 */
export function remplacerTexteSource(flux: string, g: Gabarit, dateSource: string, dateEmission: string): string {
  const brouillons = flux.match(g.mentionBrouillon) || [];
  if (brouillons.length !== 1) throw new Error("Mention « BROUILLON » introuvable dans le modèle d'origine : rendu refusé.");
  const motifDate = new RegExp(`\\(${dateSource.replace(/\//g, "\\/")}\\) Tj`, "g");
  const dates = flux.match(motifDate) || [];
  if (dates.length !== 1) throw new Error("Date du brouillon introuvable (ou ambiguë) dans le modèle d'origine : rendu refusé.");
  if (!/^\d{2}\/\d{2}\/\d{4}$/.test(dateEmission)) throw new Error("Date d'émission invalide.");
  return flux.replace(g.mentionBrouillon, "() Tj").replace(motifDate, `(${dateEmission}) Tj`);
}

/**
 * Produit la facture définitive à partir du PDF d'origine.
 * Refuse : facture non numérotée par le serveur, empreinte différente, blocage sanitaire, gabarit inconnu.
 */
export async function factureAuModeleOrigine(source: ArrayBuffer | Uint8Array, p: any): Promise<Uint8Array> {
  const imp = p?.champs?.import;
  if (!imp?.sha256) throw new Error("Ce document n'a pas de PDF d'origine enregistré.");
  const g = GABARITS[imp.gabarit];
  if (!g) throw new Error("Modèle d'origine non pris en charge : utilisez le PDF Bellaïa standard.");
  if (!p?.numero) throw new Error("Facture non validée : le numéro est attribué par Bellaïa à la validation.");
  if ((p?.champs?.blocage_sanitaire || lignesSurveillees(p).length) && !p?.champs?.operation_passee?.attestation) throw new Error("Blocage sanitaire en cours : émission impossible.");
  const empreinte = await sha256Hex(source);
  if (empreinte !== imp.sha256) throw new Error("Ce fichier n'est pas le PDF d'origine de ce brouillon (empreinte différente).");
  if (!g.poles.includes(p.bu)) throw new Error(`Modèle d'origine non prévu pour le pôle ${p.bu}.`);
  if (!contenuIdentiqueALaSource(p)) throw new Error("Les lignes ou le total ont changé depuis l'import : le modèle d'origine ne correspond plus. Utilisez le PDF Bellaïa standard.");

  const doc = await PDFDocument.load(source instanceof Uint8Array ? source : new Uint8Array(source));
  const page = doc.getPage(0);
  // 1. Flux de contenu : retrait réel de la mention et de la date du brouillon
  const contenu = doc.context.lookup(page.node.get(PDFName.of("Contents")));
  if (!(contenu instanceof PDFRawStream)) throw new Error("Structure du modèle d'origine inattendue : rendu refusé.");
  const flux = latin1(decodePDFRawStream(contenu).decode());
  const nouveau = remplacerTexteSource(flux, g, dateFrCourte(imp.date_emission_source), dateFrCourte(p.date_document));
  page.node.set(PDFName.of("Contents"), doc.context.register(doc.context.flateStream(octets(nouveau))));
  // 2. Champs du formulaire, puis aplatissement
  const form = doc.getForm();
  const remplir = (nom: string, val: string) => { try { form.getTextField(nom).setText(val || ""); } catch { /* champ absent : ignoré */ } };
  const d = p.destinataire || {};
  remplir(g.champs.numero, p.numero);
  remplir(g.champs.vente, String(p.champs?.date_prestation || ""));
  remplir(g.champs.adresse, String(d.adresse || ""));
  remplir(g.champs.ville, [d.code_postal, d.ville].filter(Boolean).join(" "));
  remplir(g.champs.reglement, String(p.champs?.mode_paiement || ""));
  remplir(g.champs.echeance, p.date_echeance ? dateFrCourte(p.date_echeance) : "À réception");
  const helv = await doc.embedFont(StandardFonts.Helvetica);
  form.updateFieldAppearances(helv);
  form.flatten();

  doc.setTitle(`Facture ${p.numero}`);
  doc.setModificationDate(new Date());
  return doc.save();
}
