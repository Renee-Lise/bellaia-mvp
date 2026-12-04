import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getSumupToken } from "@/lib/sumup";
import { critere, statutBellaia, creerLimiteur } from "@/lib/paiementsVerification";

// Vérification du statut d'un paiement SumUp (04/12/2026, correctif de sécurité).
// - Connexion obligatoire (jeton Bearer) ; sans session : 401.
// - Le paiement est lu AVEC LA SESSION de la personne : les règles d'accès de la base s'appliquent
//   (une cliente ne voit que ses propres paiements, la fondatrice voit tout). Un paiement d'un autre
//   compte répond exactement comme un paiement inexistant (404), sans rien révéler.
// - SumUp n'est interrogé que pour l'identifiant enregistré sur CE paiement (jamais un identifiant
//   fourni librement dans l'adresse).
// - La clé serveur ne sert qu'à la mise à jour du statut de ce paiement, de façon conditionnelle
//   (une seule mise à jour même si plusieurs vérifications arrivent en même temps).
// - Limitation : 20 vérifications par minute et par compte.
// Les notifications SumUp (webhook) passent par une autre route et ne sont pas concernées.
const limiteur = creerLimiteur(20, 60_000);

export async function GET(req: NextRequest) {
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") || "";
  const URL_SB = process.env.NEXT_PUBLIC_SUPABASE_URL, ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!URL_SB || !ANON) return NextResponse.json({ error: "Configuration serveur incomplète." }, { status: 503 });
  if (!token || token === ANON) return NextResponse.json({ error: "Connexion requise." }, { status: 401 });

  const sbUtilisateur = createClient(URL_SB, ANON, { global: { headers: { Authorization: `Bearer ${token}` } } });
  const { data: { user } } = await sbUtilisateur.auth.getUser();
  if (!user) return NextResponse.json({ error: "Session expirée." }, { status: 401 });
  if (!limiteur.autoriser(user.id)) return NextResponse.json({ error: "Trop de vérifications : réessayez dans une minute." }, { status: 429 });

  const { searchParams } = new URL(req.url);
  const c = critere(searchParams.get("ref"), searchParams.get("checkout_id"));
  if ("erreur" in c) return NextResponse.json({ error: c.erreur }, { status: 400 });

  // 1. Lecture sous les règles d'accès de la base (propriété vérifiée par la base elle-même)
  const { data: pmts } = await sbUtilisateur.from("payments")
    .select("id, reference, provider_ref, statut, montant, commande_id")
    .eq(c.colonne, c.valeur).order("created_at", { ascending: false }).limit(1);
  const pmt = pmts?.[0] || null;
  if (!pmt) return NextResponse.json({ statut: "introuvable" }, { status: 404 });

  // 2. Statut côté SumUp, pour l'identifiant enregistré sur ce paiement uniquement
  let statut_sumup: string | null = null;
  let montant = Number(pmt.montant) || 0;
  const sumupToken = pmt.provider_ref ? await getSumupToken() : null;
  if (sumupToken && pmt.provider_ref) {
    try {
      const r = await fetch(`https://api.sumup.com/v0.1/checkouts/${encodeURIComponent(pmt.provider_ref)}`, { headers: { Authorization: `Bearer ${sumupToken}` } });
      if (r.ok) { const d = await r.json(); statut_sumup = String(d.status || "PENDING").toUpperCase(); montant = Number(d.amount) || montant; }
    } catch { /* réseau : on renvoie l'état connu, jamais un statut inventé */ }
  }
  if (!statut_sumup) return NextResponse.json({ statut: pmt.statut, montant: pmt.montant, source: "supabase" });

  const statut = statutBellaia(statut_sumup);
  let misAJour = false;

  // 3. Mise à jour conditionnelle de CE paiement (clé serveur), puis de la commande liée si le paiement vient d'être reçu
  if (pmt.statut !== statut && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    const SB = createClient(URL_SB, process.env.SUPABASE_SERVICE_ROLE_KEY);
    const { data: modifies } = await SB.from("payments")
      .update({ statut, updated_at: new Date().toISOString(), ...(statut === "reçu" ? { date_paiement: new Date().toISOString().split("T")[0] } : {}) })
      .eq("id", pmt.id).neq("statut", statut).select("id");
    misAJour = (modifies || []).length === 1;
    if (misAJour && statut === "reçu" && pmt.commande_id) {
      const { data: cmd } = await SB.from("events_commandes").select("montant_total, acompte").eq("id", pmt.commande_id).single();
      if (cmd) {
        const nouvel_acompte = (parseFloat(cmd.acompte) || 0) + montant;
        const est_solde = nouvel_acompte >= (parseFloat(cmd.montant_total) || 0);
        await SB.from("events_commandes").update({
          acompte: nouvel_acompte, statut: est_solde ? "Réalisé" : "Acompte reçu",
          statut_pmt: est_solde ? "payé" : "acompte_reçu", updated_at: new Date().toISOString(),
        }).eq("id", pmt.commande_id);
      }
    }
  }

  return NextResponse.json({ statut, statut_sumup, montant, devise: "EUR", reference: pmt.reference, mis_a_jour: misAJour });
}
