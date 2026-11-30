// ═══════════════════════════════════════════════════════════
// Service des paiements PAR ENTREPRISE (serveur). Indépendant du stockage (interface Depot) et du réseau
// (Fetch injecté) : testé sans base ni SumUp réels (tests/unit/t_paiements_service.js), branché en production
// sur Supabase (depotSupabase.ts) et sur l'API SumUp.
// Règles : multiEntreprises.ts. Fermé tant que PAIEMENTS_ORGANISATION_ACTIF ≠ "true".
// ═══════════════════════════════════════════════════════════
import {
  ACTIONS, type ActionPaiement, type Acteur, type CompteMarchand, type Operation, type Organisation, type TypeReglement,
  capacitesSumup, choisirCompte, confirmationValide, controlerCheckout, controlerRemboursement, empreinteTransition, jetonAExpire,
  lireNotification, marchandConcorde, montantReglement, peut, PORTEES_SUMUP, referenceCheckout, statutApresRafraichissement,
  statutCommande, statutDepuisCheckout,
} from "../../modules/paiements/multiEntreprises";
import * as S from "../sumupOrganisation";

export type Secret = { compte_id: string; jeton_acces_chiffre: string | null; jeton_rafraichissement_chiffre: string | null; expire_le: string | null };
export type CompteDb = CompteMarchand & { nom_marchand?: string | null; derniere_synchro?: string | null; derniere_erreur?: string | null };
export type CommandeDb = { id: string; organisation_id: string; reference: string; total_centimes: number; acompte_centimes: number; statut_paiement: string };
export type OperationDb = Operation & { id: string; organisation_id: string; compte_id: string; commande_id: string; checkout_reference: string; checkout_id: string | null; transaction_id: string | null; simulation: boolean; devise: string };
export type DemandeRemb = { id: string; organisation_id: string; compte_id: string; operation_id: string; montant_centimes: number; statut: string; demande_par: string; cree_le: string };

export interface Depot {
  acteur(userId: string): Promise<Acteur & { suspendu: boolean }>;
  organisation(id: string): Promise<Organisation | null>;
  comptes(orgId: string): Promise<CompteDb[]>;
  compte(id: string): Promise<CompteDb | null>;
  comptesParMarchand(merchantCode: string): Promise<CompteDb[]>;
  creerCompte(orgId: string, prestataire: "sumup"): Promise<CompteDb>;
  majCompte(id: string, champs: Partial<CompteDb> & Record<string, unknown>): Promise<void>;
  secret(compteId: string): Promise<Secret | null>;
  ecrireSecret(s: Secret): Promise<void>;
  effacerSecret(compteId: string): Promise<void>;
  creerEtat(empreinte: string, compteId: string, userId: string): Promise<void>;
  consommerEtat(empreinte: string): Promise<{ compte_id: string; user_id: string } | null>; // null si inconnu, expiré ou déjà utilisé
  commande(id: string): Promise<CommandeDb | null>;
  operations(commandeId: string): Promise<OperationDb[]>;
  operationParCheckout(compteId: string, checkoutId: string): Promise<OperationDb | null>;
  operation(id: string): Promise<OperationDb | null>;
  creerOperation(o: Omit<OperationDb, "id" | "verifie_serveur" | "montant_rembourse_centimes"> & { cle_idempotence: string; cree_par: string }): Promise<{ ok: true; id: string } | { ok: false; doublon: true }>;
  majOperation(id: string, champs: Record<string, unknown>): Promise<void>;
  majStatutCommande(id: string, statut: string): Promise<void>;
  noterTransition(compteId: string, type: string, objetId: string, empreinte: string): Promise<boolean>; // false = déjà traitée
  enregistrerTransactions(compteId: string, orgId: string, lignes: any[]): Promise<number>;
  enregistrerVersements(compteId: string, orgId: string, lignes: any[]): Promise<number>;
  creerDemande(d: Omit<DemandeRemb, "id" | "statut" | "cree_le"> & { cle_idempotence: string; motif?: string | null }): Promise<{ ok: true; id: string } | { ok: false; doublon: true }>;
  demande(id: string): Promise<DemandeRemb | null>;
  majDemande(id: string, champs: Record<string, unknown>): Promise<boolean>; // false si déjà traitée (mise à jour conditionnelle)
  journal(orgId: string, compteId: string | null, userId: string | null, action: string, niveau: "info" | "alerte" | "erreur", details: Record<string, unknown>): Promise<void>;
}

