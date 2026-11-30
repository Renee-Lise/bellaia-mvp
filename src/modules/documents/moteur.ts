// ═══════════════════════════════════════════════════════════
// Bellaïa Documents — moteur (règles pures, testées : tests/unit/t_documents.js)
// • Modèles Markdown à champs [ENTRE CROCHETS] ; préremplissage depuis les données RÉELLES de Bellaïa
//   (bellaia_emetteurs, bellaia_organisations, clients, prestations, réservations).
// • Une donnée absente n'est jamais inventée : le champ reste « [À COMPLÉTER : …] » et la finalisation est bloquée.
// • Un document signé n'est jamais modifié : toute évolution passe par un avenant (nouveau document lié).
// • Les modèles juridiques naissent « brouillon à vérifier » (sources officielles, date, version).
// Ne double pas le module Administratif : devis, factures, bons et avoirs restent dans bellaia_pieces.
// ═══════════════════════════════════════════════════════════

export type Famille = "contrats" | "recrutement" | "reservations" | "juridique" | "metiers";
export type StatutModele = "brouillon_a_verifier" | "verifie" | "archive";
export type Modele = { id: string; titre: string; pole: string; famille: Famille | string; juridique: boolean; statut: StatutModele | string; version: number; source: string; contenu: string; organisation_id?: string | null; verifications?: Verification[] };
export type Verification = { source: "Légifrance" | "Service-Public" | "CNIL" | "URSSAF" | "DGCCRF" | string; reference: string; verifie_le: string; par: string };

export const FAMILLES: [string, string][] = [["contrats", "Contrats"], ["recrutement", "Recrutement et organisation"], ["reservations", "Réservations et événements"], ["juridique", "Documents juridiques"], ["metiers", "Documents métiers"]];

