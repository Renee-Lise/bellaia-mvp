// Atelier prestations : menus, buffets et coffrets gourmands, communs à Bella'Food, Vil'Dor Pâtisse et Bella'Events.
// Une prestation RÉFÉRENCE des fiches (food_recettes, par identifiant) : aucune recette n'est recopiée. Elle est
// enregistrée dans la table existante food_menus (lignes = recette + portions, ce qui garde compatibles les écrans
// Menus, Production et Courses) ; ses réglages propres (univers, date, frais, prix proposé) vont dans un bloc daté
// des notes. Règles : aucune quantité, durée ni coût inventés (inconnu = signalé) ; prix = proposition, jamais validé
// ni publié automatiquement ; une carte ou une fiche produit reste « brouillon » tant que la fondatrice ne l'a pas validée.
import type { Recette, Menu, LigneMenu, TypeMenu, DevisFood, LigneDevisFood } from "./foodTypes";
import type { Pole } from "./lotsRecettes";
import { COEFFICIENTS } from "./ideesVeille";

export type TypePrestation = "menu" | "buffet" | "coffret";
export type Role = "entree" | "plat" | "accompagnement" | "dessert" | "boisson" | "piece_salee" | "piece_sucree" | "article";
export const ROLES: Record<Role, string> = {
  entree: "Entrées", plat: "Plats", accompagnement: "Accompagnements", dessert: "Desserts", boisson: "Boissons",
  piece_salee: "Pièces salées", piece_sucree: "Pièces sucrées", article: "Articles du coffret",
};
export const TYPES: Record<TypePrestation, string> = { menu: "Menu", buffet: "Buffet", coffret: "Coffret gourmand" };
export const UNIVERS: Record<Pole, string> = { bellafood: "Bella'Food", vildor: "Vil'Dor Pâtisse", bellaevents: "Bella'Events" };

export type LignePrestation = {
  recetteId: string; recetteNom: string; role: Role;
  parConvive: number | null;   // menus et buffets : portions par convive (choisies par la fondatrice)
  parCoffret: number | null;   // coffrets : unités par coffret
};
export type Frais = {
  emballageParUniteCentimes: number | null; // par convive (menu, buffet) ou par coffret
  personnelMinutes: number | null; tauxHoraireCentimes: number | null;
  transportCentimes: number | null; locationCentimes: number | null; autresCentimes: number | null;
};
export type Prestation = {
  id?: string; type: TypePrestation; nom: string; univers: Pole[];
  convives: number;             // menus, buffets : convives ; coffrets : nombre de coffrets
  date: string | null;          // AAAA-MM-JJ
  margeSecuritePct: number;     // 0 par défaut, choisie par la fondatrice
  lignes: LignePrestation[]; frais: Frais;
  prixVenteCentimes: number | null; // prix TOTAL proposé (proposition, jamais validé ici)
  devisId?: string | null; noteLibre?: string; statut?: "brouillon" | "valide" | "archive";
};
export const FRAIS_VIDES: Frais = { emballageParUniteCentimes: null, personnelMinutes: null, tauxHoraireCentimes: null, transportCentimes: null, locationCentimes: null, autresCentimes: null };
export function nouvellePrestation(type: TypePrestation, univers: Pole[] = []): Prestation {
  return { type, nom: "", univers, convives: 0, date: null, margeSecuritePct: 0, lignes: [], frais: { ...FRAIS_VIDES }, prixVenteCentimes: null, statut: "brouillon" };
}

// ── Quantités par convive ────────────────────────────────────
export function portionsLigne(p: Prestation, l: LignePrestation): number | null {
  if (!(p.convives > 0)) return null;
  if (p.type === "coffret") return l.parCoffret != null && l.parCoffret > 0 ? Math.ceil(p.convives * l.parCoffret) : null;
  if (l.parConvive == null || !(l.parConvive > 0)) return null;
  return Math.ceil(p.convives * l.parConvive * (1 + Math.max(0, p.margeSecuritePct || 0) / 100));
}
export type Besoin = { ligne: LignePrestation; recette: Recette | null; portions: number | null; fournees: number | null; facteur: number | null; probleme: string | null };
export function besoins(p: Prestation, recettes: Recette[]): Besoin[] {
  const parId = new Map(recettes.map(r => [r.id, r]));
  return p.lignes.map(l => {
    const r = parId.get(l.recetteId) || null; const portions = portionsLigne(p, l);
    if (!r) return { ligne: l, recette: null, portions, fournees: null, facteur: null, probleme: "Fiche introuvable (supprimée ou non chargée)" };
    if (portions == null) return { ligne: l, recette: r, portions, fournees: null, facteur: null, probleme: p.type === "coffret" ? "Quantité par coffret à renseigner" : "Portions par convive à renseigner" };
    if (!(r.nbParts > 0)) return { ligne: l, recette: r, portions, fournees: null, facteur: null, probleme: "Rendement de la fiche inconnu" };
    return { ligne: l, recette: r, portions, fournees: Math.ceil(portions / r.nbParts), facteur: portions / r.nbParts, probleme: null };
  });
}

