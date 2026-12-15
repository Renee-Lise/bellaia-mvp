// ═══════════════════════════════════════════════════════════
// Bellaïa Identity — règles pures (testées : tests/unit/t_identite.js).
// • Jamais d'identité inventée : un profil sans nom s'affiche « Profil à compléter · #identifiant ».
// • Les informations exigées dépendent du service demandé (commande, rendez-vous, relation professionnelle…).
// • Une date de naissance DÉCLARÉE n'est jamais une preuve de majorité vérifiée.
// • Aucun genre déduit d'un prénom ; aucune fusion automatique de comptes sur un nom similaire.
// ═══════════════════════════════════════════════════════════

export type ProfilIdentite = {
  id: string; prenom?: string | null; nom?: string | null; telephone?: string | null; email?: string | null;
  date_naissance?: string | null; age_verifi?: boolean | null; email_confirme?: boolean | null; role?: string | null; created_at?: string | null;
};

/** Contextes de service : chacun exige seulement ce qui lui est nécessaire. */
export type Contexte = "compte" | "commande" | "rendez_vous" | "professionnel" | "espace_adulte" | "anniversaire";

const vide = (v: unknown) => !(typeof v === "string" ? v.trim() : v);
export const idCourt = (id: string) => "#" + String(id || "").replace(/-/g, "").slice(0, 8);

/** Nom à afficher partout (listes, CRM, répertoire). */
export function nomAffiche(p: Pick<ProfilIdentite, "id" | "prenom" | "nom">): string {
  const n = [p.prenom, p.nom].map(x => (x || "").trim()).filter(Boolean).join(" ");
  return n || `Profil à compléter · ${idCourt(p.id)}`;
}

/** Informations nécessaires selon le service (les autres restent facultatives). */
export const EXIGENCES: Record<Contexte, (keyof ProfilIdentite)[]> = {
  compte: ["prenom", "nom"],
  commande: ["prenom", "nom", "telephone"],
  rendez_vous: ["prenom", "nom", "telephone"],
  professionnel: ["prenom", "nom", "telephone", "email"],
  espace_adulte: ["prenom", "nom", "date_naissance"],
  anniversaire: ["date_naissance"],
};
export const LIBELLES_CHAMPS: Partial<Record<keyof ProfilIdentite, string>> = {
  prenom: "Prénom", nom: "Nom", telephone: "Téléphone", email: "Adresse e-mail", date_naissance: "Date de naissance",
};

export function champsManquants(p: ProfilIdentite, contexte: Contexte = "compte"): (keyof ProfilIdentite)[] {
  return EXIGENCES[contexte].filter(k => vide(p[k]));
}

/** Préfixes des départements et régions d'outre-mer (numéros nationaux à 10 chiffres). */
const OUTRE_MER: [RegExp, string][] = [
  [/^0(594|694)/, "+594"], [/^0(590|690|691)/, "+590"], [/^0(596|696|697)/, "+596"], [/^0(262|692|693|263|639)/, "+262"],
];

/**
 * Numéro au format international (E.164 lisible). Accepte « +XX… », « 00XX… » ou un numéro national français
 * à 10 chiffres (outre-mer reconnu). Renvoie null si le numéro est invalide : rien n'est deviné au-delà.
 */
export function normaliserTelephone(brut: string | null | undefined): string | null {
  if (!brut) return null;
  let t = String(brut).replace(/[\s.\-()/]/g, "");
  if (t.startsWith("00")) t = "+" + t.slice(2);
  if (/^\+\d{8,15}$/.test(t)) {
    // +33 0… (zéro national conservé par erreur)
    return t.replace(/^\+(33|594|590|596|262)0(\d{9})$/, "+$1$2");
  }
  if (/^0\d{9}$/.test(t)) {
    const om = OUTRE_MER.find(([re]) => re.test(t));
    if (om) return om[1] + t.slice(1); // ex. 0694 12 34 56 → +594 694 12 34 56
    return "+33" + t.slice(1);
  }
  return null;
}

/** Âge DÉCLARÉ (jamais une vérification). */
export function ageDeclare(dateNaissance: string | null | undefined, maintenant = new Date()): number | null {
  if (!dateNaissance) return null;
  const n = new Date(dateNaissance + (dateNaissance.length === 10 ? "T12:00:00" : ""));
  if (isNaN(n.getTime())) return null;
  let a = maintenant.getFullYear() - n.getFullYear();
  const m = maintenant.getMonth() - n.getMonth();
  if (m < 0 || (m === 0 && maintenant.getDate() < n.getDate())) a--;
  return a >= 0 && a <= 120 ? a : null;
}

/** Accès à un espace adulte : majorité VÉRIFIÉE exigée ; la date déclarée ne suffit jamais. */
export function accesAdulte(p: ProfilIdentite): { ok: boolean; motif: string } {
  if (p.age_verifi) return { ok: true, motif: "Majorité vérifiée." };
  const a = ageDeclare(p.date_naissance);
  if (a !== null && a < 18) return { ok: false, motif: "Compte déclaré mineur : espace réservé aux adultes." };
  return { ok: false, motif: a === null ? "Âge inconnu : vérification de la majorité nécessaire." : "Âge déclaré, non vérifié : vérification de la majorité nécessaire." };
}