export type Contexte = { depot: Depot; fetch: S.Fetch; env: Record<string, string | undefined>; maintenant?: () => number; alea?: () => string };
export type Resultat<T = Record<string, unknown>> = { status: number; corps: T & { code?: string; message?: string } };
const r = <T extends Record<string, unknown>>(status: number, corps: T) => ({ status, corps });
const non = (status: number, code: string, message: string) => r(status, { code, message });

export function serviceOuvert(env: Contexte["env"]): Resultat | null {
  if (env.PAIEMENTS_ORGANISATION_ACTIF !== "true") return non(503, "PAIEMENTS_FERMES", "Les paiements des entreprises partenaires ne sont pas encore ouverts.");
  if (!S.cleChiffrement(env as NodeJS.ProcessEnv)) return non(503, "CHIFFREMENT_NON_CONFIGURE", "Configuration serveur incomplète.");
  return null;
}

async function autoriser(ctx: Contexte, userId: string | null, orgId: string, action: ActionPaiement): Promise<Resultat | null> {
  if (!userId) return non(401, "NON_CONNECTE", "Connectez-vous.");
  if (!ACTIONS.includes(action)) return non(400, "ACTION_INCONNUE", "Action inconnue.");
  const a = await ctx.depot.acteur(userId);
  if (a.suspendu || !peut(a, orgId, action, ctx.maintenant?.() ?? Date.now())) {
    await ctx.depot.journal(orgId, null, userId, "acces.refuse", "alerte", { action });
    return non(403, "ACCES_REFUSE", "Vous n'avez pas l'autorisation pour cette entreprise.");
  }
  return null;
}

/** Jeton d'accès valide de CE compte (rafraîchi au besoin). Jamais de jeton d'un autre compte. */
async function jeton(ctx: Contexte, c: CompteDb): Promise<{ ok: true; jeton: string } | { ok: false; code: string }> {
  const cle = S.cleChiffrement(ctx.env as NodeJS.ProcessEnv); const sec = await ctx.depot.secret(c.id);
  if (!cle || !sec?.jeton_acces_chiffre) return { ok: false, code: "COMPTE_NON_CONNECTE" };
  const now = ctx.maintenant?.() ?? Date.now();
  if (!jetonAExpire(sec.expire_le, now)) return { ok: true, jeton: S.dechiffrer(sec.jeton_acces_chiffre, cle) };
  const app = S.applicationOAuth(ctx.env as NodeJS.ProcessEnv);
  if (!app || !sec.jeton_rafraichissement_chiffre) { await ctx.depot.majCompte(c.id, { statut: "expire" }); return { ok: false, code: "AUTORISATION_EXPIREE" }; }
  const rep = await S.rafraichir(ctx.fetch, app, S.dechiffrer(sec.jeton_rafraichissement_chiffre, cle), now);
  if (rep.ok === false) {
    const statut = statutApresRafraichissement({ ok: false, erreur: rep.erreur });
    await ctx.depot.majCompte(c.id, { statut, derniere_erreur: `rafraîchissement : ${rep.erreur}` });
    await ctx.depot.journal(c.organisation_id, c.id, null, "connexion.expiree", "alerte", { erreur: rep.erreur });
    return { ok: false, code: statut === "expire" ? "AUTORISATION_EXPIREE" : "ERREUR_PRESTATAIRE" };
  }
  await ctx.depot.ecrireSecret({ compte_id: c.id, jeton_acces_chiffre: S.chiffrer(rep.jetons.access_token, cle), jeton_rafraichissement_chiffre: rep.jetons.refresh_token ? S.chiffrer(rep.jetons.refresh_token, cle) : null, expire_le: rep.jetons.expire_le });
  return { ok: true, jeton: rep.jetons.access_token };
}