// ── Liste de courses consolidée (plusieurs prestations) ──────
const BASES: Record<string, { base: "g" | "ml" | "piece"; f: number }> = {
  g: { base: "g", f: 1 }, kg: { base: "g", f: 1000 }, mg: { base: "g", f: 0.001 },
  ml: { base: "ml", f: 1 }, cl: { base: "ml", f: 10 }, L: { base: "ml", f: 1000 },
  piece: { base: "piece", f: 1 }, unite: { base: "piece", f: 1 },
};
const cleNom = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
export type LigneCourse = { nom: string; quantite: number; unite: string; recettes: string[]; prestations: string[] };
export type Courses = { lignes: LigneCourse[]; aPreciser: { nom: string; raison: string; recettes: string[] }[]; nonCalculees: string[] };
export function coursesConsolidees(prestations: Prestation[], recettes: Recette[]): Courses {
  const tot = new Map<string, LigneCourse>(); const prec = new Map<string, { nom: string; raison: string; recettes: Set<string> }>(); const nonCalc: string[] = [];
  for (const p of prestations) for (const b of besoins(p, recettes)) {
    if (b.facteur == null || !b.recette) { nonCalc.push(`${p.nom || TYPES[p.type]} › ${b.ligne.recetteNom} : ${b.probleme}`); continue; }
    for (const ing of b.recette.ingredients || []) {
      const u = BASES[ing.unite as string]; const q = Number(ing.quantite);
      if (!u || !(q > 0)) {
        const k = cleNom(ing.nom) + "|" + (ing.unite || "?");
        const e = prec.get(k) || { nom: ing.nom, raison: !(q > 0) ? "quantité inconnue dans la fiche" : `unité « ${ing.unite} » non convertible`, recettes: new Set<string>() };
        e.recettes.add(b.recette.nom); prec.set(k, e); continue;
      }
      const k = cleNom(ing.nom) + "|" + u.base;
      const e = tot.get(k) || { nom: ing.nom.trim(), quantite: 0, unite: u.base, recettes: [], prestations: [] };
      e.quantite += q * u.f * b.facteur;
      if (!e.recettes.includes(b.recette.nom)) e.recettes.push(b.recette.nom);
      const np = p.nom || TYPES[p.type]; if (!e.prestations.includes(np)) e.prestations.push(np);
      tot.set(k, e);
    }
  }
  const arrondi = (l: LigneCourse) => ({ ...l, quantite: l.unite === "piece" ? Math.ceil(l.quantite - 1e-9) : Math.round(l.quantite) });
  return {
    lignes: [...tot.values()].map(arrondi).sort((a, b) => a.nom.localeCompare(b.nom, "fr")),
    aPreciser: [...prec.values()].map(e => ({ nom: e.nom, raison: e.raison, recettes: [...e.recettes] })),
    nonCalculees: nonCalc,
  };
}
export function affichageQuantite(q: number, u: string): string {
  if (u === "g" && q >= 1000) return `${(q / 1000).toLocaleString("fr-FR", { maximumFractionDigits: 2 })} kg`;
  if (u === "ml" && q >= 1000) return `${(q / 1000).toLocaleString("fr-FR", { maximumFractionDigits: 2 })} L`;
  return `${q.toLocaleString("fr-FR")} ${u === "piece" ? "pièce(s)" : u}`;
}

