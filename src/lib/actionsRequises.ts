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
export type TypeAction = "decision" | "validation" | "a_fournir" | "execution" | "validation_technique" | "claude" | "core" | "collaborateur" | "partenaire" | "prestataire" | "bloquee" | "recurrente" | "a_cloturer";
/** responsable, dépendances, prochaine étape et preuve de l'état (source vérifiée) accompagnent chaque action.
 *  `realisable: false` = intervention personnelle, mais pas réalisable immédiatement (exclue du badge, affichée). */
export type Classement = { type: TypeAction; motif: string; responsable: string; dependances: string[]; suite: string; preuve: string; groupe?: string; realisable?: boolean; fondatriceMemeEnCours?: boolean };
export const LIBELLES_TYPE: Record<TypeAction, string> = {
  decision: "Mes décisions", validation: "Mes validations", a_fournir: "Informations à fournir", execution: "Décision prise · exécution en cours",
  validation_technique: "Validation technique attendue", claude: "Tâches de Claude",
  core: "Tâches de Bellaïa Core", collaborateur: "Tâches des collaborateurs", partenaire: "Tâches des partenaires",
  prestataire: "Prestataires externes", bloquee: "Bloquées", recurrente: "Récurrentes", a_cloturer: "Terminées avec preuve (à confirmer)",
};
const R = "Registre des actions, relu le 03/12/2026";
const F = "Fondatrice";
type Opt = Partial<Pick<Classement, "groupe" | "realisable" | "preuve" | "fondatriceMemeEnCours">>;
const c = (type: TypeAction, motif: string, responsable: string, dependances: string[], suite: string, o: Opt = {}): Classement =>
  ({ type, motif, responsable, dependances, suite, preuve: o.preuve || R, groupe: o.groupe, realisable: o.realisable, fondatriceMemeEnCours: o.fondatriceMemeEnCours });