// ── Connexion OAuth ──
export async function connecter(ctx: Contexte, userId: string | null, orgId: string, avecEncaissement: boolean): Promise<Resultat> {
  const ferme = serviceOuvert(ctx.env); if (ferme) return ferme;
  const refus = await autoriser(ctx, userId, orgId, "configurer"); if (refus) return refus;
  const app = S.applicationOAuth(ctx.env as NodeJS.ProcessEnv);
  if (!app) return non(503, "APPLICATION_OAUTH_ABSENTE", "L'application Bellaïa n'est pas encore enregistrée auprès de SumUp.");
  const org = await ctx.depot.organisation(orgId); if (!org) return non(404, "ORGANISATION_INCONNUE", "Entreprise inconnue.");
  const c = (await ctx.depot.comptes(orgId)).find(x => x.prestataire === "sumup") || await ctx.depot.creerCompte(orgId, "sumup");
  const etat = S.nouvelEtat();
  await ctx.depot.creerEtat(S.empreinte(etat), c.id, userId!);
  const portees = [...PORTEES_SUMUP.lecture, ...(avecEncaissement ? PORTEES_SUMUP.encaissement : [])];
  await ctx.depot.journal(orgId, c.id, userId, "connexion.demandee", "info", { portees });
  return r(200, { url: S.urlAutorisation(app, etat, portees) });
}

export async function retourOAuth(ctx: Contexte, code: string | null, etat: string | null, erreur: string | null): Promise<Resultat<{ organisation_id?: string }>> {
  const ferme = serviceOuvert(ctx.env); if (ferme) return ferme;
  if (!etat) return non(400, "ETAT_MANQUANT", "Retour SumUp incomplet.");
  const e = await ctx.depot.consommerEtat(S.empreinte(etat));
  if (!e) return non(400, "ETAT_INVALIDE", "Lien de connexion expiré ou déjà utilisé. Recommencez la connexion.");
  const c = await ctx.depot.compte(e.compte_id); if (!c) return non(404, "COMPTE_INCONNU", "Compte introuvable.");
  // La personne qui revient doit toujours avoir le droit de configurer (révocation possible entre-temps).
  const refus = await autoriser(ctx, e.user_id, c.organisation_id, "configurer"); if (refus) return refus;
  if (erreur || !code) { await ctx.depot.majCompte(c.id, { derniere_erreur: `autorisation refusée : ${erreur || "sans code"}` }); return non(400, "AUTORISATION_REFUSEE", "La connexion a été refusée dans SumUp."); }
  const app = S.applicationOAuth(ctx.env as NodeJS.ProcessEnv); const cle = S.cleChiffrement(ctx.env as NodeJS.ProcessEnv);
  if (!app || !cle) return non(503, "APPLICATION_OAUTH_ABSENTE", "Configuration serveur incomplète.");
  const rep = await S.echangerCode(ctx.fetch, app, code, ctx.maintenant?.() ?? Date.now());
  if (rep.ok === false) { await ctx.depot.majCompte(c.id, { statut: "erreur", derniere_erreur: `échange du code : ${rep.erreur}` }); return non(502, "ECHANGE_REFUSE", "SumUp a refusé l'échange du code."); }
  const m = await S.marchands(ctx.fetch, rep.jetons.access_token);
  if (m.ok === false || m.codes.length === 0) { await ctx.depot.majCompte(c.id, { statut: "erreur", derniere_erreur: "aucun compte marchand accessible" }); return non(409, "AUCUN_MARCHAND", "Aucun compte marchand SumUp accessible avec cette connexion."); }
  if (m.codes.length > 1) { await ctx.depot.majCompte(c.id, { statut: "erreur", derniere_erreur: "plusieurs comptes marchands : choix à faire" }); return non(409, "PLUSIEURS_MARCHANDS", "Cette connexion donne accès à plusieurs comptes marchands ; connectez-vous avec le compte de l'entreprise seulement."); }
  const choisi = m.codes[0];
  // Un compte marchand déjà relié à une autre entreprise est refusé (aussi garanti par l'index unique en base).
  for (const autre of await ctx.depot.comptesParMarchand(choisi.code)) {
    if (autre.organisation_id !== c.organisation_id) { await ctx.depot.journal(c.organisation_id, c.id, e.user_id, "connexion.marchand_deja_relie", "alerte", {}); return non(409, "MARCHAND_DEJA_RELIE", "Ce compte SumUp est déjà relié à une autre entreprise."); }
  }
  await ctx.depot.ecrireSecret({ compte_id: c.id, jeton_acces_chiffre: S.chiffrer(rep.jetons.access_token, cle), jeton_rafraichissement_chiffre: rep.jetons.refresh_token ? S.chiffrer(rep.jetons.refresh_token, cle) : null, expire_le: rep.jetons.expire_le });
  await ctx.depot.majCompte(c.id, { statut: "connecte", merchant_code: choisi.code, nom_marchand: choisi.nom, portees: rep.jetons.portees,
    mode: choisi.sandbox ? "sandbox" : "production", encaissements_actifs: false, connecte_par: e.user_id, connecte_le: new Date(ctx.maintenant?.() ?? Date.now()).toISOString(), derniere_erreur: null });
  await ctx.depot.journal(c.organisation_id, c.id, e.user_id, "connexion.etablie", "info", { sandbox: choisi.sandbox, portees: rep.jetons.portees });
  return r(200, { organisation_id: c.organisation_id });
}