// ── Champs ──
const RE_CHAMP = /\[([^\]\[]{2,80})\](?!\()/g;
// Second format (lot 1 du 30/11) : variables {{nom_variable}}.
const RE_VAR = /\{\{([a-z0-9_]{1,60})\}\}/g;
export function extraireChamps(md: string): string[] {
  const s = new Set<string>(); let m: RegExpExecArray | null;
  const re = new RegExp(RE_CHAMP.source, "g");
  while ((m = re.exec(md))) s.add(m[1].replace(/\s+/g, " ").trim());
  const rv = new RegExp(RE_VAR.source, "g");
  while ((m = rv.exec(md))) s.add(m[1]);
  return Array.from(s);
}
/** Variables {{…}} sans ambiguïté reliées aux données ; les autres restent à saisir. */
const VARIABLES: Record<string, string> = {
  prestataire_identite: "PARTIE A", nom_legal: "PARTIE A", prestataire_siret: "SIRET", siret: "SIRET", prestataire_adresse: "ADRESSE ÉMETTEUR",
  entreprise_identite_siret: "ENTITÉ / NOM LÉGAL / SIRET / ADRESSE", forme_juridique: "FORME JURIDIQUE", tva: "À VÉRIFIER SELON OPÉRATION ET TERRITOIRE",
  tva_si_applicable: "À VÉRIFIER SELON OPÉRATION ET TERRITOIRE", client_identite: "PARTIE B", client: "PARTIE B", client_adresse: "ADRESSE CLIENT",
  date: "DATE", date_debut: "DATE", lieu: "LIEU", reference: "RÉFÉRENCE", prix_ttc: "MONTANT ET DEVISE", total: "MONTANT ET DEVISE",
};

/** Entité émettrice : informations juridiques PROPRES à l'entreprise (Bella'Studio par pôle, ou Vil'Dor Pâtisse). */
export type Emetteur = { raison_sociale?: string | null; nom_commercial?: string | null; forme_juridique?: string | null; siret?: string | null; adresse?: string | null; code_postal?: string | null; ville?: string | null; telephone?: string | null; email?: string | null; mention_tva?: string | null };
export type Partie = { nom?: string | null; adresse?: string | null; email?: string | null; telephone?: string | null; siret?: string | null };
export type Contexte = { emetteur?: Emetteur | null; destinataire?: Partie | null; prestation?: { libelle?: string | null; montant_centimes?: number | null; acompte_centimes?: number | null } | null; reservation?: { date?: string | null; heure_debut?: string | null; heure_fin?: string | null; lieu?: string | null; reference?: string | null; ville?: string | null } | null };

const vide = (v: unknown) => v == null || String(v).trim() === "";
const euros = (c: number) => (c / 100).toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " €";
const dateFr = (d: string) => { const x = new Date(d.length === 10 ? d + "T12:00:00" : d); return isNaN(x.getTime()) ? d : x.toLocaleDateString("fr-FR"); };

/** Champ → valeur issue des données. null = donnée absente (jamais inventée). Les éléments manquants sont listés. */
export function valeurAuto(champ: string, c: Contexte): { valeur: string | null; manque: string[] } | undefined {
  const e = c.emetteur || {}, d = c.destinataire || {}, r = c.reservation || {}, p = c.prestation || {};
  const compose = (parts: [string, unknown][]) => {
    const manque = parts.filter(([, v]) => vide(v)).map(([l]) => l);
    return { valeur: manque.length ? null : parts.map(([, v]) => String(v)).join(", "), manque };
  };
  switch (champ.toUpperCase()) {
    case "ENTITÉ / NOM LÉGAL / SIRET / ADRESSE":
      return compose([["nom légal", e.raison_sociale], ["SIRET", e.siret ? `SIRET ${e.siret}` : null], ["adresse", [e.adresse, e.code_postal, e.ville].filter(x => !vide(x)).join(" ") || null]]);
    case "PARTIE A": return compose([["nom légal", e.raison_sociale || e.nom_commercial]]);
    case "SIRET": return compose([["SIRET", e.siret]]);
    case "FORME JURIDIQUE": return compose([["forme juridique", e.forme_juridique]]);
    case "ADRESSE ÉMETTEUR": return compose([["adresse", [e.adresse, e.code_postal, e.ville].filter(x => !vide(x)).join(" ") || null]]);
    case "ADRESSE CLIENT": return compose([["adresse du client", d.adresse]]);
    case "NOM / RAISON SOCIALE / COORDONNÉES":
      return compose([["nom du client ou du partenaire", d.nom], ["coordonnées", [d.adresse, d.email, d.telephone].filter(x => !vide(x)).join(" · ") || null]]);
    case "PARTIE B": return compose([["nom du client ou du partenaire", d.nom]]);
    case "DATE": return compose([["date", r.date ? dateFr(r.date) : null]]);
    case "LIEU": return compose([["lieu", r.lieu]]);
    case "VILLE": return compose([["ville", r.ville || e.ville]]);
    case "RÉFÉRENCE": return compose([["référence", r.reference]]);
    case "MONTANT ET DEVISE": return compose([["montant", p.montant_centimes != null ? euros(p.montant_centimes) : null]]);
    case "MONTANT": return compose([["montant", p.acompte_centimes != null ? euros(p.acompte_centimes) : null]]);
    case "À VÉRIFIER SELON OPÉRATION ET TERRITOIRE": return compose([["mention TVA de l'entreprise", e.mention_tva]]);
    default: return undefined; // champ libre : saisie manuelle
  }
}

export type Remplissage = { texte: string; manquants: { champ: string; detail: string[] }[]; remplis: number; libres: string[] };
/** Saisies manuelles d'abord, puis données de Bellaïa ; sinon marqueur visible « [À COMPLÉTER : …] ». */
export function preremplir(md: string, c: Contexte, saisies: Record<string, string> = {}): Remplissage {
  const manquants: Remplissage["manquants"] = []; const libres: string[] = []; let remplis = 0;
  const vus = new Set<string>();
  const remplacer = (tout: string, brut: string, variable: boolean) => {
    const champ = variable ? brut : brut.replace(/\s+/g, " ").trim();
    if (!vide(saisies[champ])) { remplis++; return saisies[champ].trim(); }
    if (/^SIGNATURES?$/i.test(champ)) return tout; // zone de signature : jamais préremplie
    const a = valeurAuto(variable ? (VARIABLES[champ] || "") : champ, c);
    if (a && a.valeur) { remplis++; return a.valeur; }
    if (!vus.has(champ)) { vus.add(champ); if (a) manquants.push({ champ, detail: a.manque }); else libres.push(champ); }
    return `[À COMPLÉTER : ${champ}]`;
  };
  // Deux passes : variables {{…}} puis champs [ENTRE CROCHETS] ; un marqueur « [À COMPLÉTER : …] » n'est jamais retraité.
  const texte = md.replace(RE_VAR, (tout, v: string) => /^signatures?$/.test(v) ? "[SIGNATURES]" : remplacer(tout, v, true))
    .replace(RE_CHAMP, (tout, brut: string) => /^À COMPLÉTER : /.test(brut) ? tout : remplacer(tout, brut, false));
  return { texte, manquants, remplis, libres };
}

/** Finaliser (rendre signable) : aucun champ à compléter ; modèle juridique vérifié. */
export function peutFinaliser(m: Pick<Modele, "juridique" | "statut">, r: Pick<Remplissage, "texte">): { ok: true } | { ok: false; raisons: string[] } {
  const raisons: string[] = [];
  const reste = (r.texte.match(/\[À COMPLÉTER : [^\]]+\]/g) || []).length;
  if (reste) raisons.push(`${reste} champ(s) à compléter`);
  if (m.juridique && m.statut !== "verifie") raisons.push("modèle juridique encore « brouillon à vérifier » : validation juridique requise");
  return raisons.length ? { ok: false, raisons } : { ok: true };
}

