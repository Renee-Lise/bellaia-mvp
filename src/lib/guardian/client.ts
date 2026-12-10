// Bellaïa Guardian — lecture du rapport côté application (route /api/guardian, session de la fondatrice).
// Règle réseau : une erreur n'est jamais « 0 » ni « aucune sauvegarde » ; on garde le dernier rapport connu, daté.
import type { Rapport } from "./evaluation";

export const CLE_DERNIER_RAPPORT = "bellaia_guardian_dernier_v1";
export type Lecture = { rapport: Rapport | null; source: "direct" | "dernier_connu" | "aucune"; erreur?: string };

type Stock = { getItem(k: string): string | null; setItem(k: string, v: string): void };

export async function lireRapportGuardian(f: typeof fetch = fetch, stock: Stock | null = typeof localStorage !== "undefined" ? localStorage : null): Promise<Lecture> {
  const dernier = (): Rapport | null => { try { return JSON.parse(stock?.getItem(CLE_DERNIER_RAPPORT) || "null"); } catch { return null; } };
  let erreur = "";
  try {
    const tok = stock?.getItem("bellaia_token") || "";
    const r = await f("/api/guardian", { headers: { Authorization: `Bearer ${tok}` }, cache: "no-store" });
    if (r.ok) { const j = await r.json(); if (j?.rapport) { try { stock?.setItem(CLE_DERNIER_RAPPORT, JSON.stringify(j.rapport)); } catch { /* stockage plein */ } return { rapport: j.rapport, source: "direct" }; } erreur = "réponse vide"; }
    else erreur = r.status === 403 ? "réservé à la fondatrice" : r.status === 401 ? "session expirée" : `erreur ${r.status}`;
  } catch { erreur = "réseau indisponible"; }
  const d = dernier();
  return d ? { rapport: d, source: "dernier_connu", erreur } : { rapport: null, source: "aucune", erreur };
}
