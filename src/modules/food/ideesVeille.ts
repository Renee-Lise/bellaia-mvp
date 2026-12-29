// ═══════════════════════════════════════════════════════════
// Atelier culinaire — espace distinct « Idées à développer » et « Veille commerciale ».
//  • Une idée n'est PAS une recette : aucune formule, aucun grammage ; elle n'entre jamais dans food_recettes
//    tant que la fondatrice n'a pas saisi une fiche technique complète et confirmé sa création (brouillon).
//  • La veille (prix et menus de tiers) reste séparée des tarifs Bella'Studio : jamais copiée dans un prix,
//    jamais convertie quand la devise est incertaine, jamais publiée.
//  • Marques tierces : trace d'inspiration seulement, jamais reprises dans un nom de fiche.
// Règles pures, sans réseau ni IA.
// ═══════════════════════════════════════════════════════════
import type { Recette, UniteMesure, CategorieRecette } from "./foodTypes";
import { EXCLUS, A_VERIFIER, normaliser, polesDe, POLES, coutRevient, marge, categorieDe, unite, type Pole, type Prix, type LigneCalc } from "./lotsRecettes";
import { ALLERGENES, analyserRecette } from "../../lib/allergenes";

export type Famille = "genoise" | "briochette" | "salade_fruits" | "menu_evenementiel" | "boisson" | "autre";
export const FAMILLES: Record<Famille, string> = { genoise: "Génoises", briochette: "Briochettes", salade_fruits: "Salades de fruits", menu_evenementiel: "Menus événementiels", boisson: "Boissons", autre: "Autres" };
export const famille = (titre: string, categorie = ""): Famille => {
  const t = normaliser(`${categorie} ${titre}`);
  if (/genoise|biscuit roule/.test(t)) return "genoise";
  if (/brioch/.test(t)) return "briochette";
  if (/salade fruits/.test(t)) return "salade_fruits";
  if (/menu|buffet|brunch|entrees froides|garniture|evenement|traiteur/.test(t)) return "menu_evenementiel";
  if (/cocktail|mocktail|boisson|smoothie/.test(t)) return "boisson";
  return "autre";
};

