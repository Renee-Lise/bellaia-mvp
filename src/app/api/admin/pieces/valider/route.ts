// Validation et numérotation d'un document comptable (facture, acompte, avoir) — contrôles CÔTÉ SERVEUR.
// L'écran n'appelle plus directement bellaia_numeroter_piece : il passe par cette route, qui :
//  1. vérifie la session (fondatrice uniquement) ;
//  2. relit le document en base (jamais les données envoyées par le navigateur) ;
//  3. applique les contrôles (champs obligatoires, Guardian/sanitaire, date réelle, continuité chronologique) ;
//  4. demande le numéro au moteur existant (bellaia_numeroter_piece : verrou de ligne + compteur atomique,
//     un document déjà numéroté renvoie son numéro, jamais un second).
// Aucun paiement, aucune écriture de caisse ou de stock, aucun envoi.
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { controlesAvantValidation } from "@/modules/admin/factureModele";

export const dynamic = "force-dynamic";
const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "", SB_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
const H = { "Cache-Control": "private, no-store, max-age=0" };
const PREFIXES: Record<string, string> = { facture: "FAC", facture_acompte: "FAA", avoir: "AV" };
const aujourdhuiCayenne = () => new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);

export async function POST(req: NextRequest) {
  const jeton = (req.headers.get("authorization") || "").replace("Bearer ", "").trim();
  if (!jeton || !SB_URL || !SB_KEY) return NextResponse.json({ error: "Connexion requise." }, { status: 401, headers: H });
  const sb = createClient(SB_URL, SB_KEY, { global: { headers: { Authorization: `Bearer ${jeton}` } }, auth: { persistSession: false } });
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: "Session expirée : reconnectez-vous." }, { status: 401, headers: H });
  const { data: profil } = await sb.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (profil?.role !== "fondatrice") return NextResponse.json({ error: "Réservé à la fondatrice." }, { status: 403, headers: H });

  let id = "";
  try { id = String((await req.json())?.id || ""); } catch { /* corps invalide */ }
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: "Document invalide." }, { status: 400, headers: H });

  const { data: p, error } = await sb.from("bellaia_pieces").select("*").eq("id", id).maybeSingle();
  if (error) return NextResponse.json({ error: "Lecture impossible : réessayez." }, { status: 502, headers: H });
  if (!p) return NextResponse.json({ error: "Document introuvable." }, { status: 404, headers: H });
  if (!PREFIXES[p.type]) return NextResponse.json({ error: "Ce document ne se valide pas ici." }, { status: 400, headers: H });
  if (p.numero) return NextResponse.json({ numero: p.numero, deja: true }, { headers: H });

  // Continuité chronologique de la série Bellaïa (les archives importées gardent leur propre numéro).
  const an = String(p.date_document || "").slice(0, 4);
  const { data: der } = await sb.from("bellaia_pieces").select("date_document").eq("type", p.type)
    .like("numero", `${PREFIXES[p.type]}-${an}-%`).order("date_document", { ascending: false }).limit(1);
  const derniere = der?.[0]?.date_document || null;

  const controles = controlesAvantValidation(p, aujourdhuiCayenne(), derniere);
  const bloquants = controles.filter(c => c.bloquant);
  if (bloquants.length) return NextResponse.json({ error: "Validation refusée par le serveur.", controles: bloquants }, { status: 422, headers: H });

  const { data: numero, error: e2 } = await sb.rpc("bellaia_numeroter_piece", { p_id: id });
  if (e2 || !numero) return NextResponse.json({ error: "Numérotation impossible : " + (e2?.message || "réponse vide") }, { status: 502, headers: H });
  const historique = [...(Array.isArray(p.historique) ? p.historique : []), { le: new Date().toISOString(), action: `Validée n° ${numero} (contrôles serveur)` }];
  await sb.from("bellaia_pieces").update({ historique }).eq("id", id);
  return NextResponse.json({ numero }, { headers: H });
}
