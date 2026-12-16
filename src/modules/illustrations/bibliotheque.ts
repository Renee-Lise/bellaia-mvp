// ═══════════════════════════════════════════════════════════
// Bella'Studio Éditions — bibliothèque centralisée d'illustrations (règles pures). 15/12/2026.
// Tests : tests/unit/t_illustrations.js
//
// Principes (demande de la fondatrice) :
// - un identifiant unique, des métadonnées complètes (source, droits, dimensions, dpi effectifs, statut, versions, usages) ;
// - import individuel ou par lot ; jamais de miniature agrandie présentée comme haute définition ;
// - remplacement contrôlé et réversible : seuls les BROUILLONS changent ; un support publié n'est jamais modifié
//   silencieusement (il est signalé « à republier » et reste intact) ; les versions précédentes sont conservées ;
// - contrôle qualité à la taille réelle d'impression (300 dpi), cadres assez grands pour que l'enfant reconnaisse le sujet.
// ═══════════════════════════════════════════════════════════

export const CATEGORIES = [
  { id: "alphabet", libelle: "Alphabet" }, { id: "fruits", libelle: "Fruits" }, { id: "legumes", libelle: "Légumes" },
  { id: "animaux", libelle: "Animaux" }, { id: "insectes", libelle: "Insectes" }, { id: "flore", libelle: "Flore" },
  { id: "objets", libelle: "Objets du quotidien" }, { id: "transports", libelle: "Moyens de transport" }, { id: "metiers", libelle: "Métiers" },
  { id: "monuments", libelle: "Monuments" }, { id: "paysages", libelle: "Paysages" }, { id: "culture_guyanaise", libelle: "Culture guyanaise" },
  { id: "traditions", libelle: "Traditions" }, { id: "personnages", libelle: "Personnages" }, { id: "alimentation", libelle: "Alimentation" },
  { id: "monnaie", libelle: "Monnaie" }, { id: "scolaire", libelle: "Éléments scolaires" },
] as const;
export type Categorie = typeof CATEGORIES[number]["id"];
const CODE: Record<Categorie, string> = { alphabet: "ALP", fruits: "FRU", legumes: "LEG", animaux: "ANI", insectes: "INS", flore: "FLO", objets: "OBJ", transports: "TRA", metiers: "MET", monuments: "MON", paysages: "PAY", culture_guyanaise: "CGU", traditions: "TRD", personnages: "PER", alimentation: "ALI", monnaie: "MNA", scolaire: "SCO" };

export type Statut = "a_produire" | "brouillon" | "pilote" | "validee" | "refusee" | "archivee";
export const LIBELLE_STATUT: Record<Statut, string> = { a_produire: "À produire", brouillon: "Brouillon", pilote: "Pilote (à valider)", validee: "Validée", refusee: "Refusée", archivee: "Archivée" };
/** Droits d'utilisation : seuls les trois premiers permettent une validation pour un usage commercial. */
export type Droits = "creation_interne" | "licence_commerciale_explicite" | "domaine_public" | "outil_generatif_usage_commercial_sous_reserve" | "outil_generatif_conditions_a_verifier" | "droits_non_verifies";
export const LIBELLE_DROITS: Record<Droits, string> = {
  creation_interne: "Création Bella'Studio (droits complets)", licence_commerciale_explicite: "Licence autorisant explicitement l'usage commercial et pédagogique",
  domaine_public: "Domaine public / CC0",
  // Décision du 16/12/2026 (conditions OpenAI consultées) : jamais « libre de droits », jamais « exclusive ».
  outil_generatif_usage_commercial_sous_reserve: "Image générée (ChatGPT…) : usage commercial sous réserve des conditions applicables et des droits de tiers ; non exclusive",
  outil_generatif_conditions_a_verifier: "Outil génératif : conditions d'usage commercial à vérifier", droits_non_verifies: "Droits non vérifiés",
};
const DROITS_VALIDABLES: Droits[] = ["creation_interne", "licence_commerciale_explicite", "domaine_public", "outil_generatif_usage_commercial_sous_reserve"];
export const CONDITIONS_OPENAI = "https://openai.com/fr-FR/policies/eu-terms-of-use/";
export type PublicCible = "jeunesse" | "tous_publics" | "adulte";

export type Version = { n: number; fichier: string; sha256: string; largeur_px: number; hauteur_px: number; source: string; droits: Droits; licence_url?: string; ajoutee_le: string; statut: Statut; note?: string;
  outil?: string; cree_le_origine?: string; consigne?: string; restrictions?: string };
