// ═══════════════════════════════════════════════════════════
// Vil'Dor Pâtisse — coûts complets, marges, traçabilité sanitaire, encaissements (règles pures, testées).
// • Coût complet = ingrédients (prix réels et sourcés) + emballage + main-d'œuvre (temps × taux saisi) + énergie (forfait saisi).
//   Toute composante inconnue rend le total inconnu (« — ») et est listée : jamais 0 inventé. Un 0 saisi reste un vrai 0.
// • Prix de vente non validés par la dirigeante = propositions.
// • Traçabilité : lots d'ingrédients (DLC/DDM), lots de production, températures (action corrective si hors seuil),
//   rappel d'un lot jusqu'aux commandes et clients concernés.
// • Encaissements : chaque opération SumUp comptée une seule fois, vérifiée côté serveur ; marge sur l'encaissé.
// Même logique que la migration 0153. Testé : tests/unit/t_vildor_gestion.js
// ═══════════════════════════════════════════════════════════
import { coutRecette, controlerExclusions, type Ingredient, type Recette, type Exclusion } from "./regles";
import { statutCommande, type Operation } from "../paiements/multiEntreprises";

// ── Coûts et marges ──
export type ParametresCouts = { taux_horaire_centimes: number | null };
export type RecetteChiffree = Recette & {
  temps_minutes?: number | null;               // temps de travail pour une fournée (= « rendement » unités)
  emballage_centimes_par_unite?: number | null;
  energie_centimes_par_fournee?: number | null;
  prix_vente_centimes?: number | null;         // prix de vente d'une unité
  prix_vente_valide?: boolean | null;          // validé par la dirigeante ; sinon proposition
};
const fini = (x: unknown): x is number => typeof x === "number" && Number.isFinite(x);

export type CoutComplet = {
  ingredients_centimes: number | null; emballage_centimes: number | null; main_oeuvre_centimes: number | null; energie_centimes: number | null;
  total_fournee_centimes: number | null; par_unite_centimes: number | null; manquants: string[]; exclusions: Exclusion[]; allergenes: string[];
};
/** Coût complet d'une fournée et d'une unité ; null dès qu'une composante est inconnue (listée dans « manquants »). */
export function coutComplet(r: RecetteChiffree, ingredients: Ingredient[], p: ParametresCouts): CoutComplet {
  const base = coutRecette(r, ingredients); const manquants = base.manquants.map(n => `prix de ${n}`);
  const unites = r.rendement > 0 ? r.rendement : null; if (unites == null) manquants.push("rendement");
  let emb: number | null = null;
  if (fini(r.emballage_centimes_par_unite)) emb = unites == null ? null : Math.round(r.emballage_centimes_par_unite * unites); else manquants.push("emballage");
  let mo: number | null = null;
  if (!fini(r.temps_minutes)) manquants.push("temps de travail");
  else if (r.temps_minutes === 0) mo = 0;
  else if (!fini(p.taux_horaire_centimes)) manquants.push("taux horaire");
  else mo = Math.round(r.temps_minutes / 60 * p.taux_horaire_centimes);
  const en = fini(r.energie_centimes_par_fournee) ? Math.round(r.energie_centimes_par_fournee) : null; if (en == null) manquants.push("énergie");
  const parts = [base.total_centimes, emb, mo, en];
  const total = parts.every(fini) ? (parts as number[]).reduce((a, b) => a + b, 0) : null;
  return { ingredients_centimes: base.total_centimes, emballage_centimes: emb, main_oeuvre_centimes: mo, energie_centimes: en, total_fournee_centimes: total,
    par_unite_centimes: total == null || unites == null ? null : Math.round(total / unites), manquants: Array.from(new Set(manquants)), exclusions: base.exclusions, allergenes: base.allergenes };
}
export type Marge = { prix_centimes: number | null; cout_centimes: number | null; marge_centimes: number | null; taux: number | null; prix_statut: "valide" | "proposition" | "absent"; refuse: boolean };
function marge(prix: number | null, cout: number | null, statut: Marge["prix_statut"], refuse: boolean): Marge {
  const m = prix != null && cout != null ? prix - cout : null;
  return { prix_centimes: prix, cout_centimes: cout, marge_centimes: m, taux: m != null && prix ? Math.round(m / prix * 1000) / 10 : null, prix_statut: statut, refuse };
}
/** Marge par unité vendue. Exclusion bloquante (porc, alcool, canard, foie gras) : produit refusé, aucune marge affichée. */
export function margeProduit(r: RecetteChiffree, ingredients: Ingredient[], p: ParametresCouts): Marge & { cout: CoutComplet } {
  const c = coutComplet(r, ingredients, p);
  const refuse = c.exclusions.some(e => e.bloquant) || controlerExclusions(`${r.nom} ${r.produit || ""}`).some(e => e.bloquant);
  const prix = fini(r.prix_vente_centimes) && r.prix_vente_centimes > 0 ? r.prix_vente_centimes : null;
  const st: Marge["prix_statut"] = prix == null ? "absent" : r.prix_vente_valide ? "valide" : "proposition";
  return { ...(refuse ? marge(null, null, st, true) : marge(prix, c.par_unite_centimes, st, false)), cout: c };
}
export type LigneVendue = { produit: string; quantite: number; prix_unitaire_centimes?: number | null; recette_id?: string | null };
/** Marge d'une commande : chiffre d'affaires des lignes − coût complet ; inconnu si un prix ou un coût manque. */
export function margeCommande(lignes: LigneVendue[], recettes: RecetteChiffree[], ingredients: Ingredient[], p: ParametresCouts) {
  let ca: number | null = 0, cout: number | null = 0; const manquants: string[] = [];
  for (const l of lignes) {
    const q = Number(l.quantite) || 0;
    if (fini(l.prix_unitaire_centimes)) { if (ca != null) ca += l.prix_unitaire_centimes * q; } else { ca = null; manquants.push(`prix de vente de ${l.produit}`); }
    const r = recettes.find(x => x.id === l.recette_id) || null;
    const cu = r ? coutComplet(r, ingredients, p).par_unite_centimes : null;
    if (cu == null) { cout = null; manquants.push(r ? `coût de ${l.produit}` : `recette de ${l.produit}`); } else if (cout != null) cout += cu * q;
  }
  const m = ca != null && cout != null ? ca - cout : null;
  return { ca_centimes: ca == null ? null : Math.round(ca), cout_centimes: cout == null ? null : Math.round(cout), marge_centimes: m == null ? null : Math.round(m), taux: m != null && ca ? Math.round(m / ca * 1000) / 10 : null, manquants };
}

