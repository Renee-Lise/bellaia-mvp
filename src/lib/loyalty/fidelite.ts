// ═══════════════════════════════════════════════════════════
// Bellaïa Loyalty — « Le privilège d'être fidèle ». Moteur commun (règles pures, sans IA, sans réseau).
// Réutilise : bellaia_reductions (coupons/codes), member_benefits (avantages par niveau), bsh_rewards_* (animations
// avec validations), bellaia_notifications, consentements du CRM, moteur de caisse POS (src/lib/pos/caisse.ts).
// Principes :
//  • un point n'existe que s'il vient d'un montant RÉELLEMENT encaissé et éligible (jamais d'un simple scan) ;
//  • journal en ajout seul : gains, annulations, utilisations, ajustements justifiés — jamais de modification ;
//  • idempotence par RÉFÉRENCE DE PAIEMENT (pas par source) : webhook + caisse pour le même paiement = un seul gain ;
//  • aucun gain monétaire retirable ; les animations aléatoires sont gratuites et tirées côté serveur ;
//  • isolation par entreprise ; BSH confidentiel (rien de lisible sur un écran verrouillé) ; jeunesse et adulte séparés.
// ═══════════════════════════════════════════════════════════

export type TypeProgramme = "tampons" | "points" | "niveaux" | "avantages" | "abonnement";
export type StatutProgramme = "brouillon" | "valide" | "actif" | "suspendu" | "archive";
export type Niveau = { nom: string; seuil: number; avantages?: string[] };
export type Programme = {
  id: string; entreprise: string; pole: string; nom: string; type: TypeProgramme; statut: StatutProgramme;
  public: "adulte" | "tout_public" | "jeunesse_parents";
  /** points par euro encaissé éligible (type points / niveaux) */ pointsParEuro?: number;
  /** tampons par passage éligible et nombre requis pour la récompense (type tampons) */ tamponsParPassage?: number; tamponsRequis?: number;
  minimumEligible?: number;            // centimes
  categoriesEligibles?: string[] | null; // ex. ["onglerie"] ; null = toutes
  niveaux?: Niveau[];
  bienvenue?: number;                  // points ou tampons offerts à l'inscription
  expirationMois?: number | null;
};

export const PROGRAMMES_MODELES: Omit<Programme, "id" | "statut">[] = [
  { entreprise: "Bella'Studio", pole: "STUDIO", nom: "Bella'Studio Privilege", type: "points", public: "tout_public", pointsParEuro: 1 },
  { entreprise: "Bella'Studio", pole: "ODYSSEE", nom: "Bella'Odyssée Beauty Privilege — Onglerie", type: "tampons", public: "tout_public", tamponsParPassage: 1, tamponsRequis: 10, categoriesEligibles: ["onglerie"] },
  { entreprise: "Bella'Studio", pole: "ODYSSEE", nom: "Bella'Odyssée Beauty Privilege — Extensions de cils", type: "tampons", public: "tout_public", tamponsParPassage: 1, tamponsRequis: 8, categoriesEligibles: ["cils"] },
  { entreprise: "Bella'Studio", pole: "ODYSSEE", nom: "Bella'Odyssée Beauty Privilege — Soins", type: "points", public: "tout_public", pointsParEuro: 1, categoriesEligibles: ["soins"] },
  { entreprise: "Bella'Studio", pole: "BSH", nom: "Bella'Secret Home Members", type: "niveaux", public: "adulte", pointsParEuro: 1, niveaux: [{ nom: "Members", seuil: 0 }, { nom: "Gold", seuil: 500 }, { nom: "Diamond", seuil: 1500 }] },
  { entreprise: "Bella'Studio", pole: "FOOD", nom: "Bella'Food Gourmet Club", type: "points", public: "tout_public", pointsParEuro: 1 },
  { entreprise: "Bella'Studio", pole: "EDITIONS", nom: "Bella'Studio Éditions — Cercle des lecteurs", type: "points", public: "jeunesse_parents", pointsParEuro: 1 },
  { entreprise: "Bella'Studio", pole: "EVENTS", nom: "Bella'Events Exclusive Member", type: "avantages", public: "tout_public" },
  { entreprise: "Vil'Dor Pâtisse", pole: "VILDOR", nom: "Vil'Dor Pâtisse", type: "tampons", public: "tout_public", tamponsParPassage: 1, tamponsRequis: 10 },
  { entreprise: "Vilo'Assistance", pole: "VILO", nom: "Vilo'Assistance", type: "avantages", public: "tout_public" },
];
/** Tous les programmes et récompenses naissent en brouillon : rien n'est proposé aux clientes avant validation. */
export const nouveauProgramme = (m: Omit<Programme, "id" | "statut">, id: string): Programme => ({ ...m, id, statut: "brouillon" });