export const CLASSEMENT: Record<string, Classement> = {
  rgpd_incident_1811: c("decision", "Décision du 03/12 : notifier. Reste la transmission sur notifications.cnil.fr (déclaration officielle : la fondatrice seule).", F, [], "Transmettre le dossier v4 (Drive privé) ; délai de 72 h dépassé, le motif du retard figure au dossier.", { preuve: "Décision du 03/12/2026 enregistrée dans l'action", fondatriceMemeEnCours: true }),
  auth_mots_de_passe: c("decision", "Option payante de Supabase : accepter la dépense ou y renoncer.", F, [], "Oui ou non ; les protections gratuites restent actives.", { preuve: "Analyse de sécurité Supabase du 03/12 (auth_leaked_password_protection)" }),
  test_import_reel: c("decision", "Dépense plafonnée à 2 €.", F, ["ia_credits"], "Décider après le budget IA.", { realisable: false }),
  creole_relecture: c("decision", "Désigner la personne qui valide les mots créoles.", F, [], "Donner un nom."),
  ebooks_questions: c("decision", "Répondre aux 3 questions éditoriales.", F, [], "Répondre dans Actions requises."),
  ia_credits: c("decision", "Budget IA mensuel (dépense).", F, [], "Fixer un montant ou aucun."),
  missions_cadre: c("decision", "Cadre contractuel des missions.", F + " et comptable", [], "Choisir le cadre."),
  secret_stories_ligne_editoriale: c("decision", "Ligne éditoriale, avertissements, quota IA.", F, [], "Valider ou modifier la proposition."),
  food_barquette: c("decision", "Composition, portion et prix de la barquette.", F, [], "Répondre dans Actions requises."),
  bsh_anniversaire: c("decision", "Date anniversaire BSH.", F, [], "Donner une date."),
  ticolibri_arbitrages: c("decision", "Titres hors registre Ti-Colibri.", F, [], "Trancher à l'aide de l'inventaire du 03/12.", { preuve: "Inventaire du Drive du 03/12 (docs/editions/INVENTAIRE_DRIVE_2026-12-03.md)" }),
  paypal_vars: c("decision", "Garder ou retirer PayPal.", F, [], "Oui ou non."),
  canva_connexion: c("claude", "Décision technique prise par Claude (délégation du 10/12) : pas de Canva Connect pour l'instant (aucun coût, aucune clé) ; échanges par export/import de fichiers et connecteur Canva de session.", "Claude", [], "Réévaluer si un besoin d'édition automatique apparaît.", { preuve: "Revue du 10/12/2026 (délégation de la fondatrice)" }),
  massena_lot_essai: c("claude", "Lot d'essai gratuit : exécuté d'abord sur bellaia-test par Claude, résultat présenté avec la recette Food.", "Claude", [], "Lancer sur bellaia-test, comparer, présenter.", { preuve: "Revue du 10/12/2026 (délégation de la fondatrice)" }),
  packs_validation_graphique: c("validation", "Valider graphiquement les 35 PDF.", F, [], "Relire et noter les retouches."),
  apercu_bsh_hotes: c("claude", "Aperçu remplacé par l'intégration Bellaïa Signature (direction validée le 10/12) : une seule recette groupée sera présentée après déploiement.", "Claude", ["Signature déployée"], "Intégrer Signature, puis présenter une recette unique.", { preuve: "Revue du 10/12/2026 (délégation de la fondatrice)" }),
  apercu_boutiques: c("claude", "Aperçu remplacé par l'intégration Bellaïa Signature (direction validée le 10/12) : une seule recette groupée sera présentée après déploiement.", "Claude", ["Signature déployée"], "Intégrer Signature, puis présenter une recette unique.", { preuve: "Revue du 10/12/2026 (délégation de la fondatrice)" }),
  apercu_secret_stories: c("claude", "Aperçu remplacé par l'intégration Bellaïa Signature (direction validée le 10/12) : une seule recette groupée sera présentée après déploiement.", "Claude", ["Signature déployée"], "Intégrer Signature, puis présenter une recette unique.", { preuve: "Revue du 10/12/2026 (délégation de la fondatrice)" }),
  apercu_portails_assistante_cliente: c("claude", "Aperçu remplacé par l'intégration Bellaïa Signature (direction validée le 10/12) : une seule recette groupée sera présentée après déploiement.", "Claude", ["Signature déployée"], "Intégrer Signature, puis présenter une recette unique.", { preuve: "Revue du 10/12/2026 (délégation de la fondatrice)" }),
  go_visuels_premium_production: c("claude", "Intégration des visuels Signature ; la mise en production passera par le dossier unique d'autorisations.", "Claude", [], "Intégrer et tester ; GO de mise en production groupé.", { preuve: "Revue du 10/12/2026 (délégation de la fondatrice)" }),
  premium_phase1: c("claude", "Direction graphique validée par la fondatrice le 10/12 : reste l'intégration.", "Claude", [], "Intégrer et tester ; GO de mise en production groupé.", { preuve: "Revue du 10/12/2026 (délégation de la fondatrice)" }),
  revente_prix: c("validation", "Valider 14 prix de revente.", F, ["revente_fiches"], "Après les fiches de Vil'Dor Pâtisse.", { realisable: false }),
  assistante_permissions_food: c("validation", "Cocher les accès Bella'Food de l'assistante.", F, [], "Organisation › Accès & permissions."),
  concorde_demande_celine: c("validation", "Relire et envoyer le brouillon prêt.", F, [], "Relire docs/concorde/DIAGNOSTIC_IMAGES_CONCORDE_PRO.md §5 et envoyer."),
  emetteurs_par_pole: c("validation", "Relire les fiches émetteurs.", F, [], "Administratif › Émetteurs."),
  biblio_valider_recettes: c("validation", "Comparer 8 recettes à l'original.", F, [], "Bella'Food › Bibliothèque."),
  push_iphone: c("validation", "Activer les notifications sur l'iPhone (1 min) : le brief du matin ne peut être notifié qu'ensuite (aucune notification n'est présentée comme envoyée sans confirmation).", F, [], "Safari › Sur l'écran d'accueil › Activer."),
  food_recettes_manquantes: c("a_fournir", "Quantités de 4 recettes.", F, [], "Donner les quantités."),
  ptitlion_medias: c("a_fournir", "Illustrations et narrations du P'tit Lion (ou accord pour les produire).", F, [], "Déposer les fichiers ou donner l'accord."),
  bsh_hotes_comptes: c("a_fournir", "E-mails de connexion des deux hôtes.", F, [], "Donner les deux adresses."),
  documents_editoriaux_attendus: c("a_fournir", "Fichiers introuvables dans le Drive.", F, [], "Déposer les fichiers.", { preuve: "Recherche Drive du 19/11 et du 03/12 : absents" }),
  ticolibri_registre: c("a_fournir", "Neuf pièces du registre Ti-Colibri.", F, [], "Déposer les pièces."),
  atelier_mesures: c("a_fournir", "Formats réels des produits papeterie.", F, [], "Donner les dimensions."),
  biblio_droits_massena: c("a_fournir", "Justificatif des droits Massena.", F, [], "Joindre le justificatif."),
  hotes_transmission_documents: c("claude", "Développement, après 0132.", "Claude", ["0132"], "Développer après la vague concernée."),
  boutiques_panier_premium: c("claude", "Panier BSH réel corrigé et mis en production le 12/12 (commande, 10 statuts, reprise du paiement, isolement des clientes). Reste : raccorder la vitrine premium à ce même panier.", "Claude", [], "Raccorder la vitrine premium, tester, présenter.", { preuve: "Déploiement a75185c (12/12/2026) ; simulateur iPhone 13 : panier 33/33" }),
  ticolibri_manuscrits: c("claude", "Textes retrouvés au Drive : aperçu d'import préparé par Claude.", "Claude", [], "Aperçu d'import, puis GO de la fondatrice pour l'écriture.", { preuve: "Inventaire du Drive du 03/12 : 16 tomes" }),
  concorde_photos: c("claude", "Rattachement des photos, après accord écrit sur les droits.", "Claude", ["concorde_demande_celine"], "Attendre l'accord écrit."),
  fichiers_inutilises: c("claude", "Les erreurs TypeScript sont à 0 ; reste l'archivage des anciens fichiers non chargés.", "Claude", [], "Archiver dans Git et présenter la liste.", { preuve: "Revue du 12/12/2026" }),
  vdp_cumul_patisserie: c("partenaire", "Demande de cumul (rectorat).", "Partenaire Vil'Dor Pâtisse", [], "Suivre l'avancement de la demande."),
  vdp_cumul_assistante: c("partenaire", "Autorisation pour les missions d'assistante.", "Partenaire Vil'Dor Pâtisse", [], "Suivre."),
  vdp_cumul_hotesse: c("partenaire", "Autorisation pour les missions d'hôtesse.", "Partenaire Vil'Dor Pâtisse", [], "Suivre."),
  vdp_immatriculation: c("partenaire", "Immatriculation, après le cumul.", "Partenaire Vil'Dor Pâtisse", ["vdp_cumul_patisserie"], "Après le cumul."),
  vdp_sanitaire: c("partenaire", "Déclarations sanitaires (DAAF).", "Partenaire Vil'Dor Pâtisse", [], "Suivre."),
  revente_fiches: c("partenaire", "Parfums, allergènes, photos de la collection.", "Partenaire Vil'Dor Pâtisse", [], "Obtenir les fiches."),
  regime_fiscal: c("prestataire", "Sources officielles préparées (TVA non applicable en Guyane, art. 294 CGI). Le courrier de demande au comptable ou au service des impôts est prérempli (Pilotage › Finances › Courrier fiscal) ; c'est la réponse du comptable qui est attendue.", "Comptable, puis fondatrice", [], "Compléter le SIRET dans le courrier et l'envoyer soi-même ; attendre la réponse.", { preuve: "Revue du 12/12/2026 : page Courrier fiscal en production (a75185c)" }),
  facturation_electronique: c("prestataire", "Facturation électronique.", "Comptable", [], "Question au comptable."),
  repartition_paiement: c("prestataire", "Modèle de répartition des paiements.", "Comptable, puis fondatrice", [], "Question au comptable."),
  revente_cotisations: c("prestataire", "Frais et cotisations de la revente.", "Comptable", [], "Question au comptable."),
  vdp_contrat: c("prestataire", "Contrat de fourniture.", "Juriste ou rédacteur juridique", [], "Faire rédiger."),
  sumup_test: c("bloquee", "Attend 0149 et l'ouverture des paiements par entreprise. Carte en ligne BSH fermée en production tant que la compatibilité des articles BSH avec les conditions de SumUp n'est pas confirmée.", F, ["0149", "bsh_carte_sumup"], "Après la vague concernée.", { preuve: "Revue du 12/12/2026" }),
  allergenes_recettes: c("bloquee", "Attend la mise en production de l'assistant (lot A-bis).", F + " (validation)", ["lot A-bis déployé"], "Validation fiche par fiche après déploiement."),
  a2_11_droits_dangereux: c("decision", "Sous-lot A2-11 (0168) prêt et testé sur bellaia-test : retirer les droits dangereux restants sur tout le schéma public et sur les futures tables. Détails dans le dossier privé.", F, [], "GO ou non pour A2-11 (sauvegarde vérifiée avant, retour arrière sûr).", { preuve: "Test sur bellaia-test du 12/12/2026 : 0 droit dangereux restant, lectures publiques et écritures clientes intactes" }),
  vercel_usage_commercial: c("decision", "Le projet est sur l'offre Hobby de Vercel, prévue pour un usage personnel et non commercial ; la documentation consultée le 12/12 ne l'a pas confirmé mot pour mot. Aucune souscription sans votre accord.", F, [], "Vérifier les conditions Vercel et décider de rester ou de passer à une offre payante (dépense).", { preuve: "Revue du 12/12/2026 : équipe Vercel sur Hobby, 14 tâches planifiées quotidiennes" }),
  bsh_carte_sumup: c("a_fournir", "Confirmer que SumUp accepte les articles BSH (lingerie, articles pour adultes) en paiement en ligne : leurs conditions n'ont pas pu être lues depuis la session (réseau).", F, [], "Confirmer par écrit (conditions ou réponse de SumUp) ; Claude ouvrira alors la carte en ligne BSH.", { preuve: "Revue du 12/12/2026 : sites SumUp inaccessibles depuis la session ; carte BSH fermée en production" }),
  migration_0129_secret_stories: c("a_cloturer", "Appliquée le 10/12/2026 sur GO de la fondatrice ; ouvrage importé, empreintes identiques.", "Claude", [], "Clôturée avec preuve.", { preuve: "docs/deploiement/MISE_EN_PRODUCTION_BSH_EDIT_0129_2026-12-10.md" }),
  secret_stories_paiements: c("bloquee", "Attend la ligne éditoriale et 0129.", F, ["secret_stories_ligne_editoriale", "0129"], "Après les deux."),
  ebooks_prix: c("bloquee", "Attend les réponses éditoriales.", F, ["ebooks_questions"], "Après les réponses."),
  food_couts: c("recurrente", "Tickets d'achat, chaque mois.", F, [], "Déposer les tickets du mois."),
  bsh_prix_provisoires_publics: c("bloquee", "Produits masqués (0 visible le 03/12) mais prix toujours provisoires : masquer n'est pas régler.", F, ["prix fournisseurs Concorde Pro"], "Fixer les prix définitifs, puis réafficher.", { preuve: "03/12/2026 : 0 produit BSH visible en boutique (lecture de catalogue_produits)." }),
  assistante_compte: c("validation_technique", "Comptes créés ; reste à vérifier que la bonne personne a les bons accès.", "Claude (contrôle), fondatrice (confirmation)", [], "Contrôler les accès de la partenaire Vil'Dor dans Accès & permissions.", { preuve: "03/12/2026 : 2 comptes partenaires, 11 permissions attribuées (lecture de profiles et bellaia_permissions)." }),
  migrations_0130_0131: c("bloquee", "Planifiées dans les vagues, NON appliquées : une migration planifiée n'est pas exécutée.", F, ["GO de la vague concernée"], "GO de vague, puis application et contrôle.", { preuve: "03/12/2026 : 0130, 0131, 0132 absentes de supabase_migrations en production ; inscrites au plan des vagues." }),
  assistante_espace_fondatrice: c("a_cloturer", "Corrigée.", "Claude (preuve), fondatrice (confirmation)", [], "Clôturer avec la preuve.", { preuve: "Déploiement 0b3c20a : rôle relu en base, seul le rôle fondatrice ouvre l'espace fondatrice." }),
  typescript_lots: c("a_cloturer", "Plan exécuté : 0 erreur TypeScript sur main, déployé en production le 12/12/2026.", "Claude", [], "Clôturée avec preuve.", { preuve: "npx tsc --noEmit : 0 erreur sur a75185c = main ; déploiement dpl_B8xHwDi4ELd4gTSLBuNMm3HimYRo READY (12/12/2026)" }),
};

