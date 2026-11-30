// ═══════════════════════════════════════════════════════════
// Paiements multi-entreprises — règles pures (aucun accès réseau ni base)
// Chaque entreprise (bellaia_organisations) relie SON prestataire (SumUp, plus tard Stripe).
// Utilisé par les routes serveur /api/paiements/organisation/* et par l'écran
// « Paramètres → Moyens de paiement ». Testé : tests/unit/t_paiements_multi.js
// Référence : documentation officielle SumUp (developer.sumup.com, consultée le 30/11/2026).
// ═══════════════════════════════════════════════════════════

export type Prestataire = "sumup" | "stripe";
export type ModeCompte = "preparation" | "sandbox" | "production";
export type StatutConnexion = "non_connecte" | "connecte" | "expire" | "erreur" | "deconnecte";
export type NatureVente = "vente_directe" | "commande_bella_studio" | "collaboration";
export type TypeReglement = "total" | "acompte" | "solde";
export type StatutCommandePaiement =
  | "en_attente" | "acompte_recu" | "partiellement_paye" | "integralement_paye"
  | "echoue" | "annule" | "partiellement_rembourse" | "integralement_rembourse";

export const LIBELLES_STATUT: Record<StatutCommandePaiement, string> = {
  en_attente: "En attente de paiement", acompte_recu: "Acompte reçu", partiellement_paye: "Partiellement payé",
  integralement_paye: "Intégralement payé", echoue: "Paiement échoué", annule: "Paiement annulé",
  partiellement_rembourse: "Partiellement remboursé", integralement_rembourse: "Intégralement remboursé",
};

/** Actions soumises à permission, toujours vérifiées côté serveur. */
export type ActionPaiement = "consulter" | "configurer" | "encaisser" | "rembourser" | "exporter";
export const ACTIONS: ActionPaiement[] = ["consulter", "configurer", "encaisser", "rembourser", "exporter"];

// ── Portées OAuth SumUp (doc « OAuth 2.0 », tableau Authorization Scopes) ──
// transactions.history, user.app-settings, user.profile_readonly : accordées par défaut.
// payments et payment_instruments : vérification MANUELLE par SumUp, à demander (contact SumUp).
export const PORTEES_SUMUP = {
  lecture: ["transactions.history", "user.profile_readonly"],
  encaissement: ["payments"],
} as const;
export const PORTEES_A_DEMANDER_A_SUMUP = ["payments", "payment_instruments"];

/** Ce que permet la connexion selon les portées réellement accordées par SumUp. */
export function capacitesSumup(portees: string[]) {
  const a = new Set(portees);
  const paiements = a.has("payments") || a.has("checkouts.write");
  return {
    lireTransactions: a.has("transactions.history") || a.has("transactions.read"),
    lireProfil: a.has("user.profile_readonly") || a.has("user.profile"),
    // Liste des versements : GET /v1.0/merchants/{code}/payouts — portée user.profile ou user.profile_readonly
    lireVersements: a.has("user.profile_readonly") || a.has("user.profile"),
    creerPaiements: paiements,
    // Remboursement : POST /v1.0/merchants/{code}/payments/{transaction_id}/refunds — portée payments (ou refunds.write)
    rembourser: paiements || a.has("refunds.write"),
    terminal: a.has("readers.write"),
  };
}

// ── Isolation : un paiement ne part QUE vers le compte de l'entreprise concernée ──
export type CompteMarchand = {
  id: string; organisation_id: string; prestataire: Prestataire; mode: ModeCompte; statut: StatutConnexion;
  merchant_code: string | null; encaissements_actifs: boolean; portees: string[];
};
export type Organisation = { id: string; type: "interne" | "partenaire"; ventes_actives: boolean; statut_admin?: string };

export type DecisionRoutage =
  | { ok: true; compte: CompteMarchand; simulation: boolean }
  | { ok: false; code: string; message: string };

/**
 * Choisit le compte marchand pour encaisser une vente de l'organisation `orgId`.
 * Jamais de repli vers un autre compte (en particulier celui de Bella'Studio) :
 * sans compte de l'organisation, l'encaissement est refusé.
 */