export async function verifierConnexion(ctx: Contexte, userId: string | null, orgId: string): Promise<Resultat> {
  const ferme = serviceOuvert(ctx.env); if (ferme) return ferme;
  const refus = await autoriser(ctx, userId, orgId, "consulter"); if (refus) return refus;
  const c = (await ctx.depot.comptes(orgId)).find(x => x.prestataire === "sumup");
  if (!c || c.statut === "non_connecte" || c.statut === "deconnecte") return r(200, { statut: c?.statut || "non_connecte" });
  const j = await jeton(ctx, c); if (j.ok === false) return r(200, { statut: (await ctx.depot.compte(c.id))?.statut || "erreur", code: j.code });
  const m = await S.lireMarchand(ctx.fetch, j.jeton, c.merchant_code || "");
  const now = new Date(ctx.maintenant?.() ?? Date.now()).toISOString();
  if (m.ok === false) { await ctx.depot.majCompte(c.id, { statut: m.status === 401 ? "expire" : "erreur", derniere_erreur: `vérification : HTTP ${m.status}`, derniere_verification: now }); return r(200, { statut: m.status === 401 ? "expire" : "erreur" }); }
  if (m.data?.merchant_code && !marchandConcorde(c, m.data.merchant_code)) { await ctx.depot.journal(orgId, c.id, userId, "connexion.marchand_different", "erreur", {}); return non(409, "MARCHAND_DIFFERENT", "Le compte SumUp répondu n'est pas celui de l'entreprise."); }
  await ctx.depot.majCompte(c.id, { statut: "connecte", derniere_verification: now, derniere_erreur: null });
  return r(200, { statut: "connecte", mode: c.mode, merchant_code: c.merchant_code, nom: m.data?.company?.name ?? m.data?.business_profile?.name ?? c.nom_marchand ?? null,
    pays: m.data?.country ?? null, capacites: capacitesSumup(c.portees), encaissements_actifs: c.encaissements_actifs });
}