// ── Rentabilité par prestation ───────────────────────────────
export type Rentabilite = {
  matiere: number | null; emballage: number | null; personnel: number | null; transport: number; location: number; autres: number;
  total: number; partiel: boolean; manquants: string[];
  prixCentimes: number | null; prixParUnite: number | null; marge: number | null; tauxPct: number | null; coefficient: number | null;
  propositions: { coefficient: number; total: number; parUnite: number }[]; alertes: string[];
};
// Coût matière d'une portion : coût matière de la fiche ÷ rendement ; à défaut, prix de revient par portion de la fiche
// (qui peut déjà inclure emballage et main-d'œuvre : signalé).
export function coutPortion(r: Recette): { centimes: number | null; source: "matiere" | "revient" | null } {
  if (r.coutMatiere != null && r.coutMatiere > 0 && r.nbParts > 0) return { centimes: Math.round((r.coutMatiere / r.nbParts) * 100), source: "matiere" };
  if (r.prixRevient != null && r.prixRevient > 0) return { centimes: Math.round(r.prixRevient * 100), source: "revient" };
  return { centimes: null, source: null };
}
export function rentabilite(p: Prestation, recettes: Recette[]): Rentabilite {
  const manquants: string[] = [], alertes: string[] = []; let matiere = 0, matiereConnue = true;
  for (const b of besoins(p, recettes)) {
    if (b.portions == null || !b.recette) { matiereConnue = false; manquants.push(`${b.ligne.recetteNom} : ${b.probleme}`); continue; }
    const c = coutPortion(b.recette);
    if (c.centimes == null) { matiereConnue = false; manquants.push(`${b.recette.nom} : coût matière inconnu`); continue; }
    if (c.source === "revient") alertes.push(`${b.recette.nom} : prix de revient de la fiche utilisé (peut déjà inclure emballage et main-d'œuvre)`);
    matiere += c.centimes * b.portions;
  }
  if (!p.lignes.length) { matiereConnue = false; manquants.push("Aucune fiche dans la prestation"); }
  const f = p.frais;
  const emballage = f.emballageParUniteCentimes == null ? null : Math.round(f.emballageParUniteCentimes * Math.max(0, p.convives));
  if (emballage == null) manquants.push(p.type === "coffret" ? "Emballage par coffret non renseigné" : "Emballage / vaisselle par convive non renseigné");
  const personnel = f.personnelMinutes != null && f.tauxHoraireCentimes != null ? Math.round(f.personnelMinutes * f.tauxHoraireCentimes / 60) : null;
  if (personnel == null) manquants.push("Temps de travail ou taux horaire non renseigné");
  const transport = f.transportCentimes || 0, location = f.locationCentimes || 0, autres = f.autresCentimes || 0;
  const total = (matiereConnue ? matiere : 0) + (emballage || 0) + (personnel || 0) + transport + location + autres;
  const partiel = manquants.length > 0;
  const unites = p.convives > 0 ? p.convives : null;
  const prix = p.prixVenteCentimes;
  // Règle du 29/12 : aucune marge ni aucun repère de prix sur un coût partiel (coûts inconnus exclus, jamais comptés 0 €).
  const marge = prix != null && !partiel ? prix - total : null;
  const tauxPct = prix != null && prix > 0 && !partiel ? Math.round(((prix - total) / prix) * 1000) / 10 : null;
  const coefficient = prix != null && total > 0 && !partiel ? Math.round((prix / total) * 100) / 100 : null;
  if (prix != null && prix < total) alertes.push("Prix proposé inférieur au coût calculé");
  if (partiel && prix != null) alertes.push("Coût partiel : marge à calculer quand tous les coûts seront renseignés");
  const propositions = total > 0 && unites && !partiel ? COEFFICIENTS.map(k => { const tot = Math.round(total * k / 10) * 10; return { coefficient: k, total: tot, parUnite: Math.round(tot / unites) }; }) : [];
  return { matiere: matiereConnue ? matiere : null, emballage, personnel, transport, location, autres, total, partiel, manquants, prixCentimes: prix, prixParUnite: prix != null && unites ? Math.round(prix / unites) : null, marge, tauxPct, coefficient, propositions, alertes };
}

