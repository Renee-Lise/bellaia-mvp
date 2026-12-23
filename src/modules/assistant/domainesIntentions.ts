// Bellaïa — intelligence centrale : Academy, Finance, Business, Projets, Fichiers (Drive) et Automatisations (23/12/2026).
// Lecture seule, avec les droits de la personne connectée (RLS : seules les données autorisées remontent).
// Toute écriture passe par les parcours confirmés existants (mission, Life, mémoire) : rien n'est créé ici.
// Erreur réseau ou table illisible : « indisponible », jamais « 0 ».
import { norm } from "./intentions";

export type Domaine = "academy" | "finance" | "business" | "projets" | "fichiers" | "automatisations";
export const PAGE_DOMAINE: Record<Domaine, { page: string; libelle: string }> = {
  academy: { page: "academy", libelle: "Bellaïa Academy" },
  finance: { page: "facturation", libelle: "Factures et devis" },
  business: { page: "crm", libelle: "Clients (CRM)" },
  projets: { page: "equipe", libelle: "Missions et projets" },
  fichiers: { page: "sig_fichiers", libelle: "Fichiers" },
  automatisations: { page: "sig_automatisations", libelle: "Automatisations" },
};

const MOTIFS: [Domaine, RegExp][] = [
  ["academy", /\b(academy|ma formation|mes formations|mes cours|ma lecon|mes lecons|mes revisions|planning de formation|ou j en suis (dans|en) (ma )?formation|digital school)\b/],
  ["finance", /\b(finances?|point financier|tresorerie|chiffre d affaires|ca du mois|factures? (impayees?|en retard|du mois)|impayes|encaissements?|comptabilite)\b/],
  ["business", /\b(business|point commercial|mes clients|nouveaux clients|clientes?|prospects?|crm)\b/],
  ["projets", /\b(mes projets|projets?|ou en sont (mes|les) (projets|missions)|missions en cours|projets editoriaux|avancement des projets)\b/],
  ["fichiers", /\b(drive|mes fichiers|fichiers recents|documents recents|import studio|fichiers deposes|derniers fichiers)\b/],
  ["automatisations", /\b(automatisations?|automatismes?|ce que tu surveilles|surveillance|guardian|sauvegardes? automatiques?)\b/],
];

/** Questions de lecture seulement : une phrase d'écriture (« ajoute », « crée ») n'est jamais captée ici. */
export function comprendreDomaine(phrase: string): Domaine | null {
  const s = norm(phrase).replace(/^(bellaia|bella ia|belaya)\s+/, "");
  if (/^(ajoute|cree|creer|note|supprime|efface|envoie|paye|payer|annule|modifie)\b/.test(s)) return null;
  if (/\b(perso|personnel|personnelle|famille|courses|life)\b/.test(s)) return null; // budget personnel : Life, jamais la finance pro
  for (const [d, re] of MOTIFS) if (re.test(s)) return d;
  return null;
}

export type Lire = (table: string, query: string) => Promise<any[]>;
export type Stock = { getItem(k: string): string | null } | null;
type Res = { lignes: any[] | null };
const lireSur = async (lire: Lire, t: string, q: string): Promise<Res> => { try { return { lignes: await lire(t, q) }; } catch { return { lignes: null }; } };

const jour = (d: Date) => new Date(d.getTime() - 3 * 3600e3).toISOString().slice(0, 10); // Guyane (UTC−3)
const eur = (n: number) => n.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " €";
const dateFr = (iso: string) => iso ? iso.slice(0, 10).split("-").reverse().join("/") : "sans date";
const indispo = (quoi: string) => `${quoi} : indisponible pour le moment (lecture impossible), ce n'est pas « zéro ».`;
const PAYEE = /pay|regl|sold|encaiss/i;

