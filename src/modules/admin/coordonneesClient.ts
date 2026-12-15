// ═══════════════════════════════════════════════════════════
// Liaison Identity ↔ CRM ↔ Documents & factures (15/12/2026). Règles pures, sans IA. Testé : tests/unit/t_coordonnees_client.js
// • Coordonnées d'une cliente rassemblées depuis sa fiche CRM (identifiant unique), ses adresses CRM et son compte client lié
//   (preferences.liens.profil_cliente). Les rôles ne sont jamais fusionnés : la fiche hôte BSH n'est PAS une source.
// • Préremplissage : seuls les champs VIDES d'un brouillon sont complétés ; un champ absent partout reste « à compléter ».
//   Aucune valeur n'est inventée ni déduite (pas de code postal tiré de la commune).
// • Un document émis (comptable numéroté, ou non comptable sorti du brouillon) est figé : jamais repréremplu.
//   Côté base, le destinataire d'une facture numérotée est déjà verrouillé (déclencheur bellaia_pieces_controle, 0108).
// • Statuts cohérents : « Validé » n'existe que pour un document numéroté par le serveur (0173) ; un brouillon reste brouillon.
// ═══════════════════════════════════════════════════════════

export const CHAMPS_DEST = ["nom", "societe", "siret", "telephone", "email", "adresse", "code_postal", "ville"] as const;
export type ChampDest = typeof CHAMPS_DEST[number];
export const LIBELLE_CHAMP: Record<ChampDest, string> = {
  nom: "Nom et prénom", societe: "Société", siret: "SIRET", telephone: "Téléphone", email: "E-mail", adresse: "Adresse de facturation", code_postal: "Code postal", ville: "Commune",
};
export type Origine = "fiche CRM" | "adresse CRM" | "compte client";

export type SourcesCoord = {
  crm?: { id: string; nom?: string | null; prenom?: string | null; societe?: string | null; telephone?: string | null; whatsapp?: string | null; email?: string | null; preferences?: any } | null;
  adresses?: { type?: string | null; ligne1?: string | null; ligne2?: string | null; code_postal?: string | null; commune?: string | null; principale?: boolean | null }[] | null;
  profil?: { id?: string; prenom?: string | null; nom?: string | null; telephone?: string | null } | null;
  emailCompte?: string | null;
};
export type Coordonnees = { valeurs: Partial<Record<ChampDest, string>>; origine: Partial<Record<ChampDest, Origine>>; manquants: ChampDest[]; client_crm: string | null; profil_id: string | null };

const net = (v: any) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim() : v == null ? "" : String(v).trim());
const nomComplet = (prenom: any, nom: any) => [net(prenom), net(nom)].filter(Boolean).join(" ");
const SIRET = /^\d{14}$/;

/** Adresse de facturation : type « facturation » d'abord, puis l'adresse principale, puis la première renseignée. */
export function adresseFacturation(adresses: SourcesCoord["adresses"]) {
  const l = (adresses || []).filter(a => net(a?.ligne1));
  return l.find(a => /factur/i.test(String(a.type || ""))) || l.find(a => a.principale) || l[0] || null;
}

/** Rassemble les coordonnées disponibles. Priorité : fiche CRM > adresse CRM > compte client. */
export function coordonneesDepuis(s: SourcesCoord): Coordonnees {
  const v: Coordonnees["valeurs"] = {}; const o: Coordonnees["origine"] = {};
  const poser = (k: ChampDest, val: any, src: Origine) => { const x = net(val); if (x && !v[k]) { v[k] = x; o[k] = src; } };
  const c = s.crm || null; const p = s.profil || null;
  poser("nom", nomComplet(c?.prenom, c?.nom), "fiche CRM"); poser("nom", nomComplet(p?.prenom, p?.nom), "compte client");
  poser("societe", c?.societe, "fiche CRM");
  const siret = net(c?.preferences?.siret).replace(/\s+/g, ""); if (SIRET.test(siret)) poser("siret", siret, "fiche CRM");
  poser("telephone", c?.telephone || c?.whatsapp, "fiche CRM"); poser("telephone", p?.telephone, "compte client");
  poser("email", c?.email, "fiche CRM"); poser("email", s.emailCompte, "compte client");
  const a = adresseFacturation(s.adresses);
  if (a) { poser("adresse", [net(a.ligne1), net(a.ligne2)].filter(Boolean).join(", "), "adresse CRM"); poser("code_postal", a.code_postal, "adresse CRM"); poser("ville", a.commune, "adresse CRM"); }
  poser("ville", c?.preferences?.commune, "fiche CRM");
  // SIRET demandé seulement pour un professionnel (société renseignée)
  const attendus = CHAMPS_DEST.filter(k => !(k === "societe" && !v.societe) && !(k === "siret" && !v.societe));
  return { valeurs: v, origine: o, manquants: attendus.filter(k => !v[k]), client_crm: c?.id || null, profil_id: p?.id || c?.preferences?.liens?.profil_cliente || null };
}

