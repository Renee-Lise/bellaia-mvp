// ═══════════════════════════════════════════════════════════
// Moteur interne de consultation — NIVEAU 1, sans aucune API payante (09/12/2026)
// « Quels sont mes prochains événements ? » interroge directement l'agenda de Bellaïa :
// compréhension par règles (français), requête PostgREST exécutée AVEC LE JETON de la personne
// connectée (les règles d'accès RLS s'appliquent : chacun ne voit que ce qu'il a le droit de voir),
// réponse rédigée uniquement à partir des lignes reçues. Rien n'est inventé ; une erreur réseau
// n'est jamais présentée comme « 0 ».
// Niveaux : 1 = ce moteur ; 2 = dictée, modèles, règles ; 3 = IA générative externe, sur autorisation budgétaire.
// Testé : tests/unit/t_moteur_interne.js
// ═══════════════════════════════════════════════════════════

import { vuesCentre, estPersonnelle, classer } from "./actionsRequises";
import { estOrientation, orienter, texteOrientation, estAccessible, type Fonctionnalite } from "./registreFonctionnalites";
export type Sujet = "facturation" | "orientation" | "evenements" | "rendez_vous" | "retards" | "actions" | "commandes" | "paiements" | "stocks" | "manuscrits" | "documents" | "echeances" | "aide";
export type Periode = { debut: Date; fin: Date; libelle: string };
export type Intention = { sujet: Sujet; periode: Periode | null; question: string };

import { repondreFacturation } from "./facturationVocale";
const sansAccent = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const jour = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const plusJours = (d: Date, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };

/** Période demandée (aujourd'hui, demain, cette semaine, ce mois, les N prochains jours) ; par défaut null. */
export function periodeDe(q: string, maintenant: Date): Periode | null {
  const s = sansAccent(q); const j = jour(maintenant);
  if (/aujourd.?hui|ce jour|ce soir/.test(s)) return { debut: j, fin: plusJours(j, 1), libelle: "aujourd'hui" };
  if (/apres-?demain/.test(s)) return { debut: plusJours(j, 2), fin: plusJours(j, 3), libelle: "après-demain" };
  if (/demain/.test(s)) return { debut: plusJours(j, 1), fin: plusJours(j, 2), libelle: "demain" };
  const n = s.match(/(\d{1,3}) (prochains )?jours/); if (n) return { debut: j, fin: plusJours(j, Math.min(365, +n[1]) + 1), libelle: `les ${n[1]} prochains jours` };
  if (/semaine prochaine/.test(s)) { const lundi = plusJours(j, ((8 - j.getDay()) % 7) || 7); return { debut: lundi, fin: plusJours(lundi, 7), libelle: "la semaine prochaine" }; }
  if (/cette semaine|la semaine/.test(s)) return { debut: j, fin: plusJours(j, 7 - ((j.getDay() + 6) % 7)), libelle: "cette semaine" };
  if (/mois prochain/.test(s)) { const d = new Date(j.getFullYear(), j.getMonth() + 1, 1); return { debut: d, fin: new Date(j.getFullYear(), j.getMonth() + 2, 1), libelle: "le mois prochain" }; }
  if (/ce mois/.test(s)) return { debut: j, fin: new Date(j.getFullYear(), j.getMonth() + 1, 1), libelle: "ce mois-ci" };
  return null;
}

