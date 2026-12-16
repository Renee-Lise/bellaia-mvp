// ═══════════════════════════════════════════════════════════
// Bellaïa One — disponibilité et maintenance (règles pures, sans accès réseau). 15/12/2026.
// Tests : tests/unit/t_disponibilite_service.js
//
// - La maintenance ne modifie JAMAIS les rôles ni les permissions : elle filtre l'accès en amont.
// - La fondatrice garde l'accès ; les traitements essentiels (confirmations de paiement légitimes, sauvegardes,
//   tâches planifiées, santé) ne sont jamais coupés.
// - Une heure de réouverture n'est affichée que si elle est réellement définie.
// - Une erreur isolée ne ferme jamais l'application : Guardian PROPOSE, la fondatrice confirme.
// ═══════════════════════════════════════════════════════════

/** Profils réellement présents dans la base au 15/12/2026 (« ambassadeur » n'existe pas : non inventé). */
export const PROFILS = [
  { id: "visiteur", libelle: "Visiteurs (non connectés)" }, { id: "cliente", libelle: "Clientes et clients" },
  { id: "prestataire", libelle: "Prestataires" }, { id: "partenaire", libelle: "Partenaires" }, { id: "hote", libelle: "Hôtes" },
  { id: "assistante", libelle: "Assistantes" }, { id: "collaborateur", libelle: "Collaborateurs" }, { id: "fournisseur", libelle: "Fournisseurs" },
] as const;
export type Profil = typeof PROFILS[number]["id"] | "fondatrice";
export const POLES_DISPO = [
  { id: "BSH", libelle: "Bella'Secret Home" }, { id: "ODYSSEE", libelle: "Bella'Odyssée" }, { id: "FOOD", libelle: "Bella'Food" },
  { id: "EDITIONS", libelle: "Bella'Studio Éditions" }, { id: "EVENTS", libelle: "Bella'Even's" }, { id: "VILO", libelle: "Vilo'Assistance" },
  { id: "INVEST", libelle: "BellaInvest" }, { id: "STRUCTURE", libelle: "Bella'Structure" }, { id: "MTP", libelle: "Mo Ti-Péyi" }, { id: "VILDOR", libelle: "Vil'Dor Pâtisse (partenaire)" },
] as const;
export const FONCTIONS = [
  { id: "commandes", libelle: "Commandes" }, { id: "reservations", libelle: "Réservations" }, { id: "paiements", libelle: "Paiements" },
  { id: "communaute", libelle: "Espaces communautaires" }, { id: "jeux", libelle: "Jeux" }, { id: "livres", libelle: "Livres et ebooks" },
  { id: "publications", libelle: "Publications" }, { id: "partenaires", libelle: "Espaces partenaires" }, { id: "messagerie", libelle: "Messagerie" }, { id: "inscriptions", libelle: "Inscriptions" },
] as const;

export type Mode = "ferme" | "lecture_seule" | "preparation" | "incident";
export type Regle = { mode: Mode; message?: string; debut?: string | null; fin?: string | null };
export type Config = {
  version: number;
  general: (Regle & { reserve?: boolean }) | null;    // reserve = seuls les comptes listés dans `autorises` entrent
  autorises: string[];                                 // identifiants de comptes autorisés pendant un accès réservé
  profils: Partial<Record<string, Regle>>;
  poles: Partial<Record<string, Regle>>;
  fonctions: Partial<Record<string, Regle>>;
  signature: string;                                   // « Bella'Studio — L'excellence se construit. »
};
export const CONFIG_OUVERTE: Config = { version: 0, general: null, autorises: [], profils: {}, poles: {}, fonctions: {}, signature: "Bella'Studio — L'excellence se construit." };