// ── Centre des actions : cinq catégories (demande de la fondatrice du 10/12/2026) ──
// « Mes décisions » ne contient QUE ce que la fondatrice doit faire elle-même ; une action qui attend une dépendance y reste
// visible mais n'est pas comptée. Les autres catégories ne sont jamais comptées dans le badge principal.
export type Centre = "mes_decisions" | "bellaia" | "claude" | "tiers" | "terminees";
export const LIBELLES_CENTRE: Record<Centre, string> = {
  mes_decisions: "Mes décisions", bellaia: "Bellaïa s'en occupe", claude: "Claude s'en occupe",
  tiers: "En attente d'un tiers", terminees: "Terminées et vérifiées",
};
const TYPES_CENTRE: Record<TypeAction, Centre> = {
  decision: "mes_decisions", validation: "mes_decisions", a_fournir: "mes_decisions", execution: "mes_decisions", bloquee: "mes_decisions",
  recurrente: "mes_decisions", claude: "claude", validation_technique: "claude", a_cloturer: "terminees", core: "bellaia",
  collaborateur: "tiers", partenaire: "tiers", prestataire: "tiers",
};
export function centreDe(a: ActionMin & { titre?: string | null }): Centre {
  if (!estTechnique(a) && STATUTS_FERMES.includes(a.statut || "")) return "terminees";
  if (estTechnique(a)) return "claude";
  return TYPES_CENTRE[classer(a as any).type] || "mes_decisions";
}
/** Trace d'une action fermée (« Terminées et vérifiées »), dans cet ordre :
 *  1. la réponse de clôture (décision de la fondatrice, ou « Clôturée sur preuve… ») ;
 *  2. la dernière note de l'historique qui cite une preuve.
 *  null = aucune trace : signalé à l'écran, jamais masqué.
 *  NB : un déclencheur de la table réécrit l'historique à chaque mise à jour ; la preuve se met donc dans `reponse`. */
