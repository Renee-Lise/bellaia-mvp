// ═══════════════════════════════════════════════════════════
// Bellaïa Core — rapprochement des rapports de développement avec les actions (déterministe, sans appel IA).
// Extrait commits, résultats de tests et états déclarés ; propose une étape de livraison par action concernée,
// avec preuves et niveau de confiance. RIEN n'est appliqué sans validation de la fondatrice.
// Distingue ce qui est SU (preuve dans le rapport), SUPPOSÉ (correspondance de mots) et À VÉRIFIER (contradiction).
// Testé : tests/unit/t_rapprochement.js
// ═══════════════════════════════════════════════════════════
export type Etape = "cahier_des_charges" | "developpe" | "teste" | "valide" | "deploye" | "operationnel";
const RANG: Record<Etape, number> = { cahier_des_charges: 0, developpe: 1, teste: 2, valide: 3, deploye: 4, operationnel: 5 };
export type ActionRef = { identifiant: string; titre: string; cle?: string | null; etape_livraison?: Etape | null; statut?: string | null };
export type Preuve = { type: "commit" | "test" | "declaration"; ref: string };
export type Proposition = { action: string; titre: string; etape_actuelle: Etape; etape_proposee: Etape; preuves: Preuve[]; confiance: "su" | "suppose" | "a_verifier"; raison: string; passage: string };

const VIDES = new Set("de la le les des du un une et en au aux pour par sur dans avec sans à a d l est sont ce cette ces son sa ses vos votre nos notre qui que quoi".split(" "));
const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const motsCles = (s: string) => norm(s).split(" ").filter(w => w.length > 3 && !VIDES.has(w));

export function extraire(texte: string) {
  const commits = Array.from(new Set((texte.match(/\b[0-9a-f]{7,40}\b/g) || []).filter(h => /[a-f]/.test(h) && /[0-9]/.test(h))));
  const tests = Array.from(texte.matchAll(/(\d{1,4})\s*\/\s*(\d{1,4})/g)).map(m => ({ ok: Number(m[1]), total: Number(m[2]) })).filter(t => t.total > 0 && t.ok <= t.total);
  return { commits, tests, tousReussis: tests.length > 0 && tests.every(t => t.ok === t.total) };
}

/** État déclaré dans un passage, du plus avancé au moins avancé ; les négations (« non déployé ») sont respectées. */
export function etatDeclare(passage: string): Etape | null {
  const p = norm(passage); const f = "(e|es|s|ee|ees)?"; // accords : développé, développée, développés…
  const nie = (mot: string) => new RegExp(`\\b(non|pas|jamais)\\s+(encore\\s+)?${mot}${f}\\b`).test(p);
  const a = (mot: string) => new RegExp(`\\b${mot}${f}\\b`).test(p) && !nie(mot);
  if (a("operationnel") || /\ben service\b/.test(p)) return "operationnel";
  if ((a("deploye") || /\b(mis en ligne|en production)\b/.test(p) && !/\b(non|pas)\s+(deploye\w*\s+)?en production\b/.test(p)) && !/\bproduction\s+non\b/.test(p)) return "deploye";
  if (/\bvalide(e|es|s)?\s+(par la fondatrice|sur (iphone|appareil) reel)/.test(p)) return "valide";
  if (a("teste") || /\d+\s*\/\s*\d+/.test(passage) || /\bsimulateurs?\b/.test(p)) return "teste";
  if (["developpe", "ajoute", "cree", "implemente", "corrige", "prepare"].some(a)) return "developpe";
  return null;
}

/** Découpe le rapport en passages (lignes ou puces) et rapproche chacun des actions par mots-clés partagés. */
export function rapprocher(texte: string, actions: ActionRef[], seuil = 2): Proposition[] {
  const passages = texte.split(/\n+|(?<=\.)\s+(?=[A-ZÉÀ])/).map(s => s.trim()).filter(s => s.length > 12);
  const props = new Map<string, Proposition>();
  for (const passage of passages) {
    const mp = new Set(motsCles(passage));
    const etat = etatDeclare(passage); if (!etat) continue;
    const ex = extraire(passage);
    for (const a of actions) {
      if (["fait", "sans_objet", "archive"].includes(a.statut || "")) continue;
      const communs = motsCles(`${a.titre} ${a.cle || ""}`).filter(w => mp.has(w));
      const cite = passage.includes(a.identifiant);
      if (!cite && communs.length < seuil) continue;
      const actuelle = (a.etape_livraison || "cahier_des_charges") as Etape;
      const preuves: Preuve[] = [...ex.commits.map(ref => ({ type: "commit" as const, ref })), ...ex.tests.map(t => ({ type: "test" as const, ref: `${t.ok}/${t.total}` }))];
      if (!preuves.length) preuves.push({ type: "declaration", ref: passage.slice(0, 160) });
      const recul = RANG[etat] < RANG[actuelle];
      const echec = ex.tests.some(t => t.ok < t.total);
      const confiance: Proposition["confiance"] = recul || echec ? "a_verifier" : (cite || ex.commits.length) && (etat !== "teste" || ex.tests.length) ? "su" : "suppose";
      const raison = recul ? `le rapport indique une étape inférieure à l'étape enregistrée (${actuelle})` : echec ? "des tests ont échoué" : cite ? "action citée par son identifiant" : `mots communs : ${communs.slice(0, 4).join(", ")}`;
      const p: Proposition = { action: a.identifiant, titre: a.titre, etape_actuelle: actuelle, etape_proposee: etat, preuves, confiance, raison, passage: passage.slice(0, 240) };
      const prev = props.get(a.identifiant);
      if (!prev || RANG[p.etape_proposee] > RANG[prev.etape_proposee] || (p.confiance === "su" && prev.confiance !== "su")) props.set(a.identifiant, p);
    }
  }
  return Array.from(props.values()).filter(p => p.etape_proposee !== p.etape_actuelle);
}

