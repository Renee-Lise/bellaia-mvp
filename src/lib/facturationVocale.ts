// ═══════════════════════════════════════════════════════════
// Facturation — réponses aux questions (voix ou écrit), à partir des documents RÉELS (bellaia_pieces).
// Règles pures, testées (tests/unit/t_facturation_vocale.js). Aucune écriture, aucun paiement, aucune émission.
// Distinctions : préparé (brouillon) · émis (numéroté) · réglé (statut « payé » confirmé) · impayé (émis non réglé).
// « Encaissé » ne compte QUE les règlements confirmés : un lien de paiement ou un mode prévu ne vaut pas encaissement.
// ═══════════════════════════════════════════════════════════

const sa = (s: string) => (s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[’']/g, " ");
const eur = (n: number) => (Math.round(n * 100) / 100).toFixed(2).replace(".", ",") + " €";
const r2 = (n: number) => Math.round(n * 100) / 100;
const dFr = (d?: string) => { if (!d) return "date ?"; const [y, m, j] = String(d).slice(0, 10).split("-"); return `${j}/${m}/${y}`; };

export const POLES: [RegExp, string, string][] = [
  [/secret home|\bbsh\b/, "BSH", "Bella'Secret Home"], [/odyssee/, "ODYSSEE", "Bella'Odyssée"], [/\bfood\b/, "FOOD", "Bella'Food"],
  [/even ?s\b|events?\b/, "EVENTS", "Bella'Even's"], [/vilo/, "VILO", "Vilo'Assistance"], [/editions?/, "EDITIONS", "Bella'Studio Éditions"],
];

export function estQuestionFacturation(texte: string): boolean {
  const s = sa(texte);
  if (/\b(prepare|cree|fais|redige)\b.*\b(une|la) (facture|devis)\b.*\bpour\b/.test(s)) return false;   // création : autre parcours
  if (/^(?:\S+ )?(encaisse|regle|paie|rembourse|marque|valide|emets?|envoie)\b/.test(s.replace(/^(ok |dis |he |hey )?bella\S*\s*/, ""))) return false;   // ordre d'action : jamais une consultation
  if (/brouillons?/.test(s)) return false;   // « mes factures en brouillon » : consultation des documents (parcours existant)
  return /factur|encaiss|devis (en attente|a relancer|en cours)|mes devis|recapitulatif|pour la compta|comptabilite|reste(nt)? a (regler|payer)|impayee?s?/.test(s);
}

export type Periode = { debut: string; fin: string; libelle: string } | null;
export function periodeFacturation(texte: string, maintenant: Date): Periode {
  const s = sa(texte); const y = maintenant.getFullYear(), m = maintenant.getMonth();
  const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  if (/mois dernier|mois precedent/.test(s)) return { debut: iso(new Date(y, m - 1, 1)), fin: iso(new Date(y, m, 1)), libelle: "le mois dernier" };
  if (/ce mois|du mois|mensuel|recapitulatif/.test(s)) return { debut: iso(new Date(y, m, 1)), fin: iso(new Date(y, m + 1, 1)), libelle: "ce mois-ci" };
  if (/cette annee|de l annee|annuel/.test(s)) return { debut: `${y}-01-01`, fin: `${y + 1}-01-01`, libelle: `en ${y}` };
  return null;
}

/** Nom de client cité (« factures d'Audélise », « pour Colibri Santé ») : recherché dans les destinataires réels. */
export function clientCite(texte: string, pieces: any[]): string | null {
  const s = sa(texte);
  const noms = [...new Set(pieces.map(p => String(p?.destinataire?.nom || "").trim()).filter(Boolean))];
  let meilleur: string | null = null;
  for (const n of noms) for (const mot of sa(n).split(/\s+/).filter(w => w.length >= 4)) if (new RegExp(`\\b${mot}\\b`).test(s)) { if (!meilleur || n.length > meilleur.length) meilleur = n; }
  return meilleur;
}

export type Synthese = { prepares: any[]; emis: any[]; regles: any[]; impayes: any[]; devisAttente: any[]; facture: number; encaisse: number; reste: number; avoirs: number };

export function synthese(pieces: any[], filtre: { bu?: string | null; client?: string | null; periode?: Periode } = {}): Synthese {
  const dedans = (p: any) => (!filtre.bu || p.bu === filtre.bu) && (!filtre.client || String(p?.destinataire?.nom || "") === filtre.client)
    && (!filtre.periode || (String(p.date_document || "") >= filtre.periode.debut && String(p.date_document || "") < filtre.periode.fin));
  const l = (pieces || []).filter(dedans).filter(p => p.statut !== "annule");
  const fac = l.filter(p => ["facture", "facture_acompte"].includes(p.type));
  const emis = fac.filter(p => p.numero), prepares = fac.filter(p => !p.numero);
  const regles = emis.filter(p => p.statut === "paye"), impayes = emis.filter(p => p.statut !== "paye");
  const avoirs = r2(l.filter(p => p.type === "avoir" && p.numero).reduce((s, p) => s + Number(p.total_ttc || 0), 0));
  const facture = r2(emis.reduce((s, p) => s + Number(p.total_ttc || 0), 0) - avoirs);
  const encaisse = r2(regles.reduce((s, p) => s + Number(p.total_ttc || 0), 0));
  const devisAttente = l.filter(p => p.type === "devis" && ["brouillon", "envoye", "valide"].includes(p.statut));
  return { prepares, emis, regles, impayes, devisAttente, facture, encaisse, reste: r2(facture - encaisse), avoirs };
}

const ligne = (p: any) => `${p.numero || "brouillon"} · ${p.destinataire?.nom || "client ?"} · ${dFr(p.date_document)} · ${eur(Number(p.total_ttc || 0))}`;

/** Réponse rédigée (lecture seule) à une question de facturation. */
export function repondreFacturation(question: string, pieces: any[] | null, maintenant: Date = new Date(), erreur?: string): string {
  if (pieces === null) return `Je n'ai pas pu lire vos documents${erreur ? ` (${erreur})` : ""}. Ce n'est pas « aucune facture » : la consultation n'a pas pu se faire.`;
  const s = sa(question);
  const pole = POLES.find(([re]) => re.test(s));
  const client = clientCite(question, pieces);
  const periode = periodeFacturation(question, maintenant);
  const y = synthese(pieces, { bu: pole?.[1], client, periode });
  const portee = [pole ? pole[2] : "", client ? `pour ${client}` : "", periode ? periode.libelle : ""].filter(Boolean).join(" · ");
  const titre = portee ? ` (${portee})` : "";
  const rappel = "« Encaissé » ne compte que les règlements confirmés ; un lien de paiement prévu n'est pas un encaissement.";
  const blocs: string[] = [];
  if (/devis/.test(s)) blocs.push(y.devisAttente.length ? `Devis en attente${titre} (${y.devisAttente.length}) :\n• ${y.devisAttente.map(ligne).join("\n• ")}` : `Aucun devis en attente${titre}.`);
  else if (/reste|regler|payer|impaye/.test(s)) blocs.push(y.impayes.length ? `Factures émises restant à régler${titre} (${y.impayes.length}, ${eur(y.reste)}) :\n• ${y.impayes.map(ligne).join("\n• ")}` : `Aucune facture émise en attente de règlement${titre}.`,
    y.prepares.length ? `Brouillons non émis (ne sont pas des créances) : ${y.prepares.length} (${eur(r2(y.prepares.reduce((a, p) => a + Number(p.total_ttc || 0), 0)))}).` : "");
  else if (/encaiss/.test(s)) blocs.push(`Encaissé${titre} : ${eur(y.encaisse)} (${y.regles.length} facture(s) réglée(s), règlement confirmé).`, `Facturé${titre} : ${eur(y.facture)} · reste à recevoir ${eur(y.reste)}.`, rappel);
  else if (/recapitulatif|compta/.test(s)) blocs.push(
    `Récapitulatif${titre} :`,
    `• Facturé (factures émises − avoirs) : ${eur(y.facture)}${y.avoirs ? ` (avoirs ${eur(y.avoirs)})` : ""}`,
    `• Encaissé (confirmé) : ${eur(y.encaisse)}`, `• Reste à recevoir : ${eur(y.reste)}`,
    `• Factures émises : ${y.emis.length} · réglées : ${y.regles.length} · impayées : ${y.impayes.length}`,
    `• Brouillons préparés (non émis) : ${y.prepares.length}`, `• Devis en attente : ${y.devisAttente.length}`,
    y.emis.length ? `Détail des factures émises :\n• ${y.emis.map(p => `${ligne(p)} · ${p.statut === "paye" ? "réglée" : "à régler"}`).join("\n• ")}` : "", rappel,
    "Export comptable : Documents & factures → Registre des factures → « Exporter le registre (CSV) ».");
  else blocs.push(
    y.emis.length || y.prepares.length ? `Factures${titre} : ${y.emis.length} émise(s) pour ${eur(y.facture)} · ${y.regles.length} réglée(s) (${eur(y.encaisse)} encaissés) · ${y.impayes.length} à régler · ${y.prepares.length} brouillon(s) préparé(s).` : `Aucune facture${titre}.`,
    [...y.emis, ...y.prepares].length ? `• ${[...y.emis, ...y.prepares].map(p => `${ligne(p)} · ${!p.numero ? "préparée (brouillon)" : p.statut === "paye" ? "réglée" : "émise, à régler"}`).join("\n• ")}` : "");
  return blocs.filter(Boolean).join("\n");
}
