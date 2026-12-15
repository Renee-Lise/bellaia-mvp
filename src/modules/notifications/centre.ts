// ═══════════════════════════════════════════════════════════
// Centre universel des notifications (15/12/2026, priorité 1 de la fondatrice). Règles pures, sans migration.
// Une seule boîte pour tout ce qui demande l'attention : alertes reçues (bellaia_notifications), demandes de devis,
// candidatures (hôtes BSH, professionnelles), paiements en attente, nouveaux comptes à compléter.
// • priorité et pôle déduits par règles explicites (aucune IA) ;
// • une source illisible est signalée (« lecture impossible »), jamais comptée comme vide ;
// • seule une alerte peut être marquée « lue » ici ; le reste se traite dans son écran d'origine (rien n'est clôturé ici).
// Testé : tests/unit/t_centre_notifications.js
// ═══════════════════════════════════════════════════════════

export type Priorite = "urgente" | "importante" | "normale";
export const RANG: Record<Priorite, number> = { urgente: 0, importante: 1, normale: 2 };
export const LIBELLE_PRIORITE: Record<Priorite, string> = { urgente: "Urgent", importante: "Important", normale: "À voir" };
export type Source = "alerte" | "demande" | "candidature_hote" | "candidature_pro" | "paiement" | "compte";
export const LIBELLE_SOURCE: Record<Source, string> = { alerte: "Alerte", demande: "Demande de devis", candidature_hote: "Candidature hôte", candidature_pro: "Candidature", paiement: "Paiement en attente", compte: "Nouveau compte" };
export const POLES = ["FOOD", "VILDOR", "BSH", "EVENTS", "ODYSSEE", "EDITIONS", "GENERAL"] as const;
export type Pole = typeof POLES[number];
export const LIBELLE_POLE: Record<Pole, string> = { FOOD: "Bella'Food", VILDOR: "Vil'Dor", BSH: "BSH", EVENTS: "Événements", ODYSSEE: "Odyssée", EDITIONS: "Éditions", GENERAL: "Général" };

export type Item = {
  cle: string; source: Source; id: string; titre: string; detail: string; pole: Pole; priorite: Priorite; motif: string;
  date: string | null; page: string; lu?: boolean;
  /** Notifications V2 (0175) : état du cycle de vie, nature service/commerciale, rappel programmé. */
  etat?: string; nature?: "service" | "commerciale"; rappel?: string | null;
};

export type Requete = { id: Source; table: string; query: string };
export function requetesCentre(userId: string, maintenant: Date): Requete[] {
  const il7j = new Date(maintenant.getTime() - 7 * 864e5).toISOString();
  return [
    { id: "alerte", table: "bellaia_notifications", query: `select=id,type,titre,contenu,lien,lu,created_at,meta,etat,nature,priorite,pole,canal,rappel_le,lue_le,traitee_le&user_id=eq.${userId}&order=created_at.desc&limit=100` },
    { id: "demande", table: "events_demandes", query: `select=id,reference,type_evenement,pole,date_souhaitee,statut,created_at&statut=in.(nouvelle_demande,${encodeURIComponent('"À traiter"')})&order=created_at.desc&limit=50` },
    { id: "candidature_hote", table: "bsh_hotes_candidatures", query: `select=id,statut,created_at&statut=not.in.(accepte,acceptee,refuse,refusee,archive,archivee)&order=created_at.desc&limit=50` },
    { id: "candidature_pro", table: "bellaia_candidatures", query: `select=id,statut,type,created_at&statut=not.in.(accepte,refuse,archive)&order=created_at.desc&limit=50` },
    { id: "paiement", table: "bellaia_paiements_v2", query: `select=id,reference,motif,module,montant_total,montant_paye,date_echeance,statut&statut=not.in.(paye,${encodeURIComponent('"payé"')},annule,${encodeURIComponent('"annulé"')},rembourse)&order=date_echeance.asc.nullslast&limit=50` },
    { id: "compte", table: "profiles", query: `select=id,prenom,nom,role,created_at&created_at=gte.${il7j}&order=created_at.desc&limit=50` },
  ];
}

