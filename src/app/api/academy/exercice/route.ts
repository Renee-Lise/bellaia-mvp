// POST /api/academy/exercice { exercice_id, reponse } → corrigé de l'exercice pratique (22/12/2026, 0180).
// 1. Session vérifiée : fondatrice seulement ; 2. exercice lu avec SA session (RLS 0180) ; 3. la réponse doit être un vrai essai
// (règle pure) : le corrigé n'est JAMAIS envoyé avant ; 4. corrigé lu côté serveur seulement (academy_exercices_corriges :
// aucun droit navigateur). La réponse n'est pas enregistrée ici : la fondatrice choisit ensuite de la garder comme livrable.
import { NextRequest, NextResponse } from "next/server";
import { session, service, SANS_CACHE } from "@/lib/pedagoServeur";
import { reponseExerciceValide } from "@/modules/academy/regles";

export const dynamic = "force-dynamic";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(req: NextRequest) {
  const s = await session(req); if (s instanceof NextResponse) return s;
  if (!s.fondatrice) return NextResponse.json({ error: "Espace Academy réservé à la fondatrice." }, { status: 403, headers: SANS_CACHE });
  let corps: any = null; try { corps = await req.json(); } catch {}
  const id = String(corps?.exercice_id || "");
  if (!UUID.test(id)) return NextResponse.json({ error: "Demande invalide." }, { status: 400, headers: SANS_CACHE });
  const err = reponseExerciceValide(corps?.reponse);
  if (err) return NextResponse.json({ error: err }, { status: 422, headers: SANS_CACHE });
  const { data: ex, error: eE } = await s.sb.from("academy_exercices").select("id,criteres").eq("id", id).maybeSingle();
  if (eE) return NextResponse.json({ error: "Exercice illisible pour le moment." }, { status: 503, headers: SANS_CACHE });
  if (!ex) return NextResponse.json({ error: "Exercice introuvable." }, { status: 404, headers: SANS_CACHE });
  const sv = service(); if (!sv) return NextResponse.json({ error: "Corrigé indisponible sur ce serveur." }, { status: 503, headers: SANS_CACHE });
  const { data: c, error: eC } = await sv.from("academy_exercices_corriges").select("solution").eq("exercice_id", id).maybeSingle();
  if (eC) return NextResponse.json({ error: "Corrigé indisponible pour le moment." }, { status: 503, headers: SANS_CACHE });
  if (!c) return NextResponse.json({ error: "Aucun corrigé enregistré pour cet exercice." }, { status: 404, headers: SANS_CACHE });
  return NextResponse.json({ solution: c.solution, criteres: ex.criteres || null }, { headers: SANS_CACHE });
}
