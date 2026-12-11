// Bellaïa Caisse — règles pures (sans réseau), testées : tests/unit/t_caisse.js
// Montants en CENTIMES (entiers) : jamais d'arrondi flottant sur l'argent.
// Principes : prix affichés TTC (catalogue) ; TVA reprise de la fiche produit, jamais inventée (sinon « non renseignée ») ;
// une vente validée n'est jamais modifiée ni supprimée : une annulation crée une vente inverse liée (traçabilité) ;
// logiciel NON CERTIFIÉ (pas d'attestation NF525) : le ticket le dit ; avis de l'expert-comptable requis avant usage fiscal.

export type ModePaiement = "especes" | "carte" | "cheque" | "virement" | "autre";
export const LIBELLE_MODE: Record<ModePaiement, string> = { especes: "Espèces", carte: "Carte", cheque: "Chèque", virement: "Virement", autre: "Autre" };
export type Article = { id: string; nom: string; prix_centimes: number; tva?: number | null; pole: string; categorie?: string | null };
export type Ligne = { article: Article; quantite: number; remise_centimes?: number };
export type Paiement = { mode: ModePaiement; montant_centimes: number; donne_centimes?: number | null };
export type Totaux = {
  brut_centimes: number; remises_centimes: number; total_centimes: number; articles: number;
  tva: { taux: number; base_ht_centimes: number; tva_centimes: number }[]; tva_non_renseignee_centimes: number;
};

export const euros = (c: number) => `${c < 0 ? "−" : ""}${(Math.abs(c) / 100).toFixed(2).replace(".", ",")} €`;
/** « 12,5 » ou « 12.50 » → 1250 ; null si invalide. */
export function centimesDe(saisie: string): number | null {
  const s = saisie.trim().replace(/\s|€/g, "").replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  return Math.round(parseFloat(s) * 100);
}

export function montantLigne(l: Ligne): number {
  const brut = l.article.prix_centimes * l.quantite;
  return brut - Math.min(Math.max(l.remise_centimes || 0, 0), Math.max(brut, 0));
}

/** Ajoute un article (ou incrémente sa quantité). */
export function ajouter(panier: Ligne[], a: Article, q = 1): Ligne[] {
  const i = panier.findIndex(l => l.article.id === a.id);
  if (i < 0) return [...panier, { article: a, quantite: q }];
  return panier.map((l, j) => j === i ? { ...l, quantite: l.quantite + q } : l).filter(l => l.quantite > 0);
}
export function retirer(panier: Ligne[], id: string): Ligne[] { return ajouter(panier, panier.find(l => l.article.id === id)?.article as Article, -1); }

export function totaux(panier: Ligne[]): Totaux {
  const parTaux = new Map<number, number>(); let sansTva = 0, brut = 0, remises = 0, articles = 0;
  for (const l of panier) {
    const m = montantLigne(l); brut += l.article.prix_centimes * l.quantite; remises += l.article.prix_centimes * l.quantite - m; articles += l.quantite;
    const t = l.article.tva;
    if (t == null || !isFinite(t) || t < 0) sansTva += m; else parTaux.set(t, (parTaux.get(t) || 0) + m);
  }
  const tva = [...parTaux.entries()].sort((a, b) => a[0] - b[0]).map(([taux, ttc]) => {
    const ht = Math.round(ttc / (1 + taux / 100)); return { taux, base_ht_centimes: ht, tva_centimes: ttc - ht };
  });
  return { brut_centimes: brut, remises_centimes: remises, total_centimes: brut - remises, articles, tva, tva_non_renseignee_centimes: sansTva };
}

/** Coupures en euros (centimes), de la plus grande à la plus petite. */
export const COUPURES = [50000, 20000, 10000, 5000, 2000, 1000, 500, 200, 100, 50, 20, 10, 5, 2, 1];
export function repartirRendu(rendu: number): { valeur: number; nombre: number }[] {
  const r: { valeur: number; nombre: number }[] = []; let reste = rendu;
  for (const v of COUPURES) { const n = Math.floor(reste / v); if (n > 0) { r.push({ valeur: v, nombre: n }); reste -= n * v; } }
  return r;
}

