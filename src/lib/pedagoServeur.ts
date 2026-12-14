// Cahiers pédagogiques : outils communs des routes serveur (14/12/2026).
// La session de la personne est toujours vérifiée ; les lectures « publiques » passent par SA session (la RLS de 0172
// filtre : brouillons visibles par la fondatrice seule). La clé de service n'est utilisée que côté serveur, pour lire
// un corrigé ou signer un lien, APRÈS ce contrôle. Elle n'est jamais envoyée au navigateur.
import { NextRequest, NextResponse } from "next/server";
import { createClient, SupabaseClient } from "@supabase/supabase-js";

const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "", SB_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "", SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
export const SANS_CACHE = { "Cache-Control": "private, no-store, max-age=0" };
export const COMPARTIMENT = "pedago-cahiers";

export type Session = { id: string; fondatrice: boolean; sb: SupabaseClient };

export async function session(req: NextRequest): Promise<Session | NextResponse> {
  const jeton = (req.headers.get("authorization") || "").replace("Bearer ", "").trim();
  if (!jeton || !SB_URL || !SB_KEY) return NextResponse.json({ error: "Connexion requise." }, { status: 401, headers: SANS_CACHE });
  const sb = createClient(SB_URL, SB_KEY, { global: { headers: { Authorization: `Bearer ${jeton}` } }, auth: { persistSession: false } });
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: "Session expirée : reconnectez-vous." }, { status: 401, headers: SANS_CACHE });
  const { data: profil } = await sb.from("profiles").select("role").eq("id", user.id).maybeSingle();
  return { id: user.id, fondatrice: profil?.role === "fondatrice", sb };
}

export const service = (): SupabaseClient | null => (SB_URL && SERVICE ? createClient(SB_URL, SERVICE, { auth: { persistSession: false } }) : null);

/** Table absente (0172 non appliquée) : réponse honnête, jamais une liste vide présentée comme réelle. */
export function indisponible(e: any): NextResponse | null {
  const m = String(e?.message || e?.code || "");
  if (/pedago_|does not exist|42P01|PGRST205/.test(m)) return NextResponse.json({ error: "Cahiers pédagogiques non disponibles sur ce serveur : migration 0172 non appliquée.", indisponible: true }, { status: 503, headers: SANS_CACHE });
  return null;
}
