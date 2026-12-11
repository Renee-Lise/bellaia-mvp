// GET /api/bsh/commandes/mes-commandes : historique des commandes BSH de la cliente connectée (A2-8, 12/12/2026).
// • Identité prise du jeton ; seules les commandes créées par CETTE cliente sont lues (isolement entre clientes).
// • Le statut de paiement est déduit des paiements écrits par le serveur après relecture chez SumUp
//   (statutCommandeBsh) : jamais du navigateur. Aucun lien de paiement, identifiant SumUp ni donnée interne renvoyé.
import { NextRequest, NextResponse } from "next/server";
import { statutCommandeBsh, modeDepuisNotes, type PaiementLu } from "@/modules/boutique/statutsCommande";
import { carteEnLigneBshAutorisee } from "@/modules/boutique/commandeBsh";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const { createClient } = await import("@supabase/supabase-js");
  const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!; const SB_ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return NextResponse.json({ error: "Historique indisponible : configuration serveur incomplète." }, { status: 503 });
  const jeton = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "").trim();
  if (!jeton || jeton === SB_ANON) return NextResponse.json({ error: "Connectez-vous.", code: "NON_CONNECTE" }, { status: 401 });
  const sbAuth = createClient(SB_URL, SB_ANON, { global: { headers: { Authorization: `Bearer ${jeton}` } } });
  const { data: { user } } = await sbAuth.auth.getUser();
  if (!user) return NextResponse.json({ error: "Session expirée : reconnectez-vous.", code: "NON_CONNECTE" }, { status: 401 });

  const SB = createClient(SB_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
  const { data: cmds, error } = await SB.from("bellaia_commandes").select("id,reference,statut,total,lignes,notes,created_at")
    .eq("bu", "BSH").eq("created_by", user.id).order("created_at", { ascending: false }).limit(50);
  if (error) return NextResponse.json({ error: "Historique illisible pour le moment." }, { status: 503 });
  const ids = (cmds || []).map((c: any) => c.id);
  let paiements: any[] = [];
  if (ids.length) {
    const { data: p, error: eP } = await SB.from("payments").select("commande_id,statut,montant,created_at,provider").in("commande_id", ids);
    if (eP) return NextResponse.json({ error: "Statut des paiements illisible pour le moment." }, { status: 503 });
    paiements = p || [];
  }
  const maintenant = new Date();
  const commandes = (cmds || []).map((c: any) => {
    const mode = modeDepuisNotes(c.notes);
    const etat = statutCommandeBsh({ statutCommande: c.statut, total: c.total, mode, paiements: paiements.filter(p => p.commande_id === c.id) as PaiementLu[], maintenant });
    return { id: c.id, reference: c.reference, total: Number(c.total), lignes: c.lignes, created_at: c.created_at, mode, ...etat, paiementPossible: etat.paiementPossible && carteEnLigneBshAutorisee() };
  });
  return NextResponse.json({ ok: true, commandes });
}
