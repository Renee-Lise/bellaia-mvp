// ═══════════════════════════════════════════════════════════
// Bellaïa Autopilot — brief quotidien de la fondatrice (11/12/2026).
// Règles déterministes, AUCUN crédit d'IA : 10 rubriques calculées à partir des seules lignes lues
// avec le jeton de la fondatrice (RLS appliquées). Une table illisible est signalée comme telle, jamais
// comptée « 0 ». Bellaïa PRÉPARE (brouillons, propositions) ; rien n'est envoyé ni modifié sans validation.
// Journée calculée à l'heure de Cayenne (UTC−3, sans changement d'heure).
// Testé : tests/unit/t_brief.js
// ═══════════════════════════════════════════════════════════

import { classer, centreDe } from "../../lib/actionsRequises";
export type Gravite = "info" | "attention" | "urgent";
export type Element = { texte: string; page?: string; gravite?: Gravite };
export type CleSection = "nouveautes" | "rendez_vous" | "commandes" | "missions" | "echeances" | "retards" | "stocks" | "anomalies" | "bellaia" | "claude" | "decisions" | "opportunites" | "sauvegardes" | "objectifs";
export type Section = { cle: CleSection; titre: string; icone: string; etat: "ok" | "indisponible"; elements: Element[]; manquantes?: string[] };
export type Brief = { date: string; libelleDate: string; genereLe: string; sections: Section[]; resume: string; tablesIllisibles: string[] };
export type Requete = { id: string; table: string; query: string };
export type Lignes = Record<string, any[] | null>;