export function choisirCompte(orgId: string, org: Organisation | null, comptes: CompteMarchand[], prestataire: Prestataire = "sumup"): DecisionRoutage {
  if (!org || org.id !== orgId) return { ok: false, code: "ORGANISATION_INCONNUE", message: "Entreprise inconnue." };
  const c = comptes.find(x => x.organisation_id === orgId && x.prestataire === prestataire);
  if (!c) return { ok: false, code: "AUCUN_COMPTE", message: "Aucun compte de paiement relié à cette entreprise." };
  if (c.organisation_id !== orgId) return { ok: false, code: "COMPTE_ETRANGER", message: "Ce compte appartient à une autre entreprise." };
  if (c.mode === "preparation") return { ok: true, compte: c, simulation: true };
  if (c.statut !== "connecte" || !c.merchant_code) return { ok: false, code: "COMPTE_NON_CONNECTE", message: "Le compte SumUp de l'entreprise n'est pas connecté." };
  if (!capacitesSumup(c.portees).creerPaiements) return { ok: false, code: "PORTEE_PAYMENTS_ABSENTE", message: "SumUp n'a pas encore accordé l'autorisation « payments » à l'application." };
  if (c.mode === "production" && (!c.encaissements_actifs || !org.ventes_actives))
    return { ok: false, code: "ENCAISSEMENTS_DESACTIVES", message: "Encaissements réels désactivés tant que les autorisations ne sont pas validées." };
  return { ok: true, compte: c, simulation: false };
}

/** Le marchand renvoyé par SumUp doit être celui enregistré pour CE compte. */
export function marchandConcorde(compte: CompteMarchand, merchantCodeSumup: string | null | undefined): boolean {
  return !!compte.merchant_code && !!merchantCodeSumup && compte.merchant_code === merchantCodeSumup;
}

// ── Permissions (sans raccourci « fondatrice générale ») ──
export type Acteur = { user_id: string; dirigeante_de: string[]; permissions: { permission: string; organisation_id: string; expire_le?: string | null }[]; partages: { organisation_id: string; perimetre: string[]; expire_le?: string | null }[] };

const valide = (expire?: string | null, maintenant = Date.now()) => !expire || new Date(expire).getTime() > maintenant;

/**
 * Droit d'une personne sur les paiements d'une entreprise.
 * La dirigeante (fonction « fondatrice_pole » de l'organisation) a tous les droits sur SON entreprise.
 * Toute autre personne — y compris la fondatrice de Bella'Studio — n'a que les permissions accordées
 * explicitement pour cette organisation. Un partage ne donne qu'un accès en lecture limité à son périmètre.
 */
export function peut(acteur: Acteur, orgId: string, action: ActionPaiement, maintenant = Date.now()): boolean {
  if (acteur.dirigeante_de.includes(orgId)) return true;
  return acteur.permissions.some(p => p.organisation_id === orgId && p.permission === `paiements.${action}` && valide(p.expire_le, maintenant));
}
export function perimetrePartage(acteur: Acteur, orgId: string, maintenant = Date.now()): string[] {
  return Array.from(new Set(acteur.partages.filter(p => p.organisation_id === orgId && valide(p.expire_le, maintenant)).flatMap(p => p.perimetre)));
}
export const PERIMETRES_PARTAGE: [string, string][] = [
  ["commandes_collaboration", "Commandes réalisées pour Bella'Studio et prestations de collaboration"],
  ["chiffre_affaires_agrege", "Chiffre d'affaires agrégé (sans détail des clients ni des transactions)"],
  ["statut_connexion", "État de la connexion SumUp (connecté ou non, sans données bancaires)"],
];