export async function deconnecter(ctx: Contexte, userId: string | null, orgId: string): Promise<Resultat> {
  const ferme = serviceOuvert(ctx.env); if (ferme) return ferme;
  const refus = await autoriser(ctx, userId, orgId, "configurer"); if (refus) return refus;
  const c = (await ctx.depot.comptes(orgId)).find(x => x.prestataire === "sumup"); if (!c) return r(200, { statut: "non_connecte" });
  await ctx.depot.effacerSecret(c.id);
  await ctx.depot.majCompte(c.id, { statut: "deconnecte", encaissements_actifs: false });
  await ctx.depot.journal(orgId, c.id, userId, "connexion.retiree", "info", {});
  return r(200, { statut: "deconnecte", rappel: "Retirez aussi l'autorisation de l'application Bellaïa dans votre compte SumUp si vous ne souhaitez plus l'utiliser." });
}

export async function synchroniser(ctx: Contexte, userId: string | null, orgId: string): Promise<Resultat> {
  const ferme = serviceOuvert(ctx.env); if (ferme) return ferme;
  const refus = await autoriser(ctx, userId, orgId, "consulter"); if (refus) return refus;
  const c = (await ctx.depot.comptes(orgId)).find(x => x.prestataire === "sumup");
  if (!c || c.statut !== "connecte" || !c.merchant_code) return non(409, "COMPTE_NON_CONNECTE", "Connectez d'abord le compte SumUp de l'entreprise.");
  const j = await jeton(ctx, c); if (j.ok === false) return non(409, j.code, "Reconnexion nécessaire.");
  const now = ctx.maintenant?.() ?? Date.now();
  const depuis = c.derniere_synchro ? new Date(new Date(c.derniere_synchro).getTime() - 3 * 86400000) : new Date(now - 90 * 86400000);
  const tx = await S.historiqueTransactions(ctx.fetch, j.jeton, c.merchant_code, depuis.toISOString());
  const vs = await S.versements(ctx.fetch, j.jeton, c.merchant_code, depuis.toISOString().slice(0, 10), new Date(now).toISOString().slice(0, 10));
  const erreurs: string[] = [];
  let nTx = 0, nV = 0;
  if (tx.ok) nTx = await ctx.depot.enregistrerTransactions(c.id, orgId, Array.isArray(tx.data?.items) ? tx.data.items : []); else erreurs.push(`transactions : HTTP ${tx.status}`);
  if (vs.ok) nV = await ctx.depot.enregistrerVersements(c.id, orgId, Array.isArray(vs.data) ? vs.data : Array.isArray(vs.data?.items) ? vs.data.items : []); else erreurs.push(`versements : HTTP ${vs.status}`);
  await ctx.depot.majCompte(c.id, { derniere_synchro: new Date(now).toISOString(), derniere_erreur: erreurs.length ? erreurs.join(" ; ") : null });
  if (erreurs.length) await ctx.depot.journal(orgId, c.id, userId, "synchro.erreur", "erreur", { erreurs });
  return r(200, { transactions: nTx, versements: nV, erreurs });
}

