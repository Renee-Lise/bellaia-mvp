// Disponibilité et maintenance — lecture et écriture de la configuration enregistrée (migration 0177).
// La base n'accepte la modification que de la fondatrice ; elle incrémente la version et journalise (ajout seul).
import { sbSelect, jeton, SB_URL, SB_KEY } from "../events/eventsAtelierLib";
import { CONFIG_OUVERTE, type Config } from "../../lib/disponibiliteService";

export type LigneJournal = { le: string; par: string; action: string };

export async function lireDisponibilite(): Promise<{ config: Config; journal: LigneJournal[] }> {
  const [l] = await sbSelect<{ config: Config; version: number }>("bellaia_disponibilite", "select=config,version&id=eq.1");
  const j = await sbSelect<{ le: string; resume: string; version: number }>("bellaia_disponibilite_journal", "select=le,resume,version&order=le.desc&limit=30");
  return { config: { ...CONFIG_OUVERTE, ...(l?.config || {}), version: l?.version ?? 0 }, journal: j.map(x => ({ le: x.le, par: "fondatrice", action: `v${x.version} · ${x.resume}` })) };
}

/** Enregistre si la version lue est toujours la version en base (jamais d'écrasement d'une modification concurrente). */
export async function enregistrerDisponibilite(c: Config, versionLue: number, resume: string): Promise<"ok" | "conflit" | string> {
  const { version, ...reste } = c;
  const r = await fetch(`${SB_URL}/rest/v1/bellaia_disponibilite?id=eq.1&version=eq.${versionLue}`, {
    method: "PATCH", headers: { apikey: SB_KEY, Authorization: `Bearer ${await jeton()}`, "Content-Type": "application/json", Prefer: "return=representation" },
    body: JSON.stringify({ config: { ...reste, version: versionLue, resume } }),
  });
  if (!r.ok) { const e = await r.json().catch(() => ({})); return (e && (e.message as string)) || `erreur ${r.status}`; }
  const lignes = await r.json().catch(() => []);
  return Array.isArray(lignes) && lignes.length === 1 ? "ok" : "conflit";
}

/** État du contrôle serveur (variables d'environnement), sans aucune information interne. */
export async function lireEtatServeur(): Promise<{ actif: boolean; force: boolean } | null> {
  try { const r = await fetch("/api/disponibilite/etat", { cache: "no-store" }); return r.ok ? await r.json() : null; } catch { return null; }
}