// ── Statut d'une commande à partir de ses opérations VÉRIFIÉES chez le prestataire ──
export type Operation = {
  type: TypeReglement; montant_centimes: number; statut: "en_attente" | "paye" | "echoue" | "annule" | "expire";
  montant_rembourse_centimes?: number; verifie_serveur: boolean;
};
export function statutCommande(totalCentimes: number, ops: Operation[]): { statut: StatutCommandePaiement; paye: number; rembourse: number; reste: number } {
  const verifiees = ops.filter(o => o.verifie_serveur);
  const payees = verifiees.filter(o => o.statut === "paye");
  const paye = payees.reduce((s, o) => s + o.montant_centimes, 0);
  const rembourse = payees.reduce((s, o) => s + Math.min(o.montant_rembourse_centimes || 0, o.montant_centimes), 0);
  const net = paye - rembourse;
  const reste = Math.max(0, totalCentimes - net);
  let statut: StatutCommandePaiement;
  if (rembourse > 0 && net <= 0) statut = "integralement_rembourse";
  else if (rembourse > 0) statut = "partiellement_rembourse";
  else if (paye >= totalCentimes && paye > 0) statut = "integralement_paye";
  else if (paye > 0 && payees.every(o => o.type === "acompte")) statut = "acompte_recu";
  else if (paye > 0) statut = "partiellement_paye";
  else if (verifiees.length && verifiees.every(o => o.statut === "annule" || o.statut === "expire")) statut = "annule";
  else if (verifiees.length && verifiees[verifiees.length - 1].statut === "echoue") statut = "echoue";
  else statut = "en_attente";
  return { statut, paye, rembourse, reste };
}

/** Montant à demander pour un règlement : jamais celui du navigateur. */
export function montantReglement(totalCentimes: number, acompteCentimes: number, ops: Operation[], type: TypeReglement): { ok: true; centimes: number } | { ok: false; code: string } {
  const { paye, rembourse, reste } = statutCommande(totalCentimes, ops);
  const enCours = ops.some(o => o.statut === "en_attente");
  if (enCours) return { ok: false, code: "PAIEMENT_DEJA_EN_COURS" };
  if (reste <= 0) return { ok: false, code: "DEJA_REGLE" };
  if (type === "acompte") {
    if (paye - rembourse > 0) return { ok: false, code: "ACOMPTE_DEJA_RECU" };
    if (!(acompteCentimes > 0) || acompteCentimes >= totalCentimes) return { ok: false, code: "ACOMPTE_INVALIDE" };
    return { ok: true, centimes: acompteCentimes };
  }
  if (type === "solde" && paye - rembourse <= 0) return { ok: false, code: "AUCUN_ACOMPTE_PREALABLE" };
  return { ok: true, centimes: reste };
}

/** Correspondance statut SumUp → statut d'opération (Checkout.status : PENDING, FAILED, PAID, EXPIRED). */
export function statutDepuisCheckout(s: string | null | undefined): Operation["statut"] {
  switch (String(s || "").toUpperCase()) {
    case "PAID": return "paye";
    case "FAILED": return "echoue";
    case "EXPIRED": return "expire";
    default: return "en_attente";
  }
}

// ── Notifications : la charge utile SumUp ne contient que { event_type, id } ──
// La doc impose de revérifier l'événement auprès de l'API ; aucune signature n'est documentée.
export function lireNotification(corps: unknown): { ok: true; checkout_id: string } | { ok: false; raison: string } {
  const c = corps as any;
  if (!c || typeof c !== "object") return { ok: false, raison: "corps_invalide" };
  if (c.event_type !== "CHECKOUT_STATUS_CHANGED") return { ok: false, raison: "evenement_ignore" };
  const id = String(c.id || "");
  if (!/^[A-Za-z0-9-]{6,80}$/.test(id)) return { ok: false, raison: "identifiant_invalide" };
  return { ok: true, checkout_id: id };
}
/** Empreinte d'un changement d'état : une même transition n'est appliquée qu'une fois. */
export const empreinteTransition = (compteId: string, checkoutId: string, statut: string, montantCentimes: number) => `${compteId}|${checkoutId}|${statut}|${montantCentimes}`;