export type Illustration = { id: string; nom: string; categorie: Categorie; mots_cles: string[]; statut: Statut; public_cible?: PublicCible; versions: Version[]; version_active: number | null; historique: { le: string; action: string; par: string }[] };
export type TypeSupport = "fiche" | "imagier" | "abecedaire" | "livre" | "carte" | "jeu" | "imprimable";
export type Usage = { support_type: TypeSupport; support_id: string; etat_support: "brouillon" | "publie"; illustration_id: string; version: number | null; cadre_mm: { l: number; h: number } };

// ── Qualité d'impression ───────────────────────────────────────────
export const DPI_MIN = 300;
/** Cadres minimaux PROPOSÉS pour une reconnaissance facile par l'enfant (à valider par la fondatrice). */
export const CADRE_MIN_MM: Record<TypeSupport, number> = { fiche: 35, imagier: 60, abecedaire: 50, livre: 50, carte: 40, jeu: 25, imprimable: 35 };
export const pxNecessaires = (mm: number, dpi = DPI_MIN) => Math.ceil((mm / 25.4) * dpi);
/** GS-CP (décision du 16/12/2026) : images agrandies de 21 mm à 35–45 mm selon l'exercice, page aérée,
 *  place réservée aux réponses de l'enfant, 300 dpi effectifs. Calcul du côté du cadre pour une fiche A4. */
export const CADRE_GSCP_MM = { min: 35, max: 45 } as const;
export type ExerciceGSCP = { images: number; colonnes?: number; reponse_mm?: number; largeur_utile_mm?: number; hauteur_utile_mm?: number };
export function cadreGSCP(e: ExerciceGSCP): { cote_mm: number; px_min: number; colonnes: number; rangees: number; tient: boolean } {
  const L = e.largeur_utile_mm ?? 170, H = e.hauteur_utile_mm ?? 200, gout = 8, rep = Math.max(0, e.reponse_mm ?? 15);
  const colonnes = Math.max(1, Math.min(e.colonnes ?? Math.min(e.images, 4), e.images)); const rangees = Math.ceil(e.images / colonnes);
  const parLargeur = (L - gout * (colonnes - 1)) / colonnes;
  const parHauteur = (H - rangees * rep - gout * (rangees - 1)) / rangees;
  const brut = Math.floor(Math.min(parLargeur, parHauteur, CADRE_GSCP_MM.max));
  const cote_mm = Math.max(CADRE_GSCP_MM.min, brut);
  return { cote_mm, px_min: pxNecessaires(cote_mm), colonnes, rangees, tient: brut >= CADRE_GSCP_MM.min };
}
/** Résolution effective à la taille posée (image entière dans le cadre, proportions conservées). */
export function dpiEffectif(v: { largeur_px: number; hauteur_px: number }, cadre_mm: { l: number; h: number }): number {
  const k = Math.min(cadre_mm.l / v.largeur_px, cadre_mm.h / v.hauteur_px); // mm par pixel une fois posée
  return Math.floor(25.4 / k);
}
export function controleImpression(v: Version | null, usage: Pick<Usage, "support_type" | "cadre_mm">): { ok: boolean; dpi: number | null; motifs: string[] } {
  const motifs: string[] = [];
  if (!v) return { ok: false, dpi: null, motifs: ["aucune image : à produire"] };
  const min = CADRE_MIN_MM[usage.support_type];
  if (Math.min(usage.cadre_mm.l, usage.cadre_mm.h) < min) motifs.push(`cadre trop petit : ${Math.min(usage.cadre_mm.l, usage.cadre_mm.h)} mm < ${min} mm conseillés pour ce support`);
  const dpi = dpiEffectif(v, usage.cadre_mm);
  if (dpi < DPI_MIN) motifs.push(`résolution insuffisante : ${dpi} dpi < ${DPI_MIN} à la taille réelle`);
  return { ok: motifs.length === 0, dpi, motifs };
}

// ── Import ────────────────────────────────────────────────────────
export type MetaImport = { nom: string; categorie: string; mots_cles?: string[]; fichier: string; sha256: string; largeur_px: number; hauteur_px: number; source: string; droits: string; licence_url?: string; agrandie?: boolean; miniature?: boolean;
  outil?: string; cree_le_origine?: string; consigne?: string; restrictions?: string; public_cible?: PublicCible };