// ── Encaissements SumUp (0149) rapprochés des marges ──
export type CommandeDirecte = { id: string; reference: string; total_centimes: number; statut_paiement?: string; client_nom?: string | null };
export type OperationPaiement = Operation & { id: string; commande_id: string };
/** Une ligne par commande : encaissé net (opérations vérifiées, dédoublonnées), reste dû, marge sur l'encaissé. */
export function encaissementsEtMarges(commandes: CommandeDirecte[], operations: OperationPaiement[], coutParCommande: Map<string, number | null>) {
  const vues = new Set<string>(); const ops = operations.filter(o => !vues.has(o.id) && (vues.add(o.id), true));
  const lignes = commandes.map(c => {
    const s = statutCommande(c.total_centimes, ops.filter(o => o.commande_id === c.id));
    const encaisse = s.paye - s.rembourse; const cout = coutParCommande.has(c.id) ? coutParCommande.get(c.id)! : null;
    return { id: c.id, reference: c.reference, client: c.client_nom || null, total_centimes: c.total_centimes, encaisse_centimes: encaisse, reste_centimes: s.reste, statut: s.statut,
      cout_centimes: cout, marge_sur_encaisse_centimes: cout == null ? null : encaisse - cout };
  });
  const somme = (k: "total_centimes" | "encaisse_centimes" | "reste_centimes") => lignes.reduce((a, l) => a + l[k], 0);
  const couts = lignes.map(l => l.cout_centimes);
  return { lignes, total: { commande_centimes: somme("total_centimes"), encaisse_centimes: somme("encaisse_centimes"), reste_centimes: somme("reste_centimes"),
    cout_centimes: couts.every(fini) ? (couts as number[]).reduce((a, b) => a + b, 0) : null,
    marge_sur_encaisse_centimes: couts.every(fini) ? somme("encaisse_centimes") - (couts as number[]).reduce((a, b) => a + b, 0) : null } };
}

