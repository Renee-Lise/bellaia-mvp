// ═══════════════════════════════════════════════════════════
// Bellaïa Guardian : veille de conformité réglementaire et sanitaire des produits (règles pures, sans réseau).
// Principes non négociables (consigne de la fondatrice du 12/12/2026) :
//  - l'absence de rappel retrouvé ne prouve PAS la conformité ;
//  - un produit suspendu, en alerte ou rappelé n'est JAMAIS réactivé automatiquement ;
//  - seul le statut « conforme selon les contrôles documentés », validé par une personne, autorise la vente ;
//  - aucune ancienne composition ni allégation d'un produit en alerte n'est republiée.
// ═══════════════════════════════════════════════════════════

export type StatutConformite = "a_verifier" | "conforme_documente" | "informations_manquantes" | "alerte_sanitaire" | "vente_suspendue" | "produit_rappele";
export const LIBELLE_CONFORMITE: Record<StatutConformite, string> = {
  a_verifier: "À vérifier",
  conforme_documente: "Conforme selon les contrôles documentés",
  informations_manquantes: "Informations manquantes",
  alerte_sanitaire: "Alerte sanitaire",
  vente_suspendue: "Vente suspendue",
  produit_rappele: "Produit rappelé",
};
/** Statuts qui interdisent toute commercialisation et toute réactivation automatique. */
export const STATUTS_BLOQUANTS: StatutConformite[] = ["alerte_sanitaire", "vente_suspendue", "produit_rappele"];

export type SourceOfficielle = { autorite: string; pays: "FR" | "US" | "UE" | "autre"; url: string; nature: "rappel" | "avertissement" | "autre"; date?: string | null; relue?: boolean };
export type FicheConformite = {
  cle: string;
  reference: string | null;           // référence exacte (EAN, code fournisseur)
  nom: string;
  marque: string | null;
  fabricant: string | null;
  fournisseur: string | null;
  lot: string | null;
  composition: string | null;         // jamais republiée tant que le statut est bloquant
  documents: string[];                // documents de conformité (fiche technique, déclaration, analyse…)
  informationsReglementaires: string | null;
  derniereVerification: string | null; // ISO
  sources: SourceOfficielle[];
  alertes: { resume: string; substances?: string[]; source: string }[];
  /** Décision humaine explicite (suspension manuelle ou validation documentée). */
  decision?: { statut: "vente_suspendue" | "conforme_documente"; par: string; le: string; motif: string } | null;
  pole?: string;
};

export const CHAMPS_REQUIS: (keyof FicheConformite)[] = ["reference", "marque", "fabricant", "fournisseur", "lot", "composition", "informationsReglementaires", "derniereVerification"];
/** Une vérification documentée vaut 12 mois au plus ; au-delà, retour à « À vérifier ». */
export const VALIDITE_VERIFICATION_JOURS = 365;

export function champsManquants(f: FicheConformite): string[] {
  const m = CHAMPS_REQUIS.filter(k => { const v = f[k]; return v == null || (typeof v === "string" && !v.trim()); }).map(String);
  if (!f.documents.length) m.push("documents");
  return m;
}

/** Statut calculé. L'ordre est celui de la gravité : rappel > alerte > suspension > manque > validation > à vérifier. */
export function statutConformite(f: FicheConformite, maintenant: string): StatutConformite {
  if (f.sources.some(s => s.nature === "rappel")) return "produit_rappele";
  if (f.alertes.length || f.sources.some(s => s.nature === "avertissement")) return "alerte_sanitaire";
  if (f.decision?.statut === "vente_suspendue") return "vente_suspendue";
  if (champsManquants(f).length) return "informations_manquantes";
  if (f.decision?.statut === "conforme_documente") {
    const age = (+new Date(maintenant) - +new Date(f.derniereVerification || 0)) / 86_400_000;
    return age >= 0 && age <= VALIDITE_VERIFICATION_JOURS ? "conforme_documente" : "a_verifier";
  }
  // Recherche sans résultat ≠ conformité : sans validation documentée, on reste « À vérifier ».
  return "a_verifier";
}

export const venteAutorisee = (f: FicheConformite, maintenant: string) => statutConformite(f, maintenant) === "conforme_documente";

