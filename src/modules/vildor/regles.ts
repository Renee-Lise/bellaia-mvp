// ═══════════════════════════════════════════════════════════
// Atelier d'une entreprise partenaire (Vil'Dor Pâtisse) — règles pures, déterministes, testées.
// • Stock jamais négatif en silence ; inventaire = quantité comptée.
// • Coût, prix, totaux : inconnu = null (affiché « — »), jamais 0 inventé ; aucun prix fournisseur inventé.
// • Exclusions maison : porc, alcool, canard, foie gras (refusés) ; cas douteux signalés « à vérifier ».
// • Données de L'ENTREPRISE seulement : aucune donnée de stock ou d'achat de Bella'Studio n'entre ici.
// Même logique que la migration 0151 (contrôles en base). Testé : tests/unit/t_vildor_atelier.js
// ═══════════════════════════════════════════════════════════
export type UniteBase = "g" | "ml" | "piece";
export type UniteSaisie = UniteBase | "kg" | "l" | "cl";
export type Ingredient = {
  id: string; nom: string; unite: UniteBase; allergenes?: string[]; fournisseur_id?: string | null;
  prix_centimes?: number | null; prix_pour_quantite?: number | null; prix_source?: string | null; seuil_alerte?: number | null;
};
export type TypeMouvement = "entree" | "sortie" | "perte" | "inventaire";
export type Mouvement = { ingredient_id: string; type: TypeMouvement; quantite: number; le: string; motif?: string | null };
export type LigneRecette = { ingredient_id: string; quantite: number };
export type Recette = { id: string; nom: string; produit?: string | null; rendement: number; delai_jours?: number; lignes: LigneRecette[] };
export type LigneCommande = { nom: string; quantite: number; recette_id?: string | null };
export type Commande = { id: string; reference?: string; statut: string; date_retrait?: string | null; simulation?: boolean; lignes?: LigneCommande[] | null;
  client?: { nom?: string | null; telephone?: string | null; email?: string | null; allergies?: string | null } | null; total_centimes?: number | null; created_at?: string | null };
export type Fournisseur = { id: string; nom: string };