// ── Transactions et gains ──
export type Transaction = {
  referencePaiement: string;     // identifiant unique du paiement (caisse, SumUp, Stripe…) : clé d'idempotence
  entreprise: string; statut: "confirme" | "en_attente" | "echoue" | "rembourse";
  montantEncaisse: number;       // centimes RÉELLEMENT encaissés pour ce paiement (acompte, partiel ou solde)
  lignes?: { categorie?: string | null; montant: number }[]; // ventilation éligible (après remises)
};

export function gainPour(p: Programme, t: Transaction): { valeur: number; motif: string } {
  if (p.statut !== "actif") return { valeur: 0, motif: "Programme non actif (brouillon ou suspendu)" };
  if (t.entreprise !== p.entreprise) return { valeur: 0, motif: "Autre entreprise : isolation des programmes" };
  if (t.statut !== "confirme") return { valeur: 0, motif: "Paiement non confirmé" };
  if (!Number.isInteger(t.montantEncaisse) || t.montantEncaisse <= 0) return { valeur: 0, motif: "Aucun montant encaissé" };
  const eligible = p.categoriesEligibles?.length
    ? Math.min((t.lignes || []).filter(l => l.categorie && p.categoriesEligibles!.includes(l.categorie)).reduce((s, l) => s + l.montant, 0), t.montantEncaisse)
    : t.montantEncaisse;
  if (eligible <= 0) return { valeur: 0, motif: "Aucune ligne éligible au programme" };
  if (p.minimumEligible && eligible < p.minimumEligible) return { valeur: 0, motif: "Montant éligible sous le minimum" };
  if (p.type === "tampons") return { valeur: p.tamponsParPassage || 1, motif: "Passage éligible" };
  if (p.type === "points" || p.type === "niveaux") return { valeur: Math.floor((eligible / 100) * (p.pointsParEuro || 0)), motif: `${(eligible / 100).toFixed(2)} € éligibles` };
  return { valeur: 0, motif: "Programme d'avantages : pas de cumul" };
}

// ── Journal (ajout seul) ──
export type TypeMouvement = "bienvenue" | "gain" | "annulation" | "utilisation" | "ajustement" | "expiration" | "parrainage";
export type Mouvement = { carte: string; programme: string; type: TypeMouvement; valeur: number; reference: string; auteur: string; motif?: string | null; le: string };

/** Clé d'idempotence : un gain par (programme, référence de paiement), QUELLE QUE SOIT la source (webhook, caisse…). */
export const cleIdempotence = (m: Pick<Mouvement, "programme" | "type" | "reference">) => `${m.programme}|${m.type}|${m.reference}`;

