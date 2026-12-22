// ═══════════════════════════════════════════════════════════
// Bellaïa One — règles pures de l'accueil simplifié (APERÇU PRIVÉ, non déployé).
// Tests : tests/unit/t_bellaia_one.js
//
// Principes (cahier des charges Bellaïa One, 15/12/2026) :
// - quatre entrées : Créer · Gérer · Organiser · Développer ;
// - trois modes d'AFFICHAGE (Essentiel, Professionnel, Expert). Un mode n'est JAMAIS un rôle de sécurité :
//   il ne fait que masquer des raccourcis. Les droits restent ceux de la base (RLS) et de mes_acces ;
// - aucune fonction retirée : chaque écran existant reste joignable (navigation Signature inchangée) ;
// - réutilisation : libellés et détails viennent du catalogue existant (signature/navigation.ts).
// ═══════════════════════════════════════════════════════════

import { HUBS, POLES, ESPACES_ACCUEIL, PAGES_SIGNATURE, pagesJoignables, type Lien } from "../signature/navigation";

export type Mode = "essentiel" | "professionnel" | "expert";
export const MODES: { id: Mode; libelle: string; detail: string }[] = [
  { id: "essentiel", libelle: "Essentiel", detail: "Le strict nécessaire du quotidien" },
  { id: "professionnel", libelle: "Professionnel", detail: "Gestion complète de l'activité" },
  { id: "expert", libelle: "Expert", detail: "Tous les outils, réglages et diagnostics" },
];
const RANG: Record<Mode, number> = { essentiel: 1, professionnel: 2, expert: 3 };
export const CLE_MODE = "bellaia-one-mode";

export type EntreeId = "creer" | "gerer" | "organiser" | "developper";
export type Raccourci = { page: string; niveau: 1 | 2 | 3; libelle?: string; detail?: string };
export type Entree = { id: EntreeId; libelle: string; accroche: string; icone: string; raccourcis: Raccourci[] };

const R = (page: string, niveau: 1 | 2 | 3, libelle?: string, detail?: string): Raccourci => ({ page, niveau, libelle, detail });

/** Les quatre entrées. Niveau 1 = Essentiel, 2 = Professionnel, 3 = Expert. Identifiants de pages existants uniquement. */
export const ENTREES: Entree[] = [
  { id: "creer", libelle: "Créer", accroche: "Livres, visuels, voix, jeux et documents", icone: "creation", raccourcis: [
    R("studio", 1), R("editions", 1), R("import_studio", 1, "Déposer une idée ou un fichier", "Import Studio : fichiers, liens, notes"), R("print_studio", 1), R("illustrations", 2, "Bibliothèque d'illustrations", "Images validées, versions, droits"),
    R("atelier_pedago", 2), R("cahier_gscp", 2), R("motipy", 2), R("jeux", 2, "Univers interactifs", "Bellaïa Play : tous les jeux"), R("voice_studio", 2),
    R("editorial", 3), R("identite", 3), R("atelier_papeterie", 3),
  ] },
  { id: "gerer", libelle: "Gérer", accroche: "Clientes, factures, ventes et stocks", icone: "pilotage", raccourcis: [
    R("actions", 1), R("crm", 1), R("administratif", 1), R("finances", 1),
    R("stocks", 2), R("catalogue_admin", 2), R("workflow_erp", 2), R("documents_bib", 2), R("courrier_fiscal", 2),
    R("compta", 3), R("reductions", 3), R("crm_central", 3), R("stock_central", 3), R("documents", 3), R("library", 3), R("biblio", 3), R("caisse", 3),
  ] },
  { id: "organiser", libelle: "Organiser", accroche: "Agenda, missions, équipe et messages", icone: "organisation", raccourcis: [
    R("life", 1, "Bellaïa Life", "Famille, budget perso, courses, routines, démarches"), R("calendrier", 1), R("messagerie", 1), R("notifications", 1), R("erp_taches", 1),
    R("planning", 2), R("erp_projets", 2), R("equipe", 2), R("repertoire", 2),
    R("candidatures", 3), R("acces", 3), R("disponibilite", 3, "Disponibilité et maintenance", "Ouverture, fermetures, messages, aperçus"),
  ] },
  { id: "developper", libelle: "Développer", accroche: "Pôles, pilotage, sécurité et automatisations", icone: "etoile", raccourcis: [
    R("brief", 1), R("sig_poles", 1, "Mes pôles", "BSH, Odyssée, Éditions, Food, Events…"), R("guardian", 1),
    R("finalisation", 2, "Finalisation et mise en service", "Projets, étapes prouvées, lots, décisions"), R("academy", 2, "Bellaïa Academy", "Formations, quiz, planning, actions"), R("exigences", 2), R("core_rapports", 2), R("consignes", 2), R("recherche", 2),
    R("parametres", 3), R("ia", 3, "Conversation écrite", "Bellaïa par écrit"), R("apercu_ux", 3),
  ] },
];

