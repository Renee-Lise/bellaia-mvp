// ═══════════════════════════════════════════════════════════
// Bellaïa Signature — architecture de navigation (règles pures, testées : tests/unit/t_signature_navigation.js).
// Cinq entrées principales : Accueil · Pôles · Bellaïa · Fichiers · Compte.
// Chaque écran EXISTANT reste joignable (aucune fonction retirée) : les anciens onglets deviennent des espaces
// rangés par usage (Pilotage, Organisation, Création, Univers interactifs, Automatisations, Import Studio).
// Les identifiants de pages ne changent pas.
// ═══════════════════════════════════════════════════════════

import { caisseVisible } from "../caisse/visibilite";

export type Section = "accueil" | "poles" | "bellaia" | "fichiers" | "compte";
export type Lien = { page: string; libelle: string; detail: string; icone: string };
export type Groupe = { titre: string; liens: Lien[] };
export type Hub = { id: string; titre: string; sur: string; intro: string; section: Section; groupes: Groupe[]; note?: string };

export const SECTIONS: { id: Section; libelle: string; icone: string; page: string }[] = [
  { id: "accueil", libelle: "Accueil", icone: "accueil", page: "dashboard" },
  { id: "poles", libelle: "Pôles", icone: "poles", page: "sig_poles" },
  { id: "bellaia", libelle: "Bellaïa", icone: "bellaia", page: "voix" },
  { id: "fichiers", libelle: "Fichiers", icone: "fichiers", page: "sig_fichiers" },
  { id: "compte", libelle: "Compte", icone: "compte", page: "sig_compte" },
];

/** Les six espaces de travail présentés sur l'accueil. */
export const ESPACES_ACCUEIL: { id: string; libelle: string; detail: string; icone: string; page: string }[] = [
  { id: "import", libelle: "Import Studio", detail: "Déposer fichiers, liens, notes et idées", icone: "import", page: "import_studio" },
  { id: "pilotage", libelle: "Pilotage", detail: "Actions, finances, ventes, stocks", icone: "pilotage", page: "sig_pilotage" },
  { id: "organisation", libelle: "Organisation", detail: "Agenda, missions, équipe, messages", icone: "organisation", page: "sig_organisation" },
  { id: "creation", libelle: "Création", detail: "Studio, éditions, voix, identité", icone: "creation", page: "sig_creation" },
  { id: "univers", libelle: "Univers interactifs", detail: "Bellaïa Play : tous les jeux", icone: "jeux", page: "jeux" },
  { id: "auto", libelle: "Automatisations", detail: "Core, consignes, alertes, diagnostic", icone: "automatisations", page: "sig_automatisations" },
];

const L = (page: string, libelle: string, detail: string, icone: string): Lien => ({ page, libelle, detail, icone });

