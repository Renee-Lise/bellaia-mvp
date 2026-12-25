// Copie privée des idées et de la veille sur l'appareil, tant que la migration 0183 (tables privées) n'a pas reçu de GO.
// Partagée par « Idées et veille » et « Import global » (même clé, même format).
import type { Idee, Veille } from "./ideesVeille";
export const CLE_INSPIRATION = "bellaia.food.inspiration.v1";
export type EtatIdee = "a_developper" | "fiche_creee" | "ecartee";
export type Memoire = { idees: Idee[]; veille: Veille[]; etats: Record<string, EtatIdee> };
export function lireMemoire(): Memoire {
  try { const m = JSON.parse(localStorage.getItem(CLE_INSPIRATION) || "null"); if (m && Array.isArray(m.idees) && Array.isArray(m.veille)) return { etats: {}, ...m }; } catch { /* copie illisible : repartir vide */ }
  return { idees: [], veille: [], etats: {} };
}
export function ecrireMemoire(m: Memoire): boolean { try { localStorage.setItem(CLE_INSPIRATION, JSON.stringify(m)); return true; } catch { return false; } }