/** Tous les liens du catalogue Signature existant (hubs, pôles, espaces), dans l'ordre d'apparition. */
export function catalogue(): (Lien & { origine: string })[] {
  const t: (Lien & { origine: string })[] = [];
  ESPACES_ACCUEIL.forEach(e => t.push({ page: e.page, libelle: e.libelle, detail: e.detail, icone: e.icone, origine: "accueil" }));
  Object.values(HUBS).forEach(h => h.groupes.forEach(g => g.liens.forEach(l => t.push({ ...l, origine: h.id }))));
  POLES.forEach(p => p.liens.forEach(l => t.push({ ...l, origine: "pole:" + p.code })));
  return t;
}

const EXTRA: Record<string, { libelle: string; detail: string; icone: string }> = {
  jeux: { libelle: "Bellaïa Play", detail: "Tous les jeux", icone: "jeux" },
  import_studio: { libelle: "Import Studio", detail: "Fichiers, liens, notes et idées", icone: "import" },
  sig_poles: { libelle: "Pôles", detail: "Tous les pôles", icone: "poles" },
  ia: { libelle: "Conversation écrite", detail: "Bellaïa par écrit", icone: "message" },
};

/** Libellé, détail et icône d'une page, repris du catalogue existant (aucune duplication de texte). */
export function fiche(page: string): { page: string; libelle: string; detail: string; icone: string } | null {
  const l = catalogue().find(x => x.page === page);
  if (l) return { page, libelle: l.libelle, detail: l.detail, icone: l.icone };
  const e = EXTRA[page];
  return e ? { page, ...e } : null;
}

/** Raccourcis visibles d'une entrée pour un mode d'affichage (filtre purement visuel). */
export function raccourcisVisibles(entree: Entree, mode: Mode, joignables: Set<string> = pagesJoignables()) {
  return entree.raccourcis
    .filter(r => r.niveau <= RANG[mode] && joignables.has(r.page))
    .map(r => { const f = fiche(r.page); return { page: r.page, niveau: r.niveau, libelle: r.libelle || f?.libelle || r.page, detail: r.detail || f?.detail || "", icone: f?.icone || "etoile" }; });
}

export function modeValide(v: unknown): Mode { return v === "professionnel" || v === "expert" ? v : "essentiel"; }

// ── Recherche universelle (sur les fonctions de l'application) ─────────────────────
export function normaliser(s: string): string {
  return String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
}
/** Mots courants → écran existant (le vocabulaire de la fondatrice, pas celui du code). */
export const SYNONYMES: [string, string][] = [
  ["facture", "administratif"], ["devis", "administratif"], ["recu", "administratif"], ["avoir", "administratif"],
  ["rendez vous", "calendrier"], ["rdv", "calendrier"], ["agenda", "calendrier"],
  ["cliente", "crm"], ["client", "crm"], ["fiche client", "crm"],
  ["stock", "stocks"], ["inventaire", "stocks"], ["produit", "catalogue_admin"],
  ["livre", "editions"], ["ebook", "editions"], ["manuscrit", "editions"], ["impression", "print_studio"], ["illustration", "illustrations"], ["image", "illustrations"], ["maintenance", "disponibilite"], ["finalisation", "finalisation"], ["mise en service", "finalisation"], ["avancement", "finalisation"], ["feuille de route", "finalisation"], ["disponibilite", "disponibilite"], ["pdf", "print_studio"],
  ["jeu", "jeux"], ["carte", "motipy"], ["coloriage", "editions"], ["fiche pedagogique", "atelier_pedago"], ["gs cp", "cahier_gscp"],
  ["mission", "erp_taches"], ["tache", "erp_taches"], ["message", "messagerie"], ["alerte", "notifications"], ["consentement", "notifications"],
  ["sauvegarde", "guardian"], ["securite", "guardian"], ["permission", "acces"], ["droit", "acces"], ["mot de passe", "parametres"],
  ["voix", "reglages_voix"], ["tva", "courrier_fiscal"], ["impot", "courrier_fiscal"], ["chiffre d affaires", "finances"], ["paiement", "finances"],
];

