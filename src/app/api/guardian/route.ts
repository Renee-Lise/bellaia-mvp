// Bellaïa Guardian — état des sauvegardes et des services, réservé à la fondatrice (lecture seule).
// Sources : dépôt PRIVÉ bellaia-sauvegardes (etat/guardian.json, exécutions, alertes) via un jeton GitHub à granularité
// fine, droit « Contents » en LECTURE SEULE (GUARDIAN_GITHUB_TOKEN, variable serveur, jamais renvoyée) ; santé de Supabase ; version servie.
// Aucun secret, aucune donnée personnelle, aucune archive n'est lue ni renvoyée : seulement des indicateurs et des liens.
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { evaluer, type Mesures } from "@/lib/guardian/evaluation";
import { mesurerGithub, mesurerSupabase } from "@/lib/guardian/mesures";

export const dynamic = "force-dynamic";
const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const SB_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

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