const sansAccent = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
/** Pôle déduit d'un libellé libre (pole, module, bu, univers, type…). */
export function poleDe(...valeurs: any[]): Pole {
  const s = sansAccent(valeurs.filter(Boolean).map(String).join(" ")).replace(/[_\-]+/g, " ");
  if (/\bbsh\b|secret ?home|hote|boudoir/.test(s)) return "BSH";
  if (/vil ?d ?or|patiss/.test(s)) return "VILDOR";
  if (/\bfood\b|traiteur|repas/.test(s)) return "FOOD";
  if (/event|evenement|mariage|anniversaire|bapteme/.test(s)) return "EVENTS";
  if (/odyssee/.test(s)) return "ODYSSEE";
  if (/edition|livre|ebook|manuscrit|motipy|ti ?colibri|p ?tit lion/.test(s)) return "EDITIONS";
  return "GENERAL";
}
const jours = (a: number, b: number) => (a - b) / 864e5;
const euros = (n: number) => n.toFixed(2).replace(".", ",") + " €";
const dateCourte = (v: string) => { const d = new Date(v); return isNaN(+d) ? v : d.toLocaleDateString("fr-FR", { timeZone: "America/Cayenne", day: "2-digit", month: "2-digit" }); };

export type Lignes = Partial<Record<Source, any[] | null>>;
export type Centre = { items: Item[]; illisibles: Source[]; compteur: number };

/** Transforme les lignes lues en éléments classés (urgent d'abord, puis le plus récent). */
export function construireCentre(l: Lignes, maintenant: Date): Centre {
  const t = maintenant.getTime(); const items: Item[] = []; const illisibles: Source[] = [];
  const src = (s: Source) => { const v = l[s]; if (v === null) illisibles.push(s); return v || []; };

  for (const n of src("alerte")) {
    const ty = sansAccent(String(n.type || ""));
    const etat: string = n.etat || (n.lu ? "lue" : "creee"); const lue = etat === "lue" || etat === "traitee" || !!n.lu;
    const rappelEchu = !lue && n.rappel_le && Date.parse(n.rappel_le) <= t;
    const calcule: Priorite = /paiement|echec|echoue|alerte|sanitaire|securite|erreur/.test(ty) ? "urgente" : /commande|demande|rendez|reservation|devis|contrat|candidature/.test(ty) ? "importante" : "normale";
    const stockee: Priorite | null = n.priorite && n.priorite !== "normale" && RANG[n.priorite as Priorite] !== undefined ? n.priorite : null;
    const prio: Priorite = lue ? "normale" : stockee || (rappelEchu && calcule === "normale" ? "importante" : calcule);
    const pole = POLES.includes(n.pole) ? n.pole as Pole : poleDe(n.meta?.pole, n.type, n.titre);
    items.push({ cle: `alerte:${n.id}`, source: "alerte", id: n.id, titre: n.titre || "Alerte", detail: String(n.contenu || "").slice(0, 240), pole, priorite: prio,
      motif: etat === "traitee" ? "traitée" : lue ? "déjà lue" : rappelEchu ? "rappel arrivé à échéance" : prio === "urgente" ? "alerte sensible non lue" : prio === "importante" ? "demande d'une cliente non lue" : "non lue",
      date: n.created_at || null, page: n.lien && /^[a-z_]+$/.test(n.lien) ? n.lien : "notifications", lu: lue, etat, nature: n.nature === "commerciale" ? "commerciale" : "service", rappel: n.rappel_le || null });
  }
  for (const d of src("demande")) {
    const age = d.created_at ? jours(t, Date.parse(d.created_at)) : 0;
    const proche = d.date_souhaitee ? jours(Date.parse(d.date_souhaitee), t) : Infinity;
    const prio: Priorite = proche <= 7 ? "urgente" : age >= 2 ? "importante" : "normale";
    items.push({ cle: `demande:${d.id || d.reference}`, source: "demande", id: d.id || d.reference, titre: `Demande de devis ${d.reference || ""}`.trim(), detail: [d.type_evenement, d.date_souhaitee && `souhaitée le ${dateCourte(d.date_souhaitee)}`].filter(Boolean).join(" · "),
      pole: poleDe(d.pole, d.type_evenement) === "GENERAL" ? "EVENTS" : poleDe(d.pole, d.type_evenement), priorite: prio, motif: prio === "urgente" ? "date souhaitée dans moins de 7 jours" : prio === "importante" ? "sans réponse depuis plus de 48 h" : "nouvelle", date: d.created_at || null, page: "events" });
  }
  for (const c of src("candidature_hote")) {
    const age = c.created_at ? jours(t, Date.parse(c.created_at)) : 0;
    items.push({ cle: `candidature_hote:${c.id}`, source: "candidature_hote", id: c.id, titre: "Candidature hôte BSH", detail: `statut : ${c.statut || "non renseigné"}`, pole: "BSH",
      priorite: age >= 7 ? "importante" : "normale", motif: age >= 7 ? "en attente depuis plus de 7 jours" : "nouvelle", date: c.created_at || null, page: "bsh" });
  }
  for (const c of src("candidature_pro")) {
    const age = c.created_at ? jours(t, Date.parse(c.created_at)) : 0;
    items.push({ cle: `candidature_pro:${c.id}`, source: "candidature_pro", id: c.id, titre: `Candidature${c.type ? ` (${c.type})` : ""}`, detail: `statut : ${c.statut || "non renseigné"}`, pole: poleDe(c.type),
      priorite: age >= 7 ? "importante" : "normale", motif: age >= 7 ? "en attente depuis plus de 7 jours" : "nouvelle", date: c.created_at || null, page: "candidatures" });
  }
  for (const p of src("paiement")) {
    const reste = Math.max(0, (Number(p.montant_total) || 0) - (Number(p.montant_paye) || 0));
    const ech = p.date_echeance ? jours(Date.parse(p.date_echeance), t) : Infinity;
    const prio: Priorite = ech < 0 ? "urgente" : ech <= 3 ? "importante" : "normale";
    items.push({ cle: `paiement:${p.id || p.reference}`, source: "paiement", id: p.id || p.reference, titre: `Paiement ${p.reference || ""}`.trim(), detail: [p.motif, `reste ${euros(reste)}`, p.date_echeance && `échéance ${dateCourte(p.date_echeance)}`].filter(Boolean).join(" · "),
      pole: poleDe(p.module, p.motif), priorite: prio, motif: prio === "urgente" ? "échéance dépassée" : prio === "importante" ? "échéance dans 3 jours ou moins" : "en attente (non encaissé)", date: p.date_echeance || null, page: "finances" });
  }
  for (const u of src("compte")) {
    const incomplet = !(String(u.prenom || "").trim() && String(u.nom || "").trim());
    items.push({ cle: `compte:${u.id}`, source: "compte", id: u.id, titre: incomplet ? "Nouveau compte : profil à compléter" : `Nouveau compte : ${u.prenom} ${u.nom}`, detail: `rôle : ${u.role || "non attribué"}`, pole: "GENERAL",
      priorite: incomplet ? "importante" : "normale", motif: incomplet ? "nom ou prénom manquant" : "créé cette semaine", date: u.created_at || null, page: "repertoire" });
  }
  items.sort((a, b) => RANG[a.priorite] - RANG[b.priorite] || (Date.parse(b.date || "") || 0) - (Date.parse(a.date || "") || 0));
  // À traiter : alertes non lues + autres éléments urgents ou importants
  const compteur = items.filter(i => (i.source === "alerte" ? !i.lu : i.priorite !== "normale")).length;
  return { items, illisibles, compteur };
}