// ── Encaissement ──
export async function creerPaiement(ctx: Contexte, userId: string | null, orgId: string, commandeId: string, type: TypeReglement, cle: string): Promise<Resultat> {
  const ferme = serviceOuvert(ctx.env); if (ferme) return ferme;
  const refus = await autoriser(ctx, userId, orgId, "encaisser"); if (refus) return refus;
  if (!/^[A-Za-z0-9-]{8,80}$/.test(cle)) return non(400, "CLE_IDEMPOTENCE", "Clé d'idempotence invalide.");
  const cmd = await ctx.depot.commande(commandeId);
  if (!cmd || cmd.organisation_id !== orgId) return non(404, "COMMANDE_INTROUVABLE", "Commande introuvable pour cette entreprise.");
  const route = choisirCompte(orgId, await ctx.depot.organisation(orgId), await ctx.depot.comptes(orgId));
  if (route.ok === false) return non(409, route.code, route.message);
  const ops = await ctx.depot.operations(cmd.id);
  const m = montantReglement(cmd.total_centimes, cmd.acompte_centimes, ops, type);
  if (m.ok === false) return non(409, m.code, "Ce règlement n'est pas possible pour cette commande.");
  const ref = referenceCheckout(orgId, cmd.reference, type, ctx.alea?.() ?? S.nouvelEtat());
  const base = { organisation_id: orgId, compte_id: route.compte.id, commande_id: cmd.id, type, montant_centimes: m.centimes, devise: "EUR", checkout_reference: ref, cle_idempotence: cle, cree_par: userId! };
  if (route.simulation) {
    const ins = await ctx.depot.creerOperation({ ...base, statut: "en_attente", checkout_id: null, transaction_id: null, simulation: true });
    if (ins.ok === false) return non(409, "DEJA_DEMANDE", "Un paiement est déjà en cours pour cette commande.");
    await ctx.depot.journal(orgId, route.compte.id, userId, "paiement.simulation", "info", { reference: ref, centimes: m.centimes });
    return r(200, { simulation: true, operation_id: ins.id, centimes: m.centimes, message: "Mode préparation : aucun encaissement réel." });
  }
  const j = await jeton(ctx, route.compte); if (j.ok === false) return non(409, j.code, "Reconnexion du compte SumUp nécessaire.");
  // L'opération est réservée AVANT l'appel à SumUp : l'index « une seule en attente » empêche le double encaissement.
  const ins = await ctx.depot.creerOperation({ ...base, statut: "en_attente", checkout_id: null, transaction_id: null, simulation: false });
  if (ins.ok === false) return non(409, "DEJA_DEMANDE", "Un paiement est déjà en cours pour cette commande.");
  const app = (ctx.env.NEXT_PUBLIC_APP_URL || "").replace(/\/$/, "");
  const co = await S.creerCheckout(ctx.fetch, j.jeton, { checkout_reference: ref, montant_centimes: m.centimes, merchant_code: route.compte.merchant_code!,
    description: `${cmd.reference} · ${type}`, return_url: `${app}/api/paiements/organisation/notification?c=${route.compte.id}`, redirect_url: `${app}/paiement/organisation?op=${ins.id}` });
  if (co.ok === false) { await ctx.depot.majOperation(ins.id, { statut: "annule" }); await ctx.depot.journal(orgId, route.compte.id, userId, "paiement.creation_refusee", "erreur", { http: co.status }); return non(502, "PRESTATAIRE_INDISPONIBLE", "SumUp n'a pas créé le paiement."); }
  await ctx.depot.majOperation(ins.id, { checkout_id: co.data?.id ?? null });
  return r(200, { simulation: false, operation_id: ins.id, url: co.data?.hosted_checkout_url ?? null, centimes: m.centimes });
}

/** Applique l'état relu chez SumUp. Utilisé par la notification ET par le retour navigateur (qui ne fait jamais foi). */
async function appliquerCheckout(ctx: Contexte, c: CompteDb, op: OperationDb, relu: any, source: string): Promise<{ applique: boolean; code?: string }> {
  const ok = controlerCheckout({ checkout_reference: op.checkout_reference, montant_centimes: op.montant_centimes, devise: op.devise, merchant_code: c.merchant_code || "" }, relu);
  if (ok.ok === false) { await ctx.depot.journal(c.organisation_id, c.id, null, "paiement.anomalie", "erreur", { operation: op.id, code: ok.code, source }); return { applique: false, code: ok.code }; }
  const statut = statutDepuisCheckout(relu.status);
  const nouvelle = await ctx.depot.noterTransition(c.id, "CHECKOUT_STATUS_CHANGED", op.checkout_id || relu.id, empreinteTransition(c.id, relu.id, statut, op.montant_centimes));
  if (!nouvelle) return { applique: false, code: "DEJA_TRAITE" };
  const tx = Array.isArray(relu.transactions) ? relu.transactions.find((t: any) => t?.status === "SUCCESSFUL") || relu.transactions[0] : null;
  await ctx.depot.majOperation(op.id, { statut, verifie_serveur: true, verifie_le: new Date(ctx.maintenant?.() ?? Date.now()).toISOString(), transaction_id: tx?.id ?? op.transaction_id, transaction_code: tx?.transaction_code ?? null });
  await recalculerCommande(ctx, op.commande_id);
  await ctx.depot.journal(c.organisation_id, c.id, null, `paiement.${statut}`, statut === "echoue" ? "alerte" : "info", { operation: op.id, source });
  return { applique: true };
}