/** Changement de statut demandé. Aucune sortie d'un statut bloquant sans décision humaine ET nouvelle preuve. */
export function transitionAutorisee(de: StatutConformite, vers: StatutConformite, o: { humaine: boolean; nouvellePreuve?: boolean }): { ok: boolean; raison?: string } {
  if (de === vers) return { ok: true };
  if (!o.humaine && STATUTS_BLOQUANTS.includes(de)) return { ok: false, raison: "Un produit suspendu, en alerte ou rappelé n'est jamais réactivé automatiquement." };
  if (!o.humaine && vers === "conforme_documente") return { ok: false, raison: "La conformité documentée exige une validation par une personne." };
  if (STATUTS_BLOQUANTS.includes(de) && !o.nouvellePreuve) return { ok: false, raison: "Une nouvelle preuve documentaire est requise pour lever un blocage." };
  if (de === "produit_rappele" && vers === "conforme_documente") return { ok: false, raison: "Un produit rappelé ne redevient pas conforme : seul un autre produit (référence ou lot différent, documenté) peut l'être." };
  return { ok: true };
}

// ── Liste de surveillance : références à ne jamais proposer à la vente sans vérification réglementaire du produit exact ──
// Sources transmises par la fondatrice le 12/12/2026 (recherche effectuée hors de Bellaïa). relue:false = page officielle non relue depuis
// Bellaïa (rappel.conso.gouv.fr et fda.gov hors du réseau autorisé de la session du 12/12). Les champs non confirmés restent nuls.
export const SURVEILLANCE: FicheConformite[] = [
  { cle: "black_horse_vital_honey", reference: null, nom: "Black Horse Vital Honey", marque: "Black Horse", fabricant: null, fournisseur: null, lot: null, composition: null, documents: [], informationsReglementaires: null, derniereVerification: null, pole: "BSH",
    sources: [
      { autorite: "RappelConso (DGCCRF)", pays: "FR", url: "https://rappel.conso.gouv.fr/fiche-rappel/1583/Interne", nature: "rappel", relue: false },
      { autorite: "RappelConso (DGCCRF)", pays: "FR", url: "https://rappel.conso.gouv.fr/fiche-rappel/18940/Interne", nature: "rappel", relue: false },
    ],
    alertes: [{ resume: "Rappels publiés en France pour ce produit (substance médicamenteuse non déclarée selon la fondatrice).", source: "https://rappel.conso.gouv.fr/fiche-rappel/1583/Interne" }] },
  { cle: "pink_pussycat", reference: null, nom: "Pink Pussycat (miel, chocolat et autres produits de la marque)", marque: "Pink Pussycat", fabricant: null, fournisseur: null, lot: null, composition: null, documents: [], informationsReglementaires: null, derniereVerification: null, pole: "BSH",
    sources: [{ autorite: "FDA", pays: "US", url: "https://www.fda.gov/drugs/medication-health-fraud-notifications/pink-pussycat-brand-products-may-be-harmful-due-hidden-drug-ingredients", nature: "avertissement", relue: false }],
    alertes: [{ resume: "Avertissement de la FDA : produits de la marque pouvant contenir des ingrédients médicamenteux cachés.", source: "https://www.fda.gov/drugs/medication-health-fraud-notifications/pink-pussycat-brand-products-may-be-harmful-due-hidden-drug-ingredients" }] },
  { cle: "rhino_choco_vip_10x", reference: null, nom: "Rhino Choco VIP 10X", marque: "Rhino", fabricant: null, fournisseur: null, lot: null, composition: null, documents: [], informationsReglementaires: null, derniereVerification: null, pole: "BSH",
    sources: [{ autorite: "FDA", pays: "US", url: "https://www.fda.gov/safety/recalls-market-withdrawals-safety-alerts/usa-less-co-recalling-rhino-choco-vip-10x-due-undeclared-tadalafil", nature: "rappel", relue: false }],
    alertes: [{ resume: "Rappel aux États-Unis : tadalafil non déclaré.", substances: ["tadalafil"], source: "https://www.fda.gov/safety/recalls-market-withdrawals-safety-alerts/usa-less-co-recalling-rhino-choco-vip-10x-due-undeclared-tadalafil" }] },
  { cle: "miel_vital_honey", reference: null, nom: "Miel « Vital Honey » (produit exact à identifier)", marque: null, fabricant: null, fournisseur: null, lot: null, composition: null, documents: [], informationsReglementaires: null, derniereVerification: null, pole: "BSH",
    sources: [], alertes: [],
    decision: { statut: "vente_suspendue", par: "fondatrice", le: "2026-12-12", motif: "Même famille que des produits rappelés ; vente bloquée jusqu'à la vérification réglementaire du produit exact." } },
];