const COMPTABLES = ["facture", "facture_acompte", "avoir"];
export const estComptable = (type: string) => COMPTABLES.includes(type);
/** Document émis : ses coordonnées sont figées (jamais repréremplies, champs non modifiables). */
export function estFige(p: { type: string; numero?: string | null; statut?: string | null }): boolean {
  if (estComptable(p.type)) return !!p.numero;
  return !!p.statut && p.statut !== "brouillon";
}

export type ResultatPreremplissage = { destinataire: any; remplis: ChampDest[]; differents: { champ: ChampDest; document: string; fiche: string }[]; manquants: ChampDest[]; trace: any | null };
/**
 * Complète un destinataire de brouillon. `remplacer` (choix explicite d'une fiche par la fondatrice) aligne aussi les champs
 * différents ; sinon ils sont seulement signalés. Un document figé est renvoyé tel quel.
 */
export function preremplir(piece: { type: string; numero?: string | null; statut?: string | null; destinataire?: any }, c: Coordonnees, maintenant: Date, remplacer = false): ResultatPreremplissage {
  const dest = { ...(piece.destinataire || {}) };
  if (estFige(piece)) return { destinataire: dest, remplis: [], differents: [], manquants: [], trace: null };
  const remplis: ChampDest[] = []; const differents: ResultatPreremplissage["differents"] = [];
  for (const k of CHAMPS_DEST) {
    const f = c.valeurs[k]; if (!f) continue;
    const actuel = net(dest[k]);
    if (!actuel) { dest[k] = f; remplis.push(k); }
    else if (actuel.toLowerCase() !== f.toLowerCase() && !(k === "telephone" && actuel.replace(/\D/g, "") === f.replace(/\D/g, ""))) {
      if (remplacer) { dest[k] = f; remplis.push(k); } else differents.push({ champ: k, document: actuel, fiche: f });
    }
  }
  if (c.client_crm) dest.client_crm = c.client_crm;
  if (c.profil_id) dest.profil_client = c.profil_id;
  const manquants = c.manquants.filter(k => !net(dest[k]));
  const trace = { client_crm: c.client_crm, profil_client: c.profil_id, le: maintenant.toISOString(), remplis: Object.fromEntries(remplis.map(k => [k, c.origine[k]])), manquants };
  return { destinataire: dest, remplis, differents, manquants, trace };
}

// ─── Statuts ───
export function statutsPermis(p: { type: string; numero?: string | null; statut?: string | null }): string[] {
  if (estComptable(p.type)) return p.numero ? ["valide", "envoye", "paye", "annule"] : ["brouillon", "annule"];
  if (p.type === "devis") return ["brouillon", "envoye", "accepte", "refuse", "annule"];
  return ["brouillon", "envoye", "annule"];
}
/** Statut affiché : un document comptable non numéroté n'est jamais présenté comme « Validé », « Envoyé » ou « Payé ». */
export function statutAffiche(p: { type: string; numero?: string | null; statut?: string | null }): { cle: string; anomalie: boolean } {
  const s = p.statut || "brouillon";
  if (estComptable(p.type) && !p.numero && !["brouillon", "annule"].includes(s)) return { cle: "brouillon", anomalie: true };
  if (estComptable(p.type) && p.numero && s === "brouillon") return { cle: "valide", anomalie: true };
  return { cle: s, anomalie: false };
}
/** Statut à enregistrer : ramené dans les statuts permis (jamais « validé » sans numéro). */
export function statutAEnregistrer(p: { type: string; numero?: string | null; statut?: string | null }): string {
  const permis = statutsPermis(p); return permis.includes(String(p.statut)) ? String(p.statut) : statutAffiche(p).cle;
}

