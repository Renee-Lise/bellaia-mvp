// POST /api/academy/quiz { lecon_id, reponses: { [quiz_id]: "A" | "B" | … } } → correction d'une tentative (22/12/2026).
// 1. Session vérifiée : fondatrice seulement (espace confidentiel, RLS 0179) ; 2. questions lues avec SA session ;
// 3. corrigé lu côté serveur seulement (academy_quiz_reponses : aucun droit navigateur) ; 4. la tentative est AJOUTÉE
// (historique jamais réécrit, nouvelle tentative toujours possible) ; 5. bonne réponse et explication renvoyées
// seulement après la soumission complète.
import { NextRequest, NextResponse } from "next/server";
import { session, service, SANS_CACHE } from "@/lib/pedagoServeur";
import { corriger } from "@/modules/academy/regles";

export const dynamic = "force-dynamic";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(req: NextRequest) {
  const s = await session(req); if (s instanceof NextResponse) return s;
  if (!s.fondatrice) return NextResponse.json({ error: "Espace Academy réservé à la fondatrice." }, { status: 403, headers: SANS_CACHE });
  let corps: any = null; try { corps = await req.json(); } catch {}
  const lecon = String(corps?.lecon_id || ""); const reponses = corps?.reponses && typeof corps.reponses === "object" ? corps.reponses : null;
  if (!UUID.test(lecon) || !reponses) return NextResponse.json({ error: "Demande invalide." }, { status: 400, headers: SANS_CACHE });
  const { data: questions, error: eQ } = await s.sb.from("academy_quiz").select("id,numero,choix").eq("lecon_id", lecon).order("numero");
  if (eQ) return NextResponse.json({ error: "Questions illisibles pour le moment." }, { status: 503, headers: SANS_CACHE });
  if (!questions?.length) return NextResponse.json({ error: "Aucun quiz pour cette leçon." }, { status: 404, headers: SANS_CACHE });
  const sv = service(); if (!sv) return NextResponse.json({ error: "Correction indisponible sur ce serveur." }, { status: 503, headers: SANS_CACHE });
  const { data: corriges, error: eC } = await sv.from("academy_quiz_reponses").select("quiz_id,reponse,explication").in("quiz_id", questions.map(q => q.id));
  if (eC) return NextResponse.json({ error: "Correction indisponible pour le moment." }, { status: 503, headers: SANS_CACHE });
  // Révision ciblée (partiel) : seules les questions répondues sont corrigées ; RIEN n'est enregistré (le score officiel ne change qu'avec un quiz complet).
  const partiel = corps?.partiel === true;
  if (partiel) { const qs = questions.filter(q => reponses[q.id] !== undefined && reponses[q.id] !== null); if (!qs.length) return NextResponse.json({ error: "Aucune réponse à corriger." }, { status: 422, headers: SANS_CACHE });
    const rp = corriger(qs, reponses, corriges || []); return NextResponse.json({ score: rp.score, sur: rp.sur, partiel: true, enregistre: false, details: rp.details }, { headers: SANS_CACHE }); }
  const r = corriger(questions, reponses, corriges || []);
  if (!r.complet) return NextResponse.json({ error: "Répondez à toutes les questions avant de soumettre.", complet: false }, { status: 422, headers: SANS_CACHE });
  const le = new Date().toISOString();   // un même instant pour toute la tentative (regroupement)
  const { error: eT } = await sv.from("academy_tentatives").insert(r.details.map(d => ({ profil_id: s.id, quiz_id: d.quiz_id, reponse: d.reponse, correcte: d.correcte, created_at: le })));
  if (eT) return NextResponse.json({ error: "Tentative non enregistrée : rien n'a été modifié." }, { status: 503, headers: SANS_CACHE });
  return NextResponse.json({ score: r.score, sur: r.sur, le, details: r.details }, { headers: SANS_CACHE });
}