/** Validation d'un formulaire de complétion (aucune valeur inventée, longueurs raisonnables). */
export function validerCompletion(v: { prenom?: string; nom?: string; telephone?: string; date_naissance?: string }, contexte: Contexte = "compte"): { ok: boolean; erreurs: string[]; valeurs: Partial<ProfilIdentite> } {
  const erreurs: string[] = []; const valeurs: Partial<ProfilIdentite> = {};
  const txt = (k: "prenom" | "nom", lib: string) => {
    const x = (v[k] || "").trim().replace(/\s+/g, " ");
    if (!x) { if (EXIGENCES[contexte].includes(k)) erreurs.push(`${lib} requis.`); return; }
    if (x.length > 60) erreurs.push(`${lib} trop long (60 caractères au plus).`);
    else if (!/^[\p{L}][\p{L}' .\-]*$/u.test(x)) erreurs.push(`${lib} : lettres, espaces, apostrophes et tirets uniquement.`);
    else valeurs[k] = x;
  };
  txt("prenom", "Prénom"); txt("nom", "Nom");
  if ((v.telephone || "").trim()) {
    const t = normaliserTelephone(v.telephone); if (!t) erreurs.push("Téléphone invalide (format international, ex. +594 694 00 00 00)."); else valeurs.telephone = t;
  } else if (EXIGENCES[contexte].includes("telephone")) erreurs.push("Téléphone requis pour ce service.");
  if ((v.date_naissance || "").trim()) {
    if (ageDeclare(v.date_naissance) === null) erreurs.push("Date de naissance invalide."); else valeurs.date_naissance = v.date_naissance!.trim();
  } else if (EXIGENCES[contexte].includes("date_naissance")) erreurs.push("Date de naissance requise pour ce service.");
  return { ok: erreurs.length === 0, erreurs, valeurs };
}

export type AuditComptes = {
  total: number; complets: number; incomplets: number; sansPrenom: number; sansNom: number; sansTelephone: number;
  emailNonConfirme: number; ageInconnu: number; ageNonVerifie: number; doublonsPotentiels: { ids: string[]; motif: string }[]; parRole: Record<string, number>;
};

/** Audit des comptes (agrégats ; les doublons sont SIGNALÉS, jamais fusionnés). */
export function auditerComptes(ps: ProfilIdentite[]): AuditComptes {
  const n = (f: (p: ProfilIdentite) => boolean) => ps.filter(f).length;
  const groupes = new Map<string, string[]>();
  const cle = (p: ProfilIdentite) => [p.prenom, p.nom].map(x => (x || "").trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")).join("|");
  for (const p of ps) { const k = cle(p); if (k === "|" || k.startsWith("|") || k.endsWith("|")) continue; groupes.set(k, [...(groupes.get(k) || []), p.id]); }
  const tel = new Map<string, string[]>();
  for (const p of ps) { const t = normaliserTelephone(p.telephone); if (t) tel.set(t, [...(tel.get(t) || []), p.id]); }
  const doublonsPotentiels = [
    ...[...groupes.values()].filter(x => x.length > 1).map(ids => ({ ids, motif: "Même prénom et même nom (à vérifier : homonymes possibles)." })),
    ...[...tel.values()].filter(x => x.length > 1).map(ids => ({ ids, motif: "Même numéro de téléphone." })),
  ];
  const parRole: Record<string, number> = {};
  for (const p of ps) parRole[p.role || "inconnu"] = (parRole[p.role || "inconnu"] || 0) + 1;
  const complets = n(p => champsManquants(p, "commande").length === 0);
  return {
    total: ps.length, complets, incomplets: ps.length - complets, sansPrenom: n(p => vide(p.prenom)), sansNom: n(p => vide(p.nom)), sansTelephone: n(p => vide(p.telephone)),
    emailNonConfirme: n(p => p.email_confirme === false), ageInconnu: n(p => vide(p.date_naissance)), ageNonVerifie: n(p => !p.age_verifi), doublonsPotentiels, parRole,
  };
}

/**
 * Statuts de profil DISTINCTS (L5, 14/12/2026) : calculés à partir des données existantes, sans migration.
 * Un statut n'est jamais déduit d'un autre (ex. « âge déclaré » n'implique pas « majorité vérifiée ») ;
 * « téléphone renseigné » n'est pas « téléphone vérifié » (aucune vérification par SMS n'existe : elle serait payante).
 */
export type StatutProfil = "incomplet" | "complet" | "email_verifie" | "telephone_renseigne" | "age_declare" | "majorite_verifiee" | "pro_en_attente" | "pro_valide" | "suspendu";
export const LIBELLES_STATUT_PROFIL: Record<StatutProfil, string> = {
  incomplet: "Profil à compléter", complet: "Profil complet", email_verifie: "E-mail vérifié", telephone_renseigne: "Téléphone renseigné (non vérifié)",
  age_declare: "Âge déclaré (non vérifié)", majorite_verifiee: "Majorité vérifiée", pro_en_attente: "Professionnel en attente", pro_valide: "Professionnel validé", suspendu: "Compte suspendu",
};
const ROLES_PRO = ["partenaire", "assistante", "hote", "prestataire", "pro"];
export function statutsProfil(p: ProfilIdentite & { statut?: string | null; candidature_pro?: "en_attente" | "acceptee" | "refusee" | null }, contexte: Contexte = "compte"): StatutProfil[] {
  const s: StatutProfil[] = [];
  if (p.statut === "suspendu") s.push("suspendu");
  s.push(champsManquants(p, contexte).length ? "incomplet" : "complet");
  if (p.email_confirme) s.push("email_verifie");
  if (!vide(p.telephone)) s.push("telephone_renseigne");
  if (p.age_verifi) s.push("majorite_verifiee"); else if (ageDeclare(p.date_naissance) !== null) s.push("age_declare");
  if (ROLES_PRO.includes(String(p.role || ""))) s.push("pro_valide"); else if (p.candidature_pro === "en_attente") s.push("pro_en_attente");
  return s;
}
