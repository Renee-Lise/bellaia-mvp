// ═══════════════════════════════════════════════════════════
// CRM : fiche personne « 360° » (15/12/2026, priorité 1 de la fondatrice).
// Réunit, en LECTURE SEULE, ce qui concerne une personne dans les autres modules : documents commerciaux (devis, factures…),
// commandes, rendez-vous, comptes et rôles liés (profil client, fiche hôte BSH).
// Règles :
//  • aucune fusion automatique : une fiche liée l'est par un lien explicite (preferences.liens), jamais deviné ;
//  • rapprochement en trois niveaux : « lien » (identifiant), « contact » (téléphone ou courriel identiques),
//    « nom » (prénom ET nom retrouvés) → toujours marqué « à vérifier » ;
//  • une lecture impossible est dite telle quelle, jamais « 0 » ;
//  • encaissé = statut « payé » confirmé uniquement.
// Testé : tests/unit/t_fiche360.js
// ═══════════════════════════════════════════════════════════

export type Niveau = "lien" | "contact" | "nom";
export const LIBELLE_NIVEAU: Record<Niveau, string> = { lien: "Lié à la fiche", contact: "Même téléphone ou courriel", nom: "Même nom : à vérifier" };

export type PersonneCRM = {
  id: string; nom: string; prenom?: string | null; telephone?: string | null; whatsapp?: string | null; email?: string | null;
  preferences?: { liens?: { profil_cliente?: string; fiche_hote_bsh?: string } } | null;
};