// ── Versions, signature, immuabilité ──
export type TypeSignature = "dessinee" | "acceptation_electronique" | "signature_electronique_avancee" | "signature_electronique_qualifiee";
export const SIGNATURES: Record<TypeSignature, { libelle: string; portee: string; disponible: boolean }> = {
  dessinee: { libelle: "Signature dessinée", portee: "Image d'une signature apposée à l'écran : preuve faible, à compléter par l'identité et l'horodatage.", disponible: true },
  acceptation_electronique: { libelle: "Acceptation électronique", portee: "Case « j'accepte » avec compte identifié, horodatage et empreinte du document : adaptée aux CGV et confirmations.", disponible: true },
  signature_electronique_avancee: { libelle: "Signature électronique avancée", portee: "Règlement eIDAS : liée au signataire de manière univoque ; nécessite un prestataire de signature (non connecté).", disponible: false },
  signature_electronique_qualifiee: { libelle: "Signature électronique qualifiée", portee: "Règlement eIDAS : équivalente à la signature manuscrite ; prestataire qualifié obligatoire (non connecté).", disponible: false },
};
export type EntreeSignature = { type: TypeSignature; par: string; le: string; empreinte: string; version: number };
export type DocumentGenere = { id: string; modele_id: string; organisation_id: string | null; pole: string; titre: string; statut: "brouillon" | "finalise" | "envoye" | "signe" | "archive"; version: number; contenu: string; empreinte: string; signature?: { type: TypeSignature; par: string; le: string; empreinte?: string } | null; avenant_de?: string | null; historique: { version: number; le: string; par: string; resume: string; contenu: string }[]; journal_signatures?: EntreeSignature[] };