export const HUBS: Record<string, Hub> = {
  sig_pilotage: { id: "sig_pilotage", titre: "Pilotage", sur: "Espace de travail", section: "accueil", intro: "Décider, encaisser, suivre les ventes et les stocks.", groupes: [
    { titre: "Bellaïa", liens: [L("finalisation", "Finalisation et mise en service", "Projets, étapes prouvées, lots, migrations, décisions", "liste"), L("life", "Bellaïa Life", "Famille, budget personnel, courses, routines, démarches", "organisation"), L("academy", "Bellaïa Academy", "Mes formations, évaluations et compétences (espace confidentiel)", "livre"), L("one", "Bellaïa One (essai)", "Nouvel accueil simplifié, à comparer avec l'accueil actuel", "bellaia")] },
    { titre: "Décisions", liens: [L("brief", "Brief du jour", "Rendez-vous, commandes, retards, décisions", "bellaia"), L("actions", "Actions requises", "Centre des actions en 5 catégories", "coche"), L("exigences", "Suivi des exigences", "Demandes de la fondatrice et preuves", "liste"), L("core_rapports", "Core · Rapports et tâches", "Rapprochement des rapports et clôtures", "automatisations")] },
    { titre: "Finances", liens: [...(caisseVisible() ? [L("caisse", "Caisse (entraînement)", "Encaisser : espèces, carte, chèque ; clôture", "pilotage")] : []), L("courrier_fiscal", "Courrier fiscal", "Confirmation caisse et TVA, préremplie ; rien n'est envoyé", "document"), L("finances", "Finances", "Chiffre d'affaires, encaissements, retards", "pilotage"), L("compta", "Comptabilité", "Écritures et exports", "document"), L("administratif", "Documents & factures", "Devis, factures, reçus", "document"), L("workflow_erp", "Suivi des factures", "Circuit de validation", "liste"), L("reductions", "Réductions", "Codes et avantages", "etiquette")] },
    { titre: "Clientèle et ventes", liens: [L("crm", "Clientes", "Fiches clientes", "compte"), L("crm_central", "CRM central", "Vue consolidée", "poles")] },
    { titre: "Stocks et catalogue", liens: [L("stocks", "Stocks", "Seuils et alertes", "boite"), L("stock_central", "Stock central", "Mouvements", "boite"), L("catalogue_admin", "Catalogue", "Produits et prestations", "etiquette")] },
  ] },
  sig_organisation: { id: "sig_organisation", titre: "Organisation", sur: "Espace de travail", section: "accueil", intro: "Le temps, les personnes et les échanges.", groupes: [
    { titre: "Agenda", liens: [L("calendrier", "Calendrier", "Rendez-vous et échéances", "organisation"), L("planning", "Planning", "Production et équipes", "organisation")] },
    { titre: "Projets", liens: [L("erp_projets", "Projets", "Avancement par pôle", "liste"), L("erp_taches", "Tâches", "Échéances et priorités", "coche")] },
    { titre: "Équipe", liens: [L("equipe", "Équipe et missions", "Missions attribuées", "compte"), L("acces", "Accès & permissions", "Droits par personne", "verrou"), L("repertoire", "Répertoire", "Contacts et partenaires", "compte"), L("candidatures", "Candidatures", "Dossiers reçus", "document")] },
    { titre: "Échanges", liens: [L("messagerie", "Messages", "Conversations", "message"), L("notifications", "Notifications", "Alertes reçues", "cloche"), L("reglages_voix", "Bellaïa Voice", "Voix, iPhone, raccourcis, brief vocal", "reglages")] },
  ] },
  sig_creation: { id: "sig_creation", titre: "Création", sur: "Espace de travail", section: "accueil", intro: "Écrire, illustrer, enregistrer et produire.", groupes: [
    { titre: "Éditions", liens: [L("editions", "Éditions & ebooks", "Registre, manuscrits, exports", "livre"), L("atelier_pedago", "Atelier pédagogique", "Fiches, idées, missions éditoriales", "creation"), L("cahier_gscp", "Pédagogie GS-CP", "Mon grand cahier : fiches, activités, PDF", "livre"), L("editorial", "Éditorial", "Calendrier et contenus", "liste"), L("motipy", "Mo Ti-Péyi", "Collection et atelier de fiches", "livre")] },
    { titre: "Studio", liens: [L("studio", "Studio de création", "Visuels et déclinaisons", "creation"), L("print_studio", "Print Studio", "Étiquettes, stickers, cartes, planches", "creation"), L("illustrations", "Bibliothèque d'illustrations", "Images validées, versions, droits", "image"), L("voice_studio", "Voice Studio", "Dictée, lecture, voix", "micro"), L("identite", "Identité visuelle", "Logos et chartes", "etoile")] },
  ] },
  sig_automatisations: { id: "sig_automatisations", titre: "Automatisations", sur: "Espace de travail", section: "accueil", intro: "Ce que Bellaïa surveille et prépare pour vous.", note: "Brief quotidien, relances et détection automatique des tâches terminées : en développement. Rien n'est envoyé ni publié sans votre accord.", groupes: [
    { titre: "Surveillance", liens: [L("brief", "Brief du jour", "Chaque matin, sans IA payante", "automatisations"), L("guardian", "Bellaïa Guardian", "Sauvegardes, restauration, sécurité", "verrou"), L("core_rapports", "Bellaïa Core", "Rapports, preuves, tâches", "automatisations"), L("notifications", "Alertes", "Ruptures, échéances, commandes", "cloche"), L("parametres", "Diagnostic", "État de l'application", "pilotage")] },
    { titre: "Assistante", liens: [L("consignes", "Consignes de l'assistante", "Bibliothèque versionnée", "bellaia"), L("ia", "Conversation écrite", "Échanges écrits avec Bellaïa", "message")] },
  ] },
  sig_poles: { id: "sig_poles", titre: "Pôles", sur: "La maison Bellaïa", section: "poles", intro: "Chaque pôle garde son identité, ses données et ses accès.", groupes: [] },
  sig_fichiers: { id: "sig_fichiers", titre: "Fichiers", sur: "Documents et bibliothèques", section: "fichiers", intro: "Tout ce que vous déposez, produisez et conservez.", groupes: [
    { titre: "Déposer", liens: [L("import_studio", "Import Studio", "Fichiers, liens, notes, idées", "import")] },
    { titre: "Classer et retrouver", liens: [L("documents_bib", "Bellaïa Documents", "Modèles, pièces, versions", "document"), L("documents", "Fichiers", "Fichiers déposés", "fichiers"), L("library", "Bellaïa Library", "Ouvrages", "livre"), L("illustrations", "Bibliothèque d'illustrations", "Images validées, versions, droits", "image"), L("biblio", "Bibliothèque", "Fiches et ressources", "livre"), L("recherche", "Recherche", "Dans toute la maison", "recherche")] },
  ] },
  sig_compte: { id: "sig_compte", titre: "Compte", sur: "Fondatrice", section: "compte", intro: "Vos réglages, vos accès et les aperçus.", groupes: [
    { titre: "Réglages", liens: [L("parametres", "Paramètres et diagnostic", "Version, état, appareil", "reglages"), L("acces", "Accès & permissions", "Qui voit quoi", "verrou"), L("notifications", "Notifications", "Alertes reçues", "cloche"), L("reglages_voix", "Bellaïa Voice", "Voix, iPhone, raccourcis, brief vocal", "reglages")] },
    { titre: "Administration", liens: [L("disponibilite", "Disponibilité et maintenance", "Ouverture, fermetures, messages, aperçus", "verrou")] },
    { titre: "Voir comme", liens: [L("apercu_ux", "Aperçus", "Cliente, assistante, hôte, partenaire", "oeil")] },
  ] },
};