const sansAccent = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "");
export const normNom = (s: any) => sansAccent(String(s || "")).toLowerCase().replace(/[^a-z ]+/g, " ").replace(/\s+/g, " ").trim();
/** Téléphone comparable : chiffres seuls, indicatifs Guyane / France ramenés au numéro national (0694…, 0594…, 06…). */
export function normTel(s: any): string {
  let d = String(s || "").replace(/\D+/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  if (/^(594|33)\d{9}$/.test(d)) d = "0" + d.slice(d.length - 9);
  return d.length >= 9 ? d : "";
}
export const normMail = (s: any) => String(s || "").trim().toLowerCase();
/** Fragment sûr pour un filtre PostgREST `ilike` (lettres, espaces et tirets seulement). */
export const fragmentSur = (s: string) => sansAccent(s).replace(/[^A-Za-z -]+/g, " ").trim().split(/\s+/).filter(x => x.length >= 2).sort((a, b) => b.length - a.length)[0] || "";

/** Le nom d'une ligne contient-il le nom ET le prénom de la personne (dans n'importe quel ordre) ? */
export function memeNom(p: PersonneCRM, libre: any): boolean {
  const n = normNom(libre); if (!n) return false;
  const mots = new Set(n.split(" "));
  const nom = normNom(p.nom).split(" ").filter(Boolean); const prenom = normNom(p.prenom).split(" ").filter(Boolean);
  if (!nom.length) return false;
  return nom.every(m => mots.has(m)) && (prenom.length ? prenom.every(m => mots.has(m)) : true);
}

export type Requete360 = { id: "pieces" | "commandes" | "rendez_vous" | "agenda" | "profil" | "hote"; table: string; query: string };
/** Lectures nécessaires (élargies par un fragment du nom ; le tri fin est fait ensuite par `rapprocher`). */
export function requetes360(p: PersonneCRM): Requete360[] {
  const f = fragmentSur(p.nom); const tel = normTel(p.telephone || p.whatsapp); const mail = normMail(p.email);
  const liens = p.preferences?.liens || {};
  const ou = (conds: string[]) => `or=(${conds.filter(Boolean).join(",")})`;
  const r: Requete360[] = [
    { id: "pieces", table: "bellaia_pieces", query: `select=id,type,numero,bu,statut,objet,date_document,date_echeance,total_ttc,destinataire&${ou([`destinataire->>client_crm.eq.${p.id}`, f && `destinataire->>nom.ilike.*${f}*`])}&order=date_document.desc.nullslast&limit=100` },
    { id: "commandes", table: "bellaia_commandes", query: `select=id,reference,bu,client_nom,client_tel,statut,total,acompte_paye,date_commande,date_livraison&${ou([f && `client_nom.ilike.*${f}*`, tel && `client_tel.ilike.*${tel.slice(-9)}*`])}&order=date_commande.desc.nullslast&limit=100` },
    { id: "rendez_vous", table: "reservations", query: `select=id,client_id,client_nom,client_tel,client_email,univers,prestation,date_rdv,statut,montant,statut_pmt&${ou([liens.profil_cliente && `client_id.eq.${liens.profil_cliente}`, f && `client_nom.ilike.*${f}*`, mail && `client_email.eq.${mail}`])}&order=date_rdv.desc&limit=100` },
  ];
  // Rendez-vous pris depuis la fiche (calendrier, repère [crm:<id>] : identifiant exact, pas de rapprochement par nom)
  r.push({ id: "agenda", table: "calendar_events", query: `select=id,titre,date_debut,lieu,statut&description=ilike.*${encodeURIComponent(`[crm:${p.id}]`)}*&order=date_debut.desc&limit=50` });
  if (liens.profil_cliente) r.push({ id: "profil", table: "profiles", query: `select=id,role,statut,membership_status&id=eq.${liens.profil_cliente}&limit=1` });
  if (liens.fiche_hote_bsh) r.push({ id: "hote", table: "bsh_hotes", query: `select=id,statut,autorise_missions&id=eq.${liens.fiche_hote_bsh}&limit=1` });
  // Aucune condition possible (nom vide, sans contact) : on ne lit rien plutôt que tout
  return r.filter(x => !/or=\(\)/.test(x.query));
}

export type Trouve<T> = { ligne: T; niveau: Niveau };
/** Classe chaque ligne : lien > contact > nom ; les lignes sans rapport sont écartées. */
export function rapprocher<T extends Record<string, any>>(p: PersonneCRM, lignes: T[], champs: { id?: (l: T) => any; nom: (l: T) => any; tel?: (l: T) => any; mail?: (l: T) => any }): Trouve<T>[] {
  const tel = normTel(p.telephone || p.whatsapp); const tel2 = normTel(p.whatsapp); const mail = normMail(p.email);
  const out: Trouve<T>[] = [];
  for (const l of lignes || []) {
    let niveau: Niveau | null = null;
    if (champs.id && champs.id(l) && champs.id(l) === p.id) niveau = "lien";
    else if (champs.tel && normTel(champs.tel(l)) && [tel, tel2].filter(Boolean).includes(normTel(champs.tel(l)))) niveau = "contact";
    else if (champs.mail && mail && normMail(champs.mail(l)) === mail) niveau = "contact";
    else if (memeNom(p, champs.nom(l))) niveau = "nom";
    if (niveau) out.push({ ligne: l, niveau });
  }
  return out;
}

const r2 = (n: number) => Math.round(n * 100) / 100;
const COMPTABLES = ["facture", "facture_acompte", "avoir"];
const FINI = /^(livree?|terminee?|annulee?)$/i;

export type Lignes360 = Partial<Record<Requete360["id"], any[] | null>>;
export type Vue360 = {
  documents: { etat: "ok" | "indisponible"; liste: Trouve<any>[]; prepares: number; emis: number; regle: number; resteARegler: number; devisEnAttente: number; brouillons?: number };
  commandes: { etat: "ok" | "indisponible"; liste: Trouve<any>[]; enCours: number; total: number };
  rendezVous: { etat: "ok" | "indisponible"; liste: Trouve<any>[]; aVenir: number; passes: number };
  roles: { libelle: string; detail: string; etat: "ok" | "indisponible" }[];
  aVerifier: number;
};

/** Calcule la vue 360° à partir des lignes lues (`null` = lecture impossible). */
export function vue360(p: PersonneCRM, l: Lignes360, maintenant: Date): Vue360 {
  const docs = l.pieces == null ? null : rapprocher(p, l.pieces, { id: x => x.destinataire?.client_crm, nom: x => x.destinataire?.nom || x.destinataire?.societe, tel: x => x.destinataire?.telephone, mail: x => x.destinataire?.email });
  const signe = (x: any) => (x.type === "avoir" ? -1 : 1);
  const emisL = (docs || []).filter(d => COMPTABLES.includes(d.ligne.type) && d.ligne.numero && d.ligne.statut !== "annule");
  const emis = r2(emisL.reduce((s, d) => s + signe(d.ligne) * (Number(d.ligne.total_ttc) || 0), 0));
  const regle = r2(emisL.filter(d => d.ligne.statut === "paye").reduce((s, d) => s + signe(d.ligne) * (Number(d.ligne.total_ttc) || 0), 0));
  const prepares = r2((docs || []).filter(d => COMPTABLES.includes(d.ligne.type) && !d.ligne.numero && d.ligne.statut !== "annule").reduce((s, d) => s + signe(d.ligne) * (Number(d.ligne.total_ttc) || 0), 0));
  // Un devis encore en brouillon n'a pas été envoyé : il n'attend pas de réponse (il compte parmi les brouillons à finaliser).
  const devisEnAttente = (docs || []).filter(d => d.ligne.type === "devis" && d.ligne.statut !== "brouillon" && !/^(accepte|refuse|annule|expire)$/.test(String(d.ligne.statut || ""))).length;
  const brouillons = (docs || []).filter(d => d.ligne.statut === "brouillon" && !d.ligne.numero).length;

  const cmd = l.commandes == null ? null : rapprocher(p, l.commandes, { nom: x => x.client_nom, tel: x => x.client_tel });
  const rdvRes = l.rendez_vous == null ? null : rapprocher(p, l.rendez_vous, { id: x => (x.client_id && x.client_id === p.preferences?.liens?.profil_cliente ? p.id : null), nom: x => x.client_nom, tel: x => x.client_tel, mail: x => x.client_email });
  const rdvAgenda: Trouve<any>[] = (l.agenda || []).map(x => ({ ligne: { ...x, date_rdv: x.date_debut, prestation: x.titre }, niveau: "lien" as Niveau }));
  const rdv = rdvRes == null ? null : [...rdvAgenda, ...rdvRes];
  const t = maintenant.getTime();

  const roles: Vue360["roles"] = [];
  const liens = p.preferences?.liens || {};
  if (liens.profil_cliente) {
    const pr = l.profil == null ? null : l.profil[0];
    roles.push(pr === null ? { libelle: "Compte client", detail: "lecture impossible", etat: "indisponible" }
      : { libelle: "Compte client", detail: pr ? [pr.role, pr.statut].filter(Boolean).join(" · ") || "compte lié" : "lien présent, compte introuvable", etat: "ok" });
  }
  if (liens.fiche_hote_bsh) {
    const h = l.hote == null ? null : l.hote[0];
    roles.push(h === null ? { libelle: "Fiche hôte BSH", detail: "lecture impossible", etat: "indisponible" }
      : { libelle: "Fiche hôte BSH", detail: h ? `statut ${h.statut || "non renseigné"}${h.autorise_missions ? " · missions autorisées" : ""}` : "lien présent, fiche introuvable", etat: "ok" });
  }

  const tous = [...(docs || []), ...(cmd || []), ...(rdv || [])];
  return {
    documents: { etat: docs ? "ok" : "indisponible", liste: docs || [], prepares, emis, regle, resteARegler: r2(emis - regle), devisEnAttente, brouillons },
    commandes: { etat: cmd ? "ok" : "indisponible", liste: cmd || [], enCours: (cmd || []).filter(c => !FINI.test(String(c.ligne.statut || ""))).length, total: r2((cmd || []).reduce((s, c) => s + (Number(c.ligne.total) || 0), 0)) },
    rendezVous: { etat: rdv ? "ok" : "indisponible", liste: rdv || [], aVenir: (rdv || []).filter(r => Date.parse(r.ligne.date_rdv) >= t).length, passes: (rdv || []).filter(r => Date.parse(r.ligne.date_rdv) < t).length },
    roles,
    aVerifier: tous.filter(x => x.niveau === "nom").length,
  };
}

/** Exécute les lectures ; une lecture en échec devient `null` (jamais un tableau vide). */
export async function lire360(p: PersonneCRM, lire: (table: string, query: string) => Promise<any[]>): Promise<Lignes360> {
  const req = requetes360(p);
  const res = await Promise.all(req.map(r => lire(r.table, r.query).then(x => (Array.isArray(x) ? x : null)).catch(() => null)));
  const out: Lignes360 = {}; req.forEach((r, i) => { out[r.id] = res[i]; });
  for (const id of ["pieces", "commandes", "rendez_vous"] as const) if (!(id in out)) out[id] = [];
  return out;
}