export function empreinte(texte: string): string { // empreinte stable (FNV-1a 32 bits) pour détecter toute modification
  let h = 0x811c9dc5; for (let i = 0; i < texte.length; i++) { h ^= texte.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, "0");
}
export function modifier(doc: DocumentGenere, contenu: string, par: string, le = new Date().toISOString()): { ok: true; doc: DocumentGenere } | { ok: false; code: "DOCUMENT_SIGNE" | "AUCUN_CHANGEMENT" } {
  if (doc.statut === "signe" || doc.signature) return { ok: false, code: "DOCUMENT_SIGNE" };
  if (contenu === doc.contenu) return { ok: false, code: "AUCUN_CHANGEMENT" };
  return { ok: true, doc: { ...doc, contenu, version: doc.version + 1, empreinte: empreinte(contenu), statut: doc.statut === "finalise" ? "brouillon" : doc.statut,
    historique: [...doc.historique, { version: doc.version, le, par, resume: resumeDiff(doc.contenu, contenu), contenu: doc.contenu }] } };
}
export function signer(doc: DocumentGenere, type: TypeSignature, par: string, le = new Date().toISOString()): { ok: true; doc: DocumentGenere } | { ok: false; code: string } {
  if (doc.statut !== "finalise" && doc.statut !== "envoye") return { ok: false, code: "NON_FINALISE" };
  if (!SIGNATURES[type].disponible) return { ok: false, code: "PRESTATAIRE_NON_CONNECTE" };
  if (/\[À COMPLÉTER : /.test(doc.contenu)) return { ok: false, code: "CHAMPS_INCOMPLETS" };
  const e = empreinte(doc.contenu); // l'empreinte signée est celle du contenu exact présenté au signataire
  return { ok: true, doc: { ...doc, statut: "signe", empreinte: e, signature: { type, par, le, empreinte: e }, journal_signatures: [...(doc.journal_signatures || []), { type, par, le, empreinte: e, version: doc.version }] } };
}
/** Journal de signature : qui, quand, quelle empreinte ; chaque entrée est vérifiable contre le contenu actuel. */
export function journalSignature(doc: DocumentGenere) {
  return (doc.journal_signatures || []).map(j => ({ ...j, concorde: j.empreinte === empreinte(doc.contenu) }));
}
/** Toute modification d'un document signé crée un avenant (nouveau document lié) ; jamais une réécriture. */
export function modifierOuAvenant(doc: DocumentGenere, contenu: string, par: string, nouvelId: string, le = new Date().toISOString()):
  { ok: true; doc: DocumentGenere; avenant: false } | { ok: true; doc: DocumentGenere; avenant: true; original: DocumentGenere } | { ok: false; code: string } {
  if (doc.statut === "signe" || doc.signature) {
    if (contenu === doc.contenu) return { ok: false, code: "AUCUN_CHANGEMENT" };
    const a = avenant(doc, nouvelId, par);
    return { ok: true, avenant: true, original: doc, doc: { ...a, contenu, empreinte: empreinte(contenu), journal_signatures: [], historique: [{ ...a.historique[0], le }] } };
  }
  const r = modifier(doc, contenu, par, le);
  if (r.ok === true) return { ok: true, doc: (r as { doc: DocumentGenere }).doc, avenant: false };
  return { ok: false, code: (r as { code: string }).code };
}
/** Un document signé est-il intact ? (empreinte recalculée) */
export const intact = (doc: DocumentGenere) => empreinte(doc.contenu) === doc.empreinte;
export function avenant(doc: DocumentGenere, nouvelId: string, par: string): DocumentGenere {
  return { ...doc, id: nouvelId, titre: `Avenant — ${doc.titre}`, statut: "brouillon", version: 1, signature: null, journal_signatures: [], avenant_de: doc.id, historique: [{ version: 0, le: new Date().toISOString(), par, resume: `avenant au document ${doc.id} (v${doc.version}, signé)`, contenu: "" }] };
}
export function restaurer(doc: DocumentGenere, version: number, par: string) {
  const h = doc.historique.find(x => x.version === version);
  if (!h || !h.contenu) return { ok: false as const, code: "VERSION_INCONNUE" };
  return modifier(doc, h.contenu, par);
}
/** Comparaison avant/après (paragraphes ajoutés et retirés). */
export function comparer(avant: string, apres: string) {
  const a = avant.split(/\n{2,}/).map(s => s.trim()).filter(Boolean), b = apres.split(/\n{2,}/).map(s => s.trim()).filter(Boolean);
  return { retires: a.filter(x => !b.includes(x)), ajoutes: b.filter(x => !a.includes(x)) };
}
function resumeDiff(a: string, b: string) { const d = comparer(a, b); return `${d.ajoutes.length} paragraphe(s) ajouté(s) ou modifié(s), ${d.retires.length} retiré(s)`; }

// ── Classement, recherche, duplication, isolation ──
const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
export function rechercher(modeles: Modele[], q: string, f: { famille?: string; pole?: string; statut?: string } = {}) {
  const mots = norm(q).split(/\s+/).filter(Boolean);
  return modeles.filter(m => (!f.famille || m.famille === f.famille) && (!f.pole || m.pole === f.pole) && (!f.statut || m.statut === f.statut)
    && mots.every(w => norm(`${m.titre} ${m.pole} ${m.famille} ${m.contenu}`).includes(w)))
    .sort((x, y) => (norm(y.titre).includes(mots[0] || "") ? 1 : 0) - (norm(x.titre).includes(mots[0] || "") ? 1 : 0));
}
export function dupliquer(m: Modele, nouvelId: string, organisation_id: string | null = m.organisation_id ?? null): Modele {
  return { ...m, id: nouvelId, titre: `${m.titre} (copie)`, version: 1, statut: m.juridique ? "brouillon_a_verifier" : m.statut, organisation_id, verifications: [] };
}
/** Une entreprise partenaire ne voit que les modèles communs et les siens ; jamais ceux d'une autre entreprise. */
export function modelesVisibles(modeles: Modele[], organisation_id: string | null) {
  return modeles.filter(m => !m.organisation_id || m.organisation_id === organisation_id);
}
/** Émetteur selon l'entreprise : Vil'Dor utilise SES informations, jamais celles de Bella'Studio. */
export function emetteurPour(cible: { organisation_id?: string | null; pole?: string | null }, emetteurs: (Emetteur & { bu: string })[], organisations: (Emetteur & { id: string })[]): Emetteur | null {
  if (cible.organisation_id) return organisations.find(o => o.id === cible.organisation_id) || null;
  return emetteurs.find(e => e.bu === cible.pole) || null;
}

// ── Accès et partage : l'entreprise émettrice seulement ──
/** Acteur : entreprises dont il est dirigeant (ou titulaire d'une permission documents explicite) ; staff = équipe de Bella'Studio. */
export type Acteur = { organisations: string[]; staff: boolean };
/** Document interne (organisation_id nul) : équipe de Bella'Studio. Document d'une entreprise : cette entreprise SEULEMENT
 *  (la fondatrice générale n'a pas d'accès automatique aux documents d'une entreprise partenaire). */
export function peutAccederDocument(doc: Pick<DocumentGenere, "organisation_id">, a: Acteur): boolean {
  return doc.organisation_id ? a.organisations.includes(doc.organisation_id) : a.staff;
}
export type Partage = { id: string; document_id: string; organisation_id: string | null; destinataire_email: string | null; jeton_empreinte: string; cree_par: string; cree_le: string; expire_le: string; revoque_le: string | null; revoque_par: string | null };
export const PARTAGE_DUREE_MAX_JOURS = 365; // règle produit (pas une règle juridique) : un lien n'est jamais permanent
const jour = 86400000;
export function creerPartage(doc: Pick<DocumentGenere, "id" | "organisation_id">, a: Acteur, o: { id: string; par: string; jeton: string; expire_le: string; destinataire_email?: string | null; maintenant?: string }):
  { ok: true; partage: Partage } | { ok: false; code: "ACCES_REFUSE" | "EXPIRATION_INVALIDE" | "JETON_TROP_COURT" | "DESTINATAIRE_INVALIDE" } {
  if (!peutAccederDocument(doc, a)) return { ok: false, code: "ACCES_REFUSE" };
  const t0 = Date.parse(o.maintenant || new Date().toISOString()), t1 = Date.parse(o.expire_le);
  if (!(t1 > t0) || t1 - t0 > PARTAGE_DUREE_MAX_JOURS * jour) return { ok: false, code: "EXPIRATION_INVALIDE" };
  if (!o.jeton || o.jeton.length < 32) return { ok: false, code: "JETON_TROP_COURT" };
  const email = o.destinataire_email ? o.destinataire_email.trim().toLowerCase() : null;
  if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { ok: false, code: "DESTINATAIRE_INVALIDE" };
  return { ok: true, partage: { id: o.id, document_id: doc.id, organisation_id: doc.organisation_id ?? null, destinataire_email: email, jeton_empreinte: empreinte(o.jeton), cree_par: o.par, cree_le: new Date(t0).toISOString(), expire_le: new Date(t1).toISOString(), revoque_le: null, revoque_par: null } };
}
/** Consultation par lien : refusée si révoqué, expiré, jeton faux ou destinataire différent. */
export function verifierPartage(p: Partage, o: { jeton: string; email?: string | null; maintenant?: string }): { ok: true } | { ok: false; code: "REVOQUE" | "EXPIRE" | "JETON_INVALIDE" | "DESTINATAIRE_INVALIDE" } {
  if (p.revoque_le) return { ok: false, code: "REVOQUE" };
  if (Date.parse(o.maintenant || new Date().toISOString()) >= Date.parse(p.expire_le)) return { ok: false, code: "EXPIRE" };
  if (!o.jeton || empreinte(o.jeton) !== p.jeton_empreinte) return { ok: false, code: "JETON_INVALIDE" };
  if (p.destinataire_email && (o.email || "").trim().toLowerCase() !== p.destinataire_email) return { ok: false, code: "DESTINATAIRE_INVALIDE" };
  return { ok: true };
}
export function revoquerPartage(p: Partage, doc: Pick<DocumentGenere, "organisation_id">, a: Acteur, par: string, le = new Date().toISOString()): { ok: true; partage: Partage } | { ok: false; code: "ACCES_REFUSE" | "DEJA_REVOQUE" } {
  if (!peutAccederDocument(doc, a) || (p.organisation_id ?? null) !== (doc.organisation_id ?? null)) return { ok: false, code: "ACCES_REFUSE" };
  if (p.revoque_le) return { ok: false, code: "DEJA_REVOQUE" };
  return { ok: true, partage: { ...p, revoque_le: le, revoque_par: par } };
}

// ── Export ──
export function versHtml(md: string, titre: string): string {
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const inline = (s: string) => esc(s).replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>").replace(/\[À COMPLÉTER : ([^\]]+)\]/g, '<mark>[À COMPLÉTER : $1]</mark>');
  const blocs = md.split(/\n{2,}/).map(b => {
    const t = b.trim(); if (!t) return "";
    if (/^#{1,3} /.test(t)) { const n = t.match(/^#+/)![0].length; return `<h${n + 1}>${inline(t.replace(/^#+ /, ""))}</h${n + 1}>`; }
    if (/^[-*] /m.test(t) && t.split("\n").every(l => /^[-*] |^\s/.test(l))) return `<ul>${t.split("\n").filter(l => /^[-*] /.test(l)).map(l => `<li>${inline(l.replace(/^[-*] /, ""))}</li>`).join("")}</ul>`;
    return `<p>${inline(t).replace(/\n/g, " ")}</p>`;
  }).join("\n");
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>${esc(titre)}</title><style>body{font-family:Georgia,serif;max-width:760px;margin:24px auto;padding:0 16px;line-height:1.5;color:#111}h2{font-size:17px;margin-top:22px}mark{background:#fde68a}@media print{body{margin:0}}</style></head><body>${blocs}</body></html>`;
}

// ── Familles demandées : présence réelle (aucun contenu inventé pour les modèles absents) ──
export const ATTENDUS: { famille: Famille; titre: string; modele?: string }[] = [
  ...["Contrat de prestation de services", "Contrat de réservation", "Convention de collaboration indépendante", "Contrat de partenariat", "Contrat de fourniture", "Contrat de sous-traitance", "Contrat de location", "Contrat de travail adapté au statut réel", "Contrat d'auteur", "Contrat d'illustration", "Contrat de licence", "Contrat de cession de droits", "Engagement de confidentialité"].map(t => ({ famille: "contrats" as Famille, titre: t })),
  ...["Fiche de poste", "Fiche de candidature", "Fiche d'entretien", "Fiche d'intégration", "Fiche de mission", "Fiche d'évaluation", "Fiche de suivi des compétences", "Charte professionnelle", "Fiche d'attribution des responsabilités"].map(t => ({ famille: "recrutement" as Famille, titre: t })),
  ...["Confirmation de réservation", "Demande de report", "Annulation", "État des lieux", "Fiche de préparation événementielle", "Fiche de remise et restitution de matériel", "Autorisation de droit à l'image", "Fiche de validation client"].map(t => ({ famille: "reservations" as Famille, titre: t })),
  ...["Mentions légales", "Conditions générales de vente", "Conditions générales d'utilisation", "Politique de confidentialité", "Politique de cookies", "Formulaire de rétractation", "Politique d'annulation et de remboursement", "Registre des traitements de données", "Formulaire d'exercice des droits RGPD", "Charte de modération", "Règlement des espaces communautaires"].map(t => ({ famille: "juridique" as Famille, titre: t })),
];
const CORRESPONDANCE: Record<string, string> = {
  "Contrat de prestation de services": "DOC-001", "Contrat de réservation": "DOC-005", "Convention de collaboration indépendante": "DOC-002",
  "Engagement de confidentialité": "DOC-007", "Fiche de poste": "DOC-003", "Fiche de candidature": "DOC-004", "Fiche de mission": "DOC-008",
  "Charte professionnelle": "PACK-03", "Autorisation de droit à l'image": "DOC-009", "Fiche de validation client": "PACK-13",
  "Confirmation de réservation": "PACK-16", "Fiche de remise et restitution de matériel": "PACK-18", "Mentions légales": "DOC-006",
};
/** Correspondance explicite d'abord (modèles du lot 1 et du pack), sinon modèle de même titre exact (rédactions du 30/11). */
export function couverture(modeles: Modele[]) {
  return ATTENDUS.map(a => {
    const id = CORRESPONDANCE[a.titre];
    const m = id ? modeles.find(x => x.id === id) : modeles.find(x => x.titre === a.titre && !(x as { variante_de?: string | null }).variante_de);
    return { ...a, modele: m?.id, present: !!m };
  });
}
