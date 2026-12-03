// ═══════════════════════════════════════════════════════════
// Actions requises — règle de comptage unique (accueil, badge du menu, écran « Actions requises »).
// Corrige le « 50 » permanent : l'accueil lisait au plus 50 lignes (limit=50) et affichait ce plafond ;
// le badge comptait une autre sélection (priorité ≤ 2) et incluait la ligne technique du registre.
// Règles explicites :
//  • « à traiter » = statut a_faire (attend une décision de la fondatrice) ;
//  • « en cours »  = statut en_cours (décision prise, travail en cours) — affiché à part ;
//  • fermées       = fait, annule(e), abandonne, sans_objet — jamais comptées ;
//  • lignes techniques (ex. le registre des exigences, cle = suivi_exigences) — jamais comptées.
// ═══════════════════════════════════════════════════════════
export const CLES_TECHNIQUES = ["suivi_exigences"];
export const STATUTS_FERMES = ["fait", "annule", "annulee", "abandonne", "sans_objet"];
export const REQUETE_ACTIONS = "select=id,cle,titre,univers,priorite,date_limite,statut,decision,bloque&order=priorite.asc,date_limite.asc.nullslast";

type ActionMin = { statut?: string | null; cle?: string | null; priorite?: number | null; date_limite?: string | null };

export const estTechnique = (a: ActionMin) => CLES_TECHNIQUES.includes(a.cle || "");
export const estOuverte = (a: ActionMin) => !estTechnique(a) && !STATUTS_FERMES.includes(a.statut || "");
export const aTraiter = (a: ActionMin) => estOuverte(a) && a.statut === "a_faire";

export function compterActions(actions: ActionMin[], aujourdhui = new Date()) {
  const ouvertes = actions.filter(estOuverte);
  const jour = aujourdhui.toISOString().slice(0, 10);
  return {
    aTraiter: ouvertes.filter(a => a.statut === "a_faire").length,
    enCours: ouvertes.filter(a => a.statut === "en_cours").length,
    urgentes: ouvertes.filter(a => a.statut === "a_faire" && a.priorite === 1).length,
    echues: ouvertes.filter(a => !!a.date_limite && (a.date_limite as string) < jour).length,
    ouvertes: ouvertes.length,
    personnelles: interventionsPersonnelles(ouvertes as any),
  };
}