export type Filtre = { pole?: Pole | "tous"; priorite?: Priorite | "toutes"; source?: Source | "toutes"; nonLues?: boolean; vue?: "non_lues" | "lues" | "traitees" | "toutes"; nature?: "service" | "commerciale" | "toutes" };
export function filtrer(items: Item[], f: Filtre): Item[] {
  return items.filter(i => (!f.pole || f.pole === "tous" || i.pole === f.pole) && (!f.priorite || f.priorite === "toutes" || i.priorite === f.priorite)
    && (!f.source || f.source === "toutes" || i.source === f.source) && (!f.nonLues || i.source !== "alerte" || !i.lu)
    && (!f.nature || f.nature === "toutes" || i.source !== "alerte" || (i.nature || "service") === f.nature)
    && (!f.vue || f.vue === "toutes" || (i.source === "alerte" ? (f.vue === "traitees" ? i.etat === "traitee" : f.vue === "lues" ? !!i.lu && i.etat !== "traitee" : !i.lu) : f.vue === "non_lues")));
}
/** Pôles présents (pour n'afficher que des filtres utiles), avec leur nombre d'éléments. */
export function polesPresents(items: Item[]): { pole: Pole; n: number }[] {
  return POLES.map(p => ({ pole: p, n: items.filter(i => i.pole === p).length })).filter(x => x.n > 0);
}

/** Exécute les lectures ; une lecture en échec devient `null`. */
export async function lireCentre(userId: string, lire: (table: string, query: string) => Promise<any[]>, maintenant: Date): Promise<Lignes> {
  const req = requetesCentre(userId, maintenant);
  const res = await Promise.all(req.map(r => lire(r.table, r.query).then(x => (Array.isArray(x) ? x : null)).catch(() => null)));
  const out: Lignes = {}; req.forEach((r, i) => { out[r.id] = res[i]; }); return out;
}