/** « Déployé » ou « opérationnel » ne sont jamais acceptés sur la seule foi d'un rapport : preuve de production exigée. */
export function acceptable(p: Proposition): { ok: boolean; raison: string } {
  if (p.confiance === "a_verifier") return { ok: false, raison: "à vérifier avant toute mise à jour" };
  if (RANG[p.etape_proposee] >= RANG.deploye && !p.preuves.some(x => x.type === "commit")) return { ok: false, raison: "déploiement non prouvé (commit de production requis)" };
  return { ok: true, raison: "proposition recevable, validation de la fondatrice requise" };
}

// ── Décision de la fondatrice sur une proposition (rien n'est appliqué sans elle) ──
// accepter : avec 0150, l'étape de livraison et les preuves sont mises à jour ; sans 0150, la décision est seulement
//            inscrite dans l'historique de l'action (à reporter quand 0150 sera appliquée) ;
// rejeter  : inscrite dans l'historique, rien d'autre ne change ;
// cloturer : statut « fait » — seulement pour une étape « déployé » ou « opérationnel » prouvée par un commit.
export type Decision = "accepter" | "rejeter" | "cloturer";
export type ContexteDecision = { schema0150: boolean; par: string | null; maintenant: string; historique?: any[] | null; preuves?: Preuve[] | null; statut?: string | null };
export function correctif(p: Proposition, d: Decision, ctx: ContexteDecision): { ok: true; patch: Record<string, unknown>; changeCompteur: boolean } | { ok: false; raison: string } {
  const trace = { le: ctx.maintenant, par: ctx.par || "fondatrice", rapprochement: d, etape_actuelle: p.etape_actuelle, etape_proposee: p.etape_proposee, confiance: p.confiance, preuves: p.preuves.map(x => `${x.type}:${x.ref}`) };
  const historique = [...(ctx.historique || []), trace];
  if (d === "rejeter") return { ok: true, patch: { historique }, changeCompteur: false };
  const rec = acceptable(p); if (!rec.ok) return { ok: false, raison: rec.raison };
  if (d === "cloturer") {
    if (RANG[p.etape_proposee] < RANG.deploye) return { ok: false, raison: "clôture réservée à une étape « déployé » ou « opérationnel » prouvée" };
    if (["fait", "sans_objet", "archive"].includes(ctx.statut || "")) return { ok: false, raison: "action déjà close" };
    const patch: Record<string, unknown> = { statut: "fait", resolu_le: ctx.maintenant, reponse: `Clôturée par rapprochement de rapport validé par la fondatrice (${p.preuves.map(x => x.ref).join(", ")}).`, historique };
    if (ctx.schema0150) Object.assign(patch, { etape_livraison: p.etape_proposee, preuves: fusionPreuves(ctx.preuves, p.preuves), verifie_par: ctx.par, verifie_le: ctx.maintenant });
    return { ok: true, patch, changeCompteur: ctx.statut === "a_faire" };
  }
  if (!ctx.schema0150) return { ok: true, patch: { historique: [...historique.slice(0, -1), { ...trace, note: "à reporter sur l'étape de livraison après la migration 0150" }] }, changeCompteur: false };
  return { ok: true, patch: { etape_livraison: p.etape_proposee, preuves: fusionPreuves(ctx.preuves, p.preuves), verifie_par: ctx.par, verifie_le: ctx.maintenant, historique }, changeCompteur: false };
}
function fusionPreuves(a: Preuve[] | null | undefined, b: Preuve[]): Preuve[] {
  const vu = new Set<string>(); const r: Preuve[] = [];
  for (const x of [...(a || []), ...b]) { const k = `${x.type}:${x.ref}`; if (!vu.has(k)) { vu.add(k); r.push(x); } }
  return r;
}

// ── Rapprochement AUTOMATIQUE depuis l'historique des commits de la branche de travail ──
// Les commits de la branche ne sont PAS en production : une proposition « déployé » ou « opérationnel » qui ne
// s'appuie que sur eux est ramenée « à vérifier ». Les preuves deviennent des liens vers le dépôt public.
export type RapportBranche = { genere_le: string; production: string; depot: string; commits: { hash: string; date: string; sujet: string; corps: string }[] };
export function texteDepuisCommits(r: RapportBranche): string {
  return r.commits.map(c => [c.sujet, ...c.corps.split(/\n+/).map(l => l.replace(/^[-•*]\s*/, "").trim()).filter(Boolean)].map(l => `${l} (commit ${c.hash})`).join("\n")).join("\n");
}
export function rapprocherAuto(r: RapportBranche, actions: ActionRef[]): Proposition[] {
  return rapprocher(texteDepuisCommits(r), actions).map(p => {
    if (RANG[p.etape_proposee] < RANG.deploye) return p;
    return { ...p, confiance: "a_verifier" as const, raison: `déploiement non prouvé : commit(s) de la branche de travail, production = ${r.production}` };
  });
}
export const lienPreuve = (depot: string, x: Preuve) => x.type === "commit" ? `${depot.replace(/\/$/, "")}/commit/${x.ref}` : null;
/** Regroupe : sûres (acceptables, « su », sans clôture) / à confirmer une par une / à vérifier. */
export function regrouper(props: Proposition[]) {
  const sures = props.filter(p => p.confiance === "su" && acceptable(p).ok && RANG[p.etape_proposee] < RANG.deploye);
  const aVerifier = props.filter(p => !acceptable(p).ok);
  const aConfirmer = props.filter(p => !sures.includes(p) && !aVerifier.includes(p));
  return { sures, aConfirmer, aVerifier };
}