export function preuveDeCloture(a: { reponse?: string | null; historique?: any[] | null }): string | null {
  if (a.reponse && a.reponse.trim()) return a.reponse.trim();
  const notes = (Array.isArray(a.historique) ? a.historique : []).map((h: any) => String(h?.note || "")).filter(n => /preuve/i.test(n));
  return notes.length ? notes[notes.length - 1] : null;
}
export function vuesCentre(actions: (ActionMin & { titre?: string | null })[]) {
  const v: Record<Centre, any[]> = { mes_decisions: [], bellaia: [], claude: [], tiers: [], terminees: [] };
  for (const a of actions) v[centreDe(a)].push(a);
  return v;
}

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
  const k0 = CLASSEMENT[a.cle || ""];
  // Le statut enregistré l'emporte : une décision prise n'apparaît plus comme une décision à prendre.
  if (k0 && a.statut === "en_cours" && !k0.fondatriceMemeEnCours && ["decision", "validation", "a_fournir", "bloquee"].includes(k0.type)) return { ...k0, type: "execution", realisable: false };
  if (k0 && a.statut === "reporte") return { ...k0, type: "bloquee", motif: "Reporté par décision de la fondatrice. " + k0.motif, realisable: false };
  const k = k0;
  if (k) return k;
  const c = categorie(a);
  const base = { responsable: F, dependances: [] as string[], suite: "À classer lors de la prochaine revue.", preuve: "Action non encore classée" };
  if (c === "validation") return { ...base, type: "validation", motif: "Validation." };
  if (c === "document_attendu") return { ...base, type: "a_fournir", motif: "Information ou fichier attendu." };
  if (c === "travail_en_cours") return { ...base, type: "claude", responsable: "Claude", motif: "Travail en cours." };
  return { ...base, type: "decision", motif: "Décision (action non classée : comptée par prudence)." };
}
/** Intervention personnelle IMMÉDIATEMENT réalisable : décision ou validation, sans dépendance en attente. */
export const estPersonnelle = (a: ActionCat) => { const k = classer(a); return (aTraiter(a) || (estOuverte(a) && !!k.fondatriceMemeEnCours)) && ["decision", "validation", "a_fournir"].includes(k.type) && k.realisable !== false; };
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
    execution: par("execution"), validationTechnique: par("validation_technique"), claude: par("claude"), core: par("core"), collaborateurs: par("collaborateur"), partenaires: par("partenaire"), prestataires: par("prestataire"),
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