export type Resultat = { page: string; libelle: string; detail: string; icone: string; score: number };

/** Recherche dans les fonctions (libellés, détails, synonymes). Résultats uniques par page, les plus pertinents d'abord. */
export function chercher(requete: string, joignables: Set<string> = pagesJoignables(), max = 8): Resultat[] {
  const q = normaliser(requete);
  if (q.length < 2) return [];
  const meilleurs = new Map<string, Resultat>();
  const noter = (page: string, score: number) => {
    if (!joignables.has(page)) return;
    const f = fiche(page); if (!f) return;
    const prev = meilleurs.get(page);
    if (!prev || prev.score < score) meilleurs.set(page, { ...f, score });
  };
  for (const l of catalogue()) {
    const lib = normaliser(l.libelle), det = normaliser(l.detail);
    if (lib === q) noter(l.page, 100);
    else if (lib.startsWith(q)) noter(l.page, 80);
    else if ((" " + lib).includes(" " + q)) noter(l.page, 60);
    else if ((" " + det).includes(" " + q)) noter(l.page, 40);
  }
  for (const [mot, page] of SYNONYMES) {
    if ((" " + q + " ").includes(" " + mot + " ") || mot.startsWith(q)) noter(page, mot === q ? 90 : 50);
  }
  return [...meilleurs.values()].sort((a, b) => b.score - a.score || a.libelle.localeCompare(b.libelle, "fr")).slice(0, max);
}

// ── Bouton « Reprendre » ────────────────────────────────────────────
/** Écran à reprendre (dernier écran mémorisé par l'application, s'il est connu et n'est pas l'accueil). */
export function aReprendre(page: string | null, joignables: Set<string> = pagesJoignables()): { page: string; libelle: string } | null {
  if (!page || page === "dashboard" || !joignables.has(page)) return null;
  const f = fiche(page);
  return f ? { page, libelle: f.libelle } : null;
}

// ── Cartographie (audit) ────────────────────────────────────────────
/** Paires d'écrans qui se recouvrent (audit du 15/12/2026), à arbitrer — aucune n'est supprimée. */
export const DOUBLONS_PROBABLES: [string, string, string][] = [
  ["crm", "crm_central", "Fiches clientes et vue consolidée : deux portes vers les mêmes personnes"],
  ["stocks", "stock_central", "Stocks par pôle et stock central"],
  ["documents", "documents_bib", "Fichiers déposés et Bellaïa Documents"],
  ["library", "biblio", "Bellaïa Library et Bibliothèque"],
  ["calendrier", "planning", "Calendrier et planning d'équipe"],
];

export function cartographie(pagesApplication: string[] = []) {
  const liens = catalogue();
  const occurrences = new Map<string, string[]>();
  liens.forEach(l => occurrences.set(l.page, [...(occurrences.get(l.page) || []), l.origine]));
  const repetes = [...occurrences.entries()].filter(([, o]) => o.length > 1).map(([page, o]) => ({ page, fois: o.length, origines: o }));
  const joignables = pagesJoignables();
  const injoignables = pagesApplication.filter(p => !joignables.has(p));
  const couvertes = new Set(ENTREES.flatMap(e => e.raccourcis.map(r => r.page)));
  const horsEntrees = [...joignables].filter(p => !couvertes.has(p) && !p.startsWith("sig_") && !["dashboard", "one", "voix", "reglages_voix", ...POLES.flatMap(x => x.liens.map(l => l.page))].includes(p));
  return {
    liens: liens.length, pagesDistinctes: occurrences.size, hubs: Object.keys(HUBS).length, poles: POLES.length, pagesSignature: PAGES_SIGNATURE.length,
    repetes: repetes.sort((a, b) => b.fois - a.fois), injoignables, horsEntrees,
    parEntree: Object.fromEntries(ENTREES.map(e => [e.id, { essentiel: e.raccourcis.filter(r => r.niveau === 1).length, professionnel: e.raccourcis.filter(r => r.niveau <= 2).length, expert: e.raccourcis.length }])),
  };
}