export async function repondreDomaine(d: Domaine, lire: Lire, maintenant = new Date(), stock: Stock = null, guardian?: () => Promise<any>): Promise<string> {
  const auj = jour(maintenant), mois = auj.slice(0, 7);
  switch (d) {
    case "academy": {
      const [pl, ac] = await Promise.all([
        lireSur(lire, "academy_planning", `select=titre,prevu_le,duree_min,fait&fait=eq.false&prevu_le=gte.${auj}&order=prevu_le.asc&limit=5`),
        lireSur(lire, "academy_actions", "select=titre,pole,echeance,statut&statut=neq.fait&order=echeance.asc.nullslast&limit=5"),
      ]);
      const p: string[] = [];
      p.push(pl.lignes == null ? indispo("Planning de formation") : pl.lignes.length ? `Prochaines séances : ${pl.lignes.slice(0, 3).map(x => `${x.titre} le ${dateFr(x.prevu_le)}`).join(" ; ")}.` : "Aucune séance de formation planifiée à venir.");
      p.push(ac.lignes == null ? indispo("Actions de formation") : ac.lignes.length ? `${ac.lignes.length} action${ac.lignes.length > 1 ? "s" : ""} de formation à mener, dont ${ac.lignes[0].titre}.` : "Aucune action de formation en attente.");
      return p.join(" ") + " Le samedi reste libre.";
    }
    case "finance": {
      const r = await lireSur(lire, "bellaia_pieces", `select=type,numero,statut,date_document,date_echeance,total_ttc&type=eq.facture&statut=neq.brouillon&order=date_document.desc&limit=500`);
      if (r.lignes == null) return indispo("Finances professionnelles");
      const duMois = r.lignes.filter(f => String(f.date_document || "").startsWith(mois));
      const total = duMois.reduce((s, f) => s + Number(f.total_ttc || 0), 0);
      const retard = r.lignes.filter(f => !PAYEE.test(String(f.statut || "")) && !/annul/i.test(String(f.statut || "")) && f.date_echeance && f.date_echeance < auj);
      const du = retard.reduce((s, f) => s + Number(f.total_ttc || 0), 0);
      return `Finances professionnelles : ${duMois.length} facture${duMois.length > 1 ? "s" : ""} émise${duMois.length > 1 ? "s" : ""} ce mois (${eur(total)} TTC). ` +
        (retard.length ? `${retard.length} facture${retard.length > 1 ? "s" : ""} échue${retard.length > 1 ? "s" : ""} non réglée${retard.length > 1 ? "s" : ""} : ${eur(du)}.` : "Aucune facture échue non réglée.") +
        " Votre budget personnel reste à part, dans Bellaïa Life.";
    }
    case "business": {
      const [cl, co] = await Promise.all([
        lireSur(lire, "bellaia_clients", `select=id,created_at,statut&created_at=gte.${mois}-01&limit=1000`),
        lireSur(lire, "bellaia_commandes", "select=reference,bu,statut,total&statut=not.in.(LIVREE,livree,TERMINEE,terminee,ANNULEE,annulee,ANNULE,annule,BROUILLON,brouillon)&limit=500"),
      ]);
      const p: string[] = [];
      p.push(cl.lignes == null ? indispo("Clients") : `${cl.lignes.length} nouveau${cl.lignes.length > 1 ? "x" : ""} client${cl.lignes.length > 1 ? "s" : ""} ce mois.`);
      if (co.lignes == null) p.push(indispo("Commandes"));
      else { const par: Record<string, number> = {}; co.lignes.forEach(c => { par[c.bu || "autre"] = (par[c.bu || "autre"] || 0) + 1; });
        p.push(co.lignes.length ? `${co.lignes.length} commande${co.lignes.length > 1 ? "s" : ""} en cours (${Object.entries(par).map(([k, v]) => `${k} ${v}`).join(", ")}).` : "Aucune commande en cours."); }
      return p.join(" ");
    }
    case "projets": {
      const [mi, ed] = await Promise.all([
        lireSur(lire, "bellaia_missions", "select=titre,pole,statut,echeance,date_prevue&statut=not.in.(terminee,termine,fait,valide,validee,annule,annulee,archivee)&order=echeance.asc.nullslast&limit=200"),
        lireSur(lire, "projets_editoriaux", "select=titre,statut,avancement&order=updated_at.desc&limit=50"),
      ]);
      const p: string[] = [];
      if (mi.lignes == null) p.push(indispo("Missions"));
      else { const retard = mi.lignes.filter(m => (m.echeance || m.date_prevue) && String(m.echeance || m.date_prevue) < auj);
        p.push(mi.lignes.length ? `${mi.lignes.length} mission${mi.lignes.length > 1 ? "s" : ""} ouverte${mi.lignes.length > 1 ? "s" : ""}${retard.length ? `, dont ${retard.length} en retard (${retard.slice(0, 2).map(m => m.titre).join(", ")})` : ""}.` : "Aucune mission ouverte."); }
      if (ed.lignes == null) p.push(indispo("Projets éditoriaux"));
      else if (ed.lignes.length) p.push(`Projets éditoriaux : ${ed.lignes.slice(0, 3).map(x => `${x.titre}${x.avancement != null ? ` (${x.avancement} %)` : ""}`).join(" ; ")}.`);
      return p.join(" ");
    }
    case "fichiers": {
      let boite: any[] = []; try { boite = JSON.parse(stock?.getItem("bellaia_import_studio_v1") || "[]"); if (!Array.isArray(boite)) boite = []; } catch { boite = []; }
      const br = await lireSur(lire, "bellaia_pieces", "select=type,numero,date_document&statut=eq.brouillon&order=updated_at.desc&limit=50");
      const p: string[] = [];
      p.push(boite.length ? `${boite.length} élément${boite.length > 1 ? "s" : ""} dans Import Studio sur cet appareil, le plus récent : ${boite[0]?.nom || boite[0]?.titre || "sans nom"}.` : "Import Studio est vide sur cet appareil.");
      p.push(br.lignes == null ? indispo("Documents en brouillon") : br.lignes.length ? `${br.lignes.length} document${br.lignes.length > 1 ? "s" : ""} en brouillon.` : "Aucun document en brouillon.");
      return p.join(" ");
    }
    case "automatisations": {
      const p = ["Je surveille sans IA payante : brief du jour à 8 h 30, sauvegarde quotidienne vérifiée par restauration, alertes de ruptures et d'échéances."];
      if (guardian) { try { const g = await guardian(); const etat = g?.rapport?.etat || g?.etat || g?.rapport?.verdict; p.push(etat ? `Guardian : ${etat}.` : "Guardian : dernier rapport lisible dans l'écran Guardian."); } catch { p.push(indispo("Guardian")); } }
      p.push("Rien n'est envoyé ni publié sans votre accord.");
      return p.join(" ");
    }
  }
}
