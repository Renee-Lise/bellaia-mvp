// Bellaïa Guardian : évaluation pure (sans réseau) de l'état des sauvegardes, des services et des interventions.
// Règles : aucune donnée inventée ; une mesure absente = « Non vérifié » ; un accès refusé = « Contrôle impossible »,
// jamais « 0 sauvegarde » ; un secret n'est jamais lu ni affiché (seuls des liens de preuve).

export type Statut = "conforme" | "anomalie" | "echec" | "controle_impossible" | "non_verifie" | "intervention_requise";
export const LIBELLE_STATUT: Record<Statut, string> = {
  conforme: "Conforme", anomalie: "Anomalie", echec: "Échec", controle_impossible: "Contrôle impossible",
  non_verifie: "Non vérifié", intervention_requise: "Intervention requise",
};
/** Gravité croissante : le statut global est le plus grave. */
const GRAVITE: Statut[] = ["conforme", "non_verifie", "anomalie", "controle_impossible", "echec", "intervention_requise"];

/** Contenu de etat/guardian.json (dépôt privé), écrit par le workflow de sauvegarde. Aucun secret, aucune donnée personnelle. */
export type EtatSauvegarde = {
  version?: number; date: string; declenchement?: "automatique" | "manuel"; mode?: string | null; archive?: string | null;
  sauvegarde?: string; verification?: string; verdict?: string | null; reussite?: boolean; acces?: string | null;
  tables?: string | null; auth?: string | null; erreurs_attendues?: number | null; erreurs_inattendues?: number | null; ecarts?: number | null;
  execution?: string; derniere_reussite?: { date: string; archive?: string | null; execution?: string } | null;
  derniere_complete?: { date: string; archive?: string | null; execution?: string } | null;
  /** Publiés par le workflow lui-même (droit de lecture de Guardian réduit au seul contenu du dépôt). */
  executions?: Execution[]; alertes_ouvertes?: number | null;
};
export type Execution = { evenement: string; date: string; conclusion: string | null; url?: string };
export type Mesures = {
  maintenant: string;
  github: { etat: "ok" | "jeton_absent" | "refuse" | "erreur"; code?: number; guardian?: EtatSauvegarde | null; executions?: Execution[]; alertesOuvertes?: number | null; depot?: string; jetonExpire?: string | null };
  supabase: { etat: "ok" | "erreur" | "non_configure"; code?: number; latenceMs?: number };
  version: { version?: string | null; date?: string | null; commit?: string | null; environnement?: string | null };
  vercel: { etat: "ok" | "non_configure" | "erreur"; deploiements?: { date: string; etat: string; commit?: string | null; url?: string }[] };
};
export type Indicateur = { cle: string; libelle: string; statut: Statut; valeur: string; date?: string | null; preuve?: string; detail?: string };
export type Rapport = { date: string; statut: Statut; indicateurs: Indicateur[]; interventions: Indicateur[]; resume: string };

const H = 3600_000;
export const SEUILS = { quotidienneH: 26, quotidienneEchecH: 50, completeJours: 8 };
const DEPOT_DEFAUT = "https://github.com/Renee-Lise/bellaia-sauvegardes";

export function plusGrave(a: Statut, b: Statut): Statut { return GRAVITE.indexOf(a) >= GRAVITE.indexOf(b) ? a : b; }

/** « 10/12/2026 à 18 h 02 » (heure de Paris). */
export function dateFr(iso?: string | null): string {
  if (!iso) return "date inconnue";
  const d = new Date(iso); if (isNaN(+d)) return "date inconnue";
  const f = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }).formatToParts(d);
  const g = (t: string) => f.find(p => p.type === t)?.value || "";
  return `${g("day")}/${g("month")}/${g("year")} à ${g("hour")} h ${g("minute")}`;
}
export function ageH(iso: string | null | undefined, maintenant: string): number | null {
  if (!iso) return null; const a = (+new Date(maintenant) - +new Date(iso)) / H; return isNaN(a) ? null : a;
}
export function ageTexte(h: number | null): string {
  if (h == null) return "âge inconnu";
  if (h < 1) return "moins d'une heure";
  if (h < 48) return `${Math.floor(h)} heure${Math.floor(h) > 1 ? "s" : ""}`;
  return `${Math.floor(h / 24)} jours`;
}
const fraction = (s?: string | null) => { const m = (s || "").match(/^(\d+) sur (\d+)$/); return m ? { a: +m[1], b: +m[2] } : null; };