// ── Centre de pilotage : à qui revient chaque action (réconciliation du 03/12/2026, revue action par action) ──
// Le badge principal ne compte QUE les interventions personnelles de la fondatrice (décisions, validations),
// regroupées quand une seule réponse suffit (ex. les aperçus). Rien n'est supprimé ni clôturé par cette règle :
// une action « à clôturer » reste ouverte tant que la fondatrice n'a pas confirmé la preuve.
export type TypeAction = "decision" | "validation" | "a_fournir" | "claude" | "core" | "deleguee" | "bloquee" | "recurrente" | "a_cloturer";
export type Classement = { type: TypeAction; groupe?: string; motif: string; preuve?: string };
export const LIBELLES_TYPE: Record<TypeAction, string> = {
  decision: "Mes décisions", validation: "Mes validations", a_fournir: "Informations à fournir", claude: "Tâches de Claude",
  core: "Missions de Bellaïa Core", deleguee: "Missions déléguées", bloquee: "Bloquées", recurrente: "Récurrentes", a_cloturer: "À clôturer (preuve)",
};
const D = (motif: string, groupe?: string): Classement => ({ type: "decision", motif, groupe });
const V = (motif: string, groupe?: string): Classement => ({ type: "validation", motif, groupe });
export const CLASSEMENT: Record<string, Classement> = {
  rgpd_incident_1811: D("Notifier la CNIL avec le motif du retard, ou consigner la non-notification."),
  auth_mots_de_passe: D("Option payante de Supabase : accepter la dépense ou garder les protections gratuites."),
  test_import_reel: D("Dépense plafonnée à 2 €."),
  creole_relecture: D("Désigner la personne qui valide les mots créoles."),
  ebooks_questions: D("Répondre aux 3 questions éditoriales."),
  ia_credits: D("Dépense : crédits et budget IA."),
  missions_cadre: D("Choisir le cadre contractuel des missions."),
  secret_stories_ligne_editoriale: D("Ligne éditoriale, avertissements, quota IA."),
  food_barquette: D("Composition, portion et prix de la barquette."),
  bsh_anniversaire: D("Confirmer une date."),
  ticolibri_arbitrages: D("Arbitrages éditoriaux Ti-Colibri."),
  paypal_vars: D("Garder ou retirer PayPal."),
  canva_connexion: D("Créer l'application Canva Connect (gratuite) ou abandonner."),
  massena_lot_essai: V("Lancer le lot d'essai gratuit de 5 fiches."),
  packs_validation_graphique: V("Valider graphiquement les 35 PDF."),
  apercu_bsh_hotes: V("Aperçu : espace hôtes BSH.", "apercus"),
  apercu_boutiques: V("Aperçu : boutiques clientes.", "apercus"),
  apercu_secret_stories: V("Aperçu : Secret Stories.", "apercus"),
  apercu_portails_assistante_cliente: V("Aperçu : portails assistante et cliente.", "apercus"),
  go_visuels_premium_production: V("Couvert par la validation du nouvel accueil.", "accueil"),
  premium_phase1: V("Couvert par la validation du nouvel accueil.", "accueil"),
  revente_prix: V("Valider 14 prix de revente."),
  assistante_permissions_food: V("Cocher les accès Bella'Food de l'assistante."),
  concorde_demande_celine: V("Relire et envoyer le brouillon prêt."),
  emetteurs_par_pole: V("Relire les fiches émetteurs."),
  biblio_valider_recettes: V("Comparer 8 recettes à l'original."),
  push_iphone: V("Activer les notifications sur l'iPhone (1 min)."),
  food_recettes_manquantes: { type: "a_fournir", motif: "Quantités de 4 recettes." },
  ptitlion_medias: { type: "a_fournir", motif: "Illustrations et narrations du P'tit Lion (ou accord pour les produire)." },
  bsh_hotes_comptes: { type: "a_fournir", motif: "E-mails de connexion des deux hôtes." },
  documents_editoriaux_attendus: { type: "a_fournir", motif: "Fichiers introuvables dans le Drive." },
  ticolibri_registre: { type: "a_fournir", motif: "Neuf pièces du registre Ti-Colibri." },
  atelier_mesures: { type: "a_fournir", motif: "Formats réels des produits papeterie." },
  biblio_droits_massena: { type: "a_fournir", motif: "Justificatif des droits Massena." },
  hotes_transmission_documents: { type: "claude", motif: "Développement, après 0132." },
  boutiques_panier_premium: { type: "claude", motif: "Développement, après stabilisation." },
  ticolibri_manuscrits: { type: "claude", motif: "Textes retrouvés au Drive : aperçu d'import préparé par Claude." },
  concorde_photos: { type: "claude", motif: "Rattachement des photos, après accord écrit sur les droits." },
  fichiers_inutilises: { type: "claude", motif: "Archivage des anciens fichiers non chargés." },
  regime_fiscal: { type: "deleguee", motif: "Comptable, puis votre décision." },
  vdp_cumul_patisserie: { type: "deleguee", motif: "Partenaire : demande au rectorat." },
  facturation_electronique: { type: "deleguee", motif: "Question au comptable." },
  vdp_cumul_assistante: { type: "deleguee", motif: "Partenaire : rectorat." },
  vdp_cumul_hotesse: { type: "deleguee", motif: "Partenaire : rectorat." },
  vdp_immatriculation: { type: "deleguee", motif: "Partenaire, après le cumul." },
  revente_fiches: { type: "deleguee", motif: "Informations de Vil'Dor Pâtisse." },
  vdp_sanitaire: { type: "deleguee", motif: "Partenaire : DAAF." },
  vdp_contrat: { type: "deleguee", motif: "Rédaction juridique (tiers)." },
  repartition_paiement: { type: "deleguee", motif: "Comptable, puis votre décision." },
  revente_cotisations: { type: "deleguee", motif: "Comptable." },
  sumup_test: { type: "bloquee", motif: "Attend 0149 et l'ouverture des paiements par entreprise." },
  allergenes_recettes: { type: "bloquee", motif: "Attend la mise en production de l'assistant (lot A-bis)." },
  migration_0129_secret_stories: { type: "bloquee", motif: "Couvert par « GO vague 12 »." },
  secret_stories_paiements: { type: "bloquee", motif: "Attend la ligne éditoriale et 0129." },
  ebooks_prix: { type: "bloquee", motif: "Attend les réponses éditoriales." },
  food_couts: { type: "recurrente", motif: "Tickets d'achat, chaque mois." },
  bsh_prix_provisoires_publics: { type: "a_cloturer", motif: "Réglée.", preuve: "03/12/2026 : 0 produit BSH visible en boutique (lecture de catalogue_produits)." },
  assistante_compte: { type: "a_cloturer", motif: "Réglée.", preuve: "03/12/2026 : 2 comptes au rôle partenaire existent (lecture de profiles)." },
  migrations_0130_0131: { type: "a_cloturer", motif: "Remplacée.", preuve: "03/12/2026 : 0130, 0131 et 0132 sont inscrites au plan des vagues (docs/deploiement/VAGUES_MIGRATIONS.md) ; décision par GO de vague." },
  assistante_espace_fondatrice: { type: "a_cloturer", motif: "Corrigée.", preuve: "Déploiement 0b3c20a : rôle relu en base, seul le rôle fondatrice ouvre l'espace fondatrice." },
  typescript_lots: { type: "a_cloturer", motif: "Atteint.", preuve: "03/12/2026 : npx tsc --noEmit = 0 erreur sur la branche ; la production le reçoit avec le lot A-bis." },
};

