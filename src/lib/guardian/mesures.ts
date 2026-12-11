// Mesures Guardian partagées (route /api/guardian et brief Autopilot côté serveur) — serveur uniquement.
// Lecture seule : etat/guardian.json du dépôt privé (jeton « Contents » en lecture), santé de Supabase.
import type { Mesures, EtatSauvegarde } from "./evaluation";

const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const SB_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
const DEPOT = "Renee-Lise/bellaia-sauvegardes";
const API = `https://api.github.com/repos/${DEPOT}`;

async function lireJson(url: string, jeton: string): Promise<{ code: number; json?: any; expire?: string | null }> {
  const ctrl = new AbortController(); const minuterie = setTimeout(() => ctrl.abort(), 8000);
  try {
    const r = await fetch(url, { headers: { Authorization: `Bearer ${jeton}`, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", "User-Agent": "bellaia-guardian" }, cache: "no-store", signal: ctrl.signal });
    // Date d'expiration du jeton (en-tête public de GitHub) : Guardian prévient 14 jours avant ; le jeton lui-même n'est jamais renvoyé.
    return { code: r.status, json: r.ok ? await r.json() : undefined, expire: r.headers.get("github-authentication-token-expiration") };
  } catch { return { code: 0 }; } finally { clearTimeout(minuterie); }
}

// Droit minimal : lecture du CONTENU du dépôt privé (un seul fichier, etat/guardian.json). Les exécutions et les alertes
// y sont publiées par le workflow lui-même : ni « Actions » ni « Issues » ne sont demandés au jeton.
export async function mesurerGithub(): Promise<Mesures["github"]> {
  const jeton = process.env.GUARDIAN_GITHUB_TOKEN;
  const depot = `https://github.com/${DEPOT}`;
  if (!jeton) return { etat: "jeton_absent", depot };
  const etat = await lireJson(`${API}/contents/etat/guardian.json?ref=main`, jeton);
  if (etat.code === 401 || etat.code === 403) return { etat: "refuse", code: etat.code, depot };
  if (etat.code === 404) return { etat: "ok", guardian: null, depot, jetonExpire: etat.expire || null };
  if (!etat.json?.content) return { etat: "erreur", code: etat.code || undefined, depot };
  let guardian: EtatSauvegarde | null = null;
  try { guardian = JSON.parse(Buffer.from(etat.json.content, "base64").toString("utf8")); } catch { return { etat: "erreur", depot }; }
  return { etat: "ok", guardian, depot, jetonExpire: etat.expire || null };
}

export async function mesurerSupabase(): Promise<Mesures["supabase"]> {
  if (!SB_URL || !SB_KEY) return { etat: "non_configure" };
  const t0 = Date.now(); const ctrl = new AbortController(); const minuterie = setTimeout(() => ctrl.abort(), 6000);
  try { const r = await fetch(`${SB_URL}/auth/v1/health`, { headers: { apikey: SB_KEY }, cache: "no-store", signal: ctrl.signal }); return r.ok ? { etat: "ok", latenceMs: Date.now() - t0 } : { etat: "erreur", code: r.status }; }
  catch { return { etat: "erreur" }; } finally { clearTimeout(minuterie); }
}

