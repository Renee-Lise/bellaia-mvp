// Bellaïa Guardian — état des sauvegardes et des services, réservé à la fondatrice (lecture seule).
// Sources : dépôt PRIVÉ bellaia-sauvegardes (etat/guardian.json, exécutions, alertes) via un jeton GitHub à granularité
// fine en LECTURE SEULE (GUARDIAN_GITHUB_TOKEN, variable serveur, jamais renvoyée) ; santé de Supabase ; version servie.
// Aucun secret, aucune donnée personnelle, aucune archive n'est lue ni renvoyée : seulement des indicateurs et des liens.
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { evaluer, type Mesures, type EtatSauvegarde } from "@/lib/guardian/evaluation";

export const dynamic = "force-dynamic";
const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const SB_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
const DEPOT = "Renee-Lise/bellaia-sauvegardes";
const API = `https://api.github.com/repos/${DEPOT}`;

async function lireJson(url: string, jeton: string): Promise<{ code: number; json?: any }> {
  const ctrl = new AbortController(); const minuterie = setTimeout(() => ctrl.abort(), 8000);
  try {
    const r = await fetch(url, { headers: { Authorization: `Bearer ${jeton}`, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", "User-Agent": "bellaia-guardian" }, cache: "no-store", signal: ctrl.signal });
    return { code: r.status, json: r.ok ? await r.json() : undefined };
  } catch { return { code: 0 }; } finally { clearTimeout(minuterie); }
}

async function mesurerGithub(): Promise<Mesures["github"]> {
  const jeton = process.env.GUARDIAN_GITHUB_TOKEN;
  if (!jeton) return { etat: "jeton_absent", depot: `https://github.com/${DEPOT}` };
  const [etat, runs, issues] = await Promise.all([
    lireJson(`${API}/contents/etat/guardian.json?ref=main`, jeton),
    lireJson(`${API}/actions/workflows/sauvegarde.yml/runs?per_page=8`, jeton),
    lireJson(`${API}/issues?labels=sauvegarde&state=open&per_page=20`, jeton),
  ]);
  if (runs.code === 401 || runs.code === 403 || runs.code === 404) return { etat: "refuse", code: runs.code, depot: `https://github.com/${DEPOT}` };
  if (!runs.json) return { etat: "erreur", code: runs.code || undefined, depot: `https://github.com/${DEPOT}` };
  let guardian: EtatSauvegarde | null = null;
  if (etat.json?.content) { try { guardian = JSON.parse(Buffer.from(etat.json.content, "base64").toString("utf8")); } catch { guardian = null; } }
  const executions = (runs.json.workflow_runs || []).map((r: any) => ({ evenement: r.event, date: r.created_at, conclusion: r.conclusion, url: r.html_url }));
  return { etat: "ok", guardian, executions, alertesOuvertes: Array.isArray(issues.json) ? issues.json.filter((i: any) => !i.pull_request).length : null, depot: `https://github.com/${DEPOT}` };
}

async function mesurerSupabase(): Promise<Mesures["supabase"]> {
  if (!SB_URL || !SB_KEY) return { etat: "non_configure" };
  const t0 = Date.now(); const ctrl = new AbortController(); const minuterie = setTimeout(() => ctrl.abort(), 6000);
  try { const r = await fetch(`${SB_URL}/auth/v1/health`, { headers: { apikey: SB_KEY }, cache: "no-store", signal: ctrl.signal }); return r.ok ? { etat: "ok", latenceMs: Date.now() - t0 } : { etat: "erreur", code: r.status }; }
  catch { return { etat: "erreur" }; } finally { clearTimeout(minuterie); }
}

export async function GET(req: NextRequest) {
  const jeton = (req.headers.get("authorization") || "").replace("Bearer ", "").trim();
  if (!jeton || !SB_URL || !SB_KEY) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  const sb = createClient(SB_URL, SB_KEY, { global: { headers: { Authorization: `Bearer ${jeton}` } } });
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: "Session invalide" }, { status: 401 });
  const { data: profil } = await sb.from("profiles").select("role").eq("id", user.id).single();
  if (profil?.role !== "fondatrice") return NextResponse.json({ error: "Réservé à la fondatrice" }, { status: 403 });

  const [github, supabase] = await Promise.all([mesurerGithub(), mesurerSupabase()]);
  const mesures: Mesures = {
    maintenant: new Date().toISOString(), github, supabase,
    version: { version: process.env.NEXT_PUBLIC_VERSION_APP || null, date: process.env.NEXT_PUBLIC_VERSION_DATE || null, commit: process.env.VERCEL_GIT_COMMIT_SHA || null, environnement: process.env.VERCEL_ENV || null },
    vercel: { etat: "non_configure" },
  };
  return NextResponse.json({ rapport: evaluer(mesures) }, { headers: { "Cache-Control": "no-store, max-age=0" } });
}
