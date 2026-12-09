// ═══════════════════════════════════════════════════════════
// Partage des documents générés (P0 du 09/12/2026, recette physique de la fondatrice)
// Cause : le bouton « WhatsApp » ouvrait un lien wa.me qui ne transporte QUE du texte
// (« PDF en pièce jointe ») ; le bouton « Mail » (mailto:) ne peut joindre aucun fichier ; le document
// passait au statut « envoyé » dès l'ouverture du menu de partage.
// Règles : un fichier n'est transmis que par navigator.share({ files: [File PDF] }) ; le texte
// d'accompagnement est copié séparément (WhatsApp sur iPhone ignore souvent le texte accompagnant un
// fichier, ou l'inverse) ; aucun message ne dit « envoyé » : seul l'utilisateur confirme l'envoi.
// Testé : tests/unit/t_partage_document.js
// ═══════════════════════════════════════════════════════════

export type ResultatPartage = "partage_termine" | "annule" | "fichiers_non_pris_en_charge" | "pdf_invalide" | "erreur";

const LIBELLES: Record<string, string> = {
  devis: "devis", facture: "facture", facture_acompte: "facture d'acompte", avoir: "avoir", recu: "reçu",
  bon_commande: "bon de commande", bon_livraison: "bon de livraison", bon_achat: "bon d'achat", contrat: "contrat",
  courrier: "courrier", attestation: "attestation", administratif: "document", editorial: "document éditorial",
};

/** Libellé lisible d'un type de document (« facture d'acompte »…), sinon le libellé fourni en minuscules. */
export function libelleType(type?: string, libelle?: string): string {
  return (type && LIBELLES[type]) || (libelle || "document").toLowerCase();
}

/** Nom de fichier sûr pour toutes les applications : lettres sans accent, chiffres, tirets ; « .pdf » final. */
export function nomFichierPdf(base: string): string {
  const s = String(base || "document").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\.pdf$/i, "")
    .replace(/[^A-Za-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80) || "document";
  return s + ".pdf";
}

/** Le contenu commence-t-il par la signature d'un PDF (« %PDF-») ? */
export function estPdf(octets: Uint8Array | null | undefined): boolean {
  return !!octets && octets.length >= 5 && octets[0] === 0x25 && octets[1] === 0x50 && octets[2] === 0x44 && octets[3] === 0x46 && octets[4] === 0x2d;
}

const euros = (n: number) => (Math.round(n * 100) / 100).toFixed(2).replace(".", ",").replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " €";

export type InfosMessage = { type?: string; libelle?: string; numero?: string; destinataire?: string; montant?: number | null; entreprise?: string; validite?: string; objet?: string };

/**
 * Message d'accompagnement adapté au type de document et à l'entreprise émettrice.
 * Il n'affirme JAMAIS qu'un fichier est joint : il est collé par l'utilisatrice après le partage du PDF.
 */
export function messageAccompagnement(i: InfosMessage): string {
  const lib = libelleType(i.type, i.libelle);
  const num = i.numero ? ` n° ${i.numero}` : "";
  const mt = typeof i.montant === "number" && i.montant > 0 ? ` d'un montant de ${euros(i.montant)}` : "";
  const bonjour = `Bonjour${i.destinataire ? " " + i.destinataire.trim() : ""},`;
  let corps: string;
  switch (i.type) {
    case "devis": corps = `voici votre devis${num}${mt}${i.validite ? `, valable jusqu'au ${i.validite}` : ""}. Je reste disponible pour toute question ou adaptation.`; break;
    case "facture": corps = `voici votre facture${num}${mt}. Merci pour votre confiance.`; break;
    case "facture_acompte": corps = `voici votre facture d'acompte${num}${mt}. Merci pour votre confiance.`; break;
    case "avoir": corps = `voici l'avoir${num}${mt} établi à votre attention.`; break;
    case "recu": corps = `voici le reçu de votre paiement${num}${mt}. Merci.`; break;
    case "bon_commande": corps = `voici le bon de commande${num}${mt}.`; break;
    case "bon_livraison": corps = `voici le bon de livraison${num}.`; break;
    case "contrat": corps = `voici le contrat${num}${i.objet ? ` (${i.objet})` : ""}, à relire avant signature. Je reste disponible pour toute question.`; break;
    case "courrier": corps = `veuillez trouver notre courrier${i.objet ? ` concernant ${i.objet}` : ""}${num}.`; break;
    default: corps = `voici votre ${lib}${num}${mt}.`;
  }
  return `${bonjour} ${corps}${i.entreprise ? `\n${i.entreprise}` : ""}`.trim();
}