const REGLES: [Sujet, RegExp][] = [
  ["facturation", /^(?!.*brouillons?).*(?:factur|encaiss\w* (reellement|ce mois|du mois)|reellement encaiss|devis (en attente|a relancer|en cours)|mes devis|recapitulatif|pour la compta|comptabilite)/],
  ["actions", /trait\w* (toutes )?(les )?taches|necessit\w* mon intervention/],
  ["aide", /^(aide|que (sais|peux)[- ]tu faire|que peux-tu faire|commandes? disponibles?)\b|qu'?est-ce que tu (sais|peux)/],
  ["retards", /\ben retard\b|retards?\b|non terminee?s?|pas (encore )?terminee?s?|depassee?s?/],
  ["actions", /actions? requises?|a (valider|decider)|decisions?\b|en attente de (ma|ta|votre) (decision|validation)|trait\w* (toutes )?(les )?taches|taches? que tu peux (gerer|traiter)|necessit\w* mon intervention|centre des actions/],
  ["paiements", /paiements?|impaye|acomptes?|reste a payer|soldes?|a encaisser|encaissement/],
  ["stocks", /stocks?|ruptures?|rupture de stock|reapprovision|seuils?|inventaire/],
  ["manuscrits", /manuscrits?|ouvrages?|\blivres?\b|\btomes?\b|chapitres?|progression editoriale|\bedition/],
  ["documents", /documents?\b|devis|factures?|brouillons?|\bpieces?\b/],
  ["commandes", /commandes?|a livrer|livraisons?/],
  ["rendez_vous", /rendez-?vous|\brdv\b|reservations?|prestations? prevues?/],
  ["echeances", /echeances?|dates? limites?|a rendre|deadlines?/],
  ["evenements", /evenements?|agenda|planning|calendrier|programme|prochaines? dates?|qu'?ai-?je|qu'?est-ce que j'?ai\b|quoi de prevu|prevu/],
];

/** Comprend une question en français ; null si elle ne relève pas des consultations internes. */
export function comprendre(question: string, maintenant: Date = new Date()): Intention | null {
  const s = sansAccent(question).replace(/[’']/g, "'").trim();
  if (!s) return null;
  // Orientation (« où déposer / où retrouver / importer / créer ») AVANT les consultations : « où mettre mes documents ? »
  // ne doit jamais afficher les documents en brouillon (retour de recette du 09/12).
  if (estOrientation(question)) return { sujet: "orientation", periode: null, question };
  for (const [sujet, re] of REGLES) if (re.test(s)) return { sujet, periode: periodeDe(question, maintenant), question };
  return null;
}

export type Requete = { table: string; query: string };
const iso = (d: Date) => d.toISOString();

/** Requête PostgREST correspondant à l'intention (exécutée ensuite avec le jeton de la personne connectée). */
export function requetes(i: Intention, maintenant: Date = new Date()): Requete[] {
  const j = jour(maintenant); const p = i.periode;
  const debut = iso(p?.debut || j), fin = iso(p?.fin || plusJours(j, 31));
  switch (i.sujet) {
    case "orientation": return [];
    case "evenements": return [
      { table: "calendar_events", query: `select=titre,date_debut,date_fin,lieu,pole,type_event,statut&date_debut=gte.${debut}&date_debut=lt.${fin}&order=date_debut.asc&limit=20` },
      { table: "bsh_evenements", query: `select=nom,date_evenement,lieu,ville,statut&date_evenement=gte.${debut.slice(0, 10)}&date_evenement=lt.${fin.slice(0, 10)}&order=date_evenement.asc&limit=20` },
    ];
    case "rendez_vous": return [{ table: "reservations", query: `select=prestation,client_nom,date_rdv,lieu,statut,univers&date_rdv=gte.${debut}&date_rdv=lt.${fin}&order=date_rdv.asc&limit=20` }];
    case "retards": return [
      { table: "bellaia_missions", query: `select=titre,pole,echeance,date_prevue,statut,priorite&echeance=lt.${iso(j).slice(0, 10)}&statut=not.in.(termine,terminee,valide,validee,annule,annulee,livre)&order=echeance.asc&limit=30` },
    ];
    // Statuts réels de la table : a_faire, en_cours, reporte, fait (contrainte de la base). Les actions fermées ne sont jamais lues.
    case "actions": return [{ table: "bellaia_actions", query: `select=cle,titre,univers,priorite,date_limite,statut,bloque&statut=in.(a_faire,en_cours,reporte)&order=priorite.asc,date_limite.asc.nullslast&limit=200` }];
    case "commandes": return [{ table: "bellaia_commandes", query: `select=reference,bu,client_nom,statut,total,date_livraison,date_commande&statut=not.in.(LIVREE,livree,TERMINEE,terminee,ANNULEE,annulee)&order=date_livraison.asc.nullslast&limit=30` }];
    case "paiements": return [{ table: "bellaia_commandes", query: `select=reference,bu,client_nom,statut,total,acompte,acompte_paye,solde&solde=gt.0&statut=not.in.(ANNULEE,annulee)&order=date_commande.desc&limit=30` }];
    case "stocks": return [{ table: "stocks", query: `select=nom_produit,nom,univers,quantite,seuil_alerte,quantite_min,unite&order=quantite.asc&limit=200` }];
    case "manuscrits": return [{ table: "histoires_tomes", query: `select=titre,collection_titre,etat_editorial,publie,espace&order=updated_at.desc&limit=50` }];
    case "facturation": return [{ table: "bellaia_pieces", query: `select=type,numero,statut,bu,date_document,date_echeance,total_ttc,destinataire,source_table&type=in.(facture,facture_acompte,avoir,devis)&order=date_document.desc&limit=1000` }];
    case "documents": return [{ table: "bellaia_pieces", query: `select=type,numero,statut,date_document,date_echeance,total_ttc,destinataire&statut=eq.brouillon&order=date_document.desc&limit=30` }];
    case "echeances": return [
      { table: "bellaia_missions", query: `select=titre,pole,echeance,statut&echeance=gte.${iso(j).slice(0, 10)}&echeance=lt.${fin.slice(0, 10)}&order=echeance.asc&limit=20` },
      { table: "bellaia_actions", query: `select=titre,univers,date_limite,statut&date_limite=gte.${iso(j).slice(0, 10)}&date_limite=lt.${fin.slice(0, 10)}&order=date_limite.asc&limit=20` },
      { table: "bellaia_pieces", query: `select=type,numero,date_echeance,statut&date_echeance=gte.${iso(j).slice(0, 10)}&date_echeance=lt.${fin.slice(0, 10)}&order=date_echeance.asc&limit=20` },
    ];
    default: return [];
  }
}

const dateFr = (v: any, heure = false) => { if (!v) return "date non renseignée"; const d = new Date(v); if (isNaN(+d)) return String(v);
  return d.toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short", ...(heure && /T\d\d:\d\d/.test(String(v)) && !/T00:00(:00)?/.test(String(v)) ? { hour: "2-digit", minute: "2-digit" } : {}) }); };
const eur = (n: any) => (Math.round(Number(n || 0) * 100) / 100).toFixed(2).replace(".", ",") + " €";
const nomStock = (s: any) => s.nom_produit || s.nom || "Produit sans nom";

export const AIDE = [
  "« Quels sont mes prochains événements ? » (ou : aujourd'hui, demain, cette semaine, ce mois)",
  "« Mes rendez-vous de la semaine »",
  "« Quelles tâches sont en retard ? »",
  "« Actions requises »",
  "« Commandes à livrer »",
  "« Paiements en attente »",
  "« Stocks en rupture »",
  "« Où en sont mes manuscrits ? »",
  "« Documents en brouillon »",
  "« Échéances du mois »",
];

export type ResultatTable = { table: string; lignes: any[] | null; erreur?: string };

/** Réponse rédigée à partir des seules lignes reçues ; une table en erreur est signalée, jamais comptée « 0 ». */
export function formater(i: Intention, res: ResultatTable[], maintenant: Date = new Date()): string {
  if (i.sujet === "orientation") return texteOrientation(orienter(i.question));
  if (i.sujet === "aide") return "Consultations internes disponibles sans IA payante :\n• " + AIDE.join("\n• ");
  const pl = i.periode ? ` (${i.periode.libelle})` : "";
  const erreurs = res.filter(r => r.lignes === null);
  const note = erreurs.length ? `\n\n⚠️ Données indisponibles pour ${erreurs.map(e => e.table).join(", ")}${erreurs[0].erreur ? " : " + erreurs[0].erreur : ""}. Ce n'est pas « aucun résultat » : la consultation n'a pas pu se faire.` : "";
  const L = (t: string) => res.find(r => r.table === t)?.lignes || [];
  const ok = (t: string) => res.some(r => r.table === t && r.lignes !== null);
  const liste = (titre: string, items: string[], vide: string) => items.length ? `${titre}\n• ${items.join("\n• ")}` : vide;
  let corps = "";
  switch (i.sujet) {
    case "facturation": { const r = res.find(x => x.table === "bellaia_pieces"); corps = repondreFacturation(i.question, r ? r.lignes : null, maintenant, r?.erreur); break; }
    case "evenements": {
      const items = [
        ...L("calendar_events").map((e: any) => ({ d: e.date_debut, t: `${dateFr(e.date_debut, true)} — ${e.titre || "Sans titre"}${e.lieu ? " · " + e.lieu : ""}${e.pole ? " · " + e.pole : ""}` })),
        ...L("bsh_evenements").map((e: any) => ({ d: e.date_evenement, t: `${dateFr(e.date_evenement)} — ${e.nom || "Événement BSH"}${e.lieu || e.ville ? " · " + (e.lieu || e.ville) : ""} · BSH` })),
      ].sort((a, b) => String(a.d).localeCompare(String(b.d))).map(x => x.t);
      corps = ok("calendar_events") || ok("bsh_evenements") ? liste(`Prochains événements${pl || " (31 prochains jours)"} :`, items, `Aucun événement enregistré dans l'agenda${pl || " pour les 31 prochains jours"}.`) : "";
      break;
    }
    case "rendez_vous": corps = ok("reservations") ? liste(`Rendez-vous${pl || " (31 prochains jours)"} :`, L("reservations").map((r: any) => `${dateFr(r.date_rdv, true)} — ${r.prestation || "Prestation"}${r.client_nom ? " · " + r.client_nom : ""}${r.statut ? " · " + r.statut : ""}`), `Aucun rendez-vous enregistré${pl || " pour les 31 prochains jours"}.`) : ""; break;
    case "retards": corps = ok("bellaia_missions") ? liste(`Tâches en retard (${L("bellaia_missions").length}) :`, L("bellaia_missions").map((m: any) => `${m.titre} · échéance ${dateFr(m.echeance)}${m.pole ? " · " + m.pole : ""}${m.statut ? " · " + m.statut : ""}`), "Aucune tâche en retard dans vos missions.") : ""; break;
    case "actions": {
      // Centre des actions : seules les interventions personnelles sont présentées ; le reste est pris en charge.
      const l = L("bellaia_actions"); const v = vuesCentre(l); const perso = l.filter((a: any) => estPersonnelle(a));
      const attente = v.mes_decisions.filter((a: any) => !estPersonnelle(a));
      corps = ok("bellaia_actions") ? [
        liste(`Ce qui nécessite votre intervention (${perso.length}) :`, perso.map((a: any) => `${a.titre}${a.univers ? " · " + a.univers : ""} — ${classer(a).suite}`), "Aucune intervention de votre part n'est nécessaire aujourd'hui."),
        `Pris en charge sans vous : Claude ${v.claude.length} · Bellaïa ${v.bellaia.length} · en attente d'un tiers ${v.tiers.length}${attente.length ? ` · ${attente.length} décision(s) en attente d'une dépendance (non comptées)` : ""}.`,
        "Aucune tâche n'est exécutée ni clôturée automatiquement : une clôture exige une preuve.",
      ].join("\n\n") : ""; break; }
    case "commandes": corps = ok("bellaia_commandes") ? liste(`Commandes en cours (${L("bellaia_commandes").length}) :`, L("bellaia_commandes").map((c: any) => `${c.reference || "Sans référence"} · ${c.client_nom || "cliente non renseignée"} · ${c.statut || "?"}${c.date_livraison ? " · livraison " + dateFr(c.date_livraison) : ""} · ${eur(c.total)}`), "Aucune commande en cours.") : ""; break;
    case "paiements": { const l = L("bellaia_commandes"); const tot = l.reduce((s: number, c: any) => s + Number(c.solde || 0), 0);
      corps = ok("bellaia_commandes") ? liste(`Paiements en attente (${l.length}, total ${eur(tot)}) :`, l.map((c: any) => `${c.reference || "Sans référence"} · ${c.client_nom || "cliente non renseignée"} · reste ${eur(c.solde)}${c.acompte && !c.acompte_paye ? " · acompte non réglé" : ""}`), "Aucun paiement en attente.") : ""; break; }
    case "stocks": { const l = L("stocks"); const seuil = (s: any) => Number(s.seuil_alerte ?? s.quantite_min ?? 0);
      const ruptures = l.filter((s: any) => Number(s.quantite) <= 0), bas = l.filter((s: any) => Number(s.quantite) > 0 && Number(s.quantite) <= seuil(s));
      corps = ok("stocks") ? [liste(`Ruptures (${ruptures.length}) :`, ruptures.map((s: any) => `${nomStock(s)}${s.univers ? " · " + s.univers : ""}`), "Aucune rupture de stock."), liste(`Sous le seuil d'alerte (${bas.length}) :`, bas.map((s: any) => `${nomStock(s)} : ${s.quantite}${s.unite ? " " + s.unite : ""} (seuil ${seuil(s)})`), "Aucun produit sous son seuil d'alerte.")].join("\n\n") : ""; break; }
    case "manuscrits": { const l = L("histoires_tomes"); const par: Record<string, number> = {}; l.forEach((t: any) => { const e = t.etat_editorial || "non renseigné"; par[e] = (par[e] || 0) + 1; });
      corps = ok("histoires_tomes") ? (l.length ? `Ouvrages accessibles (${l.length}) : ${Object.entries(par).map(([e, n]) => `${n} « ${e} »`).join(", ")}.\nPubliés : ${l.filter((t: any) => t.publie).length}.\nDerniers modifiés :\n• ${l.slice(0, 5).map((t: any) => `${t.titre}${t.collection_titre ? " (" + t.collection_titre + ")" : ""} · ${t.etat_editorial || "?"}`).join("\n• ")}` : "Aucun ouvrage accessible avec votre compte.") : ""; break; }
    case "documents": corps = ok("bellaia_pieces") ? liste(`Documents en brouillon (${L("bellaia_pieces").length}) :`, L("bellaia_pieces").map((p: any) => `${p.type} ${p.numero || "non numéroté"}${p.destinataire?.nom ? " · " + p.destinataire.nom : ""} · ${dateFr(p.date_document)}${p.total_ttc ? " · " + eur(p.total_ttc) : ""}`), "Aucun document en brouillon.") : ""; break;
    case "echeances": { const items = [
        ...L("bellaia_missions").map((m: any) => ({ d: m.echeance, t: `${dateFr(m.echeance)} — mission : ${m.titre}` })),
        ...L("bellaia_actions").map((a: any) => ({ d: a.date_limite, t: `${dateFr(a.date_limite)} — action : ${a.titre}` })),
        ...L("bellaia_pieces").map((p: any) => ({ d: p.date_echeance, t: `${dateFr(p.date_echeance)} — ${p.type} ${p.numero || ""} (échéance de paiement)` })),
      ].sort((a, b) => String(a.d).localeCompare(String(b.d))).map(x => x.t);
      corps = res.some(r => r.lignes !== null) ? liste(`Échéances${pl || " (31 prochains jours)"} :`, items, `Aucune échéance enregistrée${pl || " pour les 31 prochains jours"}.`) : ""; break; }
  }
  if (!corps) corps = "Je n'ai pas pu consulter ces données.";
  return corps + note + `\n\n(Réponse calculée par Bellaïa à partir de vos données, sans IA payante · ${maintenant.toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })})`;
}

/** Exécute les requêtes avec la fonction de lecture fournie (jeton de la personne connectée). */
export type ActionInterne = { libelle: string; page: string };
export async function consulter(question: string, lire: (table: string, query: string) => Promise<any[]>, maintenant: Date = new Date(), pagesConnues?: string[]): Promise<{ intention: Intention; texte: string; actions?: ActionInterne[] } | null> {
  const i = comprendre(question, maintenant); if (!i) return null;
  if (i.sujet === "orientation") {
    const f: Fonctionnalite[] = orienter(question);
    return { intention: i, texte: texteOrientation(f, pagesConnues), actions: f.filter(x => estAccessible(x, pagesConnues)).map(x => ({ libelle: `Ouvrir : ${x.libelle}`, page: x.page as string })) };
  }
  const res: ResultatTable[] = await Promise.all(requetes(i, maintenant).map(async r => {
    try { return { table: r.table, lignes: await lire(r.table, r.query) }; }
    catch (e: any) { return { table: r.table, lignes: null, erreur: String(e?.message || e || "erreur").slice(0, 120) }; }
  }));
  return { intention: i, texte: formater(i, res, maintenant) };
}

/** L'erreur renvoyée par la route IA signifie-t-elle « fournisseur indisponible » (crédit, clé, service) ? */
export function iaIndisponible(statut: number, texte = ""): boolean {
  return [401, 402, 403, 429, 500, 502, 503, 529].includes(statut) && !/session expir|connexion requise/i.test(texte)
    || /credit balance|crédit|quota|billing|api key|clé api|invalid x-api-key|overloaded|indisponible/i.test(texte);
}

/** Explication claire (français) quand l'IA générative externe est indisponible, avec les alternatives internes. */
export function messageIaIndisponible(detail = ""): string {
  return `L'assistant génératif (fournisseur d'IA externe) est indisponible pour le moment${/credit|crédit/i.test(detail) ? " : crédit du fournisseur épuisé" : ""}. Aucune dépense n'est engagée.\n\nCe que Bellaïa peut faire tout de suite, sans IA payante :\n• ${AIDE.join("\n• ")}`;
}

/** Lecteur PostgREST côté navigateur, avec le jeton de la personne connectée (RLS appliquées). */
export function lecteurSupabase(): (table: string, query: string) => Promise<any[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || ""; const cle = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
  return async (table, query) => {
    let tok = ""; try { tok = localStorage.getItem("bellaia_token") || ""; } catch { /* stockage indisponible */ }
    if (!tok) throw new Error("connexion requise");
    const r = await fetch(`${url}/rest/v1/${table}?${query}`, { headers: { apikey: cle, Authorization: `Bearer ${tok}` } });
    if (!r.ok) throw new Error(r.status === 401 ? "session expirée" : r.status === 403 ? "accès non autorisé pour votre compte" : r.status === 404 ? "donnée absente de cette base" : `erreur ${r.status}`);
    return r.json();
  };
}