export type Situation = "ouvert" | "maintenance_generale" | "maintenance_technique" | "pole_preparation" | "fonction_indisponible" | "incident" | "lecture_seule" | "acces_reserve";
export const MESSAGES: Record<Exclude<Situation, "ouvert">, { titre: string; texte: string }> = {
  maintenance_generale: { titre: "Nous préparons quelque chose de meilleur.", texte: "Bellaïa est temporairement en maintenance afin de vous offrir une expérience encore plus fluide, élégante et sécurisée.\n\nMerci pour votre patience et votre confiance." },   // texte validé le 16/12/2026
  maintenance_technique: { titre: "Espace temporairement indisponible", texte: "Notre espace est temporairement indisponible. Nous travaillons à son amélioration." },
  pole_preparation: { titre: "Une nouvelle expérience se prépare", texte: "Une nouvelle expérience se prépare. Cet univers sera prochainement disponible." },
  fonction_indisponible: { titre: "Fonctionnalité temporairement indisponible", texte: "Cette fonctionnalité est temporairement indisponible. Les autres services restent accessibles." },
  incident: { titre: "Difficulté technique", texte: "Nous rencontrons actuellement une difficulté technique. Merci de réessayer ultérieurement." },
  lecture_seule: { titre: "Consultation uniquement", texte: "Cet espace est momentanément en consultation seule. Vous pouvez consulter vos informations ; les modifications seront de nouveau possibles dès la fin des interventions." },
  acces_reserve: { titre: "Accès réservé", texte: "Cet espace est momentanément réservé aux personnes autorisées. Merci pour votre patience." },
};

export type Requete = { profil: Profil; compte?: string | null; pole?: string | null; fonction?: string | null; lecture: boolean; essentiel?: boolean; maintenant: Date };
export type Decision = { acces: "ok" | "lecture_seule" | "ferme"; http: 200 | 503; situation: Situation; titre: string; texte: string; reouverture: string | null; portee: string | null; signature: string };

/** Une règle est active entre son début (s'il existe) et sa fin (si elle existe). */
export function regleActive(r: Regle | null | undefined, maintenant: Date): boolean {
  if (!r) return false;
  const t = maintenant.getTime();
  if (r.debut && t < new Date(r.debut).getTime()) return false;
  if (r.fin && t >= new Date(r.fin).getTime()) return false;
  return true;
}
const situationDe = (r: Regle, portee: "general" | "profil" | "pole" | "fonction"): Situation =>
  r.mode === "incident" ? "incident" : r.mode === "lecture_seule" ? "lecture_seule" : r.mode === "preparation" ? "pole_preparation"
    : portee === "general" ? "maintenance_generale" : portee === "fonction" ? "fonction_indisponible" : "maintenance_technique";
const fmt = (iso: string) => new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "America/Cayenne" }).format(new Date(iso));

/** Décision d'accès pour une requête. Ordre : général, profil, pôle, fonction. */
export function decider(c: Config, q: Requete): Decision {
  const ok: Decision = { acces: "ok", http: 200, situation: "ouvert", titre: "", texte: "", reouverture: null, portee: null, signature: c.signature };
  if (q.profil === "fondatrice" || q.essentiel) return ok;
  const candidats: [Regle | null | undefined, "general" | "profil" | "pole" | "fonction", string][] = [
    [c.general, "general", "général"], [c.profils[q.profil], "profil", q.profil],
    [q.pole ? c.poles[q.pole] : null, "pole", q.pole || ""], [q.fonction ? c.fonctions[q.fonction] : null, "fonction", q.fonction || ""]];
  for (const [r, portee, nom] of candidats) {
    if (!r || !regleActive(r, q.maintenant)) continue;
    if (portee === "general" && c.general?.reserve) {
      if (q.compte && c.autorises.includes(q.compte)) continue;
      return { ...ok, acces: "ferme", http: 503, situation: "acces_reserve", ...MESSAGES.acces_reserve, ...(r.message ? { texte: r.message } : {}), reouverture: r.fin ? fmt(r.fin) : null, portee: nom };
    }
    const s = situationDe(r, portee);
    const m = MESSAGES[s as Exclude<Situation, "ouvert">];
    if (r.mode === "lecture_seule" && q.lecture) return { ...ok, acces: "lecture_seule", situation: "lecture_seule", ...m, ...(r.message ? { texte: r.message } : {}), reouverture: r.fin ? fmt(r.fin) : null, portee: nom };
    return { ...ok, acces: "ferme", http: 503, situation: s, titre: m.titre, texte: r.message || m.texte, reouverture: r.fin ? fmt(r.fin) : null, portee: nom };
  }
  return ok;
}

