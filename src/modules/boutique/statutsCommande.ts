// ═══════════════════════════════════════════════════════════
// Statuts des commandes BSH (A2-8, 12/12/2026) — règle pure, testée (tests/unit/t_statuts_commande.js).
// Principe : « payée » n'est JAMAIS déduit d'un statut saisi ou envoyé par le navigateur, uniquement d'un
// paiement dont le statut « reçu » a été écrit par le serveur après relecture chez SumUp (webhook vérifié).
// ═══════════════════════════════════════════════════════════

export type CodeStatut =
  | "en_attente_paiement" | "paiement_en_cours" | "payee" | "confirmee" | "en_preparation"
  | "disponible_retrait" | "expediee" | "terminee" | "annulee" | "remboursee";

export const LIBELLES_STATUT: Record<CodeStatut, string> = {
  en_attente_paiement: "En attente de paiement",
  paiement_en_cours: "Paiement en cours",
  payee: "Payée",
  confirmee: "Confirmée",
  en_preparation: "En préparation",
  disponible_retrait: "Disponible au retrait",
  expediee: "Expédiée",
  terminee: "Terminée",
  annulee: "Annulée",
  remboursee: "Remboursée",
};

export type PaiementLu = { statut: string | null; montant: number | string | null; created_at?: string | null; provider?: string | null };
export type ModeCommande = "carte_en_ligne" | "virement" | "au_retrait" | "inconnu";

/** Durée pendant laquelle un lien SumUp non confirmé est présenté comme « paiement en cours ». */
export const DELAI_PAIEMENT_EN_COURS_MIN = 30;

export function modeDepuisNotes(notes: string | null | undefined): ModeCommande {
  const n = String(notes || "");
  if (/règlement\s*:\s*Carte bancaire en ligne/i.test(n)) return "carte_en_ligne";
  if (/règlement\s*:\s*Virement/i.test(n)) return "virement";
  if (/règlement\s*:\s*Au retrait/i.test(n)) return "au_retrait";
  return "inconnu";
}

const norm = (s: string | null | undefined) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const cts = (v: number | string | null | undefined) => Math.round((Number(v) || 0) * 100);

export type Etat = {
  code: CodeStatut; libelle: string;
  /** Montant encaissé confirmé par SumUp (euros). */
  encaisse: number;
  /** Reste à payer (euros, jamais négatif). */
  reste: number;
  /** La cliente peut (re)lancer le paiement en ligne de CETTE commande (aucune nouvelle commande créée). */
  paiementPossible: boolean;
  detail?: string;
};

export function statutCommandeBsh(o: { statutCommande: string | null | undefined; total: number | string | null | undefined; mode: ModeCommande; paiements: PaiementLu[]; maintenant: Date }): Etat {
  const s = norm(o.statutCommande);
  const total = cts(o.total);
  const recus = o.paiements.filter(p => norm(p.statut) === "recu");
  const rembourses = o.paiements.filter(p => norm(p.statut) === "rembourse");
  const encaisse = recus.reduce((n, p) => n + cts(p.montant), 0);
  const reste = Math.max(0, total - encaisse);
  const base = { encaisse: encaisse / 100, reste: reste / 100 };
  const fin = (code: CodeStatut, paiementPossible = false, detail?: string): Etat => ({ code, libelle: LIBELLES_STATUT[code], ...base, paiementPossible, ...(detail ? { detail } : {}) });

  // 1. États terminaux saisis par Bella'Studio.
  if (/rembours/.test(s) || (rembourses.length > 0 && recus.length === 0)) return fin("remboursee");
  if (/annul/.test(s)) return fin("annulee");
  // 2. Suivi logistique saisi par Bella'Studio (ne dit rien du paiement : le détail le précise).
  const detailPaiement = encaisse > 0 && reste === 0 ? "réglée" : encaisse > 0 ? `${(encaisse / 100).toFixed(2).replace(".", ",")} € réglés` : o.mode === "au_retrait" ? "règlement au retrait" : "règlement non reçu";
  if (/livr|termin|realis/.test(s)) return fin("terminee", false, detailPaiement);
  if (/exped/.test(s)) return fin("expediee", false, detailPaiement);
  if (/retrait|disponible|pret/.test(s)) return fin("disponible_retrait", o.mode === "carte_en_ligne" && reste > 0, detailPaiement);
  if (/prepa|production/.test(s)) return fin("en_preparation", o.mode === "carte_en_ligne" && reste > 0, detailPaiement);
  // 3. Paiement : uniquement d'après les paiements confirmés par le serveur.
  if (total > 0 && encaisse >= total) return /confirm|valid/.test(s) ? fin("confirmee", false, "réglée") : fin("payee");
  if (/confirm|valid/.test(s)) return fin("confirmee", o.mode === "carte_en_ligne", detailPaiement);
  const enCours = o.paiements.some(p => norm(p.statut) === "en_attente" && p.created_at
    && o.maintenant.getTime() - new Date(p.created_at).getTime() < DELAI_PAIEMENT_EN_COURS_MIN * 60_000);
  if (enCours) return fin("paiement_en_cours", o.mode === "carte_en_ligne", encaisse > 0 ? detailPaiement : undefined);
  const echec = o.paiements.some(p => norm(p.statut) === "annule");
  return fin("en_attente_paiement", o.mode === "carte_en_ligne", echec ? "le dernier paiement n'a pas abouti : vous pouvez le reprendre" : encaisse > 0 ? detailPaiement : o.mode === "virement" ? "coordonnées de virement transmises avec la confirmation" : o.mode === "au_retrait" ? "règlement au retrait" : undefined);
}