/** Pôles présentés dans « Pôles » (codes de marques.ts) et leurs écrans existants. */
export const POLES: { code: string; nom: string; accroche: string; adulte?: boolean; independant?: boolean; liens: Lien[] }[] = [
  { code: "BSH", nom: "Bella'Secret Home", accroche: "Boutique, BSH Edit, Secret Games, membres", adulte: true, liens: [L("bsh", "Espace BSH", "Boutique, Edit, Games, agenda", "etoile"), L("bsh_members", "Membres", "Adhésions", "compte")] },
  { code: "ODYSSEE", nom: "Bella'Odyssée", accroche: "Prestations, réservations, clientes", liens: [L("odyssee", "Espace Odyssée", "Catalogue, agenda, fiches", "etoile")] },
  { code: "EDITIONS", nom: "Bella'Studio Éditions", accroche: "Livres, atelier pédagogique, collections", liens: [L("editions", "Éditions & ebooks", "Registre et exports", "livre"), L("atelier_pedago", "Atelier pédagogique", "Fiches et missions", "creation"), L("cahier_gscp", "Pédagogie GS-CP", "Mon grand cahier GS-CP", "livre"), L("illustrations", "Bibliothèque d'illustrations", "Images validées, versions, droits", "image"), L("motipy", "Mo Ti-Péyi", "Collection jeunesse", "livre"), L("library", "Bellaïa Library", "Ouvrages", "livre")] },
  { code: "FOOD", nom: "Bella'Food", accroche: "Recettes, menus, stocks, commandes", liens: [L("food", "Espace Food", "Pilotage, recettes, commandes", "etoile")] },
  { code: "EVENTS", nom: "Bella'Even's", accroche: "Événements et devis", liens: [L("events", "Espace Events", "Demandes, devis, planning", "etoile")] },
  { code: "VILDOR", nom: "Vil'Dor Pâtisse", accroche: "Entreprise partenaire, indépendante", independant: true, liens: [L("partenaires", "Espace partenaire", "Sans données internes Food", "etoile")] },
  { code: "VILO", nom: "Vilo'Assistance", accroche: "Assistance et structure", liens: [L("vilo", "Vilo'Assistance", "Dossiers", "etoile"), L("struct", "Bella'Structure", "Organisation", "poles")] },
];