export function enregistrer(journal: Mouvement[], m: Mouvement, droits: { ajustement?: boolean } = {}): { journal: Mouvement[]; ajoute: boolean; refus: string | null } {
  if (!Number.isInteger(m.valeur)) return { journal, ajoute: false, refus: "Valeur entière attendue" };
  if (m.type === "ajustement") {
    if (!droits.ajustement) return { journal, ajoute: false, refus: "Ajustement manuel réservé aux personnes autorisées" };
    if (!m.motif || m.motif.trim().length < 5) return { journal, ajoute: false, refus: "Ajustement : justification obligatoire" };
  }
  if (["gain", "bienvenue", "parrainage"].includes(m.type) && m.valeur <= 0) return { journal, ajoute: false, refus: "Un gain doit être positif" };
  if (["utilisation", "annulation", "expiration"].includes(m.type) && m.valeur >= 0) return { journal, ajoute: false, refus: "Une utilisation ou une annulation doit être négative" };
  if (journal.some(x => cleIdempotence(x) === cleIdempotence(m))) return { journal, ajoute: false, refus: null }; // déjà enregistré : ignoré sans erreur
  if (m.type === "utilisation" && solde(journal, m.carte, m.programme) + m.valeur < 0) return { journal, ajoute: false, refus: "Solde insuffisant" };
  return { journal: [...journal, m], ajoute: true, refus: null };
}

export const solde = (j: Mouvement[], carte: string, programme: string) => j.filter(m => m.carte === carte && m.programme === programme).reduce((s, m) => s + m.valeur, 0);

/** Remboursement : annule la part des points correspondant au montant remboursé (arrondi en faveur de l'entreprise).
 *  Si les points ont déjà été utilisés, le solde peut devenir négatif : les récompenses sont alors bloquées. */
export function annulationPour(journal: Mouvement[], programme: string, referencePaiement: string, montantPaiement: number, montantRembourse: number) {
  const gain = journal.find(m => m.programme === programme && m.type === "gain" && m.reference === referencePaiement);
  if (!gain || montantPaiement <= 0 || montantRembourse <= 0) return 0;
  const deja = -journal.filter(m => m.programme === programme && m.type === "annulation" && m.reference.startsWith(referencePaiement + "#")).reduce((s, m) => s + m.valeur, 0);
  const cible = Math.ceil(gain.valeur * Math.min(montantRembourse, montantPaiement) / montantPaiement);
  return -Math.max(Math.min(cible, gain.valeur) - deja, 0);
}

export function niveauDe(p: Programme, pointsCumules: number): Niveau | null {
  const n = [...(p.niveaux || [])].sort((a, b) => b.seuil - a.seuil).find(x => pointsCumules >= x.seuil);
  return n || null;
}
export const recompenseAtteinte = (p: Programme, s: number) => p.type === "tampons" && !!p.tamponsRequis && s >= p.tamponsRequis;

// ── QR codes ──
/** QR public d'inscription : identifiant du programme uniquement. QR individuel : jeton aléatoire OPAQUE (aucune donnée
 *  personnelle), dont seule l'empreinte est conservée en base ; un jeton perdu se révoque et se remplace. */
export const PREFIXE_CARTE = "BLY1.";
export const qrInscription = (origine: string, programmeId: string) => `${origine}/fidelite/rejoindre/${encodeURIComponent(programmeId)}`;
export function jetonCarte(aleatoire: Uint8Array): string {
  if (aleatoire.length < 16) throw new Error("16 octets aléatoires minimum");
  const a = "ABCDEFGHJKMNPQRSTVWXYZ23456789"; // sans caractères ambigus
  return PREFIXE_CARTE + Array.from(aleatoire).map(b => a[b % a.length]).join("");
}
export const formatJetonValide = (s: string) => /^BLY1\.[ABCDEFGHJKMNPQRSTVWXYZ23456789]{16,64}$/.test(s);

/** Un scan seul n'attribue jamais rien : il ouvre une fenêtre courte, liée à UNE transaction confirmée. */
export function peutCrediterApresScan(scan: { le: string; carte: string; operateur: string }, t: Transaction, maintenant: Date, fenetreSecondes = 300) {
  const age = (maintenant.getTime() - new Date(scan.le).getTime()) / 1000;
  if (age < 0 || age > fenetreSecondes) return { ok: false, motif: "Scan expiré : scanner de nouveau" };
  if (t.statut !== "confirme") return { ok: false, motif: "Aucune transaction confirmée à rattacher" };
  return { ok: true, motif: "" };
}