const RANG = { ok: 0, lecture_seule: 1, ferme: 2 } as const;
/** Compte à plusieurs profils (ex. cliente ET prestataire) : la décision la plus ouverte l'emporte, car fermer un
 *  profil ne doit pas couper l'accès qu'un autre de ses rôles lui donne. Une fermeture générale s'applique à tous. */
export function deciderProfils(c: Config, profils: Profil[], q: Omit<Requete, "profil">): Decision {
  const liste: Profil[] = profils.length ? profils : ["visiteur"];
  if (liste.includes("fondatrice")) return decider(c, { ...q, profil: "fondatrice" });
  return liste.map(p => decider(c, { ...q, profil: p })).sort((a, b) => RANG[a.acces] - RANG[b.acces])[0];
}

/** Boutons rapides du panneau ; chacun produit des changements à CONFIRMER, jamais appliqués directement. */
export const ACTIONS_RAPIDES = [
  { id: "fermer_public", libelle: "Fermer temporairement les accès publics", detail: "Visiteurs et clientes ; le personnel, les partenaires et les prestataires gardent l'accès." },
  { id: "reserver_fondatrice", libelle: "Réserver Bellaïa à la fondatrice", detail: "Maintenance générale : seuls la fondatrice et les processus essentiels passent." },
  { id: "rouvrir", libelle: "Rouvrir les accès autorisés", detail: "Supprime toutes les fermetures ; rôles et permissions inchangés." },
] as const;
export function changementsRapides(id: (typeof ACTIONS_RAPIDES)[number]["id"]): Changement[] {
  if (id === "fermer_public") return [{ portee: "profil", cible: "visiteur", regle: { mode: "ferme" } }, { portee: "profil", cible: "cliente", regle: { mode: "ferme" } }];
  if (id === "reserver_fondatrice") return [{ portee: "general", cible: null, regle: { mode: "ferme" } }];
  return [{ portee: "tout", cible: null, regle: null }];
}
/** Programmer une maintenance générale : début obligatoire et futur ; fin facultative (jamais inventée). */
export function programmer(debut: string, fin: string | null, maintenant: Date, message?: string): Changement | string {
  const d = new Date(debut); if (isNaN(+d)) return "date de début invalide";
  if (+d <= +maintenant) return "le début doit être dans le futur";
  if (fin) { const f = new Date(fin); if (isNaN(+f) || +f <= +d) return "la réouverture doit suivre le début"; }
  return { portee: "general", cible: null, regle: { mode: "ferme", debut: d.toISOString(), fin: fin ? new Date(fin).toISOString() : null, ...(message ? { message } : {}) } };
}

/** Aperçu par profil (page d'accueil, consultation) — pour le panneau de la fondatrice. */
export function apercuParProfil(c: Config, maintenant: Date, pole?: string | null): Record<string, Decision> {
  return Object.fromEntries(PROFILS.map(p => [p.id, decider(c, { profil: p.id, pole: pole || null, lecture: true, maintenant })]));
}