export type Eligibilite = "a_etudier" | "a_verifier" | "non_eligible";
export const MARQUE = /\b(sprite|coca[- ]?cola|fanta|schweppes|nutella|ferrero( rocher)?|raffaello|kinder|oreo|smarties|haribo|bounty|twix|kit ?kat|lotus|m&m'?s)\b/i;
const CHARCUTERIE = /charcuteries?|viandes? froides?/i; // espèce non précisée : non éligible en l'état

export function controlerTitre(titre: string, eligSource?: string, note?: string): { eligibilite: Eligibilite; motifs: string[] } {
  const motifs: string[] = [];
  const ex = EXCLUS.exec(titre.replace(/vinaigre (de |d')?\S+/gi, "").replace(/\b(sans alcool|virgin)\b/gi, ""));
  if (ex) motifs.push(`Produit exclu : ${ex[0]}`);
  if (CHARCUTERIE.test(titre)) motifs.push("Charcuterie d'espèce non précisée : exclue en l'état");
  if (/non_eligible/.test(eligSource || "")) motifs.push("Marquée non éligible par la préparation du lot");
  const nonElig = motifs.length > 0;
  for (const [re, msg] of A_VERIFIER) if (re.test(titre)) motifs.push(msg);
  if (/cru\b|tartare|ceviche/i.test(titre)) motifs.push("Poisson cru : procédé professionnel à valider");
  if (MARQUE.test(titre) && !motifs.some(m => m.startsWith("Marque tierce"))) motifs.push("Marque tierce : trace d'inspiration seulement, renommer avant toute fiche");
  if (note && /à vérifier|a verifier|à confirmer|valider/i.test(note) && !nonElig) motifs.push(`Note source : ${note}`);
  return { eligibilite: nonElig ? "non_eligible" : motifs.length || /a_verifier/.test(eligSource || "") ? "a_verifier" : "a_etudier", motifs };
}

// ── Idées (sans formule) ──────────────────────────────────────
export type Idee = {
  ref: string; lot: string; titre: string; famille: Famille; categorie: string; poles: Pole[];
  composantsCites: string[]; note: string; sources: string[]; eligibilite: Eligibilite; motifs: string[];
  // Idée dérivée d'une fiche source (variante sans formule distincte, ou adaptation d'une fiche refusée) : source intacte.
  origine?: { type: "variante" | "adaptation"; ref: string; titreSource: string; substitutions?: { produit: string; par: string }[] };
};
// ── Veille (prix et intitulés de tiers) ───────────────────────
export type Veille = {
  ref: string; lot: string; titre: string; famille: Famille; categorie: string; poles: Pole[];
  prixEur: number | null;                 // prix observé en euros, seulement si la source le donne en euros
  prixSource: number | null; uniteSource: string | null; deviseIso: string | null; // ex. 6590 « frs », devise inconnue
  conditionnement: string | null; date: string | null; historique: boolean; source: string;
  eligibilite: Eligibilite; motifs: string[]; forfait: boolean;
};
export type Inspiration = { type: "idees" | "veille"; lot: string; idees: Idee[]; veille: Veille[] };

const txt = (x: any) => (x == null ? "" : String(x));
export function lireInspiration(texte: string): Inspiration {
  const d = JSON.parse(texte);
  if (!d || typeof d.lot !== "string") throw new Error("Fichier non reconnu : « lot » manquant.");
  if (Array.isArray(d.recettes)) throw new Error("Ce fichier est un lot de recettes : utilisez « Lots de recettes structurés ».");
  const srcNom = (s: any) => txt(s?.titre || s?.attribution || s?.source || s);
  if (Array.isArray(d.idees)) {
    const idees: Idee[] = d.idees.map((i: any) => {
      if (!i?.ref_idee || !i?.titre) throw new Error("Chaque idée doit avoir « ref_idee » et « titre ».");
      // Une idée qui porterait une formule n'est pas une idée : refus plutôt qu'import silencieux.
      if (i.ingredients || i.quantites || i.methode) throw new Error(`${i.ref_idee} contient une formule : à importer comme recette, pas comme idée.`);
      const c = controlerTitre(i.titre, i.eligibilite || i.statut, i.note);
      return { ref: i.ref_idee, lot: d.lot, titre: i.titre, famille: famille(i.titre, i.categorie), categorie: txt(i.categorie), poles: polesDe({ titre: i.titre, categorie: i.categorie, pole_suggere: i.pole_suggere }),
        composantsCites: Array.isArray(i.composants_cites_dans_intitule) ? i.composants_cites_dans_intitule : [], note: txt(i.note),
        sources: (i.sources || []).map((s: any) => `${txt(s.source)}${s.numero_source != null ? `#${s.numero_source}` : ""}`), eligibilite: c.eligibilite, motifs: c.motifs };
    });
    return { type: "idees", lot: d.lot, idees, veille: [] };
  }
  if (Array.isArray(d.observations) || Array.isArray(d.observation_prix)) {
    const hist = /historique/.test(txt(d.type)) || (d.date_menu && Number(String(d.date_menu).slice(0, 4)) < new Date().getFullYear() - 1);
    const src = d.source ? srcNom(d.source) : "";
    const une = (o: any, forfait: boolean): Veille => {
      if (!o?.ref_veille || !o?.titre) throw new Error("Chaque observation doit avoir « ref_veille » et « titre ».");
      const c = controlerTitre(o.titre, o.eligibilite, o.note);
      const eur = typeof o.prix_observe_eur === "number" ? o.prix_observe_eur : null;
      return { ref: o.ref_veille, lot: d.lot, titre: o.titre, famille: forfait || hist ? "menu_evenementiel" : famille(o.titre, o.categorie), categorie: txt(o.categorie || (forfait ? "Forfait" : "")),
        poles: hist || forfait ? Array.from(new Set<Pole>([...polesDe({ titre: o.titre, categorie: o.categorie, pole_suggere: o.pole_suggere }), "bellaevents"])) : polesDe({ titre: o.titre, categorie: o.categorie, pole_suggere: o.pole_suggere }),
        prixEur: eur, prixSource: typeof o.prix_source === "number" ? o.prix_source : eur, uniteSource: o.unite_monetaire_source || (eur != null ? "EUR" : null),
        deviseIso: o.devise_iso || (eur != null ? "EUR" : null), conditionnement: o.conditionnement_source || null, date: o.date_tarif || d.date_menu || null,
        historique: !!hist, source: src || txt(o.source), eligibilite: c.eligibilite,
        motifs: [...c.motifs, ...(o.devise_iso == null && o.prix_source != null && eur == null ? [`Devise « ${o.unite_monetaire_source || "?"} » à vérifier : aucune conversion`] : [])], forfait };
    };
    const veille = [...(d.observations || []).map((o: any) => une(o, false)), ...(d.observation_prix || []).map((o: any) => une(o, true))];
    return { type: "veille", lot: d.lot, idees: [], veille };
  }
  throw new Error("Fichier non reconnu : ni « idees » ni « observations ».");
}

// Fusion idempotente (clé = référence) : un second chargement ne duplique rien.
export function fusionner<T extends { ref: string }>(existant: T[], nouveaux: T[]): { liste: T[]; ajoutes: number; deja: number } {
  const m = new Map(existant.map(x => [x.ref, x])); let ajoutes = 0, deja = 0;
  for (const n of nouveaux) { if (m.has(n.ref)) deja++; else { m.set(n.ref, n); ajoutes++; } }
  return { liste: Array.from(m.values()), ajoutes, deja };
}

// Prix concurrents : lecture SEULE à côté des tarifs Bella'Studio (jamais écrits dans un tarif).
export function comparerVeille(v: Veille, tarifBellaCentimes: number | null): { lecture: string; ecartPct: number | null } {
  if (v.prixEur == null) return { lecture: v.prixSource != null ? `${v.prixSource} ${v.uniteSource || ""} (devise non vérifiée, non comparable)`.trim() : "Sans prix (intitulé seulement)", ecartPct: null };
  const base = `${v.prixEur.toFixed(2).replace(".", ",")} € observé${v.historique ? " (historique)" : ""}${v.conditionnement ? ` · ${v.conditionnement}` : ""}`;
  if (tarifBellaCentimes == null || v.historique) return { lecture: base, ecartPct: null };
  return { lecture: base, ecartPct: Math.round((tarifBellaCentimes / 100 - v.prixEur) / v.prixEur * 1000) / 10 };
}

// ── Idée → fiche technique complète (brouillon, après confirmation) ──
export type LigneFiche = { nom: string; quantite: number | null; unite: UniteMesure; prix: Prix | null };
export type SaisieFiche = {
  nom: string; rendement: number | null; lignes: LigneFiche[]; etapes: string[];
  allergenes: string[]; allergenesVerifies: boolean;   // case cochée par la fondatrice, même si aucun allergène
  prixVenteCentimes: number | null; poles: Pole[]; conservation?: string;
  // Coûts complémentaires (saisis, jamais déduits) et procédé.
  emballageCentimesParPortion?: number | null;   // boîte, étiquette, couverts…
  productionMinutes?: number | null;             // temps de travail actif pour tout le rendement
  tauxHoraireCentimes?: number | null;           // coût horaire retenu par la fondatrice
  autresCoutsCentimes?: number | null;           // énergie, location… pour tout le rendement
  tempsPrepa?: number | null; tempsCuisson?: number | null; temperature?: number | null;
};
export type EvaluationFiche = {
  coutTotal: number | null;            // matières, tout le rendement
  coutMatierePortion: number | null; coutEmballagePortion: number | null; coutProductionPortion: number | null;
  coutPortion: number | null;          // coût de revient par portion (matières + emballage + production connus)
  partiel: boolean;                    // emballage ou production non renseignés : coût de revient partiel
  margeCentimes: number | null; tauxPct: number | null; coefficient: number | null;
  motifs: string[]; avertissements: string[]; complete: boolean;
};
export function evaluerFiche(s: SaisieFiche): EvaluationFiche {
  const motifs: string[] = [];
  if (!s.nom.trim()) motifs.push("Nom de la fiche manquant");
  if (MARQUE.test(s.nom)) motifs.push("Nom contenant une marque tierce : renommer");
  const ex = EXCLUS.exec(s.nom.replace(/\b(sans alcool|virgin)\b/gi, ""));
  if (ex) motifs.push(`Produit exclu dans le nom : ${ex[0]}`);
  if (!(s.rendement && s.rendement > 0)) motifs.push("Rendement (nombre de portions) manquant");
  if (!s.lignes.length) motifs.push("Aucun ingrédient");
  for (const l of s.lignes) {
    if (!l.nom.trim()) motifs.push("Ingrédient sans nom");
    else if (EXCLUS.test(l.nom.replace(/vinaigre (de |d')?\S+/gi, ""))) motifs.push(`Produit exclu : ${l.nom}`);
    if (!(l.quantite && l.quantite > 0)) motifs.push(`Grammage manquant : ${l.nom || "?"}`);
  }
  if (!s.etapes.filter(e => e.trim()).length) motifs.push("Étapes de fabrication manquantes");
  if (!s.allergenesVerifies) motifs.push("Allergènes à vérifier et cocher");
  const inconnus = s.allergenes.filter(a => !ALLERGENES.some(x => x.code === a));
  if (inconnus.length) motifs.push(`Allergène inconnu : ${inconnus.join(", ")}`);
  const lignes: LigneCalc[] = s.lignes.map(l => ({ nom: l.nom, unite: l.unite, quantite: l.quantite && l.quantite > 0 ? l.quantite : null }));
  const prix: Record<string, Prix> = {}; for (const l of s.lignes) if (l.prix && l.prix.centimes >= 0 && l.prix.pour > 0) prix[normaliser(l.nom)] = l.prix;
  const c = coutRevient(lignes, prix);
  for (const m of c.manquants) if (/prix|unités/.test(m)) motifs.push(`Coût incalculable : ${m}`);
  const rend = s.rendement && s.rendement > 0 ? s.rendement : null;
  const coutMatierePortion = c.centimes != null && rend ? Math.round(c.centimes / rend) : null;
  const avertissements: string[] = [];
  const emb = s.emballageCentimesParPortion != null && s.emballageCentimesParPortion >= 0 ? Math.round(s.emballageCentimesParPortion) : null;
  if (emb == null) avertissements.push("Coût d'emballage non renseigné (0 si vente sur place)");
  const mo = s.productionMinutes != null && s.productionMinutes >= 0 && s.tauxHoraireCentimes != null && s.tauxHoraireCentimes >= 0 ? s.productionMinutes * s.tauxHoraireCentimes / 60 : null;
  if (mo == null) avertissements.push("Coût de production non renseigné (temps de travail et taux horaire)");
  const prod = mo != null && rend ? Math.round((mo + Math.max(0, s.autresCoutsCentimes || 0)) / rend) : null;
  if (!s.conservation?.trim()) avertissements.push("Conservation à définir puis valider (sanitaire)");
  const partiel = emb == null || prod == null;
  const coutPortion = coutMatierePortion == null ? null : coutMatierePortion + (emb || 0) + (prod || 0);
  if (s.prixVenteCentimes == null || s.prixVenteCentimes <= 0) motifs.push("Prix de vente proposé manquant");
  // Coût de revient partiel (emballage ou production inconnus) : marge « à calculer », jamais calculée sur 0 €.
  const m = partiel ? { margeCentimes: null, tauxPct: null } : marge(s.prixVenteCentimes, coutPortion);
  // Vente à perte certaine même sur coût partiel : les seuls coûts connus dépassent déjà le prix.
  if ((m.margeCentimes != null && m.margeCentimes < 0) || (partiel && coutPortion != null && s.prixVenteCentimes != null && s.prixVenteCentimes > 0 && s.prixVenteCentimes < coutPortion)) motifs.push("Prix de vente inférieur au coût de revient");
  return { coutTotal: c.centimes, coutMatierePortion, coutEmballagePortion: emb, coutProductionPortion: prod, coutPortion, partiel,
    margeCentimes: m.margeCentimes, tauxPct: m.tauxPct,
    coefficient: !partiel && coutPortion && s.prixVenteCentimes ? Math.round(s.prixVenteCentimes / coutPortion * 100) / 100 : null,
    motifs: Array.from(new Set(motifs)), avertissements, complete: motifs.length === 0 };
}

// ── Assistance à la fiche technique (déterministe, sans IA, tout reste modifiable) ──
// Jamais un dosage inventé : seulement des signalements à partir de ce que la fondatrice a saisi.
export const COEFFICIENTS = [2.5, 3, 3.5, 4];
export type Assistance = {
  allergenesSuggeres: { code: string; libelle: string; raison: string }[];   // le nom évoque l'allergène : à vérifier
  prixProposes: { coefficient: number; centimes: number }[];                  // propositions, jamais un tarif
  positionnement: { n: number; min: number; mediane: number; max: number; refs: string[] } | null; // € observés chez des tiers
  echelle: { portions: number; lignes: { nom: string; quantite: number | null; unite: UniteMesure }[] } | null;
  courses: { nom: string; quantite: number; unite: "g" | "ml" | "piece" }[];  // pour les portions visées, en unités de base
  remarques: string[];
};
export function assister(s: SaisieFiche, ev: EvaluationFiche, veille: Veille[], fam: Famille, portionsCible?: number | null): Assistance {
  const an = analyserRecette(s.lignes.filter(l => l.nom.trim()).map(l => ({ nom: l.nom })) as any);
  const allergenesSuggeres = an.allergenes.filter(a => a.raisons.some(r => /évoque/.test(r)) && !s.allergenes.includes(a.code))
    .map(a => ({ code: a.code, libelle: ALLERGENES.find(x => x.code === a.code)!.libelle, raison: a.raisons.find(r => /évoque/.test(r))! }));
  const prixProposes = ev.coutPortion ? COEFFICIENTS.map(k => ({ coefficient: k, centimes: Math.round(ev.coutPortion! * k / 10) * 10 })) : [];
  const comparables = veille.filter(v => v.prixEur != null && !v.historique && !v.forfait && v.eligibilite !== "non_eligible" && v.famille === fam);
  const prix = comparables.map(v => Math.round(v.prixEur! * 100)).sort((a, b) => a - b);
  const positionnement = prix.length ? { n: prix.length, min: prix[0], mediane: prix.length % 2 ? prix[(prix.length - 1) / 2] : Math.round((prix[prix.length / 2 - 1] + prix[prix.length / 2]) / 2), max: prix[prix.length - 1], refs: comparables.map(v => v.ref) } : null;
  const remarques: string[] = [];
  let echelle: Assistance["echelle"] = null; const courses: Assistance["courses"] = [];
  if (portionsCible && portionsCible > 0) {
    if (!(s.rendement && s.rendement > 0)) remarques.push("Mise à l'échelle impossible : rendement non renseigné");
    else {
      const k = portionsCible / s.rendement;
      echelle = { portions: portionsCible, lignes: s.lignes.map(l => ({ nom: l.nom, unite: l.unite, quantite: l.quantite && l.quantite > 0 ? Math.round(l.quantite * k * 100) / 100 : null })) };
      const agr = new Map<string, { nom: string; quantite: number; unite: "g" | "ml" | "piece" }>();
      for (const l of echelle.lignes) {
        const u = unite(l.unite); if (l.quantite == null || !u?.base) { remarques.push(`Liste de courses : quantité ou unité inconnue pour ${l.nom || "?"}`); continue; }
        const cle = `${normaliser(l.nom)}|${u.base}`; const x = agr.get(cle) || { nom: l.nom.trim(), quantite: 0, unite: u.base };
        x.quantite = Math.round((x.quantite + l.quantite * u.facteur) * 100) / 100; agr.set(cle, x);
      }
      courses.push(...agr.values());
    }
  }
  if (positionnement && ev.coutPortion && positionnement.mediane < ev.coutPortion) remarques.push("La médiane des prix observés est inférieure à votre coût de revient : revoir la recette, la portion ou le positionnement");
  return { allergenesSuggeres, prixProposes, positionnement, echelle, courses, remarques };
}

export const TAG_IDEE = (ref: string) => `idee:${ref}`;
export function ficheDepuisIdee(idee: Pick<Idee, "ref" | "titre" | "categorie" | "sources" | "motifs"> & { origine?: Idee["origine"] }, s: SaisieFiche): { ok: boolean; motifs: string[]; recette?: Partial<Recette> } {
  const e = evaluerFiche(s);
  if (!e.complete) return { ok: false, motifs: e.motifs };
  const cat: CategorieRecette = categorieDe({ ref_import: idee.ref, titre: s.nom, categorie: idee.categorie });
  return { ok: true, motifs: [], recette: {
    nom: s.nom.trim(), categorie: cat, statut: "brouillon", nbParts: s.rendement!, difficulte: 3, tempsPrepa: s.tempsPrepa || 0, tempsCuisson: s.tempsCuisson || 0,
    ...(s.temperature ? { temperature: s.temperature } : {}), ...(s.productionMinutes != null ? { tempsProduction: s.productionMinutes } : {}),
    ...(e.coutEmballagePortion != null ? { coutConsommables: e.coutEmballagePortion / 100 } : {}),
    ingredients: s.lignes.map((l, k) => ({ id: `${idee.ref}-${k + 1}`, nom: l.nom.trim(), quantite: l.quantite!, unite: l.unite,
      notes: l.prix ? `prix d'achat saisi : ${(l.prix.centimes / 100).toFixed(2)} € / ${l.prix.pour} ${l.prix.unite}` : undefined })),
    etapes: s.etapes.filter(x => x.trim()), allergenes: s.allergenes.map(a => ALLERGENES.find(x => x.code === a)!.libelle),
    coutMatiere: e.coutTotal! / 100, prixRevient: e.coutPortion! / 100, prixConseille: s.prixVenteCentimes! / 100,
    margeEstimee: e.tauxPct ?? undefined, conservation: s.conservation?.trim() ? `${s.conservation.trim()} (à valider)` : undefined,
    source: `Idée ${idee.ref} (inspiration ${idee.sources.join(", ") || "privée"}, non revendiquée) — fiche développée par la fondatrice`,
    sourceType: "document", dateImport: new Date().toISOString().slice(0, 10),
    tags: [TAG_IDEE(idee.ref), "fiche_technique", "a_valider", "prix_propose_non_valide", "difficulte_a_renseigner", ...(e.partiel ? ["cout_revient_partiel"] : []), ...s.poles.map(p => `pole:${p}`)],
    notes: ["Fiche technique issue d'une idée — brouillon privé à valider (essai, sanitaire, étiquetage) avant toute fabrication ou vente.",
      "Prix de vente : PROPOSITION non validée ; aucun tarif ni catalogue modifié. Dosages saisis : recette NON testée tant que l'essai n'est pas validé.",
      `Coût de revient par portion : matières ${(e.coutMatierePortion! / 100).toFixed(2)} €, emballage ${e.coutEmballagePortion == null ? "non renseigné" : `${(e.coutEmballagePortion / 100).toFixed(2)} €`}, production ${e.coutProductionPortion == null ? "non renseignée" : `${(e.coutProductionPortion / 100).toFixed(2)} €`}${e.partiel ? " (coût partiel)" : ""}.`,
      ...(idee.origine ? [`${idee.origine.type === "variante" ? "Variante" : "Adaptation"} de ${idee.origine.ref} (« ${idee.origine.titreSource} ») : source privée intacte.`] : []),
      `Univers : ${s.poles.map(p => POLES[p]).join(", ") || "à choisir"}.`,
      ...idee.motifs.map(m => `[À VÉRIFIER] ${m}`)].join("\n"),
  } };
}