/** Salutation selon l'heure de Cayenne (UTC−3). */
export function salutationOne(maintenant: Date): string {
  const h = (maintenant.getUTCHours() + 21) % 24;
  return h >= 18 || h < 5 ? "Bonsoir" : "Bonjour";
}

// ── Phase 2 (GO du 21/12) : neuf espaces, une CARTE sur les écrans existants (aucun écran redéveloppé) ──
export type EspaceId = "business" | "life" | "academy" | "finance" | "projects" | "drive" | "voice" | "memory" | "automations";
export type EspaceOne = { id: EspaceId; libelle: string; accroche: string; icone: string; pages: string[]; etat: "disponible" | "partiel" | "a_creer"; note?: string };
export const ESPACES_ONE: EspaceOne[] = [
  { id: "business", libelle: "Business", accroche: "Clientes, catalogue, stocks, pôles", icone: "pilotage", pages: ["actions", "crm", "crm_central", "administratif", "catalogue_admin", "stocks", "sig_poles", "caisse"], etat: "disponible" },
  { id: "life", libelle: "Life", accroche: "Famille, budget perso, courses, routines, démarches, agenda", icone: "organisation", pages: ["life", "brief", "calendrier", "messagerie", "notifications", "repertoire"], etat: "disponible" },
  { id: "academy", libelle: "Academy", accroche: "Formations, leçons, quiz, planning, actions", icone: "livre", pages: ["academy"], etat: "disponible", note: "En production le 22/12 (0179 appliquée, espace confidentiel de la fondatrice) ; quiz du pack V11 à importer par vagues." },
  { id: "finance", libelle: "Finance", accroche: "Ventes, comptabilité, fiscalité", icone: "pilotage", pages: ["finances", "compta", "courrier_fiscal", "reductions"], etat: "disponible" },
  { id: "projects", libelle: "Projects", accroche: "Projets, tâches, équipe, mise en service", icone: "etoile", pages: ["erp_projets", "erp_taches", "planning", "equipe", "finalisation"], etat: "disponible" },
  { id: "drive", libelle: "Drive", accroche: "Fichiers, documents, bibliothèques", icone: "livre", pages: ["import_studio", "sig_fichiers", "documents_bib", "documents", "library", "biblio"], etat: "disponible" },
  { id: "voice", libelle: "Voice", accroche: "Parler à Bellaïa, réglages de la voix, Voice Studio", icone: "creation", pages: ["voix", "reglages_voix", "voice_studio"], etat: "disponible" },
  { id: "memory", libelle: "Memory", accroche: "Ce que Bellaïa retient pour vous", icone: "idee", pages: ["voix"], etat: "partiel", note: "La mémoire est consultable dans Bellaïa Voice (panneau Mémoire) ; pas d'écran dédié." },
  { id: "automations", libelle: "Automations", accroche: "Automatisations, sauvegardes, consignes, maintenance", icone: "reglages", pages: ["sig_automatisations", "guardian", "consignes", "disponibilite"], etat: "disponible" },
];
/** Espaces avec leurs seuls écrans joignables (droits et pages existantes) ; un espace sans écran reste listé, marqué « à créer ». */
export function espacesOne(joignables: Set<string> = pagesJoignables()) {
  return ESPACES_ONE.map(e => ({ ...e, liens: e.pages.filter(p => joignables.has(p)).map(p => fiche(p) || { page: p, libelle: p, detail: "", icone: e.icone }) }));
}
/** Comparaison avec l'existant : écrans du catalogue Signature qui ne sont rangés dans aucun espace (rien n'est supprimé). */
export function horsEspaces(joignables: Set<string> = pagesJoignables()): string[] {
  const ranges = new Set(ESPACES_ONE.flatMap(e => e.pages)); ENTREES.forEach(en => en.raccourcis.forEach(r => ranges.add(r.page)));
  return [...new Set(catalogue().map(l => l.page))].filter(p => joignables.has(p) && !ranges.has(p));
}
