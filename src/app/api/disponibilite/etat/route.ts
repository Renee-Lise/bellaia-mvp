import { NextResponse } from "next/server";
// État du contrôle serveur de la maintenance : deux booléens, aucune configuration, aucun secret.
export const dynamic = "force-dynamic";
export function GET() {
  return NextResponse.json({ actif: process.env.BELLAIA_DISPONIBILITE_ACTIVE === "1", force: process.env.BELLAIA_FORCE_OUVERTURE === "1" }, { headers: { "Cache-Control": "no-store" } });
}