/** Règlement : paiements mixtes possibles ; seules les espèces peuvent dépasser (rendu de monnaie). */
export function regler(total: number, paiements: Paiement[]): { paye_centimes: number; reste_centimes: number; rendu_centimes: number; valide: boolean; erreur?: string } {
  if (paiements.some(p => !Number.isInteger(p.montant_centimes) || p.montant_centimes < 0)) return { paye_centimes: 0, reste_centimes: total, rendu_centimes: 0, valide: false, erreur: "Montant invalide" };
  const especesDonnees = paiements.filter(p => p.mode === "especes").reduce((s, p) => s + (p.donne_centimes ?? p.montant_centimes), 0);
  const autres = paiements.filter(p => p.mode !== "especes").reduce((s, p) => s + p.montant_centimes, 0);
  if (total > 0 && autres > total) return { paye_centimes: autres, reste_centimes: 0, rendu_centimes: 0, valide: false, erreur: "Un paiement par carte, chèque ou virement ne peut pas dépasser le total" };
  const paye = autres + especesDonnees; const reste = Math.max(total - paye, 0); const rendu = total >= 0 ? Math.max(paye - total, 0) : 0;
  if (total < 0) return { paye_centimes: paye, reste_centimes: 0, rendu_centimes: 0, valide: true }; // remboursement (vente inverse)
  return { paye_centimes: paye, reste_centimes: reste, rendu_centimes: rendu, valide: reste === 0 && total > 0 };
}

export type Vente = { id: string; numero: string; cree_le: string; total_centimes: number; lignes: { article_id: string; nom: string; quantite: number; prix_centimes: number; tva: number | null; remise_centimes: number }[];
  paiements: Paiement[]; rendu_centimes: number; statut: "validee"; annule_vente_id?: string | null; pole: string };

/** Numéro chronologique : « C-AAAAMMJJ-0007 » (continu par jour et par caisse). */
export function numeroVente(date: Date, rangDuJour: number): string {
  const d = date.toISOString().slice(0, 10).replace(/-/g, "");
  return `C-${d}-${String(rangDuJour).padStart(4, "0")}`;
}

/** Vente à partir du panier réglé. */
export function creerVente(panier: Ligne[], paiements: Paiement[], pole: string, id: string, numero: string, maintenant: Date): Vente | { erreur: string } {
  if (!panier.length) return { erreur: "Panier vide" };
  const t = totaux(panier); const r = regler(t.total_centimes, paiements);
  if (!r.valide) return { erreur: r.erreur || `Reste à payer : ${euros(r.reste_centimes)}` };
  // Paiements enregistrés tels que reçus (espèces : montant donné) ; la monnaie rendue est enregistrée à part.
  return { id, numero, cree_le: maintenant.toISOString(), total_centimes: t.total_centimes, pole, statut: "validee", rendu_centimes: r.rendu_centimes, annule_vente_id: null,
    paiements: paiements.map(p => ({ mode: p.mode, montant_centimes: p.mode === "especes" ? (p.donne_centimes ?? p.montant_centimes) : p.montant_centimes })),
    lignes: panier.map(l => ({ article_id: l.article.id, nom: l.article.nom, quantite: l.quantite, prix_centimes: l.article.prix_centimes, tva: l.article.tva ?? null, remise_centimes: l.remise_centimes || 0 })) };
}

/** Montant NET encaissé par mode (espèces : reçu − rendu). */
export function netParMode(v: Vente): Map<ModePaiement, number> {
  const m = new Map<ModePaiement, number>();
  for (const p of v.paiements) m.set(p.mode, (m.get(p.mode) || 0) + p.montant_centimes);
  if (v.rendu_centimes) m.set("especes", (m.get("especes") || 0) - v.rendu_centimes);
  return m;
}