/** Contrôle du checkout relu chez SumUp avant toute mise à jour. */
export function controlerCheckout(attendu: { checkout_reference: string; montant_centimes: number; devise: string; merchant_code: string }, relu: any): { ok: true } | { ok: false; code: string } {
  if (!relu) return { ok: false, code: "CHECKOUT_INTROUVABLE" };
  if (relu.checkout_reference !== attendu.checkout_reference) return { ok: false, code: "REFERENCE_DIFFERENTE" };
  if (relu.merchant_code !== attendu.merchant_code) return { ok: false, code: "MARCHAND_DIFFERENT" };
  if (String(relu.currency || "").toUpperCase() !== attendu.devise.toUpperCase()) return { ok: false, code: "DEVISE_DIFFERENTE" };
  if (Math.round(Number(relu.amount) * 100) !== attendu.montant_centimes) return { ok: false, code: "MONTANT_DIFFERENT" };
  return { ok: true };
}

// ── Remboursements : demande puis confirmation explicite ──
export function controlerRemboursement(op: { montant_centimes: number; montant_rembourse_centimes?: number; statut: string; transaction_id?: string | null }, demandeCentimes: number | null): { ok: true; centimes: number; partiel: boolean } | { ok: false; code: string } {
  if (op.statut !== "paye" || !op.transaction_id) return { ok: false, code: "NON_REMBOURSABLE" };
  const dispo = op.montant_centimes - (op.montant_rembourse_centimes || 0);
  if (dispo <= 0) return { ok: false, code: "DEJA_REMBOURSE" };
  const c = demandeCentimes == null ? dispo : demandeCentimes;
  if (!Number.isInteger(c) || c <= 0) return { ok: false, code: "MONTANT_INVALIDE" };
  if (c > dispo) return { ok: false, code: "MONTANT_SUPERIEUR_AU_DISPONIBLE" };
  return { ok: true, centimes: c, partiel: c < dispo };
}
export const DUREE_CONFIRMATION_MS = 10 * 60 * 1000;
export function confirmationValide(demande: { cree_le: string; demande_par: string; statut: string }, confirmePar: string, maintenant = Date.now()): { ok: true } | { ok: false; code: string } {
  if (demande.statut !== "demande") return { ok: false, code: "DEJA_TRAITE" };
  if (maintenant - new Date(demande.cree_le).getTime() > DUREE_CONFIRMATION_MS) return { ok: false, code: "CONFIRMATION_EXPIREE" };
  if (!confirmePar) return { ok: false, code: "CONFIRMATION_ANONYME" };
  return { ok: true };
}

// ── Jetons OAuth ──
export function jetonAExpire(expireLe: string | null | undefined, maintenant = Date.now(), margeMs = 60_000): boolean {
  return !expireLe || new Date(expireLe).getTime() - margeMs <= maintenant;
}
/** Après un échec de rafraîchissement « invalid_grant », la connexion doit être refaite (doc OAuth SumUp). */
export function statutApresRafraichissement(reponse: { ok: boolean; erreur?: string }): StatutConnexion {
  if (reponse.ok) return "connecte";
  return reponse.erreur === "invalid_grant" ? "expire" : "erreur";
}

// ── Tableau de bord : une seule source par grandeur, pour éviter les doubles comptes ──
// Chiffre d'affaires = transactions SUCCESSFUL du prestataire (pas les factures, pas les versements).
// Encaissé net = versements (type PAYOUT) ; frais = frais des versements ; remboursements = refunded_amount.
// Les factures et commandes servent au « restant dû » ; les versements ne s'ajoutent jamais au chiffre d'affaires.
export type TransactionSynchro = { id: string; montant_centimes: number; statut: string; horodatage: string; montant_rembourse_centimes?: number; type?: string };
export type VersementSynchro = { id: string; type: string; montant_centimes: number; frais_centimes: number; date: string; statut: string };
export type CommandeSuivi = { total_centimes: number; ops: Operation[]; cout_production_centimes?: number | null };

