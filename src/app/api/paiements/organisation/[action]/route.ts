// Paiements PAR ENTREPRISE (SumUp) — routes serveur. Fermées tant que PAIEMENTS_ORGANISATION_ACTIF ≠ "true".
// Les droits sont vérifiés côté serveur (service.ts) ; aucun montant ni statut ne vient du navigateur.
// Distinctes des routes /api/payments/sumup/* de Bella'Studio, qui n'utilisent jamais ces comptes (et inversement).
import { NextRequest, NextResponse } from "next/server";
import * as Sv from "@/lib/paiementsOrganisation/service";
import { contexte, utilisateur, UUID, indisponible } from "@/lib/paiementsOrganisation/route";

export const dynamic = "force-dynamic";
const repondre = (x: { status: number; corps: any }) => NextResponse.json(x.corps, { status: x.status });

export async function GET(req: NextRequest, { params }: { params: Promise<{ action: string }> }) {
  const { action } = await params;
  if (action !== "sumup-retour") return NextResponse.json({ code: "INCONNU" }, { status: 404 });
  const ctx = contexte(); const app = (process.env.NEXT_PUBLIC_APP_URL || "").replace(/\/$/, "");
  if (!ctx) return NextResponse.redirect(`${app}/?sumup=erreur&code=SERVEUR_NON_CONFIGURE`);
  const q = req.nextUrl.searchParams;
  const r = await Sv.retourOAuth(ctx, q.get("code"), q.get("state"), q.get("error"));
  return NextResponse.redirect(`${app}/?sumup=${r.status === 200 ? "connecte" : "erreur"}${r.corps.code ? `&code=${encodeURIComponent(r.corps.code)}` : ""}`);
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ action: string }> }) {
  const { action } = await params;
  const ctx = contexte(); if (!ctx) return indisponible();
  let b: any = {}; try { b = await req.json(); } catch { /* corps vide accepté pour la notification */ }
  if (action === "notification") return repondre(await Sv.notification(ctx, req.nextUrl.searchParams.get("c"), b));
  const u = await utilisateur(req.headers.get("authorization"));
  const org = String(b?.organisation_id || "");
  const exigerOrg = () => UUID.test(org) ? null : NextResponse.json({ code: "ORGANISATION_INVALIDE" }, { status: 400 });
  switch (action) {
    case "sumup-connecter": return exigerOrg() || repondre(await Sv.connecter(ctx, u, org, b?.encaissement === true));
    case "sumup-verifier": return exigerOrg() || repondre(await Sv.verifierConnexion(ctx, u, org));
    case "sumup-synchroniser": return exigerOrg() || repondre(await Sv.synchroniser(ctx, u, org));
    case "sumup-deconnecter": return exigerOrg() || repondre(await Sv.deconnecter(ctx, u, org));
    case "payer": {
      if (exigerOrg() || !UUID.test(String(b?.commande_id || "")) || !["total", "acompte", "solde"].includes(b?.type)) return NextResponse.json({ code: "REQUETE_INVALIDE" }, { status: 400 });
      return repondre(await Sv.creerPaiement(ctx, u, org, b.commande_id, b.type, String(b?.cle_idempotence || "")));
    }
    case "statut": return UUID.test(String(b?.operation_id || "")) ? repondre(await Sv.verifierPaiement(ctx, u, b.operation_id)) : NextResponse.json({ code: "REQUETE_INVALIDE" }, { status: 400 });
    case "rembourser-demande": {
      const c = b?.centimes == null ? null : Number(b.centimes);
      if (!UUID.test(String(b?.operation_id || "")) || (c != null && !Number.isInteger(c))) return NextResponse.json({ code: "REQUETE_INVALIDE" }, { status: 400 });
      return repondre(await Sv.demanderRemboursement(ctx, u, b.operation_id, c, String(b?.cle_idempotence || ""), typeof b?.motif === "string" ? b.motif.slice(0, 300) : null));
    }
    case "rembourser-confirmer": return UUID.test(String(b?.demande_id || "")) ? repondre(await Sv.confirmerRemboursement(ctx, u, b.demande_id, String(b?.confirmation || ""))) : NextResponse.json({ code: "REQUETE_INVALIDE" }, { status: 400 });
    default: return NextResponse.json({ code: "INCONNU" }, { status: 404 });
  }
}
