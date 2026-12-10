// ═══════════════════════════════════════════════════════════
// Bellaïa POS — moteur de caisse (règles pures, sans IA, sans réseau). Montants en CENTIMES (entiers).
// Principes (art. 286 I 3° bis CGI : inaltérabilité, sécurisation, conservation, archivage) appliqués par conception,
// SANS prétention de certification : une opération validée n'est jamais modifiée ni supprimée ; toute correction est
// une contre-opération liée ; chaque opération est chaînée à la précédente par une empreinte SHA-256 ; une clôture fige
// le total cumulé. Une remise d'espèces en banque est un mouvement de trésorerie, JAMAIS du chiffre d'affaires.
// ═══════════════════════════════════════════════════════════

export type MoyenPaiement = "especes" | "carte" | "virement" | "cheque" | "lien" | "wallet" | "fractionne" | "bon_cadeau" | "avoir";
export const LIBELLES_MOYENS: Record<MoyenPaiement, string> = {
  especes: "Espèces", carte: "Carte bancaire", virement: "Virement", cheque: "Chèque", lien: "Lien de paiement",
  wallet: "Apple Pay / Google Pay", fractionne: "Paiement fractionné ou différé", bon_cadeau: "Bon cadeau", avoir: "Avoir",
};
/** Moyens qui ne demandent aucun prestataire externe (utilisables dès la mise en service). Les autres exigent une
 *  configuration ou une autorisation externe (SumUp, Stripe, Alma, Klarna, Scalapay…) : jamais annoncés comme actifs. */
export const MOYENS_SANS_PRESTATAIRE: MoyenPaiement[] = ["especes", "virement", "cheque", "bon_cadeau", "avoir"];

/** Plafond légal d'un paiement en espèces d'un particulier domicilié en France ou d'une dette professionnelle :
 *  1 000 € (art. D112-3 CMF, à reconfirmer sur Légifrance). Modifiable par la fondatrice seule. */
export const PLAFOND_ESPECES_CENTIMES = 100_000;

export type Ligne = { libelle: string; quantite: number; prixUnitaire: number; remise?: number; categorie?: "marchandise" | "prestation"; produitId?: string | null };
export type Paiement = { moyen: MoyenPaiement; montant: number; recu?: number };

const entier = (x: number, nom: string) => { if (!Number.isInteger(x)) throw new Error(`${nom} : montant en centimes entiers attendu`); return x; };

export function totalLigne(l: Ligne): number {
  entier(l.prixUnitaire, "prix"); if (!(l.quantite > 0)) throw new Error("quantité strictement positive attendue");
  const brut = Math.round(l.prixUnitaire * l.quantite);
  const remise = Math.min(Math.max(entier(l.remise || 0, "remise"), 0), brut);
  return brut - remise;
}

/** Total d'une vente, avec remise globale plafonnée au total (jamais négatif). */
export function totalVente(lignes: Ligne[], remiseGlobale = 0): { brut: number; remises: number; total: number } {
  if (!lignes.length) throw new Error("vente vide");
  const brut = lignes.reduce((s, l) => s + Math.round(l.prixUnitaire * l.quantite), 0);
  const net = lignes.reduce((s, l) => s + totalLigne(l), 0);
  const rg = Math.min(Math.max(entier(remiseGlobale, "remise globale"), 0), net);
  return { brut, remises: brut - net + rg, total: net - rg };
}

/** Règlement (simple, partiel ou mixte). Seules les espèces rendent la monnaie ; un trop-perçu par carte est refusé. */
export function regler(total: number, paiements: Paiement[], plafondEspeces = PLAFOND_ESPECES_CENTIMES) {
  const erreurs: string[] = [];
  let encaisse = 0, rendu = 0;
  for (const p of paiements) {
    entier(p.montant, "paiement");
    if (p.montant <= 0) erreurs.push(`${LIBELLES_MOYENS[p.moyen]} : montant nul ou négatif`);
    if (p.moyen === "especes" && p.recu != null) {
      entier(p.recu, "espèces reçues");
      if (p.recu < p.montant) erreurs.push("Espèces reçues inférieures au montant affecté");
      else rendu += p.recu - p.montant;
    }
    encaisse += p.montant;
  }
  const especes = paiements.filter(p => p.moyen === "especes").reduce((s, p) => s + p.montant, 0);
  if (especes > plafondEspeces) erreurs.push(`Paiement en espèces supérieur au plafond légal (${(plafondEspeces / 100).toFixed(2)} €)`);
  if (encaisse > total) erreurs.push("Montant encaissé supérieur au total : réduire un règlement (seules les espèces rendent la monnaie)");
  const reste = Math.max(total - encaisse, 0);
  return { encaisse, reste, rendu, statut: erreurs.length ? "refuse" as const : reste === 0 ? "soldee" as const : encaisse > 0 ? "partielle" as const : "en_attente" as const, erreurs };
}

/** Comptage des billets et pièces (valeurs en centimes) → total. */
export const COUPURES = [50000, 20000, 10000, 5000, 2000, 1000, 500, 200, 100, 50, 20, 10, 5, 2, 1];
export function compter(nombres: Partial<Record<number, number>>): number {
  return Object.entries(nombres).reduce((s, [v, n]) => {
    const val = Number(v), q = Number(n || 0);
    if (!COUPURES.includes(val)) throw new Error(`coupure inconnue : ${val}`);
    if (!Number.isInteger(q) || q < 0) throw new Error("nombre de billets ou pièces invalide");
    return s + val * q;
  }, 0);
}