function debutPeriode(p: "jour" | "semaine" | "mois" | "annee", ref: Date): Date {
  const d = new Date(Date.UTC(ref.getUTCFullYear(), ref.getUTCMonth(), ref.getUTCDate()));
  if (p === "semaine") d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  if (p === "mois") d.setUTCDate(1);
  if (p === "annee") { d.setUTCMonth(0); d.setUTCDate(1); }
  return d;
}

export function tableauDeBord(tx: TransactionSynchro[], versements: VersementSynchro[], commandes: CommandeSuivi[], ref = new Date()) {
  const reussies = tx.filter(t => t.statut === "SUCCESSFUL" || t.statut === "REFUNDED");
  const ca = (p: "jour" | "semaine" | "mois" | "annee") => { const d = debutPeriode(p, ref).getTime(); return reussies.filter(t => new Date(t.horodatage).getTime() >= d && new Date(t.horodatage).getTime() <= ref.getTime()).reduce((s, t) => s + t.montant_centimes, 0); };
  const rembourse = reussies.reduce((s, t) => s + (t.montant_rembourse_centimes || 0), 0);
  const ok = versements.filter(v => v.statut === "SUCCESSFUL");
  const verse = ok.filter(v => v.type === "PAYOUT").reduce((s, v) => s + v.montant_centimes, 0);
  const deductions = ok.filter(v => v.type !== "PAYOUT").reduce((s, v) => s + v.montant_centimes, 0);
  const frais = ok.reduce((s, v) => s + v.frais_centimes, 0);
  const etats = commandes.map(c => ({ c, e: statutCommande(c.total_centimes, c.ops) }));
  const enAttente = etats.filter(x => x.e.statut === "en_attente").reduce((s, x) => s + x.c.total_centimes, 0);
  const acomptes = etats.filter(x => x.e.statut === "acompte_recu").reduce((s, x) => s + x.e.paye, 0);
  const restantDu = etats.filter(x => !["annule", "integralement_rembourse"].includes(x.e.statut)).reduce((s, x) => s + x.e.reste, 0);
  const avecCout = etats.filter(x => x.c.cout_production_centimes != null && x.e.paye > 0);
  const coutProduction = avecCout.reduce((s, x) => s + (x.c.cout_production_centimes || 0), 0);
  const margeReelle = avecCout.length ? avecCout.reduce((s, x) => s + (x.e.paye - x.e.rembourse), 0) - coutProduction : null;
  return {
    ca_jour: ca("jour"), ca_semaine: ca("semaine"), ca_mois: ca("mois"), ca_annee: ca("annee"),
    paiements_recus: reussies.length, rembourse, frais, verse_net: verse, deductions,
    en_attente: enAttente, acomptes, restant_du: restantDu,
    cout_production: avecCout.length ? coutProduction : null, marge_reelle: margeReelle,
    commandes_sans_cout: etats.filter(x => x.c.cout_production_centimes == null).length,
  };
}

