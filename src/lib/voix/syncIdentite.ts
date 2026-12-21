// ═══════════════════════════════════════════════════════════
// Synchronisation sécurisée de la voix officielle avec le compte (21/12/2026), SANS nouvelle migration :
// un enregistrement « préférence » dans bellaia_memoire (0162, en production), lisible et modifiable par sa seule
// propriétaire (RLS). Il est filtré de la mémoire et de la conversation (memoire.ts) : préférence technique.
// Règles : la version la plus récente (majLe) l'emporte ; réseau ou table indisponible → le choix reste sur
// l'appareil, signalé comme tel ; jamais de voix inventée ni de remplacement silencieux.
// Testé : tests/unit/t_voix_identite.js (contrôles 30 et suivants).
// ═══════════════════════════════════════════════════════════
import { lireIdentite, ecrireIdentite, type IdentiteVocale } from "./syntheseVocale";

export const PREFIXE_IDENTITE = "[identite_vocale] ";
const CHAMPS: (keyof IdentiteVocale)[] = ["voix", "vitesse", "tonalite", "volume", "expressivite", "verrouillee", "secoursAutorise", "choisieLe", "majLe" as any];
export const estPreferenceVocale = (texte?: string | null) => !!texte && texte.startsWith(PREFIXE_IDENTITE);

export function encoderIdentite(id: Partial<IdentiteVocale> & { majLe?: string | null }): string {
  const o: Record<string, unknown> = {}; for (const k of CHAMPS) if ((id as any)[k] !== undefined) o[k as string] = (id as any)[k];
  return PREFIXE_IDENTITE + JSON.stringify(o);
}
export function decoderIdentite(texte: string): (Partial<IdentiteVocale> & { majLe?: string | null }) | null {
  if (!estPreferenceVocale(texte)) return null;
  try {
    const o = JSON.parse(texte.slice(PREFIXE_IDENTITE.length)); if (!o || typeof o !== "object") return null;
    const r: Record<string, unknown> = {}; for (const k of CHAMPS) if (k in o) r[k as string] = o[k];
    if (r.voix !== null && r.voix !== undefined && typeof r.voix !== "string") return null;
    return r as any;
  } catch { return null; }
}
/** Quelle version garder : la plus récente ; une version sans date ne remplace jamais une version datée. */
export function plusRecente(local: { majLe?: string | null }, distant: { majLe?: string | null } | null): "local" | "distant" | "egal" {
  if (!distant) return "local";
  const l = Date.parse(local.majLe || "") || 0, d = Date.parse(distant.majLe || "") || 0;
  return l === d ? "egal" : l > d ? "local" : "distant";
}

export type EtatSync = { etat: "a_jour" | "envoye" | "recu" | "appareil_seul"; motif: string };
type Env = { url?: string; cle?: string; jeton?: string | null; f?: typeof fetch; stockage?: any };

/** Synchronise l'identité vocale entre l'appareil et le compte. N'écrit jamais une voix absente des deux côtés. */
export async function synchroniserIdentite(env: Env = {}): Promise<EtatSync> {
  const url = env.url ?? (process.env.NEXT_PUBLIC_SUPABASE_URL || ""); const cle = env.cle ?? (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "");
  let jeton = env.jeton; if (jeton === undefined) { try { jeton = localStorage.getItem("bellaia_token"); } catch { jeton = null; } }
  const f = env.f || fetch;
  const seul = (motif: string): EtatSync => ({ etat: "appareil_seul", motif: `Voix enregistrée sur cet appareil uniquement (${motif}).` });
  if (!url || !cle || !jeton) return seul("non connectée");
  const h = { apikey: cle, Authorization: `Bearer ${jeton}`, "Content-Type": "application/json" };
  try {
    const r = await f(`${url}/rest/v1/bellaia_memoire?select=id,texte&nature=eq.preference&texte=like.${encodeURIComponent(PREFIXE_IDENTITE.trim())}*&order=cree_le.desc&limit=1`, { headers: h });
    if (!r.ok) return seul(`synchronisation indisponible, erreur ${r.status}`);
    const lignes = await r.json(); const ligne = Array.isArray(lignes) ? lignes[0] : null;
    const distant = ligne ? decoderIdentite(ligne.texte) : null;
    const local = lireIdentite(env.stockage) as IdentiteVocale & { majLe?: string | null };
    const choix = plusRecente(local, distant);
    if (choix === "egal") return { etat: "a_jour", motif: "Voix synchronisée avec votre compte." };
    if (choix === "distant") { ecrireIdentite({ ...distant } as any, env.stockage); return { etat: "recu", motif: "Voix reprise depuis votre compte." }; }
    const corps = JSON.stringify({ nature: "preference", texte: encoderIdentite(local), source: "ecrit" });
    const w = ligne
      ? await f(`${url}/rest/v1/bellaia_memoire?id=eq.${ligne.id}`, { method: "PATCH", headers: { ...h, Prefer: "return=minimal" }, body: corps })
      : await f(`${url}/rest/v1/bellaia_memoire`, { method: "POST", headers: { ...h, Prefer: "return=minimal" }, body: corps });
    if (!w.ok) return seul(`envoi refusé, erreur ${w.status}`);
    return { etat: "envoye", motif: "Voix enregistrée sur votre compte." };
  } catch { return seul("réseau indisponible"); }
}