// ── Opérations de caisse (journal append-only) ──
export type TypeOperation = "ouverture" | "vente" | "contre_vente" | "entree_especes" | "sortie_especes" | "depense" | "retrait" | "remise_banque" | "remboursement" | "cloture";
export type Operation = {
  numero: number; type: TypeOperation; le: string; caisse: string; operateur: string;
  /** effet sur le tiroir d'espèces (centimes, signé) */ especes: number;
  /** chiffre d'affaires TTC de l'opération (centimes, signé) ; 0 pour les mouvements de trésorerie */ ca: number;
  categorie?: "marchandise" | "prestation" | null; reference?: string | null; annule?: number | null; motif?: string | null;
  empreintePrecedente: string; empreinte: string;
};
/** Effet de chaque type sur le CA : seules les ventes et leurs contre-opérations en portent. */
export const AVEC_CA: TypeOperation[] = ["vente", "contre_vente"];

export function contenuEmpreinte(o: Omit<Operation, "empreinte">): string {
  return [o.numero, o.type, o.le, o.caisse, o.operateur, o.especes, o.ca, o.categorie || "", o.reference || "", o.annule ?? "", o.motif || "", o.empreintePrecedente].join("|");
}
async function sha256(texte: string): Promise<string> {
  const b = await globalThis.crypto.subtle.digest("SHA-256", new TextEncoder().encode(texte));
  return Array.from(new Uint8Array(b)).map(x => x.toString(16).padStart(2, "0")).join("");
}
export const GENESE = "0".repeat(64);

/** Ajoute une opération au journal (jamais de modification) ; contrôles métier avant ajout. */
export async function ajouter(journal: Operation[], op: Omit<Operation, "numero" | "empreinte" | "empreintePrecedente">): Promise<Operation[]> {
  if (!Number.isInteger(op.especes) || !Number.isInteger(op.ca)) throw new Error("montants en centimes entiers attendus");
  if (!AVEC_CA.includes(op.type) && op.ca !== 0) throw new Error(`« ${op.type} » n'est pas du chiffre d'affaires`);
  const derniere = journal[journal.length - 1];
  const ouverte = journal.some(o => o.type === "ouverture") && !(derniere && derniere.type === "cloture");
  if (op.type === "ouverture" && ouverte) throw new Error("caisse déjà ouverte");
  if (op.type !== "ouverture" && !ouverte) throw new Error("caisse fermée : ouvrir la caisse d'abord");
  if (op.type === "contre_vente") {
    const vente = journal.find(o => o.numero === op.annule && o.type === "vente");
    if (!vente) throw new Error("contre-opération : vente d'origine introuvable");
    if (!op.motif) throw new Error("contre-opération : motif obligatoire");
    if (journal.some(o => o.type === "contre_vente" && o.annule === op.annule)) throw new Error("vente déjà annulée");
    if (op.ca !== -vente.ca) throw new Error("contre-opération : montant différent de la vente d'origine");
    op = { ...op, categorie: vente.categorie ?? null };   // même catégorie que la vente annulée (CA par activité exact)
  }
  if (["depense", "retrait", "remise_banque", "sortie_especes"].includes(op.type) && op.especes >= 0) throw new Error("une sortie d'espèces doit être négative");
  if (["depense", "retrait", "remise_banque", "sortie_especes", "remboursement"].includes(op.type) && !op.motif) throw new Error("motif ou justificatif obligatoire");
  const base = { ...op, numero: (derniere?.numero || 0) + 1, empreintePrecedente: derniere?.empreinte || GENESE };
  return [...journal, { ...base, empreinte: await sha256(contenuEmpreinte(base)) }];
}

/** Vérifie que le journal n'a été ni modifié, ni tronqué au milieu, ni réordonné. */
export async function verifierJournal(journal: Operation[]): Promise<{ ok: boolean; rupture: number | null }> {
  let prec = GENESE;
  for (let i = 0; i < journal.length; i++) {
    const o = journal[i];
    if (o.numero !== i + 1 || o.empreintePrecedente !== prec) return { ok: false, rupture: o.numero };
    const { empreinte, ...sans } = o;
    if (await sha256(contenuEmpreinte(sans)) !== empreinte) return { ok: false, rupture: o.numero };
    prec = empreinte;
  }
  return { ok: true, rupture: null };
}

/** Solde théorique du tiroir depuis la dernière ouverture, et chiffre d'affaires de la période (hors trésorerie). */
export function situation(journal: Operation[]) {
  const debut = journal.map(o => o.type).lastIndexOf("ouverture");
  const periode = debut < 0 ? [] : journal.slice(debut);
  const especesTheoriques = periode.reduce((s, o) => s + o.especes, 0);
  const ca = periode.filter(o => AVEC_CA.includes(o.type)).reduce((s, o) => s + o.ca, 0);
  const caParCategorie = { marchandise: 0, prestation: 0, non_classe: 0 };
  for (const o of periode) if (AVEC_CA.includes(o.type)) caParCategorie[(o.categorie || "non_classe") as keyof typeof caParCategorie] += o.ca;
  const remisesBanque = -periode.filter(o => o.type === "remise_banque").reduce((s, o) => s + o.especes, 0);
  return { especesTheoriques, ca, caParCategorie, remisesBanque, operations: periode.length };
}

/** Clôture : compare le théorique au compté ; un écart exige une justification (jamais corrigé silencieusement). */
export function preparerCloture(journal: Operation[], compte: number, justification?: string) {
  const s = situation(journal);
  const ecart = compte - s.especesTheoriques;
  return { ...s, compte, ecart, refusee: ecart !== 0 && !justification ? "Écart de caisse : justification obligatoire" : null };
}