/** Contrôles avant enregistrement. */
export function verifierConfig(c: Config): string[] {
  const e: string[] = [];
  const toutes: [string, Regle | null | undefined][] = [["général", c.general], ...Object.entries(c.profils).map(([k, r]) => [`profil ${k}`, r] as [string, Regle | undefined]), ...Object.entries(c.poles).map(([k, r]) => [`pôle ${k}`, r] as [string, Regle | undefined]), ...Object.entries(c.fonctions).map(([k, r]) => [`fonction ${k}`, r] as [string, Regle | undefined])];
  for (const [n, r] of toutes) {
    if (!r) continue;
    if (r.debut && isNaN(Date.parse(r.debut))) e.push(`${n} : date de début invalide`);
    if (r.fin && isNaN(Date.parse(r.fin))) e.push(`${n} : date de fin invalide`);
    if (r.debut && r.fin && Date.parse(r.fin) <= Date.parse(r.debut)) e.push(`${n} : la réouverture doit suivre la fermeture`);
    if (r.message && r.message.length > 600) e.push(`${n} : message trop long (600 caractères au plus)`);
  }
  if ("fondatrice" in c.profils) e.push("le profil fondatrice ne peut pas être fermé");
  for (const k of Object.keys(c.profils)) if (k !== "fondatrice" && !PROFILS.some(p => p.id === k)) e.push(`profil inconnu : ${k}`);
  for (const k of Object.keys(c.poles)) if (!POLES_DISPO.some(p => p.id === k)) e.push(`pôle inconnu : ${k}`);
  for (const k of Object.keys(c.fonctions)) if (!FONCTIONS.some(f => f.id === k)) e.push(`fonction inconnue : ${k}`);
  if (c.general?.reserve && !c.autorises.length) e.push("accès réservé sans aucun compte autorisé (la fondatrice garde toujours l'accès)");
  return e;
}

/** Résumé lisible de la configuration (panneau, voix, journal). */
export function resume(c: Config, maintenant: Date): string {
  const parts: string[] = [];
  if (c.general && regleActive(c.general, maintenant)) parts.push(c.general.reserve ? "accès réservé" : c.general.mode === "lecture_seule" ? "lecture seule générale" : "maintenance générale");
  else if (c.general) parts.push("maintenance générale programmée");
  const n = (o: Partial<Record<string, Regle>>) => Object.entries(o).filter(([, r]) => r).map(([k]) => k);
  if (n(c.profils).length) parts.push(`profils : ${n(c.profils).join(", ")}`);
  if (n(c.poles).length) parts.push(`pôles : ${n(c.poles).join(", ")}`);
  if (n(c.fonctions).length) parts.push(`fonctions : ${n(c.fonctions).join(", ")}`);
  return parts.length ? parts.join(" · ") : "Application ouverte";
}