// ── Planning de préparation et de production ─────────────────
// Jour relatif à la prestation : selon la conservation écrite dans la fiche (heures ou jours), jamais supposée.
export function conservationHeures(texte: string | undefined | null): number | null {
  if (!texte) return null; const t = texte.toLowerCase().replace(",", ".");
  const j = t.match(/(\d+(?:\.\d+)?)\s*(?:jours?|j\b)/); if (j) return Number(j[1]) * 24;
  const h = t.match(/(\d+(?:\.\d+)?)\s*(?:heures?|h\b)/); if (h) return Number(h[1]);
  return null;
}
export type Tache = { jour: number; date: string | null; titre: string; recette: string | null; portions: number | null; fournees: number | null; minutes: number | null; remarque: string | null };
const decaler = (iso: string, j: number) => { const d = new Date(iso + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + j); return d.toISOString().slice(0, 10); };
export function planning(p: Prestation, recettes: Recette[]): Tache[] {
  const t: Tache[] = [];
  const bs = besoins(p, recettes);
  for (const b of bs) {
    if (!b.recette) { t.push({ jour: 0, date: null, titre: `Fiche introuvable : ${b.ligne.recetteNom}`, recette: null, portions: b.portions, fournees: null, minutes: null, remarque: b.probleme }); continue; }
    const r = b.recette; const h = conservationHeures(r.conservation);
    const jour = h == null ? 0 : h >= 72 ? -2 : h >= 24 ? -1 : 0;
    const unit = (r.tempsPrepa || 0) + (r.tempsCuisson || 0);
    const minutes = b.fournees != null && unit > 0 ? unit * b.fournees : null;
    const rq: string[] = [];
    if (h == null) rq.push("conservation non renseignée : prévue le jour J, à valider");
    if (minutes == null) rq.push(b.fournees == null ? (b.probleme || "quantité inconnue") : "durée de préparation non renseignée");
    if (r.tags?.includes("attente_validation_fondatrice")) rq.push("en attente de votre validation (crustacés ou mollusques)");
    t.push({ jour, date: null, titre: `Produire ${r.nom}`, recette: r.nom, portions: b.portions, fournees: b.fournees, minutes, remarque: rq.join(" ; ") || null });
  }
  const premier = Math.min(0, ...t.map(x => x.jour));
  t.push({ jour: premier - 1, date: null, titre: "Courses (liste consolidée)", recette: null, portions: null, fournees: null, minutes: null, remarque: null });
  t.push({ jour: 0, date: null, titre: p.type === "coffret" ? "Assemblage, emballage et étiquetage des coffrets" : "Dressage, emballage et étiquetage", recette: null, portions: null, fournees: null, minutes: null, remarque: null });
  t.push({ jour: 0, date: null, titre: "Livraison ou retrait", recette: null, portions: null, fournees: null, minutes: null, remarque: null });
  return t.map(x => ({ ...x, date: p.date ? decaler(p.date, x.jour) : null })).sort((a, b) => a.jour - b.jour || (b.minutes || 0) - (a.minutes || 0));
}
export const libelleJour = (j: number) => (j === 0 ? "Jour J" : `J${j}`);

// ── Enregistrement dans food_menus (sans duplication) ─────────
const MARQUE = "§prestation:";
type Reglages = Pick<Prestation, "type" | "univers" | "date" | "margeSecuritePct" | "frais" | "prixVenteCentimes" | "devisId"> & { roles: { recetteId: string; role: Role; parConvive: number | null; parCoffret: number | null }[] };
const TYPE_MENU: Record<TypePrestation, TypeMenu> = { menu: "premium", buffet: "buffet", coffret: "premium" };
export function versMenu(p: Prestation): Partial<Menu> {
  const lignes: (LigneMenu & { role: Role })[] = p.lignes.map(l => ({ recetteId: l.recetteId, recetteNom: l.recetteNom, nbPortions: portionsLigne(p, l) || 0, role: l.role }));
  const reglages: Reglages = { type: p.type, univers: p.univers, date: p.date, margeSecuritePct: p.margeSecuritePct, frais: p.frais, prixVenteCentimes: p.prixVenteCentimes, devisId: p.devisId || null,
    roles: p.lignes.map(l => ({ recetteId: l.recetteId, role: l.role, parConvive: l.parConvive, parCoffret: l.parCoffret })) };
  return { nom: p.nom.trim() || TYPES[p.type], type: TYPE_MENU[p.type], nbPersonnes: Math.max(1, Math.round(p.convives || 1)), lignes, statut: p.statut || "brouillon",
    notes: `${(p.noteLibre || "").trim()}\n${MARQUE}${JSON.stringify(reglages)}`.trim() };
}
export function noteVisible(notes: string | undefined): string { return (notes || "").split("\n").filter(l => !l.startsWith(MARQUE)).join("\n").trim(); }
export function estPrestation(m: Menu): boolean { return (m.notes || "").includes(MARQUE); }
export function depuisMenu(m: Menu): Prestation {
  const ligneR = (m.notes || "").split("\n").find(l => l.startsWith(MARQUE));
  let r: Partial<Reglages> = {}; if (ligneR) { try { r = JSON.parse(ligneR.slice(MARQUE.length)); } catch { r = {}; } }
  const type: TypePrestation = r.type || (m.type === "buffet" ? "buffet" : "menu");
  const roles = new Map((r.roles || []).map(x => [x.recetteId, x]));
  return {
    id: m.id, type, nom: m.nom, univers: r.univers || [], convives: m.nbPersonnes || 0, date: r.date || null, margeSecuritePct: r.margeSecuritePct || 0,
    lignes: (m.lignes || []).map(l => { const x = roles.get(l.recetteId); return { recetteId: l.recetteId, recetteNom: l.recetteNom, role: x?.role || (type === "coffret" ? "article" : "plat"),
      parConvive: x ? x.parConvive : (type !== "coffret" && m.nbPersonnes ? l.nbPortions / m.nbPersonnes : null), parCoffret: x ? x.parCoffret : (type === "coffret" && m.nbPersonnes ? l.nbPortions / m.nbPersonnes : null) }; }),
    frais: { ...FRAIS_VIDES, ...(r.frais || {}) }, prixVenteCentimes: r.prixVenteCentimes ?? null, devisId: r.devisId || null, noteLibre: noteVisible(m.notes), statut: m.statut,
  };
}
export function controles(p: Prestation, recettes: Recette[]): string[] {
  const m: string[] = [];
  if (!p.nom.trim()) m.push("Nom de la prestation manquant");
  if (!p.univers.length) m.push("Choisir au moins un univers");
  if (!(p.convives > 0)) m.push(p.type === "coffret" ? "Nombre de coffrets à renseigner" : "Nombre de convives à renseigner");
  if (!p.lignes.length) m.push("Ajouter au moins une fiche");
  const ids = p.lignes.map(l => l.recetteId); if (new Set(ids).size !== ids.length) m.push("Une même fiche figure deux fois : ajuster la quantité plutôt que la dupliquer");
  return m;
}