// ── Export comptable (CSV ; une ligne par transaction, pas de donnée de carte) ──
export function exportCsv(tx: (TransactionSynchro & { reference?: string; nature?: NatureVente; frais_centimes?: number })[]): string {
  const e = (v: unknown) => { const s = String(v ?? ""); return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const c = (n?: number) => ((n || 0) / 100).toFixed(2).replace(".", ",");
  const lignes = ["date;identifiant;reference;nature;statut;montant;rembourse;frais"];
  for (const t of tx) lignes.push([t.horodatage.slice(0, 10), t.id, t.reference, t.nature, t.statut, c(t.montant_centimes), c(t.montant_rembourse_centimes), c(t.frais_centimes)].map(e).join(";"));
  return lignes.join("\n");
}

/** Référence de checkout : unique, ≤ 64 caractères (CheckoutCreateRequest.checkout_reference), rattachée à l'organisation. */
export function referenceCheckout(orgId: string, commandeRef: string, type: TypeReglement, alea: string): string {
  const org = orgId.replace(/-/g, "").slice(0, 8).toUpperCase();
  const cmd = commandeRef.replace(/[^A-Za-z0-9-]/g, "").slice(0, 24).toUpperCase();
  return `ORG${org}-${cmd}-${type.slice(0, 3).toUpperCase()}-${alea.replace(/[^A-Za-z0-9]/g, "").slice(0, 12).toUpperCase()}`.slice(0, 64);
}

/** Fonctions SumUp : automatisable depuis Bellaïa ou à faire dans SumUp. */
export const FONCTIONS_SUMUP: { fonction: string; dispo: "automatisable" | "manuel" | "sous_condition"; detail: string }[] = [
  { fonction: "Connexion du compte (OAuth, code d'autorisation)", dispo: "automatisable", detail: "https://api.sumup.com/authorize puis /token ; jeton d'accès d'environ 1 h, jeton de rafraîchissement." },
  { fonction: "Informations du compte marchand", dispo: "automatisable", detail: "GET /v0.1/memberships puis GET /v1/merchants/{code} (portée user.profile_readonly, accordée par défaut)." },
  { fonction: "Historique des transactions", dispo: "automatisable", detail: "GET /v2.1/merchants/{code}/transactions/history (portée transactions.history, accordée par défaut)." },
  { fonction: "Versements bancaires et frais", dispo: "automatisable", detail: "GET /v1.0/merchants/{code}/payouts (types PAYOUT et déductions, champ fee)." },
  { fonction: "Paiement en ligne, intégral, acompte, solde", dispo: "sous_condition", detail: "POST /v0.1/checkouts avec page SumUp hébergée ; exige la portée « payments », vérifiée manuellement par SumUp. Un acompte et un solde = deux checkouts distincts." },
  { fonction: "Liens de paiement", dispo: "sous_condition", detail: "Pas d'API « liens de paiement » documentée : un checkout avec page hébergée sert de lien (même condition « payments »). Les liens créés dans l'application SumUp restent manuels." },
  { fonction: "Remboursement intégral ou partiel", dispo: "sous_condition", detail: "POST /v1.0/merchants/{code}/payments/{transaction_id}/refunds, montant facultatif en centimes ; portée « payments »." },
  { fonction: "Encaissement par terminal (Solo, Cloud API)", dispo: "sous_condition", detail: "Appairage du lecteur, clé d'affiliation (Affiliate Key) créée dans le compte SumUp, portée readers.write. Testable avec Virtual Solo." },
  { fonction: "Notifications de paiement", dispo: "automatisable", detail: "POST vers return_url avec { event_type: CHECKOUT_STATUS_CHANGED, id } ; aucune signature documentée : relecture obligatoire du checkout ; nouvelles tentatives à 1 min, 5 min, 20 min, 2 h." },
  { fonction: "Déconnexion côté SumUp", dispo: "manuel", detail: "Aucun point de révocation documenté : Bellaïa efface ses jetons ; l'autorisation de l'application se retire dans le compte SumUp." },
  { fonction: "Factures, TVA, paramètres de versement", dispo: "manuel", detail: "Dans le tableau de bord SumUp (portée user.payout-settings non demandée)." },
];

// ── Assistant de configuration guidé (aucun mot de passe, aucune clé, aucun paiement réel) ──
// Chaque étape dit QUI agit, ce qui est fait, bloqué ou en attente, et la prochaine action. Déterministe et testé.
export type StatutEtape = "fait" | "a_faire" | "bloque" | "en_attente" | "a_verifier" | "desactive";
export type EtapeAssistant = { cle: string; titre: string; acteur: "fondatrice" | "dirigeante" | "sumup"; statut: StatutEtape; explication: string; action?: "connecter" | "reconnecter" | "synchroniser" | "verifier" };
export type ContexteAssistant = {
  baseActive: boolean;
  dernierCode?: string | null; // dernier code renvoyé par une route serveur (PAIEMENTS_FERMES, APPLICATION_OAUTH_ABSENTE…)
  compte: { statut: StatutConnexion; mode: ModeCompte; portees: string[]; encaissements_actifs: boolean; derniere_synchro: string | null } | null;
};
export const EXPLICATIONS_CODES: Record<string, string> = {
  PAIEMENTS_FERMES: "Le service de paiement des entreprises n'est pas encore ouvert sur le serveur (réglage de la fondatrice).",
  CHIFFREMENT_NON_CONFIGURE: "La clé de chiffrement des jetons n'est pas encore configurée sur le serveur (réglage de la fondatrice).",
  APPLICATION_OAUTH_ABSENTE: "L'application Bellaïa n'est pas encore enregistrée auprès de SumUp (réglage de la fondatrice).",
  AUTORISATION_REFUSEE: "La connexion a été refusée ou annulée sur la page SumUp. Vous pouvez recommencer.",
  AUCUN_MARCHAND: "Ce compte SumUp ne donne accès à aucun compte marchand. Vérifiez que l'entreprise est bien enregistrée chez SumUp.",
  PLUSIEURS_MARCHANDS: "Cette connexion donne accès à plusieurs comptes marchands : connectez-vous avec le compte de l'entreprise uniquement.",
  MARCHAND_DEJA_RELIE: "Ce compte SumUp est déjà relié à une autre entreprise : il ne peut pas servir deux fois.",
  MARCHAND_DIFFERENT: "Le compte SumUp a changé depuis la connexion : reconnectez le bon compte.",
  ECHANGE_REFUSE: "SumUp a refusé la connexion. Recommencez ; si cela persiste, prévenez la fondatrice.",
  AUTORISATION_EXPIREE: "L'autorisation a expiré : reconnectez le compte.",
  ACCES_REFUSE: "Votre compte n'a pas l'autorisation de configurer les paiements de cette entreprise.",
};
const BLOQUE_SERVEUR = new Set(["PAIEMENTS_FERMES", "CHIFFREMENT_NON_CONFIGURE"]);

export function assistantSumup(ctx: ContexteAssistant) {
  const c = ctx.compte; const code = ctx.dernierCode || null;
  const cap = capacitesSumup(c?.portees || []);
  const dejaConnecte = !!c && ["connecte", "expire", "erreur"].includes(c.statut) && (c.portees.length > 0 || !!c.derniere_synchro);
  const E: EtapeAssistant[] = [];
  E.push({ cle: "base", titre: "Module de paiement activé dans la base", acteur: "fondatrice",
    statut: ctx.baseActive ? "fait" : "bloque",
    explication: ctx.baseActive ? "Les tables de paiement propres à l'entreprise sont en place." : "Migration 0149 préparée, appliquée seulement après une sauvegarde restaurée « COMPLET » et l'accord de la fondatrice. En attendant, l'entreprise prépare son catalogue, ses tarifs et ses devis." });
  E.push({ cle: "serveur", titre: "Service ouvert sur le serveur", acteur: "fondatrice",
    statut: !ctx.baseActive ? "en_attente" : code && BLOQUE_SERVEUR.has(code) ? "bloque" : dejaConnecte ? "fait" : "a_verifier",
    explication: code && BLOQUE_SERVEUR.has(code) ? EXPLICATIONS_CODES[code] : "Réglages serveur de la fondatrice (ouverture du service, clé de chiffrement). Vérifié au premier essai de connexion." });
  E.push({ cle: "application", titre: "Application Bellaïa enregistrée chez SumUp", acteur: "fondatrice",
    statut: !ctx.baseActive ? "en_attente" : code === "APPLICATION_OAUTH_ABSENTE" ? "bloque" : dejaConnecte ? "fait" : "a_verifier",
    explication: code === "APPLICATION_OAUTH_ABSENTE" ? EXPLICATIONS_CODES[code] : "Enregistrement unique sur le portail développeurs de SumUp, avec l'adresse de retour de Bellaïa. Aucune donnée de l'entreprise n'y est saisie." });
  const statutConnexion: StatutEtape = !ctx.baseActive ? "en_attente" : c?.statut === "connecte" ? "fait" : code && (BLOQUE_SERVEUR.has(code) || code === "APPLICATION_OAUTH_ABSENTE") ? "en_attente" : "a_faire";
  E.push({ cle: "connexion", titre: "Compte SumUp de l'entreprise connecté", acteur: "dirigeante", statut: statutConnexion,
    action: c && ["expire", "erreur"].includes(c.statut) ? "reconnecter" : c?.statut === "connecte" ? "verifier" : "connecter",
    explication: c?.statut === "connecte" ? "Connexion active. Elle peut être vérifiée à tout moment."
      : code && EXPLICATIONS_CODES[code] && !BLOQUE_SERVEUR.has(code) && code !== "APPLICATION_OAUTH_ABSENTE" ? EXPLICATIONS_CODES[code]
      : "Bouton « Connecter » : vous êtes envoyée sur la page officielle de SumUp, vous y acceptez l'accès, puis vous revenez ici. Bellaïa ne voit jamais votre mot de passe." });
  E.push({ cle: "test", titre: "Essai avec un compte de test SumUp", acteur: "dirigeante",
    statut: !c || c.statut !== "connecte" ? "en_attente" : c.mode === "sandbox" || c.mode === "production" ? "fait" : "a_faire",
    explication: "Recommandé avant tout encaissement : un compte de test SumUp (bac à sable) ne déplace aucun argent." });
  E.push({ cle: "lecture", titre: "Transactions et versements synchronisés", acteur: "dirigeante",
    statut: !c || c.statut !== "connecte" ? "en_attente" : !cap.lireTransactions ? "bloque" : c.derniere_synchro ? "fait" : "a_faire",
    action: c?.statut === "connecte" && cap.lireTransactions ? "synchroniser" : undefined,
    explication: c?.statut === "connecte" && !cap.lireTransactions ? "SumUp n'a pas accordé la lecture de l'historique : reconnectez le compte en acceptant tous les accès demandés." : "Récupère les ventes, frais et versements bancaires de l'entreprise, sans double comptage." });
  E.push({ cle: "encaissement", titre: "Autorisation d'encaisser depuis Bellaïa", acteur: "sumup",
    statut: !c || c.statut !== "connecte" ? "en_attente" : cap.creerPaiements ? "fait" : "en_attente",
    explication: cap.creerPaiements ? "SumUp a accordé l'encaissement : paiement en ligne, acompte, solde et remboursement possibles."
      : "SumUp accorde l'autorisation « payments » après une vérification manuelle de l'application. En attendant, les paiements se font dans l'application SumUp comme aujourd'hui." });
  E.push({ cle: "reel", titre: "Encaissements réels activés", acteur: "fondatrice",
    statut: c?.mode === "production" && c.encaissements_actifs && cap.creerPaiements ? "fait" : "desactive",
    explication: "Volontairement désactivé : s'active seulement après les essais réussis en compte de test et l'accord explicite de la fondatrice et de la dirigeante." });
  const faites = E.filter(e => e.statut === "fait").length;
  const prochaine = E.find(e => e.statut !== "fait" && e.statut !== "desactive") || null;
  const disponibles = FONCTIONS_SUMUP.filter(f => f.dispo === "automatisable" && (f.fonction.startsWith("Connexion") || f.fonction.startsWith("Notifications") ? c?.statut === "connecte" : f.fonction.startsWith("Historique") ? cap.lireTransactions && c?.statut === "connecte" : (cap.lireProfil && c?.statut === "connecte"))).map(f => f.fonction);
  const nonActivees = FONCTIONS_SUMUP.filter(f => !disponibles.includes(f.fonction) && f.dispo !== "manuel").map(f => f.fonction);
  const manquantes = c?.statut === "connecte" ? [...PORTEES_SUMUP.lecture, ...PORTEES_SUMUP.encaissement].filter(p => !c.portees.includes(p)) : [];
  return { etapes: E, faites, total: E.length, prochaine, fonctionsDisponibles: disponibles, fonctionsNonActivees: nonActivees, autorisationsManquantes: manquantes, dansSumup: FONCTIONS_SUMUP.filter(f => f.dispo === "manuel").map(f => f.fonction) };
}