// ── Traçabilité sanitaire ──
export type LotIngredient = { id: string; ingredient_id: string; numero_lot: string; dlc?: string | null; ddm?: string | null; date_reception: string; achat_id?: string | null };
export type EtatDate = "depassee" | "proche" | "ddm_depassee" | "ok" | "inconnue";
const jours = (a: string, b: string) => Math.round((Date.parse(b + "T12:00:00Z") - Date.parse(a + "T12:00:00Z")) / 864e5);
/** DLC dépassée = interdit ; DLC dans les N jours = alerte ; DDM dépassée = à contrôler (qualité, pas sécurité). */
export function etatDate(lot: { dlc?: string | null; ddm?: string | null }, jour: string, alerteJours = 3): EtatDate {
  if (lot.dlc) { const d = jours(jour, lot.dlc); return d < 0 ? "depassee" : d <= alerteJours ? "proche" : "ok"; }
  if (lot.ddm) return jours(jour, lot.ddm) < 0 ? "ddm_depassee" : "ok";
  return "inconnue";
}
export function alertesLots(lots: LotIngredient[], jour: string, alerteJours = 3) {
  return lots.map(l => ({ lot: l, etat: etatDate(l, jour, alerteJours) })).filter(x => x.etat !== "ok")
    .sort((a, b) => ["depassee", "proche", "ddm_depassee", "inconnue"].indexOf(a.etat) - ["depassee", "proche", "ddm_depassee", "inconnue"].indexOf(b.etat));
}
export type Releve = { enceinte: string; valeur: number; seuil_min?: number | null; seuil_max?: number | null; action_corrective?: string | null };
/** Relevé hors seuil : action corrective obligatoire (même contrôle qu'en base). */
export function controleTemperature(r: Releve): { conforme: boolean; ok: boolean; message: string } {
  if (!fini(r.valeur)) return { conforme: false, ok: false, message: "Valeur invalide." };
  const hors = (fini(r.seuil_min) && r.valeur < r.seuil_min) || (fini(r.seuil_max) && r.valeur > r.seuil_max);
  if (!hors) return { conforme: true, ok: true, message: "Conforme." };
  if (!(r.action_corrective || "").trim()) return { conforme: false, ok: false, message: "Hors seuil : indiquez l'action corrective." };
  return { conforme: false, ok: true, message: "Hors seuil, action corrective enregistrée." };
}
export type LotProduction = { id: string; numero: string; produit: string; fabrique_le: string; dlc?: string | null };
export type LienLot = { lot_production_id: string; lot_ingredient_id: string };
export type LigneLivree = { id: string; paiement_commande_id: string; lot_production_id?: string | null; produit: string; quantite: number; client_nom?: string | null };
/** Rappel : d'un lot d'ingrédient (ou de production) jusqu'aux lots fabriqués, commandes et clients concernés. */
export function rappelLot(cible: { lot_ingredient_id?: string; lot_production_id?: string }, liens: LienLot[], lotsProd: LotProduction[], lignes: LigneLivree[], commandes: CommandeDirecte[]) {
  const prodIds = new Set<string>(cible.lot_production_id ? [cible.lot_production_id] : liens.filter(l => l.lot_ingredient_id === cible.lot_ingredient_id).map(l => l.lot_production_id));
  const concernees = lignes.filter(l => l.lot_production_id && prodIds.has(l.lot_production_id));
  const cmdIds = Array.from(new Set(concernees.map(l => l.paiement_commande_id)));
  const cmds = cmdIds.map(id => commandes.find(c => c.id === id)).filter(Boolean) as CommandeDirecte[];
  return {
    lots_production: lotsProd.filter(l => prodIds.has(l.id)),
    commandes: cmds.map(c => ({ id: c.id, reference: c.reference, client: c.client_nom || concernees.find(l => l.paiement_commande_id === c.id)?.client_nom || null,
      produits: concernees.filter(l => l.paiement_commande_id === c.id).map(l => `${l.quantite} × ${l.produit}`) })),
    commandes_inconnues: cmdIds.filter(id => !cmds.some(c => c.id === id)).length,
  };
}
export function numeroLotProduction(prefixe: string, jour: string, existants: string[]): string {
  const base = `${prefixe}-${jour.replace(/-/g, "")}-`; let n = 1;
  while (existants.includes(base + String(n).padStart(2, "0"))) n++;
  return base + String(n).padStart(2, "0");
}

// ── Réception d'un achat → entrées de stock (même règle que le déclencheur de 0153, idempotente) ──
export type LigneAchat = { ingredient_id?: string | null; quantite_base?: number | null; lot?: string | null; dlc?: string | null; ddm?: string | null; ingredient?: string; quantite?: unknown };
export function entreesReception(achat: { id: string; lignes: LigneAchat[] }, existants: { achat_id?: string | null; ingredient_id: string; type: string }[]) {
  const deja = new Set(existants.filter(m => m.type === "entree" && m.achat_id === achat.id).map(m => m.ingredient_id));
  const entrees: { ingredient_id: string; quantite: number; lot: string | null; dlc: string | null }[] = []; const ignorees: string[] = [];
  for (const l of achat.lignes || []) {
    const q = Number(l.quantite_base);
    if (!l.ingredient_id || !Number.isFinite(q) || q <= 0) { ignorees.push(String(l.ingredient || l.ingredient_id || "ligne sans ingrédient")); continue; }
    if (deja.has(l.ingredient_id)) continue;
    deja.add(l.ingredient_id); entrees.push({ ingredient_id: l.ingredient_id, quantite: q, lot: l.lot || null, dlc: l.dlc || null });
  }
  return { entrees, ignorees };
}