/**
 * Détection des références surveillées (noms de produits, catalogue, supports Print Studio, dictée).
 * RÈGLE UNIQUE, reproduite à l'identique dans la base (migration 0171, guardian_reference_surveillee) :
 * - normalisation : formes compatibles (NFKC), accents retirés, minuscules, caractères cyrilliques ou grecs
 *   d'apparence latine ramenés au latin, tout le reste (tirets, points, espaces invisibles) retiré ;
 * - substitutions courantes de contournement tolérées (1 pour l ou i, 0 pour o, 3 pour e, 4 pour a) ;
 * - pas de blocage arbitraire : « Rhino » seul, « rhinocéros en chocolat », « miel vitalité » restent autorisés.
 */
const HOMOGLYPHES: Record<string, string> = { "а": "a", "е": "e", "о": "o", "р": "p", "с": "c", "х": "x", "у": "y", "і": "i", "к": "k", "т": "t", "н": "h", "в": "b", "м": "m", "ѕ": "s", "ο": "o", "α": "a", "ν": "v", "ι": "i", "κ": "k", "ρ": "p", "τ": "t", "υ": "u" };
export function normaliserGuardian(texte: string): { espace: string; compact: string } {
  const x = (texte || "").normalize("NFKC").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[\u0370-\u03ff\u0400-\u04ff]/g, ch => HOMOGLYPHES[ch] ?? ch);
  const espace = x.replace(/[^a-z0-9]+/g, " ").trim();
  return { espace, compact: espace.replace(/ /g, "") };
}
const REGLES: [string, (e: string, c: string) => boolean][] = [
  ["black_horse_vital_honey", (_e, c) => /b[l1i][a4]ckh[o0]rs[e3]/.test(c)],
  ["pink_pussycat", (_e, c) => /p[i1l]nkp[uv]ss[yi1]?c[a4]t/.test(c) || (/p[uv]ss[yi1]?c[a4]t/.test(c) && /(m[i1][e3]l|h[o0]n[e3]y|ch[o0]c[o0])/.test(c))],
  ["rhino_choco_vip_10x", (e, c) => /rh[i1]n[o0]ch[o0]c[o0](?!l[a4]t)/.test(c) || (/(^| )rh[i1]n[o0]( |$)/.test(e) && /(^| )v[i1]p( |$)/.test(e))],
  ["miel_vital_honey", (_e, c) => /v[i1l]t[a4]lh[o0]n[e3]y/.test(c) || /m[i1][e3]lv[i1l]t[a4]l(?![a-z])/.test(c)],
];

/** Fiches de surveillance concernées par un texte (nom de produit, composition de coffret, commande vocale…). */
export function referencesSurveillees(texte: string): FicheConformite[] {
  const { espace, compact } = normaliserGuardian(texte);
  return REGLES.filter(([, f]) => f(espace, compact)).map(([cle]) => SURVEILLANCE.find(f => f.cle === cle)!);
}

/** Contrôle d'une proposition de commercialisation (produit, coffret, support imprimé). */
export function controlerProposition(textes: string[], maintenant: string): { autorisee: boolean; blocages: { fiche: string; statut: StatutConformite; motif: string }[] } {
  const vus = new Map<string, FicheConformite>();
  for (const t of textes) for (const f of referencesSurveillees(t)) vus.set(f.cle, f);
  const blocages = [...vus.values()].map(f => {
    const statut = statutConformite(f, maintenant);
    return { fiche: f.nom, statut, motif: `${LIBELLE_CONFORMITE[statut]} : commercialisation bloquée en attendant la vérification réglementaire du produit exact.` };
  }).filter(b => b.statut !== "conforme_documente");
  return { autorisee: blocages.length === 0, blocages };
}

/** Synthèse pour le tableau Guardian. */
export function syntheseConformite(fiches: FicheConformite[], maintenant: string) {
  const parStatut = {} as Record<StatutConformite, number>;
  for (const s of Object.keys(LIBELLE_CONFORMITE) as StatutConformite[]) parStatut[s] = 0;
  const lignes = fiches.map(f => ({ cle: f.cle, nom: f.nom, statut: statutConformite(f, maintenant), manquants: champsManquants(f), sources: f.sources }));
  for (const l of lignes) parStatut[l.statut]++;
  const bloques = lignes.filter(l => STATUTS_BLOQUANTS.includes(l.statut)).length;
  return { lignes, parStatut, bloques, venteAutorisee: lignes.filter(l => l.statut === "conforme_documente").length };
}