/** Annulation : vente inverse (montants négatifs), remboursée par le même mode que la vente d'origine. Jamais de suppression. */
export function annuler(v: Vente, id: string, numero: string, maintenant: Date, dejaAnnulees: Set<string>): Vente | { erreur: string } {
  if (v.total_centimes <= 0) return { erreur: "Une annulation ne s'annule pas" };
  if (dejaAnnulees.has(v.id)) return { erreur: "Vente déjà annulée" };
  return { ...v, id, numero, cree_le: maintenant.toISOString(), total_centimes: -v.total_centimes, rendu_centimes: 0, annule_vente_id: v.id,
    lignes: v.lignes.map(l => ({ ...l, quantite: -l.quantite })), paiements: [...netParMode(v).entries()].filter(([, m]) => m !== 0).map(([mode, m]) => ({ mode, montant_centimes: -m })) };
}

/** Clôture : espèces attendues = fond de caisse + espèces nettes encaissées ; écart = compté − attendu. */
export function cloturer(fond_centimes: number, ventes: Vente[], compte_centimes: number) {
  const parMode = new Map<ModePaiement, number>();
  for (const v of ventes) for (const [mode, m] of netParMode(v)) parMode.set(mode, (parMode.get(mode) || 0) + m);
  const especes = parMode.get("especes") || 0; const attendu = fond_centimes + especes; const ecart = compte_centimes - attendu;
  const ca = ventes.reduce((s, v) => s + v.total_centimes, 0);
  return { ventes: ventes.filter(v => v.total_centimes > 0).length, annulations: ventes.filter(v => v.total_centimes < 0).length, chiffre_affaires_centimes: ca,
    par_mode: [...parMode.entries()].map(([mode, montant]) => ({ mode, montant_centimes: montant })), especes_attendues_centimes: attendu, compte_centimes, ecart_centimes: ecart,
    statut: ecart === 0 ? "juste" as const : ecart > 0 ? "excedent" as const : "manquant" as const };
}

export const MENTION_TICKET = "Justificatif de vente — logiciel de caisse non certifié (pas d'attestation NF525). Ne vaut pas facture.";
// Régime de TVA affiché sur le ticket : décision de l'expert-comptable ou du SIE (Guyane, art. 294 du CGI).
// Par défaut « à confirmer » : aucun montant de TVA n'est imprimé tant que le régime n'est pas confirmé par écrit.
export type RegimeTva = "a_confirmer" | "non_applicable_294" | "appliquee";
export const LIBELLE_REGIME_TVA: Record<RegimeTva, string> = {
  a_confirmer: "Régime de TVA à confirmer (Guyane — art. 294 du CGI)",
  non_applicable_294: "TVA non applicable — art. 294 du CGI",
  appliquee: "TVA appliquée selon les taux des articles",
};
export function ticketTexte(v: Vente, enseigne: string, regime: RegimeTva = "a_confirmer"): string {
  const t = totaux(v.lignes.map(l => ({ article: { id: l.article_id, nom: l.nom, prix_centimes: l.prix_centimes, tva: l.tva, pole: v.pole }, quantite: l.quantite, remise_centimes: l.remise_centimes })));
  const d = new Intl.DateTimeFormat("fr-FR", { timeZone: "America/Cayenne", dateStyle: "short", timeStyle: "short" }).format(new Date(v.cree_le));
  return [enseigne, `${v.annule_vente_id ? "ANNULATION — " : ""}Ticket ${v.numero} · ${d}`, "",
    ...v.lignes.map(l => `${l.quantite} × ${l.nom}  ${euros(l.prix_centimes * l.quantite - l.remise_centimes)}`), "",
    `${regime === "appliquee" ? "TOTAL TTC" : "TOTAL"}  ${euros(v.total_centimes)}`,
    ...(regime === "appliquee" ? [
      ...t.tva.map(x => `dont TVA ${String(x.taux).replace(".", ",")} % : ${euros(x.tva_centimes)}`),
      ...(t.tva_non_renseignee_centimes ? [`TVA non renseignée sur ${euros(t.tva_non_renseignee_centimes)}`] : []),
    ] : [LIBELLE_REGIME_TVA[regime]]),
    ...v.paiements.map(p => `${LIBELLE_MODE[p.mode]} : ${euros(p.montant_centimes)}`), ...(v.rendu_centimes ? [`Rendu : ${euros(v.rendu_centimes)}`] : []), "", MENTION_TICKET].join("\n");
}