// Catégorie de secours (action absente du classement) : déduite de la clé et du titre. Par prudence, une action
// inconnue compte comme une décision de la fondatrice (jamais masquée).
export type CategorieAction = "validation" | "decision" | "document_attendu" | "travail_en_cours" | "technique";
type ActionCat = ActionMin & { titre?: string | null; bloque?: string | null; depend_de?: string[] | null };
export function categorie(a: ActionCat): CategorieAction {
  const t = (a.titre || "").toLowerCase(), c = (a.cle || "").toLowerCase();
  if (estTechnique(a)) return "technique";
  if (a.statut === "en_cours") return "travail_en_cours";
  if (/^(apercu_|go_|migration)|_validation|^valider/.test(c) || /^valider|^go |^décider de l'application|aperçu/.test(t)) return "validation";
  if (/(documents attendus|photos|manuscrits|couvertures, audios|coûts réels|recettes à compléter|dimensions|justificatif|fiches de la collection|parfums, allergènes)/.test(t)) return "document_attendu";
  return "decision";
}
export function classer(a: ActionCat): Classement {
  const k = CLASSEMENT[a.cle || ""];
  if (k) return k;
  const c = categorie(a);
  if (c === "validation") return { type: "validation", motif: "Validation." };
  if (c === "document_attendu") return { type: "a_fournir", motif: "Information ou fichier attendu." };
  if (c === "travail_en_cours") return { type: "claude", motif: "Travail en cours." };
  return { type: "decision", motif: "Décision (action non classée : comptée par prudence)." };
}
export const estPersonnelle = (a: ActionCat) => aTraiter(a) && ["decision", "validation"].includes(classer(a).type);
/** Badge : nombre d'interventions personnelles, un groupe comptant pour une seule réponse. */
export function interventionsPersonnelles(actions: ActionCat[]): number {
  const groupes = new Set<string>();
  for (const a of actions) if (estPersonnelle(a)) groupes.add(classer(a).groupe || (a.cle || String((a as any).id)));
  return groupes.size;
}
export function vuesMissions(actions: ActionCat[], aujourdhui = new Date()) {
  const jour = aujourdhui.toISOString().slice(0, 10);
  const ouvertes = actions.filter(estOuverte);
  const par = (t: TypeAction) => ouvertes.filter(a => classer(a).type === t);
  return {
    mesDecisions: par("decision"), mesValidations: par("validation"), aFournir: par("a_fournir"),
    claude: par("claude"), core: par("core"), deleguees: par("deleguee"),
    bloquees: par("bloquee"), recurrentes: par("recurrente"), aCloturer: par("a_cloturer"),
    echues: ouvertes.filter(a => !!a.date_limite && (a.date_limite as string) < jour),
    terminees: actions.filter(a => !estTechnique(a) && STATUTS_FERMES.includes(a.statut || "")),
  };
}

// ── Badge : une erreur réseau n'est JAMAIS « 0 action ». On garde la dernière valeur connue, datée. ──
export type EtatBadge = { valeur: number | null; synchro: "a_jour" | "hors_ligne" | "inconnu"; le: string | null };
export const CLE_CACHE_BADGE = "bellaia_badge_actions";
export function badgeApresLecture(precedent: EtatBadge, lecture: { ok: true; actions: ActionMin[] } | { ok: false }, maintenant = new Date()): EtatBadge {
  if (lecture.ok) return { valeur: compterActions(lecture.actions, maintenant).personnelles, synchro: "a_jour", le: maintenant.toISOString() };
  return { valeur: precedent.valeur, synchro: precedent.valeur == null ? "inconnu" : "hors_ligne", le: precedent.le };
}
export function lireBadgeCache(stockage: { getItem(k: string): string | null } | null): EtatBadge {
  try { const v = JSON.parse(stockage?.getItem(CLE_CACHE_BADGE) || "null"); if (v && (typeof v.valeur === "number" || v.valeur === null)) return { valeur: v.valeur, synchro: "inconnu", le: v.le ?? null }; } catch { /* cache illisible */ }
  return { valeur: null, synchro: "inconnu", le: null };
}