/** Objet d'e-mail : « Devis D-2026-004 — Bella'Food ». */
export function objetEmail(i: InfosMessage): string {
  const lib = libelleType(i.type, i.libelle);
  return `${lib.charAt(0).toUpperCase() + lib.slice(1)}${i.numero ? " " + i.numero : ""}${i.entreprise ? " — " + i.entreprise : ""}`;
}

/** Lien mailto : ne prétend jamais joindre le fichier (impossible par mailto). */
export function lienEmail(destinataire: string | undefined, i: InfosMessage): string {
  const corps = `${messageAccompagnement(i)}\n\n(Document PDF à joindre : téléchargé depuis Bellaïa.)`;
  return `mailto:${encodeURIComponent(destinataire || "").replace(/%40/g, "@")}?subject=${encodeURIComponent(objetEmail(i))}&body=${encodeURIComponent(corps)}`;
}

/** Message honnête affiché après une tentative de partage. Ne dit jamais « envoyé ». */
export function libelleResultat(r: ResultatPartage, detail?: string): string {
  switch (r) {
    case "partage_termine": return "Menu de partage terminé. Vérifiez dans WhatsApp ou Mail que le PDF apparaît bien avant d'envoyer, puis collez le message copié si besoin. Le document n'est pas marqué « envoyé » automatiquement.";
    case "annule": return "Partage annulé : rien n'a été transmis.";
    case "fichiers_non_pris_en_charge": return "Ce navigateur ne permet pas de partager un fichier : le PDF a été téléchargé. Joignez-le depuis WhatsApp (trombone) ou Mail.";
    case "pdf_invalide": return "Le fichier préparé n'est pas un PDF valide : rien n'a été partagé. Réessayez ou téléchargez le document.";
    default: return `Le partage a échoué${detail ? " (" + detail + ")" : ""} : rien n'a été transmis. Vous pouvez télécharger le PDF.`;
  }
}

/** Fichier PDF à partager : type MIME forcé à application/pdf, nom sûr. */
export function fichierPdf(blob: Blob, nom: string): File {
  const b = blob.type === "application/pdf" ? blob : new Blob([blob], { type: "application/pdf" });
  return new File([b], nomFichierPdf(nom), { type: "application/pdf", lastModified: Date.now() });
}

type NavPartage = { canShare?: (d: any) => boolean; share?: (d: any) => Promise<void>; clipboard?: { writeText?: (t: string) => Promise<void> } } | null | undefined;

/** Le navigateur sait-il partager CE fichier (feuille de partage native avec fichiers) ? */
export function peutPartagerFichier(nav: NavPartage, f: File): boolean {
  try { return !!(nav && typeof nav.share === "function" && typeof nav.canShare === "function" && nav.canShare({ files: [f] })); } catch { return false; }
}

/**
 * Partage le fichier PDF seul (sans texte) par la feuille de partage native.
 * Vérifie d'abord la signature PDF des octets.
 */
export async function partagerPdf(nav: NavPartage, f: File, titre: string): Promise<ResultatPartage> {
  try {
    const tete = new Uint8Array(await f.slice(0, 5).arrayBuffer());
    if (!estPdf(tete)) return "pdf_invalide";
  } catch { return "pdf_invalide"; }
  if (!peutPartagerFichier(nav, f)) return "fichiers_non_pris_en_charge";
  try { await nav!.share!({ files: [f], title: titre }); return "partage_termine"; }
  catch (e: any) { return e?.name === "AbortError" ? "annule" : "erreur"; }
}

/** Copie le message d'accompagnement ; repli sans API presse-papiers. */
export async function copierTexte(nav: NavPartage, texte: string): Promise<boolean> {
  try { if (nav?.clipboard?.writeText) { await nav.clipboard.writeText(texte); return true; } } catch { /* repli */ }
  try {
    if (typeof document === "undefined") return false;
    const t = document.createElement("textarea"); t.value = texte; t.setAttribute("readonly", ""); t.style.position = "fixed"; t.style.opacity = "0";
    document.body.appendChild(t); t.select(); const ok = document.execCommand("copy"); t.remove(); return ok;
  } catch { return false; }
}