export function evaluer(m: Mesures): Rapport {
  const I: Indicateur[] = [];
  const g0 = m.github, e = g0.guardian || null;
  const g = { ...g0, executions: g0.executions?.length ? g0.executions : e?.executions || [], alertesOuvertes: g0.alertesOuvertes ?? e?.alertes_ouvertes ?? null };
  const depot = g.depot || DEPOT_DEFAUT;
  // Accès au dépôt privé : sans lui, aucun indicateur de sauvegarde ne peut être affirmé.
  const accesKo: Statut | null = g.etat === "ok" ? null : g.etat === "jeton_absent" ? "intervention_requise" : "controle_impossible";
  const motifAcces = g.etat === "jeton_absent" ? "jeton de lecture non configuré" : g.etat === "refuse" ? `accès refusé (${g.code || "403"})` : `erreur de lecture${g.code ? ` (${g.code})` : ""}`;
  const sansAcces = (cle: string, libelle: string): Indicateur => ({ cle, libelle, statut: "controle_impossible", valeur: `Contrôle impossible : ${motifAcces}` });
  const sansEtat = (cle: string, libelle: string): Indicateur => ({ cle, libelle, statut: "non_verifie", valeur: "Aucun état de sauvegarde publié pour l'instant", preuve: `${depot}/actions` });

  // 1–2. Dernière sauvegarde validée et son âge
  if (accesKo) I.push(sansAcces("derniere_sauvegarde", "Dernière sauvegarde validée"));
  else if (!e) I.push(sansEtat("derniere_sauvegarde", "Dernière sauvegarde validée"));
  else {
    const r = e.derniere_reussite; const a = ageH(r?.date, m.maintenant);
    const st: Statut = !r ? "echec" : a! <= SEUILS.quotidienneH ? "conforme" : a! <= SEUILS.quotidienneEchecH ? "anomalie" : "echec";
    I.push({ cle: "derniere_sauvegarde", libelle: "Dernière sauvegarde validée", statut: st, date: r?.date || null, preuve: r?.execution,
      valeur: r ? `${dateFr(r.date)} (il y a ${ageTexte(a)})${r.archive ? ` — ${r.archive}` : ""}` : "Aucune sauvegarde validée (verdict COMPLET) enregistrée",
      detail: `Seuil : ${SEUILS.quotidienneH} h (anomalie), ${SEUILS.quotidienneEchecH} h (échec).` });
  }
  // 3. Dernière sauvegarde complète (fichiers + code), hebdomadaire
  if (accesKo) I.push(sansAcces("derniere_complete", "Dernière sauvegarde complète"));
  else if (!e) I.push(sansEtat("derniere_complete", "Dernière sauvegarde complète"));
  else {
    const c = e.derniere_complete; const a = ageH(c?.date, m.maintenant);
    I.push({ cle: "derniere_complete", libelle: "Dernière sauvegarde complète", statut: !c ? "anomalie" : a! <= SEUILS.completeJours * 24 ? "conforme" : "anomalie",
      date: c?.date || null, preuve: c?.execution, valeur: c ? `${dateFr(c.date)} (il y a ${ageTexte(a)})` : "Aucune sauvegarde complète validée enregistrée",
      detail: "Complète = base + fichiers du stockage + code ; prévue chaque dimanche." });
  }
  // 4. Dernier contrôle de restauration (le plus récent, réussi ou non)
  if (accesKo) I.push(sansAcces("restauration", "Dernière restauration vérifiée"));
  else if (!e) I.push(sansEtat("restauration", "Dernière restauration vérifiée"));
  else {
    const ok = !!e.reussite && (e.verdict || "").startsWith("COMPLET");
    const st: Statut = ok ? "conforme" : e.verification === "success" || e.verification === "failure" ? "echec" : e.sauvegarde !== "success" ? "echec" : "non_verifie";
    I.push({ cle: "restauration", libelle: "Dernière restauration vérifiée", statut: st, date: e.date, preuve: e.execution,
      valeur: `${dateFr(e.date)} — ${e.verdict || (e.sauvegarde !== "success" ? `sauvegarde non aboutie (${e.acces || e.sauvegarde || "?"})` : "verdict absent")}` });
  }
  // 5. Tables vérifiées
  if (accesKo) I.push(sansAcces("tables", "Tables vérifiées"));
  else if (!e) I.push(sansEtat("tables", "Tables vérifiées"));
  else {
    const t = fraction(e.tables), u = fraction(e.auth);
    const st: Statut = !t ? "non_verifie" : t.a === t.b && (!u || u.a === u.b) ? "conforme" : "echec";
    I.push({ cle: "tables", libelle: "Tables vérifiées", statut: st, date: e.date, preuve: e.execution,
      valeur: t ? `${t.a}/${t.b} tables métier${u ? `, ${u.a}/${u.b} tables d'authentification` : ""} identiques (production = export = restauré)` : "Non mesuré lors du dernier contrôle" });
  }
  // 6. Intégrité (empreintes) et erreurs techniques de restauration
  if (accesKo) { I.push(sansAcces("integrite", "Intégrité des fichiers")); I.push(sansAcces("erreurs", "Erreurs techniques de restauration")); }
  else if (!e) { I.push(sansEtat("integrite", "Intégrité des fichiers")); I.push(sansEtat("erreurs", "Erreurs techniques de restauration")); }
  else {
    const verifiee = e.verification === "success" || e.verification === "failure";
    I.push({ cle: "integrite", libelle: "Intégrité des fichiers", statut: !verifiee ? "non_verifie" : e.reussite ? "conforme" : (e.ecarts ?? 0) > 0 ? "echec" : "anomalie", date: e.date, preuve: e.execution,
      valeur: !verifiee ? "Contrôle non exécuté" : e.reussite ? `Empreintes conformes, archive déchiffrée et restaurée${e.mode === "complete" ? " (fichiers du stockage inclus)" : " (base seule)"}` : `${e.ecarts ?? "?"} écart(s) relevé(s) : voir le journal` });
    const n = e.erreurs_inattendues;
    I.push({ cle: "erreurs", libelle: "Erreurs techniques de restauration", statut: n == null ? "non_verifie" : n === 0 ? "conforme" : "echec", date: e.date, preuve: e.execution,
      valeur: n == null ? "Non mesuré" : n === 0 ? `Aucune erreur inattendue (${e.erreurs_attendues ?? 0} attendue(s), justifiées par l'environnement jetable)` : `${n} erreur(s) inattendue(s) : sauvegarde non validée`,
      detail: "Erreurs attendues : composants gérés par Supabase absents de PostgreSQL standard (extension vault vide, tables internes de stockage vides…), chacune vérifiée." });
  }
  // 7. Automatisations : calendrier réellement déclenché ? échecs récents ?
  if (accesKo) I.push(sansAcces("automatisations", "Automatisations"));
  else {
    const x = g.executions || [];
    if (!x.length) I.push({ cle: "automatisations", libelle: "Automatisations", statut: "non_verifie", valeur: "Aucune exécution lue", preuve: `${depot}/actions` });
    else {
      const auto = x.find(r => r.evenement === "schedule");
      const aAuto = ageH(auto?.date, m.maintenant);
      const echecs = x.filter(r => r.conclusion === "failure" || r.conclusion === "cancelled" || r.conclusion === "timed_out").length;
      const derniere = x[0];
      let st: Statut = "conforme";
      if (!auto || (aAuto ?? 1e9) > 48) st = "anomalie";
      if (derniere.conclusion && derniere.conclusion !== "success" && derniere.conclusion !== "skipped") st = plusGrave(st, "anomalie");
      I.push({ cle: "automatisations", libelle: "Automatisations", statut: st, date: derniere.date, preuve: derniere.url || `${depot}/actions`,
        valeur: `${auto ? `Dernier déclenchement automatique : ${dateFr(auto.date)}` : "Aucun déclenchement automatique parmi les dernières exécutions (le calendrier n'est pas prouvé)"} ; ${echecs} échec(s) sur ${x.length} exécution(s) récentes` });
    }
  }
  // 8. Permissions du contrôleur (lecture seule)
  const exp = g.jetonExpire ? new Date(g.jetonExpire.replace(" UTC", "Z").replace(" ", "T")) : null;
  const joursExp = exp && !isNaN(+exp) ? (+exp - +new Date(m.maintenant)) / (24 * H) : null;
  I.push({ cle: "permissions", libelle: "Permissions du contrôle", statut: accesKo || (joursExp != null && joursExp <= 14 ? "intervention_requise" : "conforme"), preuve: depot,
    valeur: g.etat !== "ok" ? `Lecture du dépôt privé : ${motifAcces}`
      : `Lecture seule du dépôt privé : accès accordé${joursExp != null ? (joursExp <= 14 ? ` ; le jeton expire le ${dateFr(exp!.toISOString())} : à renouveler` : ` ; jeton valable jusqu'au ${dateFr(exp!.toISOString())}`) : ""}`,
    detail: "Jeton à granularité fine, dépôt bellaia-sauvegardes uniquement, droit « Contents » en lecture seule (rien d'autre)." });
  // 9. Alertes ouvertes (tickets du workflow)
  if (!accesKo) {
    const n = g.alertesOuvertes;
    I.push({ cle: "alertes", libelle: "Alertes ouvertes", statut: n == null ? "non_verifie" : n === 0 ? "conforme" : "anomalie", preuve: `${depot}/issues?q=is%3Aopen+label%3Asauvegarde`,
      valeur: n == null ? "Non lu" : n === 0 ? "Aucune alerte ouverte" : `${n} alerte(s) ouverte(s) : elles se referment seules à la prochaine sauvegarde COMPLET`, });
  }
  // 10–12. Services
  I.push({ cle: "github", libelle: "GitHub", statut: g.etat === "ok" ? "conforme" : "controle_impossible", valeur: g.etat === "ok" ? "Joignable, dépôt privé lu" : motifAcces, preuve: depot });
  I.push({ cle: "supabase", libelle: "Supabase (production)", statut: m.supabase.etat === "ok" ? "conforme" : m.supabase.etat === "non_configure" ? "non_verifie" : "echec",
    valeur: m.supabase.etat === "ok" ? `Joignable${m.supabase.latenceMs != null ? ` (${m.supabase.latenceMs} ms)` : ""}` : m.supabase.etat === "non_configure" ? "Adresse non configurée" : `Injoignable${m.supabase.code ? ` (${m.supabase.code})` : ""}` });
  const v = m.version;
  I.push({ cle: "version", libelle: "Version en production", statut: v.version ? "conforme" : "non_verifie",
    valeur: v.version ? `${v.version}${v.date ? ` du ${v.date}` : ""}${v.commit ? ` — commit ${v.commit.slice(0, 7)}` : ""}${v.environnement && v.environnement !== "production" ? ` (environnement : ${v.environnement})` : ""}` : "Version non communiquée par le serveur" });
  const dep = m.vercel.deploiements || [];
  I.push({ cle: "vercel", libelle: "Vercel et historique des déploiements", statut: m.vercel.etat === "ok" ? (dep[0] && dep[0].etat !== "READY" ? "anomalie" : "conforme") : m.vercel.etat === "erreur" ? "controle_impossible" : "non_verifie",
    valeur: m.vercel.etat === "ok" ? dep.slice(0, 5).map(d => `${dateFr(d.date)} ${d.etat}${d.commit ? ` ${d.commit.slice(0, 7)}` : ""}`).join(" ; ") || "Aucun déploiement lu"
      : "Historique non lu (aucun jeton Vercel côté serveur) : consultable dans le tableau de bord Vercel", preuve: "https://vercel.com/dashboard" });

  const statut = I.reduce<Statut>((s, i) => plusGrave(s, i.statut), "conforme");
  const interventions = I.filter(i => i.statut === "intervention_requise");
  const problemes = I.filter(i => ["anomalie", "echec", "controle_impossible"].includes(i.statut));
  const nonVerifies = I.filter(i => i.statut === "non_verifie");
  const nv = nonVerifies.length ? ` Non vérifié : ${nonVerifies.map(i => i.libelle.toLowerCase()).join(", ")}.` : "";
  const resume = interventions.length ? `${interventions.length} intervention(s) requise(s).${nv}`
    : problemes.length ? `${problemes.length} point(s) à surveiller, aucune intervention de votre part n'est nécessaire.${nv}`
    : nonVerifies.length ? `Sauvegardes et services contrôlés conformes.${nv}` : "Tout est conforme.";
  return { date: m.maintenant, statut, indicateurs: I, interventions, resume };
}

// ─── Solutions et missions de résolution (préparées, JAMAIS présentées comme appliquées) ─────────────────────
export type Solution = { cle: string; libelle: string; statut: Statut; constat: string; solution: string; qui: "automatique" | "bellaia" | "fondatrice"; mission: { titre: string; details: string } };
const LIEN_ACTIONS = "https://github.com/Renee-Lise/bellaia-sauvegardes/actions/workflows/sauvegarde.yml";
const CATALOGUE: Record<string, { solution: string; qui: Solution["qui"] }> = {
  derniere_sauvegarde: { solution: `Relancer une sauvegarde manuelle (${LIEN_ACTIONS} › Run workflow), puis lire le motif du ticket « sauvegarde » si elle échoue encore.`, qui: "bellaia" },
  derniere_complete: { solution: `Lancer une sauvegarde complète manuelle (Run workflow, case « Sauvegarde complète » cochée) ; la prochaine complète automatique a lieu dimanche.`, qui: "bellaia" },
  restauration: { solution: "Lire le journal de l'exécution, classer chaque erreur (attendue ou défaut), corriger le contrôle ou la sauvegarde, relancer ; aucune migration en production tant que le verdict n'est pas COMPLET.", qui: "bellaia" },
  tables: { solution: "Comparer les tables en écart (journal de l'exécution), relancer la sauvegarde ; si l'écart persiste, analyser la table concernée.", qui: "bellaia" },
  integrite: { solution: "Relancer la sauvegarde ; si les empreintes restent en écart, ne pas utiliser l'archive et analyser le journal.", qui: "bellaia" },
  erreurs: { solution: "Analyser chaque erreur inattendue du journal ; corriger la cause (jamais en la masquant), puis relancer jusqu'au verdict COMPLET.", qui: "bellaia" },
  automatisations: { solution: "Vérifier les exécutions planifiées : GitHub retarde parfois les tâches ; le contrôle « garde » relance une sauvegarde si aucune n'a réussi depuis 26 h.", qui: "automatique" },
  alertes: { solution: "Lire le motif du ticket ouvert ; il se referme automatiquement à la prochaine sauvegarde COMPLET.", qui: "automatique" },
  permissions: { solution: "Créer ou renouveler le jeton de lecture (guide iPhone : docs/guardian/GUIDE_JETON_GUARDIAN_IPHONE.md).", qui: "fondatrice" },
  github: { solution: "Vérifier l'accès au dépôt privé (jeton de lecture) et l'état de GitHub (githubstatus.com).", qui: "fondatrice" },
  supabase: { solution: "Vérifier l'état de Supabase (status.supabase.com) et que le projet n'est pas en pause (offre gratuite) ; aucune action sur la base sans votre accord.", qui: "bellaia" },
  vercel: { solution: "Historique consultable dans le tableau de bord Vercel ; lecture automatique possible plus tard avec un jeton Vercel en lecture (non demandé).", qui: "fondatrice" },
  version: { solution: "Vérifier /api/version sur l'application officielle.", qui: "bellaia" },
};
export function solutions(r: Rapport): Solution[] {
  return r.indicateurs.filter(i => i.statut !== "conforme" && !(i.cle === "vercel" && i.statut === "non_verifie")).map(i => {
    const c = CATALOGUE[i.cle] || { solution: "Analyser le point et proposer une correction.", qui: "bellaia" as const };
    return { cle: i.cle, libelle: i.libelle, statut: i.statut, constat: i.valeur, solution: c.solution, qui: c.qui,
      mission: { titre: `Résoudre : ${i.libelle} (${LIBELLE_STATUT[i.statut]})`.slice(0, 120),
        details: `Constat (Guardian, ${dateFr(r.date)}) : ${i.valeur}\nSolution proposée : ${c.solution}\nPreuve : ${i.preuve || "—"}\nStatut : anomalie DÉTECTÉE, non corrigée. À clôturer seulement après une nouvelle vérification conforme.` } };
  });
}
const QUI = { automatique: "se rétablit automatiquement", bellaia: "Bellaïa peut le traiter", fondatrice: "votre intervention est nécessaire" };

// ─── Réponses vocales (questions de la fondatrice) ──────────────────────────────────────────────────────────
export type QuestionGuardian = "sauvegardees" | "derniere" | "restauration" | "anomalies" | "entreprises" | "interventions" | "global" | "solutions" | "rapport" | "indisponibles";
export type Indisponible = { libelle: string; chemin: string; disponibilite: string };

export function questionGuardian(n: string): QuestionGuardian | null {
  // n : phrase normalisée (minuscules, sans accents)
  if (/\b(rapport|bilan|point) (de |sur la )?securite\b/.test(n)) return "rapport";
  if (/\bprepare (les |des |une )?solutions?\b|\bsolutions? possibles?\b|\bcomment (corriger|resoudre)\b/.test(n)) return "solutions";
  if (/\bfonctionnalites?\b.*\b(indisponibles?|pas (encore )?disponibles?|manquantes?|inaccessibles?)\b|\bqu est ce qui (n est pas disponible|ne marche pas|ne fonctionne pas)\b/.test(n)) return "indisponibles";
  if (/\b(est ce que )?tout (fonctionne|marche|va bien)\b|\best ce que bellaia (fonctionne|marche)\b/.test(n)) return "global";
  if (/\bverifie (mes |les )?sauvegardes?\b/.test(n)) return "sauvegardees";
  if (/\b(verifie|controle) la securite de (mes|nos) entreprises\b/.test(n)) return "entreprises";
  if (/\b(identifie|detecte|liste) (les |des )?anomalies\b/.test(n)) return "anomalies";
  if (/\b(intervention|que dois je faire|quelles? operations?|action de ma part|necessite(nt)? (mon|ma))\b/.test(n) && /\b(intervention|operation|faire|action)\b/.test(n)) return "interventions";
  if (/\bentreprises?\b.*\bproteg|\bproteg.*\bentreprises?\b/.test(n)) return "entreprises";
  if (/\brestauration\b|\brestaurer\b/.test(n)) return "restauration";
  if (/\b(derniere|dernier)\b.*\bsauvegarde\b|\bsauvegarde\b.*\b(quand|date)\b|\bquand\b.*\bsauvegard/.test(n)) return "derniere";
  if (/\b(problemes?|anomalies?|incidents?) techniques?\b|\bguardian\b|\betat (de|du) (systeme|securite)\b/.test(n)) return "anomalies";
  if (/\b(donnees|tout)\b.*\bsauvegard|\bsauvegard.*\bdonnees\b|\bsuis je sauvegarde/.test(n)) return "sauvegardees";
  return null;
}

const ind = (r: Rapport, cle: string) => r.indicateurs.find(i => i.cle === cle);
const phrase = (i?: Indicateur) => i ? `${i.libelle} : ${i.valeur}.` : "";

export function repondreGuardian(q: QuestionGuardian, r: Rapport, extra: { indisponibles?: Indisponible[] } = {}): string {
  const acces = ind(r, "permissions");
  const sansAcces = acces && acces.statut !== "conforme"
    ? `Je ne peux pas vérifier vos sauvegardes en ce moment : ${acces.valeur.replace(/^Lecture du dépôt privé : /, "")}. Cela ne veut pas dire qu'il n'y a pas de sauvegarde.` : null;
  const ds = ind(r, "derniere_sauvegarde"), dc = ind(r, "derniere_complete"), rs = ind(r, "restauration"), tb = ind(r, "tables"), er = ind(r, "erreurs");
  const etatAu = `État lu le ${dateFr(r.date)}.`;
  switch (q) {
    case "sauvegardees": {
      if (sansAcces) return sansAcces;
      if (ds?.statut === "conforme" && rs?.statut === "conforme") return `Oui. La dernière sauvegarde validée date du ${ds.valeur}. Elle a été restaurée avec succès dans une base de contrôle. ${phrase(dc)} ${etatAu}`;
      if (ds?.statut === "conforme") return `Une sauvegarde validée existe (${ds.valeur}), mais le dernier contrôle n'est pas conforme : ${rs?.valeur}. ${etatAu}`;
      return `Pas de garantie récente : ${ds?.valeur || "aucun état lu"}. ${rs ? phrase(rs) : ""} ${etatAu}`.trim();
    }
    case "derniere": return sansAcces || `${phrase(ds)} ${phrase(dc)} ${etatAu}`.trim();
    case "restauration": {
      if (sansAcces) return sansAcces;
      if (rs?.statut === "conforme") return `Oui. Dernier contrôle de restauration : ${rs.valeur}. ${tb ? tb.valeur + "." : ""} ${er ? er.valeur + "." : ""} ${etatAu}`.trim();
      return `Non, pas au dernier contrôle : ${rs?.valeur || "aucun contrôle lu"}. ${er && er.statut !== "conforme" ? er.valeur + "." : ""} Le détail est dans le journal de l'exécution. ${etatAu}`.trim();
    }
    case "anomalies": {
      const p = r.indicateurs.filter(i => i.statut !== "conforme");
      if (!p.length) return `Aucune anomalie technique détectée. ${etatAu}`;
      return `${p.length} point(s) non conforme(s) :\n${p.map(i => `• ${i.libelle} — ${LIBELLE_STATUT[i.statut]} : ${i.valeur}`).join("\n")}\n${etatAu}`;
    }
    case "entreprises": {
      if (sansAcces) return sansAcces;
      const base = ds?.statut === "conforme" && rs?.statut === "conforme"
        ? `Les données de toutes vos entreprises sont dans la même base : elles sont couvertes par la dernière sauvegarde validée (${ds.valeur}).`
        : `La protection n'est pas garantie au dernier contrôle : ${rs?.valeur || ds?.valeur || "aucun état lu"}.`;
      return `${base} ${tb ? tb.valeur + "." : ""} Les droits d'accès propres à chaque entreprise ne sont pas encore contrôlés automatiquement par Guardian : non vérifié. ${etatAu}`.replace(/\s+/g, " ").trim();
    }
    case "global": {
      const p = r.indicateurs.filter(i => i.statut !== "conforme");
      const graves = p.filter(i => ["echec", "intervention_requise", "controle_impossible", "anomalie"].includes(i.statut));
      if (!graves.length) return `Oui. Sauvegardes, restauration et services contrôlés : conformes.${p.length ? ` Non vérifié : ${p.map(i => i.libelle.toLowerCase()).join(", ")}.` : ""} ${etatAu}`;
      return `Non, pas entièrement : ${graves.map(i => `${i.libelle} (${LIBELLE_STATUT[i.statut]})`).join(", ")}. ${r.resume} Dites « prépare les solutions possibles » pour la suite. ${etatAu}`;
    }
    case "solutions": {
      const sol = solutions(r);
      if (!sol.length) return `Aucune anomalie à résoudre : rien à préparer. ${etatAu}`;
      return `${sol.length} solution(s) préparée(s), rien n'est encore corrigé :\n${sol.map(x => `• ${x.libelle} — ${x.solution} (${QUI[x.qui]})`).join("\n")}\nJe peux préparer une mission de résolution pour chacune. ${etatAu}`;
    }
    case "rapport": {
      const lignes = r.indicateurs.map(i => `• ${i.libelle} — ${LIBELLE_STATUT[i.statut]} : ${i.valeur}`);
      const sol = solutions(r);
      return `Rapport de sécurité — état global : ${LIBELLE_STATUT[r.statut]}. ${r.resume}\n${lignes.join("\n")}${sol.length ? `\nSolutions préparées (non appliquées) :\n${sol.map(x => `• ${x.libelle} : ${x.solution}`).join("\n")}` : ""}\n${etatAu}`;
    }
    case "indisponibles": {
      const l = extra.indisponibles || [];
      if (!l.length) return "Le registre des fonctionnalités de cette version ne signale aucune fonctionnalité indisponible.";
      return `${l.length} fonctionnalité(s) pas encore en service dans cette version (registre des fonctionnalités) :\n${l.map(x => `• ${x.libelle} — ${x.disponibilite === "preversion" ? "préversion" : "en préparation"} (${x.chemin})`).join("\n")}`;
    }
    case "interventions": {
      if (!r.interventions.length) return `Aucune opération ne nécessite votre intervention. ${r.resume} ${etatAu}`;
      return `${r.interventions.length} opération(s) nécessitent votre intervention :\n${r.interventions.map(i => `• ${i.libelle} : ${i.valeur}${i.detail ? ` (${i.detail})` : ""}`).join("\n")}\n${etatAu}`;
    }
  }
}