async function recalculerCommande(ctx: Contexte, commandeId: string) {
  const cmd = await ctx.depot.commande(commandeId); if (!cmd) return;
  const e = statutCommande(cmd.total_centimes, await ctx.depot.operations(commandeId));
  if (e.statut !== cmd.statut_paiement) await ctx.depot.majStatutCommande(commandeId, e.statut);
}

export async function notification(ctx: Contexte, compteId: string | null, corps: unknown): Promise<Resultat> {
  // Toujours une réponse rapide ; 503 seulement quand la vérification est impossible (SumUp réessaiera).
  if (serviceOuvert(ctx.env)) return r(200, { ignore: true });
  const n = lireNotification(corps); if (n.ok === false) return r(200, { ignore: n.raison });
  const c = compteId && /^[0-9a-f-]{36}$/i.test(compteId) ? await ctx.depot.compte(compteId) : null;
  if (!c) return r(200, { ignore: "compte_inconnu" });
  const op = await ctx.depot.operationParCheckout(c.id, n.checkout_id);
  if (!op) { await ctx.depot.journal(c.organisation_id, c.id, null, "notification.inconnue", "alerte", { checkout: n.checkout_id }); return r(200, { ignore: "checkout_inconnu" }); }
  const j = await jeton(ctx, c); if (j.ok === false) return non(503, j.code, "Vérification impossible pour le moment.");
  const relu = await S.lireCheckout(ctx.fetch, j.jeton, n.checkout_id);
  if (relu.ok === false) return non(503, "VERIFICATION_IMPOSSIBLE", "Checkout illisible chez SumUp.");
  const a = await appliquerCheckout(ctx, c, op, relu.data, "notification");
  return r(200, { applique: a.applique, code: a.code });
}

export async function verifierPaiement(ctx: Contexte, userId: string | null, operationId: string): Promise<Resultat> {
  const ferme = serviceOuvert(ctx.env); if (ferme) return ferme;
  const op = await ctx.depot.operation(operationId); if (!op) return non(404, "OPERATION_INCONNUE", "Paiement introuvable.");
  const refus = await autoriser(ctx, userId, op.organisation_id, "consulter"); if (refus) return refus;
  if (op.simulation) return r(200, { statut: op.statut, simulation: true });
  const c = await ctx.depot.compte(op.compte_id); if (!c || !op.checkout_id) return r(200, { statut: op.statut });
  const j = await jeton(ctx, c); if (j.ok === false) return r(200, { statut: op.statut, code: j.code });
  const relu = await S.lireCheckout(ctx.fetch, j.jeton, op.checkout_id);
  if (relu.ok) await appliquerCheckout(ctx, c, op, relu.data, "verification");
  return r(200, { statut: (await ctx.depot.operation(op.id))?.statut });
}

// ── Remboursements : demande puis confirmation explicite ──
export async function demanderRemboursement(ctx: Contexte, userId: string | null, operationId: string, centimes: number | null, cle: string, motif: string | null): Promise<Resultat> {
  const ferme = serviceOuvert(ctx.env); if (ferme) return ferme;
  const op = await ctx.depot.operation(operationId); if (!op) return non(404, "OPERATION_INCONNUE", "Paiement introuvable.");
  const refus = await autoriser(ctx, userId, op.organisation_id, "rembourser"); if (refus) return refus;
  const v = controlerRemboursement(op, centimes); if (v.ok === false) return non(409, v.code, "Remboursement impossible.");
  const d = await ctx.depot.creerDemande({ organisation_id: op.organisation_id, compte_id: op.compte_id, operation_id: op.id, montant_centimes: v.centimes, demande_par: userId!, cle_idempotence: cle, motif });
  if (d.ok === false) return non(409, "DEJA_DEMANDE", "Cette demande de remboursement existe déjà.");
  await ctx.depot.journal(op.organisation_id, op.compte_id, userId, "remboursement.demande", "alerte", { operation: op.id, centimes: v.centimes });
  return r(200, { demande_id: d.id, centimes: v.centimes, partiel: v.partiel, confirmer_avant_minutes: 10 });
}