// ─── Recherche avec autocomplétion ───
export type Candidat = { cle: string; client_crm: string | null; profil_id: string | null; libelle: string; detail: string };
const plat = (s: any) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
/** Fiches CRM et comptes clients correspondant à la saisie ; un compte déjà lié à une fiche n'apparaît qu'une fois (via la fiche). */
export function chercherClients(q: string, fiches: SourcesCoord["crm"][], comptes: { id: string; prenom?: string | null; nom?: string | null; telephone?: string | null; role?: string | null }[], max = 8): Candidat[] {
  const t = plat(q).trim(); const chiffres = q.replace(/\D/g, "");
  if (t.length < 2 && chiffres.length < 4) return [];
  const mots = t.split(/\s+/).filter(Boolean);
  const correspond = (champs: any[], tel: any) => { const h = plat(champs.filter(Boolean).join(" ")); return (mots.length && mots.every(m => h.includes(m))) || (chiffres.length >= 4 && String(tel || "").replace(/\D/g, "").includes(chiffres)); };
  const out: (Candidat & { rang: number })[] = []; const lies = new Set<string>();
  for (const f of fiches || []) {
    if (!f) continue; const lien = f.preferences?.liens?.profil_cliente; if (lien) lies.add(lien);
    if (!correspond([f.prenom, f.nom, f.societe, f.email], f.telephone || f.whatsapp)) continue;
    const lib = nomComplet(f.prenom, f.nom) || net(f.societe) || "Fiche sans nom";
    out.push({ cle: `crm:${f.id}`, client_crm: f.id, profil_id: lien || null, libelle: lib, detail: ["Fiche CRM", f.societe, lien ? "compte lié" : null].filter(Boolean).join(" · "), rang: plat(lib).startsWith(mots[0] || "~") ? 0 : 1 });
  }
  for (const u of comptes || []) {
    if (lies.has(u.id)) continue;
    if (!correspond([u.prenom, u.nom], u.telephone)) continue;
    const lib = nomComplet(u.prenom, u.nom) || "Compte sans nom";
    out.push({ cle: `compte:${u.id}`, client_crm: null, profil_id: u.id, libelle: lib, detail: "Compte client (sans fiche CRM)", rang: plat(lib).startsWith(mots[0] || "~") ? 0 : 2 });
  }
  return out.sort((a, b) => a.rang - b.rang || a.libelle.localeCompare(b.libelle, "fr")).slice(0, max).map(({ rang, ...c }) => c);
}

// ─── Propagation d'une fiche modifiée vers les brouillons liés (15/12/2026) ───
export type PlanPropagation = {
  aCompleter: { id: string; libelle: string; destinataire: any; trace: any; remplis: ChampDest[] }[];
  divergences: { id: string; libelle: string; differents: ResultatPreremplissage["differents"] }[];
  figes: number;
};
const LIB_TYPE: Record<string, string> = { facture: "Facture", facture_acompte: "Facture d'acompte", avoir: "Avoir", devis: "Devis", recu: "Reçu", bon_commande: "Bon de commande", bon_livraison: "Bon de livraison" };
/**
 * Après modification d'une fiche CRM : les champs VIDES des brouillons liés sont complétés automatiquement ;
 * une valeur différente n'est jamais remplacée sans confirmation ; les documents émis ne sont pas touchés.
 */
export function planPropagation(pieces: any[], c: Coordonnees, maintenant: Date): PlanPropagation {
  const plan: PlanPropagation = { aCompleter: [], divergences: [], figes: 0 };
  for (const p of pieces || []) {
    if (!p || (c.client_crm && p.destinataire?.client_crm !== c.client_crm)) continue;
    if (estFige(p)) { plan.figes++; continue; }
    const libelle = `${LIB_TYPE[p.type] || p.type} ${p.numero || "brouillon"}${p.objet ? " · " + p.objet : ""}`;
    const r = preremplir(p, c, maintenant, false);
    if (r.remplis.length) plan.aCompleter.push({ id: p.id, libelle, destinataire: r.destinataire, trace: r.trace, remplis: r.remplis });
    if (r.differents.length) plan.divergences.push({ id: p.id, libelle, differents: r.differents });
  }
  return plan;
}