// ── Devis (table existante food_devis), jamais envoyé automatiquement ──
export function versDevis(p: Prestation, recettes: Recette[], reference: string, aujourdHui: string): Partial<DevisFood> {
  const unite = p.type === "coffret" ? "coffret" : "convive";
  const parU = p.prixVenteCentimes != null && p.convives > 0 ? Math.round(p.prixVenteCentimes / p.convives) / 100 : null;
  const lignes: LigneDevisFood[] = [{ id: "l1", libelle: `${TYPES[p.type]} « ${p.nom || TYPES[p.type]} »`, type: "menu", qte: p.convives, unite, prixUnitaire: parU, total: parU != null ? Math.round(parU * p.convives * 100) / 100 : null, source: p.id ? `prestation:${p.id}` : "prestation", note: parU == null ? "Prix à fixer (aucun prix validé)" : "Prix proposé, à valider avant envoi" }];
  for (const b of besoins(p, recettes)) lignes.push({ id: `r-${b.ligne.recetteId}`, libelle: b.ligne.recetteNom, type: "recette", qte: b.portions || 0, unite: "portion", prixUnitaire: null, total: null, note: "Compris dans la prestation" });
  return { reference, client: "", tel: "", lignes, conditions: "", dateCreation: aujourdHui, dateValidite: "", acomptePct: 30, statut: "brouillon",
    notes: `Créé depuis l'atelier prestations (${p.univers.map(u => UNIVERS[u]).join(", ")}${p.date ? `, prestation du ${p.date}` : ""}). Client, conditions et prix à compléter avant tout envoi.` };
}

