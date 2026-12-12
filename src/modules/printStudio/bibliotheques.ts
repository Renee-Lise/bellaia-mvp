// ═══════════════════════════════════════════════════════════
// Bellaïa Print Studio — bibliothèques graphiques par entreprise.
// Source des identités : src/design/marques.ts (palettes et logos existants, jamais dupliqués ici).
// Une marque sans identité enregistrée N'EST PAS fusionnée avec une autre : elle est listée « identité à
// confirmer » (aucun logo, aucune palette inventés).
// ═══════════════════════════════════════════════════════════
import { MARQUES } from "../../design/marques";

export type Bibliotheque = { code: string; nom: string; rattachement: string | null; identite: "enregistree" | "a_confirmer"; jeunesse?: boolean; adulte?: boolean; phase: 1 | 2 | 3 };

/** Logos officiels retrouvés dans les ressources existantes, hors du registre des palettes (recherche du 12/12/2026). */
export const LOGOS_RETROUVES: Record<string, string> = { BSH_MEMBERS: "/bsh-members-logo.png", BSH: "/bsh-logo.png" };
const B = (code: string, nom: string, rattachement: string | null, phase: 1 | 2 | 3): Bibliotheque => {
  const m = MARQUES[code];
  return { code, nom, rattachement, identite: m || LOGOS_RETROUVES[code] ? "enregistree" : "a_confirmer", jeunesse: m?.jeunesse, adulte: m?.adulte || code.startsWith("BSH"), phase };
};

export const BIBLIOTHEQUES: Bibliotheque[] = [
  B("BSH", "Bella'Secret Home", null, 1),
  B("BSH_MEMBERS", "BSH Members", "Bella'Secret Home", 1),
  B("BSH_EDIT", "BSH Edit", "Bella'Secret Home", 3),
  B("ODYSSEE", "Bella'Odyssée", null, 1),
  B("FOOD", "Bella'Food", null, 1),
  B("EDITIONS", "Bella'Studio Éditions", null, 1),
  B("MOTIPY", "Mo Ti-Péyi", "Bella'Studio Éditions", 1),
  B("TICOLIBRI", "Ti-Colibri", "Bella'Studio Éditions", 1),
  B("PTITLION", "Le P'tit Lion", "Bella'Studio Éditions", 1),
  B("TICODE", "Ti-Code Guyane", "Bella'Studio Éditions", 1),
  B("ODYSSEE_GUYANE", "L'Odyssée Guyanaise", "Bella'Studio Éditions", 1),
  B("STUDIO", "Bella'Studio", null, 2),
  B("VILDOR", "Vil'Dor Pâtisse", null, 2),
  B("SWEET_FOOD", "Bella'Sweet Food", null, 2),
  B("EVENTS", "Bella'Events", null, 2),
  B("VILO", "Vilo'Assistance", null, 2),
  B("INVEST", "BellaInvest", null, 2),
  B("STRUCTURE", "Bella'Structure", null, 2),
];

/** BSH Edit (adulte) et la jeunesse ne partagent jamais une collection. */
export function collectionCompatible(a: string, b: string): boolean {
  const x = BIBLIOTHEQUES.find(k => k.code === a), y = BIBLIOTHEQUES.find(k => k.code === b);
  const adulte = (k?: Bibliotheque) => !!k && (k.adulte || k.code.startsWith("BSH"));
  const jeune = (k?: Bibliotheque) => !!k && !!k.jeunesse;
  return !((adulte(x) && jeune(y)) || (adulte(y) && jeune(x)));
}