// ── Animations (ticket à gratter, roue des privilèges) ──
export type Lot = { id: string; libelle: string; probabilite: number; stock: number; valeurCommerciale: number; monetaireRetirable?: boolean };
/** Tirage contrôlé côté serveur avec un aléa fourni par le serveur (0 ≤ alea < 1). Stock épuisé = lot exclu ;
 *  aucun lot monétaire retirable ; participation gratuite (aucune mise). */
export function tirer(lots: Lot[], alea: number): Lot | null {
  if (lots.some(l => l.monetaireRetirable)) throw new Error("Lot monétaire retirable interdit (pas de jeu d'argent)");
  if (!(alea >= 0 && alea < 1)) throw new Error("aléa serveur invalide");
  const dispo = lots.filter(l => l.stock > 0 && l.probabilite > 0);
  const total = lots.reduce((s, l) => s + Math.max(l.probabilite, 0), 0);
  if (total > 1 + 1e-9) throw new Error("probabilités supérieures à 100 %");
  let cumul = 0;
  for (const l of dispo) { cumul += l.probabilite; if (alea < cumul) return l; }
  return null; // perdu (ou lot tiré épuisé : jamais remplacé par un autre lot)
}
export function participationAutorisee(dernieres: string[], maintenant: Date, frequenceHeures: number, plafondTotal: number) {
  if (dernieres.length >= plafondTotal) return { ok: false, motif: "Nombre maximal de participations atteint" };
  const derniere = dernieres.map(d => new Date(d).getTime()).sort((a, b) => b - a)[0];
  if (derniere && maintenant.getTime() - derniere < frequenceHeures * 3600_000) return { ok: false, motif: "Participation déjà effectuée sur la période" };
  return { ok: true, motif: "" };
}

// ── Automatisations : envoi autorisé ? ──
export type Canal = "notification" | "email" | "sms";
export type Destinataire = { consentements: Partial<Record<Canal, boolean>>; desabonne?: boolean; envoisRecents: string[] };
export type Regle = { active: boolean; canal: Canal; heureDebut: number; heureFin: number; joursFermes: number[]; plafondParSemaine: number; delaiMinHeures: number };
export function envoiAutorise(r: Regle, d: Destinataire, maintenant: Date): { ok: boolean; motif: string } {
  if (!r.active) return { ok: false, motif: "Règle suspendue par la fondatrice" };
  if (d.desabonne) return { ok: false, motif: "Désabonnement" };
  if (!d.consentements[r.canal]) return { ok: false, motif: `Pas de consentement pour le canal ${r.canal}` };
  if (r.joursFermes.includes(maintenant.getDay())) return { ok: false, motif: "Jour de fermeture" };
  const h = maintenant.getHours();
  if (h < r.heureDebut || h >= r.heureFin) return { ok: false, motif: "Hors des horaires autorisés" };
  const t = maintenant.getTime(), sem = d.envoisRecents.filter(x => t - new Date(x).getTime() < 7 * 86400_000);
  if (sem.length >= r.plafondParSemaine) return { ok: false, motif: "Plafond hebdomadaire atteint" };
  if (sem.some(x => t - new Date(x).getTime() < r.delaiMinHeures * 3600_000)) return { ok: false, motif: "Envoi trop rapproché" };
  return { ok: true, motif: "" };
}

/** Texte de notification : BSH ne révèle rien sur un écran verrouillé ni à un autre pôle. */
export function texteNotification(pole: string, detail: string): { titre: string; corps: string } {
  if (pole === "BSH") return { titre: "Bellaïa", corps: "Vous avez une nouvelle information dans votre espace privé." };
  return { titre: "Bellaïa Loyalty", corps: detail };
}

/** Séparation adulte / jeunesse : un programme adulte n'est jamais proposé dans un espace jeunesse, et inversement. */
export function programmeVisible(p: Programme, espace: "adulte" | "jeunesse" | "general", adulteVerifie: boolean) {
  if (p.statut !== "actif") return false;
  if (p.public === "adulte") return espace === "adulte" && adulteVerifie;
  if (p.public === "jeunesse_parents") return espace !== "adulte";
  return espace !== "adulte" || adulteVerifie;
}