/** Une image dont le plus grand côté est sous ce seuil est une miniature : refusée (jamais agrandie artificiellement). */
export const COTE_MIN_PX = 800;
export function verifierImport(m: MetaImport, existantes: Illustration[] = []): string[] {
  const e: string[] = [];
  if (!m.nom || !m.nom.trim()) e.push("nom manquant");
  if (!CATEGORIES.some(c => c.id === m.categorie)) e.push(`catégorie inconnue : ${m.categorie || "(vide)"}`);
  if (!m.source || !m.source.trim()) e.push("source manquante");
  if (!(m.droits in LIBELLE_DROITS)) e.push("droits d'utilisation non renseignés");
  if (!/^[0-9a-f]{64}$/.test(m.sha256 || "")) e.push("empreinte sha256 absente ou invalide");
  if (!(m.largeur_px > 0 && m.hauteur_px > 0)) e.push("dimensions inconnues");
  else if (Math.max(m.largeur_px, m.hauteur_px) < COTE_MIN_PX) e.push(`miniature (${m.largeur_px} × ${m.hauteur_px} px) : fournir l'original haute définition`);
  if (m.miniature) e.push("fichier déclaré comme miniature : refusé");
  if (m.agrandie) e.push("image agrandie artificiellement : refusée (la résolution d'origine fait foi)");
  if (m.droits === "outil_generatif_usage_commercial_sous_reserve") {
    if (!m.outil?.trim()) e.push("image générée : outil d'origine manquant");
    if (!m.cree_le_origine) e.push("image générée : date de création manquante");
    if (!m.consigne?.trim()) e.push("image générée : consigne de génération manquante");
    if (!/^https:\/\//.test(m.licence_url || "")) e.push("image générée : adresse des conditions d'utilisation manquante");
  }
  if (/\.(svg|pdf)$/i.test(m.fichier || "") === false && !/\.(png|jpe?g|webp|tiff?)$/i.test(m.fichier || "")) e.push("format non pris en charge (png, jpg, webp, tif)");
  const doublon = existantes.find(i => i.versions.some(v => v.sha256 === m.sha256));
  if (doublon) e.push(`doublon : même fichier que ${doublon.id} (${doublon.nom})`);
  return e;
}
const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
export function prochainId(categorie: Categorie, existantes: Illustration[]): string {
  const p = `ILL-${CODE[categorie]}-`; const max = existantes.filter(i => i.id.startsWith(p)).reduce((m, i) => Math.max(m, parseInt(i.id.slice(p.length), 10) || 0), 0);
  return p + String(max + 1).padStart(4, "0");
}
/** Import d'un lot : chaque fichier est vérifié séparément ; un refus n'empêche pas les autres. Un nom déjà présent
 *  dans la même catégorie devient une NOUVELLE VERSION (statut brouillon), jamais un écrasement. */
export function importerLot(bib: Illustration[], lot: MetaImport[], par: string, le: string): { bibliotheque: Illustration[]; ajoutees: string[]; versions: string[]; refusees: { nom: string; motifs: string[] }[] } {
  let b = bib.map(x => ({ ...x, versions: [...x.versions], historique: [...x.historique] }));
  const ajoutees: string[] = [], versions: string[] = [], refusees: { nom: string; motifs: string[] }[] = [];
  for (const m of lot) {
    const motifs = verifierImport(m, b);
    if (motifs.length) { refusees.push({ nom: m.nom || m.fichier, motifs }); continue; }
    const v: Omit<Version, "n"> = { fichier: m.fichier, sha256: m.sha256, largeur_px: m.largeur_px, hauteur_px: m.hauteur_px, source: m.source.trim(), droits: m.droits as Droits, licence_url: m.licence_url, ajoutee_le: le, statut: "brouillon",
      ...(m.outil ? { outil: m.outil.trim() } : {}), ...(m.cree_le_origine ? { cree_le_origine: m.cree_le_origine } : {}), ...(m.consigne ? { consigne: m.consigne.trim() } : {}), ...(m.restrictions ? { restrictions: m.restrictions.trim() } : {}) };
    const meme = b.find(i => i.categorie === m.categorie && norm(i.nom) === norm(m.nom));
    if (meme) { b = b.map(i => i.id === meme.id ? nouvelleVersion(i, v, par, le) : i); versions.push(meme.id); continue; }
    const id = prochainId(m.categorie as Categorie, b);
    b.push({ id, nom: m.nom.trim(), categorie: m.categorie as Categorie, public_cible: m.public_cible || "jeunesse", mots_cles: (m.mots_cles || []).map(x => x.trim()).filter(Boolean), statut: "brouillon", versions: [{ ...v, n: 1 }], version_active: null, historique: [{ le, action: "importée (v1, brouillon)", par }] });
    ajoutees.push(id);
  }
  return { bibliotheque: b, ajoutees, versions, refusees };
}
/** Nouvelle version : ajoutée à la suite (les anciennes sont conservées) ; la version ACTIVE ne change pas avant validation. */
export function nouvelleVersion(i: Illustration, v: Omit<Version, "n">, par: string, le: string): Illustration {
  const n = Math.max(0, ...i.versions.map(x => x.n)) + 1;
  return { ...i, statut: i.statut === "validee" ? "validee" : "brouillon", versions: [...i.versions, { ...v, n, statut: "brouillon" }], historique: [...i.historique, { le, action: `version ${n} ajoutée (brouillon)`, par }] };
}
/** Validation par la fondatrice uniquement ; droits commerciaux établis et image non miniature exigés. */
export function valider(i: Illustration, n: number, par: { id: string; fondatrice: boolean }, le: string): { ok: true; illustration: Illustration } | { ok: false; motif: string } {
  if (!par.fondatrice) return { ok: false, motif: "seule la fondatrice valide une illustration" };
  const v = i.versions.find(x => x.n === n); if (!v) return { ok: false, motif: "version introuvable" };
  if (!DROITS_VALIDABLES.includes(v.droits)) return { ok: false, motif: `droits non établis : ${LIBELLE_DROITS[v.droits]}` };
  if (Math.max(v.largeur_px, v.hauteur_px) < COTE_MIN_PX) return { ok: false, motif: "miniature : non validable" };
  return { ok: true, illustration: { ...i, statut: "validee", version_active: n, versions: i.versions.map(x => x.n === n ? { ...x, statut: "validee" } : x), historique: [...i.historique, { le, action: `version ${n} validée`, par: par.id }] } };
}

// ── Remplacement dans les supports ───────────────────────────────────
export type Ligne = { support_id: string; support_type: TypeSupport; action: "remplacer" | "a_republier_manuellement" | "refus_qualite"; avant: number | null; apres: number | null; motifs: string[] };
/** Plan de remplacement d'une illustration VALIDÉE : brouillons seulement, contrôle qualité au cadre réel de chaque support. */
export function planRemplacement(i: Illustration, usages: Usage[]): Ligne[] {
  const v = i.versions.find(x => x.n === i.version_active) || null;
  return usages.filter(u => u.illustration_id === i.id).map(u => {
    if (i.statut !== "validee" || !v) return { support_id: u.support_id, support_type: u.support_type, action: "refus_qualite" as const, avant: u.version, apres: null, motifs: ["illustration non validée"] };
    if (u.etat_support === "publie") return { support_id: u.support_id, support_type: u.support_type, action: "a_republier_manuellement" as const, avant: u.version, apres: u.version, motifs: ["support publié : inchangé (aucune modification silencieuse)"] };
    const q = controleImpression(v, u);
    return q.ok ? { support_id: u.support_id, support_type: u.support_type, action: "remplacer" as const, avant: u.version, apres: v.n, motifs: [] }
      : { support_id: u.support_id, support_type: u.support_type, action: "refus_qualite" as const, avant: u.version, apres: null, motifs: q.motifs };
  });
}
/** Applique un plan confirmé ; renvoie aussi le journal permettant l'annulation exacte. */
export function appliquerPlan(usages: Usage[], illustration_id: string, plan: Ligne[]): { usages: Usage[]; journal: { support_id: string; avant: number | null; apres: number | null }[] } {
  const journal: { support_id: string; avant: number | null; apres: number | null }[] = [];
  const res = usages.map(u => {
    const l = plan.find(p => p.support_id === u.support_id && u.illustration_id === illustration_id);
    if (!l || l.action !== "remplacer" || u.etat_support !== "brouillon") return u;
    journal.push({ support_id: u.support_id, avant: u.version, apres: l.apres }); return { ...u, version: l.apres };
  });
  return { usages: res, journal };
}
export function annulerPlan(usages: Usage[], illustration_id: string, journal: { support_id: string; avant: number | null; apres: number | null }[]): Usage[] {
  return usages.map(u => { const j = journal.find(x => x.support_id === u.support_id); return j && u.illustration_id === illustration_id && u.version === j.apres ? { ...u, version: j.avant } : u; });
}

// ── Recherche et synthèse ─────────────────────────────────────────
export function chercher(bib: Illustration[], q: string, categorie?: Categorie | "", statut?: Statut | ""): Illustration[] {
  const n = norm(q || "");
  return bib.filter(i => (!categorie || i.categorie === categorie) && (!statut || i.statut === statut)
    && (!n || norm(i.nom).includes(n) || i.mots_cles.some(m => norm(m).includes(n)) || i.id.toLowerCase().includes(n)));
}
export function synthese(bib: Illustration[]) {
  const par = (s: Statut) => bib.filter(i => i.statut === s).length;
  return { total: bib.length, a_produire: par("a_produire"), brouillon: par("brouillon"), pilote: par("pilote"), validee: par("validee"), refusee: par("refusee"), archivee: par("archivee") };
}