/** Pages propres à Signature (hubs, Import Studio, Bellaïa Play). */
export const PAGES_SIGNATURE = ["reglages_voix", "brief", "sig_poles", "sig_fichiers", "sig_compte", "sig_pilotage", "sig_organisation", "sig_creation", "sig_automatisations", "import_studio", "jeux", "voix", "guardian", "caisse", "courrier_fiscal", "print_studio", "atelier_papeterie", "illustrations", "disponibilite", "finalisation", "cahier_gscp", "academy", "one", "life"];

/** Toutes les pages joignables depuis la navigation Signature. */
export function pagesJoignables(): Set<string> {
  const s = new Set<string>(["dashboard", "ia", ...PAGES_SIGNATURE]);
  ESPACES_ACCUEIL.forEach(e => s.add(e.page));
  Object.values(HUBS).forEach(h => h.groupes.forEach(g => g.liens.forEach(l => s.add(l.page))));
  POLES.forEach(p => p.liens.forEach(l => s.add(l.page)));
  return s;
}

/** Section active pour une page (l'onglet surligné dans la barre). Ordre : hubs propres, pôles, fichiers, compte, accueil. */
export function sectionDe(page: string): Section {
  if (page === "ia" || page === "voix") return "bellaia";
  const hub = HUBS[page]; if (hub) return hub.section;
  if (POLES.some(p => p.liens.some(l => l.page === page))) return "poles";
  if (HUBS.sig_fichiers.groupes.some(g => g.liens.some(l => l.page === page)) || page === "import_studio") return "fichiers";
  if (["parametres", "apercu_ux", "reglages_voix"].includes(page)) return "compte";
  return "accueil";
}

/** Espace parent d'une page ouverte depuis un hub (pour le bouton « Retour »). */
export function parentDe(page: string, origine?: string | null): string | null {
  if (origine && (HUBS[origine] || origine === "dashboard") && origine !== page) return origine;
  if (page === "dashboard" || SECTIONS.some(s => s.page === page)) return null;
  for (const h of Object.values(HUBS)) if (h.groupes.some(g => g.liens.some(l => l.page === page))) return h.id;
  if (POLES.some(p => p.liens.some(l => l.page === page))) return "sig_poles";
  if (page === "jeux" || page === "import_studio") return "dashboard";
  return "dashboard";
}

/** Titre lisible d'une page (en-tête). */
export function titreDe(page: string): string {
  if (HUBS[page]) return HUBS[page].titre;
  if (page === "dashboard") return "Accueil";
  if (page === "ia") return "Bellaïa";
  if (page === "jeux") return "Bellaïa Play";
  if (page === "import_studio") return "Import Studio";
  if (page === "voix") return "Bellaïa";
  for (const h of Object.values(HUBS)) for (const g of h.groupes) for (const l of g.liens) if (l.page === page) return l.libelle;
  for (const p of POLES) for (const l of p.liens) if (l.page === page) return l.libelle;
  return "Bellaïa";
}