const norm = (s: string) => (s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/['’\-]/g, " ").replace(/\s+/g, " ").trim();

// ── Unités ──
export function versBase(quantite: number, unite: UniteSaisie): { quantite: number; unite: UniteBase } | null {
  if (!Number.isFinite(quantite)) return null;
  switch (unite) {
    case "g": case "ml": case "piece": return { quantite, unite };
    case "kg": return { quantite: quantite * 1000, unite: "g" };
    case "l": return { quantite: quantite * 1000, unite: "ml" };
    case "cl": return { quantite: quantite * 10, unite: "ml" };
    default: return null;
  }
}
export function afficherQuantite(q: number | null | undefined, unite: UniteBase): string {
  if (q == null || !Number.isFinite(q)) return "—";
  const r = (x: number) => (Math.round(x * 100) / 100).toLocaleString("fr-FR");
  if (unite === "g") return Math.abs(q) >= 1000 ? `${r(q / 1000)} kg` : `${r(q)} g`;
  if (unite === "ml") return Math.abs(q) >= 1000 ? `${r(q / 1000)} l` : `${r(q)} ml`;
  return `${r(q)} pièce${Math.abs(q) > 1 ? "s" : ""}`;
}
export const euros = (c: number | null | undefined) => c == null || !Number.isFinite(c) ? "—" : (c / 100).toLocaleString("fr-FR", { style: "currency", currency: "EUR" });

// ── Exclusions maison ──
export type Exclusion = { motif: "porc" | "alcool" | "canard" | "foie gras"; bloquant: boolean; detail: string };
export function controlerExclusions(nom: string): Exclusion[] {
  const n = norm(nom); const out: Exclusion[] = [];
  if (/\b(porc|cochon|jambon|lard|lardons|bacon|saindoux|chorizo|saucisson|rillettes|andouille|boudin)\b/.test(n) && !/\b(volaille|dinde|poulet|halal)\b/.test(n))
    out.push({ motif: "porc", bloquant: true, detail: "produit à base de porc" });
  else if (/\bgelatine\b/.test(n) && !/\b(bovine|boeuf|poisson|vegetale|agar)\b/.test(n))
    out.push({ motif: "porc", bloquant: false, detail: "gélatine d'origine non précisée : à vérifier sur l'étiquette (souvent porcine)" });
  if (!/\bsans alcool\b/.test(n) && !/\bvinaigre\b/.test(n)) {
    if (/\b(alcool|rhum|vin|vins|biere|bieres|liqueur|cognac|whisky|vodka|kirsch|calvados|cointreau|amaretto|champagne|armagnac|grand marnier|marsala|porto|cidre|punch|gin)\b/.test(n)) {
      if (/\barome\b/.test(n)) out.push({ motif: "alcool", bloquant: false, detail: "arôme : vérifier sur l'étiquette qu'il est sans alcool" });
      else out.push({ motif: "alcool", bloquant: true, detail: "boisson ou ingrédient alcoolisé" });
    } else if (/\bextrait de vanille\b/.test(n)) out.push({ motif: "alcool", bloquant: false, detail: "extrait de vanille : souvent à base d'alcool, vérifier l'étiquette" });
  }
  if (/\bfoie gras\b/.test(n)) out.push({ motif: "foie gras", bloquant: true, detail: "foie gras exclu" });
  else if (/\b(canard|magret)\b/.test(n)) out.push({ motif: "canard", bloquant: true, detail: "canard exclu" });
  return out;
}
export const estRefuse = (nom: string) => controlerExclusions(nom).some(e => e.bloquant);

// ── Stocks ──
export type EtatStock = { stock: number; anomalies: string[]; dernier_inventaire: string | null; dernier_mouvement: string | null };
/** Vérifie un nouveau mouvement contre le stock courant : jamais de stock négatif silencieux. */
export function appliquerMouvement(stock: number, m: { type: TypeMouvement; quantite: number; motif?: string | null }):
  { ok: true; stock: number; ecart?: number } | { ok: false; code: "QUANTITE_INVALIDE" | "STOCK_INSUFFISANT" | "MOTIF_REQUIS"; message: string } {
  const q = Number(m.quantite);
  if (!Number.isFinite(q) || q < 0 || (m.type !== "inventaire" && q === 0)) return { ok: false, code: "QUANTITE_INVALIDE", message: "Quantité invalide." };
  if (m.type === "perte" && !(m.motif || "").trim()) return { ok: false, code: "MOTIF_REQUIS", message: "Indiquez le motif de la perte." };
  if (m.type === "entree") return { ok: true, stock: stock + q };
  if (m.type === "inventaire") return { ok: true, stock: q, ecart: q - stock };
  if (q > stock) return { ok: false, code: "STOCK_INSUFFISANT", message: `Stock insuffisant (${stock} disponible) : faites un inventaire pour corriger.` };
  return { ok: true, stock: stock - q };
}
/** Rejoue le journal (ordre chronologique). Un écart négatif hérité est SIGNALÉ, jamais masqué. */
export function stocksCourants(mouvements: Mouvement[]): Map<string, EtatStock> {
  const res = new Map<string, EtatStock>();
  for (const m of [...mouvements].sort((a, b) => a.le.localeCompare(b.le))) {
    const e = res.get(m.ingredient_id) || { stock: 0, anomalies: [], dernier_inventaire: null, dernier_mouvement: null };
    if (m.type === "entree") e.stock += m.quantite;
    else if (m.type === "inventaire") { e.stock = m.quantite; e.dernier_inventaire = m.le; }
    else { e.stock -= m.quantite; if (e.stock < 0) e.anomalies.push(`${m.le.slice(0, 10)} : ${m.type} supérieure au stock (${e.stock})`); }
    e.dernier_mouvement = m.le; res.set(m.ingredient_id, e);
  }
  return res;
}
export type AlerteStock = { ingredient_id: string; nom: string; niveau: "inconnu" | "anomalie" | "bas"; message: string };
export function alertesStock(ingredients: Ingredient[], etats: Map<string, EtatStock>): AlerteStock[] {
  return ingredients.flatMap((i): AlerteStock[] => {
    const e = etats.get(i.id); const s = e ? e.stock : null;
    if (s == null) return [{ ingredient_id: i.id, nom: i.nom, niveau: "inconnu", message: "jamais inventorié" }];
    if (s < 0) return [{ ingredient_id: i.id, nom: i.nom, niveau: "anomalie", message: "stock négatif : inventaire nécessaire" }];
    if (i.seuil_alerte != null && s <= i.seuil_alerte) return [{ ingredient_id: i.id, nom: i.nom, niveau: "bas", message: `sous le seuil (${afficherQuantite(i.seuil_alerte, i.unite)})` }];
    return [];
  });
}

// ── Coûts (jamais inventés) ──
/** Coût d'une unité de base (centimes) ; null si le prix réel ou sa source manque. */
export function coutUnitaire(i: Ingredient): number | null {
  if (i.prix_centimes == null || !i.prix_pour_quantite || !i.prix_source) return null;
  return i.prix_centimes / i.prix_pour_quantite;
}
export function coutRecette(r: Recette, ingredients: Ingredient[]): { total_centimes: number | null; par_unite_centimes: number | null; manquants: string[]; allergenes: string[]; exclusions: Exclusion[] } {
  const par = new Map(ingredients.map(i => [i.id, i])); const manquants: string[] = []; let total = 0; const all = new Set<string>(); const exc: Exclusion[] = [];
  for (const l of r.lignes) {
    const i = par.get(l.ingredient_id);
    if (!i) { manquants.push("ingrédient introuvable"); continue; }
    (i.allergenes || []).forEach(a => all.add(a)); exc.push(...controlerExclusions(i.nom));
    const c = coutUnitaire(i); if (c == null) { manquants.push(i.nom); continue; }
    total += c * l.quantite;
  }
  exc.push(...controlerExclusions(`${r.nom} ${r.produit || ""}`));
  const t = manquants.length ? null : Math.round(total);
  return { total_centimes: t, par_unite_centimes: t == null || !(r.rendement > 0) ? null : Math.round(t / r.rendement), manquants, allergenes: Array.from(all).sort(), exclusions: exc };
}

// ── Commandes → recettes ──
const actives = (c: Commande[]) => c.filter(x => x.statut === "confirmee" && !x.simulation);
export function trouverRecette(l: LigneCommande, recettes: Recette[]): Recette | null {
  if (l.recette_id) return recettes.find(r => r.id === l.recette_id) || null;
  const n = norm(l.nom);
  return recettes.find(r => norm(r.produit || r.nom) === n) || recettes.find(r => norm(r.nom) === n) || null;
}

// ── Besoins d'achat ──
export type Besoin = { ingredient_id: string; nom: string; unite: UniteBase; necessaire: number; en_stock: number | null; a_acheter: number; stock_inconnu: boolean; fournisseur_id: string | null };
export function besoinsAchat(commandes: Commande[], recettes: Recette[], ingredients: Ingredient[], etats: Map<string, EtatStock>, depuis?: string) {
  const par = new Map(ingredients.map(i => [i.id, i])); const besoin = new Map<string, number>(); const non_rapprochees: string[] = [];
  for (const c of actives(commandes)) {
    if (depuis && c.date_retrait && c.date_retrait < depuis) continue;
    for (const l of c.lignes || []) {
      const r = trouverRecette(l, recettes);
      if (!r || !(r.rendement > 0)) { non_rapprochees.push(`${c.reference || c.id} : ${l.quantite} × ${l.nom}`); continue; }
      const facteur = Number(l.quantite) / r.rendement;
      for (const x of r.lignes) besoin.set(x.ingredient_id, (besoin.get(x.ingredient_id) || 0) + x.quantite * facteur);
    }
  }
  const lignes: Besoin[] = [];
  for (const [id, q] of Array.from(besoin.entries())) {
    const i = par.get(id); if (!i) { non_rapprochees.push(`ingrédient introuvable (${id})`); continue; }
    const e = etats.get(id); const s = e ? Math.max(0, e.stock) : null;
    const necessaire = Math.round(q * 100) / 100;
    lignes.push({ ingredient_id: id, nom: i.nom, unite: i.unite, necessaire, en_stock: s, a_acheter: Math.max(0, Math.round((necessaire - (s || 0)) * 100) / 100), stock_inconnu: s == null, fournisseur_id: i.fournisseur_id || null });
  }
  lignes.sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
  return { lignes, non_rapprochees };
}
/** Liste d'achats groupée par fournisseur ; estimation seulement si un prix réel et sourcé existe. */
export function listeAchats(besoins: Besoin[], ingredients: Ingredient[], fournisseurs: Fournisseur[]) {
  const par = new Map(ingredients.map(i => [i.id, i])); const nomF = new Map(fournisseurs.map(f => [f.id, f.nom]));
  const groupes = new Map<string, { fournisseur_id: string | null; fournisseur: string; lignes: { nom: string; quantite: string; estimation_centimes: number | null; ingredient_id: string; quantite_base: number }[]; total_estime_centimes: number | null }>();
  for (const b of besoins.filter(x => x.a_acheter > 0)) {
    const cle = b.fournisseur_id && nomF.has(b.fournisseur_id) ? b.fournisseur_id : "_";
    const g = groupes.get(cle) || { fournisseur_id: cle === "_" ? null : cle, fournisseur: cle === "_" ? "Fournisseur à choisir" : nomF.get(cle)!, lignes: [], total_estime_centimes: 0 };
    const cu = coutUnitaire(par.get(b.ingredient_id)!); const est = cu == null ? null : Math.round(cu * b.a_acheter);
    g.lignes.push({ nom: b.nom, quantite: afficherQuantite(b.a_acheter, b.unite), estimation_centimes: est, ingredient_id: b.ingredient_id, quantite_base: b.a_acheter });
    g.total_estime_centimes = g.total_estime_centimes == null || est == null ? null : g.total_estime_centimes + est;
    groupes.set(cle, g);
  }
  return Array.from(groupes.values()).sort((a, b) => (a.fournisseur_id ? 0 : 1) - (b.fournisseur_id ? 0 : 1) || a.fournisseur.localeCompare(b.fournisseur, "fr"));
}

// ── Clients ──
export type FicheClient = { cle: string; nom: string; telephone: string | null; email: string | null; commandes: number; total_centimes: number | null; derniere: string | null; produits: [string, number][]; allergies: string[] };
export function fichesClients(commandes: Commande[]): FicheClient[] {
  const m = new Map<string, FicheClient>();
  for (const c of commandes.filter(x => !x.simulation && x.statut !== "refusee" && x.statut !== "annulee")) {
    const nom = (c.client?.nom || "").trim(); if (!nom) continue;
    const cle = norm(c.client?.telephone || c.client?.email || nom);
    const f = m.get(cle) || { cle, nom, telephone: c.client?.telephone || null, email: c.client?.email || null, commandes: 0, total_centimes: 0, derniere: null, produits: [], allergies: [] };
    f.commandes++;
    f.total_centimes = f.total_centimes == null || c.total_centimes == null ? null : f.total_centimes + c.total_centimes;
    const d = c.date_retrait || c.created_at || null; if (d && (!f.derniere || d > f.derniere)) f.derniere = d;
    for (const l of c.lignes || []) { const p = f.produits.find(x => x[0] === l.nom); if (p) p[1] += Number(l.quantite) || 0; else f.produits.push([l.nom, Number(l.quantite) || 0]); }
    const al = (c.client?.allergies || "").split(/[,;]/).map(s => s.trim()).filter(Boolean); al.forEach(a => { if (!f.allergies.includes(a)) f.allergies.push(a); });
    m.set(cle, f);
  }
  const res = Array.from(m.values()); res.forEach(f => f.produits.sort((a, b) => b[1] - a[1]));
  return res.sort((a, b) => (b.derniere || "").localeCompare(a.derniere || ""));
}

// ── Planning d'atelier ──
const moinsJours = (d: string, n: number) => { const x = new Date(d + "T12:00:00Z"); x.setUTCDate(x.getUTCDate() - n); return x.toISOString().slice(0, 10); };
export type Preparation = { commande: string; produit: string; quantite: number; echeance: string; a_faire_le: string; en_retard: boolean; recette: string | null; client: string | null };
/** Préparations à faire le jour J : fabrication prévue au plus tard aujourd'hui, retrait pas encore passé. */
export function planningAtelier(commandes: Commande[], recettes: Recette[], jour: string) {
  const toutes: Preparation[] = [];
  for (const c of actives(commandes)) {
    if (!c.date_retrait) continue;
    for (const l of c.lignes || []) {
      const r = trouverRecette(l, recettes); const delai = r?.delai_jours ?? 1;
      const a_faire_le = moinsJours(c.date_retrait, Math.max(0, delai));
      toutes.push({ commande: c.reference || c.id, produit: l.nom, quantite: Number(l.quantite) || 0, echeance: c.date_retrait, a_faire_le, en_retard: a_faire_le < jour, recette: r?.nom || null, client: c.client?.nom || null });
    }
  }
  const tri = (a: Preparation, b: Preparation) => a.echeance.localeCompare(b.echeance) || a.produit.localeCompare(b.produit, "fr");
  return {
    aujourdhui: toutes.filter(p => p.a_faire_le <= jour && p.echeance >= jour).sort(tri),
    a_venir: toutes.filter(p => p.a_faire_le > jour).sort(tri),
    sans_recette: toutes.filter(p => !p.recette).map(p => `${p.commande} : ${p.produit}`),
  };
}