// ── Préparation par la voix (toujours suivie d'une confirmation) ───────────────
export type Changement = { portee: "general" | "profil" | "pole" | "fonction" | "tout"; cible: string | null; regle: Regle | null };
const sans = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/['’]/g, " ");
const ALIAS_POLE: [RegExp, string][] = [[/secret home|\bbsh\b/, "BSH"], [/odyssee/, "ODYSSEE"], [/\bfood\b/, "FOOD"], [/editions?/, "EDITIONS"], [/even s|events?/, "EVENTS"], [/vilo/, "VILO"], [/invest/, "INVEST"], [/structure/, "STRUCTURE"], [/mo ti peyi|motipy/, "MTP"], [/vil dor|vildor/, "VILDOR"]];
const ALIAS_FONCTION: [RegExp, string][] = [[/commandes?/, "commandes"], [/reservations?/, "reservations"], [/paiements?/, "paiements"], [/communaut/, "communaute"], [/\bjeux?\b/, "jeux"], [/livres?|ebooks?/, "livres"], [/publications?/, "publications"], [/messagerie|messages/, "messagerie"], [/inscriptions?/, "inscriptions"]];
/** Prépare un changement à partir d'une phrase ; ne l'applique jamais. null si la phrase n'est pas comprise. */
export function preparerDepuisPhrase(phrase: string): Changement | null {
  const s = sans(phrase);
  if (/\b(rouvre|reouvre|reouvrir|rouvrir|ouvre)\b.*\b(tout|toute l application|bellaia)\b/.test(s)) return { portee: "tout", cible: null, regle: null };
  const fermer = /(maintenance|ferme|fermer|desactive|suspend|coupe)/.test(s); const rouvrir = /\b(rouvre|reouvre|rouvrir|reouvrir|reactive|retablis)\b/.test(s);
  if (!fermer && !rouvrir) return null;
  const regle: Regle | null = rouvrir ? null : { mode: /lecture seule/.test(s) ? "lecture_seule" : /prepar/.test(s) ? "preparation" : "ferme" };
  for (const [re, f] of ALIAS_FONCTION) if (re.test(s)) return { portee: "fonction", cible: f, regle };
  for (const [re, p] of ALIAS_POLE) if (re.test(s)) return { portee: "pole", cible: p, regle };
  const profil = PROFILS.find(p => new RegExp(`\\b${p.id}s?\\b`).test(s) || (p.id === "cliente" && /\bclients?\b/.test(s)));
  if (profil) return { portee: "profil", cible: profil.id, regle };
  if (/(generale|toute l application|bellaia|tout)/.test(s)) return { portee: "general", cible: null, regle };
  return null;
}
/** Applique un changement CONFIRMÉ ; renvoie la nouvelle configuration et l'entrée de journal. */
export function appliquer(c: Config, ch: Changement, par: string, le: string): { config: Config; journal: { le: string; par: string; action: string } } {
  let n: Config = { ...c, profils: { ...c.profils }, poles: { ...c.poles }, fonctions: { ...c.fonctions }, version: c.version + 1 };
  if (ch.portee === "tout") n = { ...CONFIG_OUVERTE, signature: c.signature, autorises: c.autorises, version: c.version + 1 };
  else if (ch.portee === "general") n.general = ch.regle;
  else { const t = ch.portee === "profil" ? n.profils : ch.portee === "pole" ? n.poles : n.fonctions; if (ch.regle) t[ch.cible!] = ch.regle; else delete t[ch.cible!]; }
  const action = ch.portee === "tout" ? "réouverture complète" : `${ch.regle ? (ch.regle.mode === "lecture_seule" ? "lecture seule" : ch.regle.mode === "preparation" ? "en préparation" : "fermeture") : "réouverture"} ${ch.portee}${ch.cible ? " " + ch.cible : ""}`;
  return { config: n, journal: { le, par, action } };
}

// ── Guardian : propositions, jamais d'application automatique ────────────────────
export type Signal = { type: "panne_serveur" | "base_indisponible" | "erreur_critique" | "deploiement" | "fonction_defaillante" | "interruption"; module?: string; pole?: string; le: string };
export type Proposition = { changement: Changement; motif: string; confirmation_requise: true } | null;
export function propositionGuardian(signaux: Signal[], maintenant: Date): Proposition {
  const recents = (min: number) => signaux.filter(s => maintenant.getTime() - Date.parse(s.le) <= min * 60e3);
  const r15 = recents(15);
  const base = r15.filter(s => s.type === "base_indisponible" || s.type === "panne_serveur" || s.type === "interruption");
  if (base.length >= 3) return { changement: { portee: "general", cible: null, regle: { mode: "incident" } }, motif: `${base.length} signaux de panne ou d'indisponibilité en 15 minutes`, confirmation_requise: true };
  const parModule = new Map<string, number>();
  r15.filter(s => (s.type === "fonction_defaillante" || s.type === "erreur_critique") && s.module).forEach(s => parModule.set(s.module!, (parModule.get(s.module!) || 0) + 1));
  for (const [m, n] of parModule) if (n >= 3 && FONCTIONS.some(f => f.id === m)) return { changement: { portee: "fonction", cible: m, regle: { mode: "ferme" } }, motif: `${n} défaillances de « ${m} » en 15 minutes`, confirmation_requise: true };
  return null; // erreur isolée : aucune fermeture
}