export async function confirmerRemboursement(ctx: Contexte, userId: string | null, demandeId: string, phrase: string): Promise<Resultat> {
  const ferme = serviceOuvert(ctx.env); if (ferme) return ferme;
  const d = await ctx.depot.demande(demandeId); if (!d) return non(404, "DEMANDE_INCONNUE", "Demande introuvable.");
  const refus = await autoriser(ctx, userId, d.organisation_id, "rembourser"); if (refus) return refus;
  if (phrase !== "REMBOURSER") return non(400, "CONFIRMATION_ABSENTE", "Saisissez REMBOURSER pour confirmer.");
  const v = confirmationValide(d, userId!, ctx.maintenant?.() ?? Date.now());
  if (v.ok === false) { if (v.code === "CONFIRMATION_EXPIREE") await ctx.depot.majDemande(d.id, { statut: "expire" }); return non(409, v.code, "Confirmation impossible."); }
  // Verrou : une seule confirmation passe (mise à jour conditionnelle « statut = demande »).
  if (!(await ctx.depot.majDemande(d.id, { statut: "confirme", confirme_par: userId }))) return non(409, "DEJA_TRAITE", "Demande déjà traitée.");
  const op = await ctx.depot.operation(d.operation_id); const c = await ctx.depot.compte(d.compte_id);
  if (!op || !c || c.organisation_id !== d.organisation_id || op.compte_id !== c.id) return non(409, "INCOHERENCE", "Paiement et compte incohérents.");
  const v2 = controlerRemboursement(op, d.montant_centimes); if (v2.ok === false) { await ctx.depot.majDemande(d.id, { statut: "annule" }); return non(409, v2.code, "Remboursement impossible."); }
  if (op.simulation) {
    await ctx.depot.majOperation(op.id, { montant_rembourse_centimes: (op.montant_rembourse_centimes || 0) + d.montant_centimes });
  } else {
    if (!capacitesSumup(c.portees).rembourser) { await ctx.depot.majDemande(d.id, { statut: "annule" }); return non(409, "PORTEE_PAYMENTS_ABSENTE", "SumUp n'a pas accordé les remboursements à l'application : faites-le dans SumUp."); }
    const j = await jeton(ctx, c); if (j.ok === false) return non(409, j.code, "Reconnexion nécessaire.");
    const rep = await S.rembourser(ctx.fetch, j.jeton, c.merchant_code!, op.transaction_id!, d.montant_centimes);
    if (rep.ok === false) { await ctx.depot.majDemande(d.id, { statut: "refuse_prestataire" }); await ctx.depot.journal(d.organisation_id, c.id, userId, "remboursement.refuse", "erreur", { http: rep.status }); return non(502, "REFUS_PRESTATAIRE", "SumUp a refusé le remboursement."); }
    await ctx.depot.majOperation(op.id, { montant_rembourse_centimes: (op.montant_rembourse_centimes || 0) + d.montant_centimes });
  }
  await ctx.depot.majDemande(d.id, { statut: "envoye", traite_le: new Date(ctx.maintenant?.() ?? Date.now()).toISOString() });
  await recalculerCommande(ctx, op.commande_id);
  await ctx.depot.journal(d.organisation_id, c.id, userId, "remboursement.envoye", "alerte", { operation: op.id, centimes: d.montant_centimes, simulation: op.simulation });
  return r(200, { statut: "envoye", simulation: op.simulation });
}