const DECALAGE_CAYENNE_MS = -3 * 3600 * 1000;
/** Date du jour à Cayenne au format AAAA-MM-JJ. */
export function jourCayenne(d: Date): string { return new Date(d.getTime() + DECALAGE_CAYENNE_MS).toISOString().slice(0, 10); }
/** Minuit de Cayenne (en UTC) pour un jour donné, décalé de n jours. */
export function minuitCayenne(jour: string, n = 0): Date { const x = new Date(`${jour}T00:00:00.000Z`); x.setUTCDate(x.getUTCDate() + n); return new Date(x.getTime() - DECALAGE_CAYENNE_MS); }
const ajouterJours = (jour: string, n: number) => { const x = new Date(`${jour}T00:00:00Z`); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const jourDe = (v: any): string | null => (typeof v === "string" && v.length >= 10 ? (v.length > 10 ? jourCayenne(new Date(v)) : v.slice(0, 10)) : null);
const heure = (v: any) => { try { return new Intl.DateTimeFormat("fr-FR", { timeZone: "America/Cayenne", hour: "2-digit", minute: "2-digit" }).format(new Date(v)); } catch { return ""; } };
const dateCourte = (j: string) => { const [, m, d] = j.split("-"); return `${d}/${m}`; };
const euros = (n: number) => n.toFixed(2).replace(".", ",") + " €";
const OUVERT_MISSION = "statut=not.in.(termine,terminee,valide,validee,annule,annulee,livre,livree)";
// Statuts réels de bellaia_actions (contrainte : a_faire, en_cours, fait, reporte). Correctif du 14/12/2026 : l'ancien filtre
// excluait des statuts inexistants (resolu, clos…) et comptait donc les 24 actions « fait » comme décisions à prendre.
const OUVERT_ACTION = "statut=in.(a_faire,en_cours,reporte)";
const FINI_COMMANDE = "statut=not.in.(LIVREE,livree,TERMINEE,terminee,ANNULEE,annulee)";

/** Les lectures nécessaires (exécutées en parallèle avec le jeton de la fondatrice). */
export function requetesBrief(maintenant: Date): Requete[] {
  const j = jourCayenne(maintenant), debut = minuitCayenne(j).toISOString(), fin = minuitCayenne(j, 1).toISOString();
  return [
    { id: "reservations", table: "reservations", query: `select=prestation,client_nom,date_rdv,lieu,statut,univers&date_rdv=gte.${debut}&date_rdv=lt.${fin}&order=date_rdv.asc&limit=30` },
    { id: "agenda", table: "calendar_events", query: `select=titre,date_debut,lieu,pole,statut&date_debut=gte.${debut}&date_debut=lt.${fin}&order=date_debut.asc&limit=30` },
    { id: "commandes", table: "bellaia_commandes", query: `select=reference,bu,client_nom,statut,total,acompte,acompte_paye,solde,date_livraison&${FINI_COMMANDE}&order=date_livraison.asc.nullslast&limit=100` },
    { id: "missions", table: "bellaia_missions", query: `select=titre,pole,echeance,date_prevue,statut,priorite,assigne_a&${OUVERT_MISSION}&order=echeance.asc.nullslast&limit=200` },
    { id: "actions", table: "bellaia_actions", query: `select=cle,titre,univers,priorite,bloque,date_limite,decision,statut&${OUVERT_ACTION}&order=priorite.asc,date_limite.asc.nullslast&limit=200` },
    // Relances clientes (15/12/2026) : factures émises (numérotées) non soldées. « Payé » seulement sur confirmation : rien n'est déduit.
    { id: "factures_dues", table: "bellaia_pieces", query: `select=type,numero,statut,date_echeance,total_ttc,destinataire&type=in.(facture,facture_acompte)&numero=not.is.null&statut=not.in.(paye,annule,brouillon)&order=date_echeance.asc.nullslast&limit=100` },
    { id: "pieces", table: "bellaia_pieces", query: `select=type,numero,statut,date_echeance,total_ttc,destinataire&statut=eq.brouillon&order=date_document.desc&limit=100` },
    { id: "stocks", table: "stocks", query: `select=nom,nom_produit,univers,quantite,seuil_alerte,quantite_min,prix_vente,statut,mode_commercial&statut=eq.actif&limit=1000` },
    // Nouveautés (15/12/2026) : notifications non lues, comptes créés depuis 24 h, demandes de devis, candidatures, paiements en attente.
    { id: "notifications", table: "bellaia_notifications", query: `select=type,titre,created_at&lu=eq.false&order=created_at.desc&limit=50` },
    { id: "nouveaux", table: "profiles", query: `select=id,prenom,nom,role,created_at&created_at=gte.${new Date(maintenant.getTime() - 864e5).toISOString()}&order=created_at.desc&limit=50` },
    { id: "demandes", table: "events_demandes", query: `select=reference,type_evenement,pole,date_souhaitee,statut,created_at&statut=in.(nouvelle_demande,${encodeURIComponent('"À traiter"')})&order=created_at.desc&limit=50` },
    { id: "candidatures_hotes", table: "bsh_hotes_candidatures", query: `select=id,statut,created_at&statut=not.in.(accepte,acceptee,refuse,refusee,archive,archivee)&limit=50` },
    { id: "candidatures_pro", table: "bellaia_candidatures", query: `select=id,statut,type,created_at&statut=not.in.(accepte,refuse,archive)&limit=50` },
    { id: "paiements", table: "bellaia_paiements_v2", query: `select=reference,motif,module,montant_total,montant_paye,date_echeance,statut&statut=not.in.(paye,${encodeURIComponent('"payé"')},annule,${encodeURIComponent('"annulé"')},rembourse)&order=date_echeance.asc.nullslast&limit=50` },
  ];
}

type CleBase = Exclude<CleSection, "sauvegardes" | "objectifs">;
const TITRES: Record<CleBase, [string, string]> = {
  nouveautes: ["Nouveautés à traiter", "🔔"], rendez_vous: ["Rendez-vous du jour", "📅"], commandes: ["Commandes en cours", "🛍️"], missions: ["Missions du jour", "🧭"],
  echeances: ["Échéances des 7 prochains jours", "⏳"], retards: ["Tâches en retard", "⚠️"], stocks: ["Stocks à surveiller", "📦"],
  anomalies: ["Anomalies détectées", "🔎"], bellaia: ["Ce que Bellaïa peut préparer", "✨"], claude: ["Ce que Claude prend en charge", "🤖"], decisions: ["Décisions qui vous attendent", "✍️"],
  opportunites: ["Opportunités commerciales", "💡"],
};
const SOURCES: Record<CleBase, string[]> = {
  nouveautes: ["notifications", "nouveaux", "demandes", "candidatures_hotes", "candidatures_pro", "paiements"], rendez_vous: ["reservations", "agenda"], commandes: ["commandes"], missions: ["missions"], echeances: ["missions", "actions", "pieces"],
  retards: ["missions", "actions"], stocks: ["stocks"], anomalies: ["stocks", "commandes", "missions"], bellaia: ["commandes", "stocks", "pieces", "actions", "factures_dues"], claude: ["actions"],
  decisions: ["actions", "pieces"], opportunites: ["pieces", "commandes", "stocks"],
};
const LIBELLE_TABLE: Record<string, string> = { notifications: "notifications", nouveaux: "nouveaux comptes", demandes: "demandes de devis", candidatures_hotes: "candidatures hôtes", candidatures_pro: "candidatures professionnelles", paiements: "paiements", reservations: "réservations", agenda: "agenda", commandes: "commandes", missions: "missions", actions: "actions requises", pieces: "documents commerciaux", factures_dues: "factures à encaisser", stocks: "stocks" };

const nomStock = (s: any) => s.nom || s.nom_produit || "Article";
const seuilDe = (s: any) => Number(s.seuil_alerte ?? s.quantite_min ?? 0) || 0;
const termine = (x: any) => /^(termin|valid|annul|livr|resol|clos|archiv)/i.test(String(x?.statut || ""));

/** Calcule les 11 rubriques. `lignes[id] === null` = lecture impossible (jamais « 0 »). */
export function composerBrief(lignes: Lignes, maintenant: Date): Brief {
  const j = jourCayenne(maintenant), dans7 = ajouterJours(j, 7);
  const L = (id: string): any[] => (Array.isArray(lignes[id]) ? (lignes[id] as any[]) : []);
  const illisibles = Object.keys(LIBELLE_TABLE).filter(id => id in lignes && lignes[id] === null);
  const S: Record<CleBase, Element[]> = { nouveautes: [], rendez_vous: [], commandes: [], missions: [], echeances: [], retards: [], stocks: [], anomalies: [], bellaia: [], claude: [], decisions: [], opportunites: [] };

  // 0. Nouveautés à traiter (une ligne par source lisible et non vide ; une source illisible est signalée, jamais « 0 »)
  { const notif = L("notifications"), nouveaux = L("nouveaux"), dem = L("demandes"), candH = L("candidatures_hotes"), candP = L("candidatures_pro"), pai = L("paiements");
    if (notif.length) S.nouveautes.push({ texte: `${notif.length} notification(s) non lue(s)${notif.length ? ` : ${notif.slice(0, 3).map(n => n.titre || n.type).filter(Boolean).join(", ")}` : ""}`, page: "notifications", gravite: "attention" });
    if (nouveaux.length) S.nouveautes.push({ texte: `${nouveaux.length} nouveau(x) compte(s) depuis 24 h${nouveaux.some(x => !(String(x.prenom || "").trim() && String(x.nom || "").trim())) ? " (dont profil(s) à compléter)" : ""}`, page: "repertoire" });
    if (dem.length) S.nouveautes.push({ texte: `${dem.length} demande(s) de devis à traiter${dem[0]?.type_evenement ? ` (${Array.from(new Set(dem.map(d => d.type_evenement).filter(Boolean))).slice(0, 3).join(", ")})` : ""}`, page: "events", gravite: "attention" });
    if (candH.length + candP.length) S.nouveautes.push({ texte: `${candH.length + candP.length} candidature(s) en attente de décision`, page: "candidatures", gravite: "attention" });
    if (pai.length) { const du = pai.reduce((x, p) => x + Math.max(0, (Number(p.montant_total) || 0) - (Number(p.montant_paye) || 0)), 0);
      S.nouveautes.push({ texte: `${pai.length} paiement(s) en attente${du ? ` (${euros(du)} restant dû)` : ""}`, page: "finances", gravite: pai.some(p => p.date_echeance && String(p.date_echeance).slice(0, 10) < j) ? "urgent" : "attention" }); } }

  // 1. Rendez-vous et agenda du jour
  L("reservations").filter(r => !/annul/i.test(r.statut || "")).forEach(r => S.rendez_vous.push({ texte: `${heure(r.date_rdv)} — ${r.prestation || "Rendez-vous"}${r.client_nom ? " · " + r.client_nom : ""}${r.lieu ? " · " + r.lieu : ""}`, page: "calendrier" }));
  L("agenda").filter(e => !/annul/i.test(e.statut || "")).forEach(e => S.rendez_vous.push({ texte: `${heure(e.date_debut)} — ${e.titre || "Événement"}${e.lieu ? " · " + e.lieu : ""}`, page: "calendrier" }));

  // 2. Commandes en cours (livraison dépassée = urgent, aujourd'hui = attention)
  const commandes = L("commandes");
  commandes.forEach(c => {
    const dl = jourDe(c.date_livraison); const g: Gravite = dl && dl < j ? "urgent" : dl === j ? "attention" : "info";
    S.commandes.push({ texte: `${c.reference || "Sans référence"} · ${c.client_nom || "client non renseigné"}${dl ? ` · livraison ${dl === j ? "aujourd'hui" : dateCourte(dl)}` : ""}${Number(c.total) ? " · " + euros(Number(c.total)) : ""}`, page: "commandes", gravite: g });
  });
  S.commandes.sort((a, b) => rang(b.gravite) - rang(a.gravite));

  // 3. Missions du jour, 4. échéances, 5. retards
  const missions = L("missions").filter(m => !termine(m));
  missions.forEach(m => {
    const e = jourDe(m.echeance), p = jourDe(m.date_prevue);
    if (e && e < j) S.retards.push({ texte: `${m.titre} · échéance ${dateCourte(e)}${m.pole ? " · " + m.pole : ""}`, page: "equipe", gravite: "urgent" });
    else if (p === j || e === j || /en.?cours/i.test(m.statut || "")) S.missions.push({ texte: `${m.titre}${m.pole ? " · " + m.pole : ""}${e === j ? " · à rendre aujourd'hui" : ""}`, page: "equipe", gravite: e === j ? "attention" : "info" });
    else if (e && e > j && e <= dans7) S.echeances.push({ texte: `${dateCourte(e)} — mission : ${m.titre}`, page: "equipe" });
  });
  const actions = L("actions");
  actions.forEach(a => {
    const d = jourDe(a.date_limite);
    if (d && d < j) S.retards.push({ texte: `${a.titre} · avant le ${dateCourte(d)}${a.univers ? " · " + a.univers : ""}`, page: "actions", gravite: "urgent" });
    else if (d && d >= j && d <= dans7) S.echeances.push({ texte: `${dateCourte(d)} — action : ${a.titre}`, page: "actions", gravite: d === j ? "attention" : "info" });
  });
  const pieces = L("pieces");
  pieces.forEach(p => { const d = jourDe(p.date_echeance); if (d && d >= j && d <= dans7) S.echeances.push({ texte: `${dateCourte(d)} — ${p.type || "document"} ${p.numero || "non numéroté"}`, page: "documents" }); });
  S.echeances.sort((a, b) => a.texte.localeCompare(b.texte));

  // 6. Stocks (réglage manuel « sur commande / précommande » = pas d'alerte de rupture)
  const stocks = L("stocks");
  const surveilles = stocks.filter(s => !s.mode_commercial && Number(s.quantite ?? 0) <= seuilDe(s));
  surveilles.sort((a, b) => Number(a.quantite ?? 0) - Number(b.quantite ?? 0)).forEach(s => {
    const q = Number(s.quantite ?? 0);
    S.stocks.push({ texte: `${nomStock(s)}${s.univers ? " · " + s.univers : ""} · ${q <= 0 ? "épuisé" : `${q} restant(s), seuil ${seuilDe(s)}`}`, page: "stocks", gravite: q <= 0 ? "urgent" : "attention" });
  });

  // 7. Anomalies (règles vérifiables)
  const negatifs = stocks.filter(s => Number(s.quantite) < 0);
  if (negatifs.length) S.anomalies.push({ texte: `${negatifs.length} article(s) avec un stock négatif (${negatifs.slice(0, 3).map(nomStock).join(", ")}${negatifs.length > 3 ? "…" : ""})`, page: "stocks", gravite: "urgent" });
  const sansPrix = stocks.filter(s => /^(BSH|ODYSSEE)$/.test(s.univers || "") && !(Number(s.prix_vente) > 0));
  if (sansPrix.length) S.anomalies.push({ texte: `${sansPrix.length} article(s) visibles en boutique sans prix de vente validé`, page: "stocks", gravite: "attention" });
  const livraisonsDepassees = commandes.filter(c => { const d = jourDe(c.date_livraison); return d && d < j; });
  if (livraisonsDepassees.length) S.anomalies.push({ texte: `${livraisonsDepassees.length} commande(s) dont la date de livraison est passée sans être clôturée`, page: "commandes", gravite: "urgent" });
  const sansPersonne = missions.filter(m => !m.assigne_a && (() => { const e = jourDe(m.echeance); return e && e <= dans7; })());
  if (sansPersonne.length) S.anomalies.push({ texte: `${sansPersonne.length} mission(s) à échéance proche sans personne assignée`, page: "equipe", gravite: "attention" });
  illisibles.forEach(id => S.anomalies.push({ texte: `Données « ${LIBELLE_TABLE[id]} » illisibles ce matin (réseau ou droits) : ce n'est pas « rien à signaler ».`, gravite: "attention" }));

  // 8. Ce que Bellaïa peut préparer (brouillons ; rien n'est envoyé sans validation)
  const soldes = commandes.filter(c => Number(c.solde) > 0);
  if (soldes.length) S.bellaia.push({ texte: `Préparer les messages de relance pour ${soldes.length} solde(s) à encaisser (${euros(soldes.reduce((x, c) => x + Number(c.solde), 0))}) — envoi après votre validation`, page: "commandes" });
  if (surveilles.length) S.bellaia.push({ texte: `Préparer une mission de réassort pour ${surveilles.length} article(s) sous le seuil`, page: "equipe" });
  if (livraisonsDepassees.length) S.bellaia.push({ texte: `Proposer la mise à jour du statut de ${livraisonsDepassees.length} commande(s) livrée(s) ou en retard`, page: "commandes" });
  if (pieces.length) S.bellaia.push({ texte: `Préremplir ${pieces.length} document(s) en brouillon pour relecture`, page: "documents" });
  // Relances de factures émises non soldées, regroupées par cliente, avec la phrase à dire (message préparé, jamais envoyé seul)
  { const parCliente = new Map<string, { nom: string; n: number; du: number; echue: boolean }>();
    L("factures_dues").forEach(f => { const nom = String(f?.destinataire?.nom || "").trim() || "cliente non renseignée"; const k = nom.toLowerCase();
      const x = parCliente.get(k) || { nom, n: 0, du: 0, echue: false }; x.n++; x.du += Number(f.total_ttc) || 0; const d = jourDe(f.date_echeance); if (d && d < j) x.echue = true; parCliente.set(k, x); });
    Array.from(parCliente.values()).sort((a, b) => Number(b.echue) - Number(a.echue) || b.du - a.du).forEach(x =>
      S.bellaia.push({ texte: `Relance de paiement à préparer pour ${x.nom} : ${x.n} facture(s), ${euros(x.du)}${x.echue ? ", échéance dépassée" : ""}${x.nom !== "cliente non renseignée" ? ` — dites « prépare un message de relance pour ${x.nom} »` : ""}`, page: "crm_central", gravite: x.echue ? "urgent" : "attention" })); }

  // 9. Décisions qui vous attendent
  // Seules les actions ouvertes classées « Mes décisions » par le Centre des actions (correctif du 14/12/2026 : le champ
  // `decision`, obligatoire, faisait apparaître toutes les actions, y compris celles prises en charge par Claude, Bellaïa ou un tiers).
  actions.filter(a => a.statut !== "fait" && centreDe(a) === "mes_decisions").forEach(a => {
    const k = classer(a);
    S.decisions.push({ texte: `${a.titre}${a.bloque ? " · bloquée" : ""}${a.univers ? " · " + a.univers : ""} — ${k.suite}`, page: "actions", gravite: a.bloque || a.priorite === 1 ? "urgent" : "attention" });
  });
  const parCentre = (c: string) => actions.filter(a => a.cle && centreDe(a) === c);
  const pourClaude = parCentre("claude"), pourBellaia = parCentre("bellaia");
  pourClaude.slice(0, 5).forEach(a => S.claude.push({ texte: `${a.titre} — ${classer(a).suite}`, page: "actions" }));
  if (pourClaude.length > 5) S.claude.push({ texte: `Et ${pourClaude.length - 5} autre(s) tâche(s) prise(s) en charge par Claude`, page: "actions" });
  pourBellaia.forEach(a => S.bellaia.push({ texte: `${a.titre} — ${classer(a).suite}`, page: "actions" }));
  const aSigner = pieces.filter(p => /devis|contrat|facture/i.test(p.type || ""));
  if (aSigner.length) S.decisions.push({ texte: `${aSigner.length} devis, contrat(s) ou facture(s) en brouillon à valider`, page: "documents", gravite: "attention" });

  // 10. Opportunités commerciales (règles simples, pas d'IA)
  const devis = pieces.filter(p => /devis/i.test(p.type || ""));
  if (devis.length) S.opportunites.push({ texte: `${devis.length} devis en brouillon à envoyer${devis.some(d => Number(d.total_ttc)) ? ` (${euros(devis.reduce((x, d) => x + (Number(d.total_ttc) || 0), 0))} au total)` : ""}`, page: "documents" });
  const acomptes = commandes.filter(c => Number(c.acompte) > 0 && !c.acompte_paye);
  if (acomptes.length) S.opportunites.push({ texte: `${acomptes.length} acompte(s) demandé(s) non encore réglé(s) : une relance peut sécuriser la commande`, page: "commandes" });
  const reservables = stocks.filter(s => s.mode_commercial === "precommande" || s.mode_commercial === "sur_commande");
  if (reservables.length) S.opportunites.push({ texte: `${reservables.length} article(s) proposés en précommande ou sur commande : à mettre en avant`, page: "stocks" });

  const sections: Section[] = (Object.keys(TITRES) as CleBase[]).map(cle => {
    const manquantes = SOURCES[cle].filter(id => illisibles.includes(id));
    const toutesIllisibles = SOURCES[cle].every(id => illisibles.includes(id) || !(id in lignes));
    return { cle, titre: TITRES[cle][0], icone: TITRES[cle][1], etat: toutesIllisibles && cle !== "anomalies" ? "indisponible" : "ok", elements: S[cle], ...(manquantes.length ? { manquantes: manquantes.map(m => LIBELLE_TABLE[m]) } : {}) };
  });
  const urgents = sections.reduce((n, s) => n + s.elements.filter(e => e.gravite === "urgent").length, 0);
  const libelleDate = new Intl.DateTimeFormat("fr-FR", { timeZone: "America/Cayenne", weekday: "long", day: "numeric", month: "long" }).format(maintenant);
  const resume = illisibles.length === Object.keys(LIBELLE_TABLE).length ? "Je n'ai pu lire aucune de vos données ce matin : rien n'est inventé."
    : `${S.rendez_vous.length} rendez-vous, ${S.commandes.length} commande(s) en cours, ${S.retards.length} retard(s), ${S.decisions.length} décision(s) à prendre${urgents ? ` — ${urgents} point(s) urgent(s)` : ""}.`;
  return { date: j, libelleDate, genereLe: maintenant.toISOString(), sections, resume, tablesIllisibles: illisibles.map(i => LIBELLE_TABLE[i]) };
}
function rang(g?: Gravite) { return g === "urgent" ? 2 : g === "attention" ? 1 : 0; }

/** Version texte (voix, partage, notification). */
export function texteBrief(b: Brief, max = 4): string {
  const lignes = [`Brief du ${b.libelleDate}. ${b.resume}`];
  b.sections.forEach(s => {
    if (s.etat === "indisponible") { lignes.push(`${s.titre} : données indisponibles.`); return; }
    if (!s.elements.length) return;
    lignes.push(`${s.titre} :\n• ${s.elements.slice(0, max).map(e => e.texte).join("\n• ")}${s.elements.length > max ? `\n• … et ${s.elements.length - max} autre(s)` : ""}`);
  });
  if (b.sections.every(s => !s.elements.length || s.etat === "indisponible")) lignes.push("Rien à signaler dans les données lues.");
  return lignes.join("\n\n");
}

/** Le brief s'ouvre de lui-même une fois par jour, le matin (5 h – 12 h à Cayenne). */
export function briefAOuvrir(dernierVu: string | null, maintenant: Date): boolean {
  const h = new Date(maintenant.getTime() + DECALAGE_CAYENNE_MS).getUTCHours();
  return h >= 5 && h < 12 && dernierVu !== jourCayenne(maintenant);
}

/** Exécute les lectures ; une lecture en échec devient `null` (illisible), jamais un tableau vide. */
export async function lireBrief(lire: (table: string, query: string) => Promise<any[]>, maintenant: Date): Promise<Lignes> {
  const req = requetesBrief(maintenant);
  const res = await Promise.all(req.map(r => lire(r.table, r.query).then(x => (Array.isArray(x) ? x : null)).catch(() => null)));
  return Object.fromEntries(req.map((r, i) => [r.id, res[i]]));
}
