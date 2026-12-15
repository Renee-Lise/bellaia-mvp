// POST /api/pedago/gscp/verifier { exercice: uuid, reponse } → { resultat: boolean[] | null, etat }
// 1. L'exercice doit être visible par la personne (sa session, RLS 0172) ; 2. le corrigé est lu côté serveur seulement ;
// 3. seule une liste vrai/faux est renvoyée (jamais la réponse attendue) ; 4. la progression est enregistrée pour
// la personne elle-même, sans autre donnée. Écriture, oral, dictée : pas de correction automatique (resultat null).
import { NextRequest, NextResponse } from "next/server";
import { session, service, indisponible, SANS_CACHE } from "@/lib/pedagoServeur";
import { verifierReponse } from "@/modules/editions/gscp/regles";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const s = await session(req); if (s instanceof NextResponse) return s;
  const b = await req.json().catch(() => ({}));
  const id = String(b?.exercice || "");
  if (!/^[0-9a-f-]{36}$/.test(id) || JSON.stringify(b?.reponse ?? null).length > 4000) return NextResponse.json({ error: "Demande invalide." }, { status: 400, headers: SANS_CACHE });
  const { data: ex, error } = await s.sb.from("pedago_exercices").select("id,type,mode").eq("id", id).maybeSingle();
  if (error) return indisponible(error) || NextResponse.json({ error: "Lecture impossible." }, { status: 500, headers: SANS_CACHE });
  if (!ex) return NextResponse.json({ error: "Exercice introuvable." }, { status: 404, headers: SANS_CACHE });
  if (ex.mode !== "interactif") return NextResponse.json({ resultat: null, etat: "observe", message: "Cet exercice se vérifie avec l'adulte." }, { headers: SANS_CACHE });
  const sv = service(); if (!sv) return NextResponse.json({ error: "Vérification momentanément indisponible." }, { status: 503, headers: SANS_CACHE });
  const { data: c } = await sv.from("pedago_corriges").select("corrige").eq("exercice_id", id).maybeSingle();
  const resultat = c ? verifierReponse(ex.type, c.corrige, b?.reponse) : null;
  if (!resultat) return NextResponse.json({ resultat: null, etat: "observe", message: "Cet exercice se vérifie avec l'adulte." }, { headers: SANS_CACHE });
  const etat = resultat.every(Boolean) ? "reussi" : "a_revoir";
  await s.sb.from("pedago_progressions").insert({ exercice_id: id, resultat, etat }); // échec silencieux : la vérification reste valable
  return NextResponse.json({ resultat, etat }, { headers: SANS_CACHE });
}
