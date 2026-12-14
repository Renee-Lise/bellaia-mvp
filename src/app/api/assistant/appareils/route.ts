// Bellaïa — appareils associés aux Raccourcis iOS (réservé à la fondatrice ; 14/12/2026).
// POST   : associe un appareil → renvoie le jeton UNE SEULE FOIS (seule son empreinte SHA-256 est conservée).
// GET    : liste des appareils (sans jeton ni empreinte).
// DELETE : ?id=… révoque un appareil (immédiat).
// Nécessite la migration 0170 ; sans elle, la route répond clairement « non disponible » (jamais un faux succès).
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { createHash, randomBytes } from "crypto";
import { PREFIXE_JETON, dureeBornee, porteesValides } from "@/lib/raccourcis";

export const dynamic = "force-dynamic";
const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "", SB_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "", SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
const NS = { "Cache-Control": "no-store, max-age=0" };

async function fondatrice(req: NextRequest): Promise<{ id: string } | NextResponse> {
  const jeton = (req.headers.get("authorization") || "").replace("Bearer ", "").trim();
  if (!jeton || !SB_URL || !SB_KEY) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  const sb = createClient(SB_URL, SB_KEY, { global: { headers: { Authorization: `Bearer ${jeton}` } } });
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: "Session invalide" }, { status: 401 });
  const { data: profil } = await sb.from("profiles").select("role").eq("id", user.id).single();
  if (profil?.role !== "fondatrice") return NextResponse.json({ error: "Réservé à la fondatrice" }, { status: 403 });
  if (!SERVICE) return NextResponse.json({ error: "Configuration serveur incomplète." }, { status: 503 });
  return { id: user.id };
}
const service = () => createClient(SB_URL, SERVICE);
const indisponible = (e: any) => /bellaia_appareils/.test(String(e?.message || "")) ? NextResponse.json({ error: "Association des appareils non disponible : migration 0170 non appliquée." }, { status: 503 }) : null;

export async function GET(req: NextRequest) {
  const f = await fondatrice(req); if (f instanceof NextResponse) return f;
  const { data, error } = await service().from("bellaia_appareils").select("id,libelle,portees,cree_le,expire_le,revoque_le,dernier_usage,nb_usages").eq("user_id", f.id).order("cree_le", { ascending: false });
  if (error) return indisponible(error) || NextResponse.json({ error: "Lecture impossible." }, { status: 500 });
  return NextResponse.json({ appareils: data || [] }, { headers: NS });
}

export async function POST(req: NextRequest) {
  const f = await fondatrice(req); if (f instanceof NextResponse) return f;
  const b = await req.json().catch(() => ({}));
  const libelle = String(b?.libelle || "iPhone").trim().slice(0, 60) || "iPhone";
  const portees = porteesValides(b?.portees); const jours = dureeBornee(b?.jours);
  const jeton = PREFIXE_JETON + randomBytes(32).toString("base64url");
  const empreinte = createHash("sha256").update(jeton).digest("hex");
  const expire = new Date(Date.now() + jours * 864e5).toISOString();
  const { data, error } = await service().from("bellaia_appareils").insert({ user_id: f.id, libelle, jeton_empreinte: empreinte, portees, expire_le: expire }).select("id,libelle,portees,expire_le").single();
  if (error) return indisponible(error) || NextResponse.json({ error: "Association impossible." }, { status: 500 });
  // Le jeton n'est renvoyé qu'ici : il n'est stocké nulle part en clair et ne pourra pas être réaffiché.
  return NextResponse.json({ appareil: data, jeton, avertissement: "Copiez ce jeton dans le raccourci maintenant : il ne sera plus jamais affiché." }, { headers: NS });
}

export async function DELETE(req: NextRequest) {
  const f = await fondatrice(req); if (f instanceof NextResponse) return f;
  const id = new URL(req.url).searchParams.get("id") || "";
  if (!/^[0-9a-f-]{36}$/.test(id)) return NextResponse.json({ error: "Identifiant invalide." }, { status: 400 });
  const { data, error } = await service().from("bellaia_appareils").update({ revoque_le: new Date().toISOString() }).eq("id", id).eq("user_id", f.id).is("revoque_le", null).select("id");
  if (error) return indisponible(error) || NextResponse.json({ error: "Révocation impossible." }, { status: 500 });
  if (!data?.length) return NextResponse.json({ error: "Appareil introuvable ou déjà révoqué." }, { status: 404 });
  return NextResponse.json({ ok: true, revoque: id }, { headers: NS });
}