// ── Cartes de menus et fiches produits illustrées (impression) ──
const esc = (s: string) => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
const LIB_ALLERGENES: Record<string, string> = { gluten: "gluten", crustaces: "crustacés", oeufs: "œufs", poissons: "poissons", arachides: "arachides", soja: "soja", lait: "lait", fruits_coque: "fruits à coque", celeri: "céleri", moutarde: "moutarde", sesame: "sésame", sulfites: "sulfites", lupin: "lupin", mollusques: "mollusques" };
const allergenesTexte = (r: Recette) => (r.allergenes && r.allergenes.length ? r.allergenes.map(a => LIB_ALLERGENES[a] || a).join(", ") : null);
export type OptionsCarte = { valide: boolean; afficherPrix: boolean; univers: Pole };
export function carteMenuHtml(p: Prestation, recettes: Recette[], o: OptionsCarte): string {
  const parId = new Map(recettes.map(r => [r.id, r]));
  const ordre: Role[] = ["piece_salee", "entree", "plat", "accompagnement", "piece_sucree", "dessert", "boisson", "article"];
  const sections = ordre.map(role => {
    const ls = p.lignes.filter(l => l.role === role); if (!ls.length) return "";
    return `<h2>${esc(ROLES[role])}</h2>` + ls.map(l => { const r = parId.get(l.recetteId); const a = r ? allergenesTexte(r) : null;
      return `<div class="plat"><div class="nom">${esc(r?.nom || l.recetteNom)}</div><div class="all">${a ? `Allergènes : ${esc(a)}` : "Allergènes : à renseigner avant diffusion"}</div></div>`; }).join("");
  }).join("");
  const prix = o.afficherPrix && p.prixVenteCentimes != null && p.convives > 0 ? `<div class="prix">${(p.prixVenteCentimes / p.convives / 100).toLocaleString("fr-FR", { style: "currency", currency: "EUR" })} par ${p.type === "coffret" ? "coffret" : "personne"}</div>` : "";
  const filigrane = o.valide ? "" : `<div class="brouillon">BROUILLON — À VALIDER</div>`;
  return `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>${esc(p.nom || TYPES[p.type])}</title><style>
@page{size:A5;margin:12mm}body{font-family:Georgia,serif;color:#2b2118;margin:0;position:relative}h1{text-align:center;font-size:22pt;margin:0 0 2mm}
.univers{text-align:center;font-size:10pt;letter-spacing:.2em;text-transform:uppercase;color:#8a6d3b}h2{font-size:12pt;border-bottom:1px solid #c9a96e;padding-bottom:1mm;margin:6mm 0 2mm;color:#8a6d3b}
.plat{margin:2mm 0}.nom{font-size:12pt}.all{font-size:8pt;color:#6b5a48}.prix{text-align:center;margin-top:8mm;font-size:13pt}
.pied{margin-top:8mm;font-size:7.5pt;color:#6b5a48;text-align:center}.brouillon{position:fixed;top:40%;left:0;right:0;text-align:center;font-size:28pt;color:rgba(200,0,0,.18);transform:rotate(-20deg)}</style></head><body>
${filigrane}<div class="univers">${esc(UNIVERS[o.univers])}</div><h1>${esc(p.nom || TYPES[p.type])}</h1>${p.date ? `<div class="univers">${esc(new Date(p.date + "T12:00:00Z").toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }))}</div>` : ""}
${sections}${prix}<div class="pied">Informations sur les allergènes disponibles sur demande. Document généré par Bellaïa, non publié.</div></body></html>`;
}
export function ficheProduitHtml(r: Recette, o: OptionsCarte & { prixCentimes?: number | null }): string {
  const a = allergenesTexte(r);
  const ingredients = (r.ingredients || []).map(i => i.nom).filter(Boolean).join(", ");
  return `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>${esc(r.nom)}</title><style>
@page{size:A6;margin:8mm}body{font-family:Georgia,serif;color:#2b2118;margin:0;position:relative}.univers{font-size:8pt;letter-spacing:.2em;text-transform:uppercase;color:#8a6d3b}
h1{font-size:16pt;margin:1mm 0 3mm}img{width:100%;max-height:45mm;object-fit:cover;border-radius:3mm}.vide{height:30mm;border:1px dashed #c9a96e;border-radius:3mm;display:flex;align-items:center;justify-content:center;font-size:8pt;color:#8a6d3b}
p{font-size:8.5pt;margin:2mm 0}.prix{font-size:12pt;margin-top:3mm}.brouillon{position:fixed;top:40%;left:0;right:0;text-align:center;font-size:18pt;color:rgba(200,0,0,.18);transform:rotate(-20deg)}</style></head><body>
${o.valide ? "" : `<div class="brouillon">BROUILLON — À VALIDER</div>`}<div class="univers">${esc(UNIVERS[o.univers])}</div><h1>${esc(r.nom)}</h1>
${r.photo ? `<img src="${esc(r.photo)}" alt="${esc(r.nom)}">` : `<div class="vide">Photo à ajouter dans la fiche</div>`}
<p><b>Ingrédients :</b> ${ingredients ? esc(ingredients) : "à renseigner"}</p><p><b>Allergènes :</b> ${a ? esc(a) : "à renseigner avant diffusion"}</p>
<p><b>Conservation :</b> ${r.conservation ? esc(r.conservation) : "à renseigner"}</p>
${o.afficherPrix && o.prixCentimes != null ? `<div class="prix">${(o.prixCentimes / 100).toLocaleString("fr-FR", { style: "currency", currency: "EUR" })}</div>` : ""}</body></html>`;
}
