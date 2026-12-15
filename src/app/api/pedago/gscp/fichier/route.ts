// GET /api/pedago/gscp/fichier?fiche=001 | ?cahier=complet | ?cahier=corriges → { url } (lien signé de 2 minutes).
// Fiche : visible par la personne (RLS 0172 : publiée, ou fondatrice). Cahier complet : collection publiée, ou fondatrice.
// Corrigés et guide adulte : fondatrice seulement dans cette V1. Les fichiers restent dans un compartiment PRIVÉ.
import { NextRequest, NextResponse } from "next/server";
import { session, service, indisponible, SANS_CACHE, COMPARTIMENT } from "@/lib/pedagoServeur";
import { COLLECTION_ID } from "@/modules/editions/gscp/regles";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const s = await session(req); if (s instanceof NextResponse) return s;
  const u = new URL(req.url); const fiche = u.searchParams.get("fiche"); const cahier = u.searchParams.get("cahier");
  const { data: col, error: eC } = await s.sb.from("pedago_collections").select("version,statut").eq("id", COLLECTION_ID).maybeSingle();
  if (eC) return indisponible(eC) || NextResponse.json({ error: "Lecture impossible." }, { status: 500, headers: SANS_CACHE });
  if (!col) return NextResponse.json({ error: "Cahier non disponible." }, { status: 404, headers: SANS_CACHE });
  let chemin: string | null = null, nom = "";
  if (fiche && /^[0-9]{3}$/.test(fiche)) {
    const { data: f } = await s.sb.from("pedago_fiches").select("fichier_pdf").eq("collection_id", COLLECTION_ID).eq("id_fiche", fiche).maybeSingle();
    if (!f) return NextResponse.json({ error: "Fiche non disponible." }, { status: 404, headers: SANS_CACHE });
    chemin = f.fichier_pdf; nom = `Mon-grand-cahier-GS-CP-fiche-${fiche}.pdf`;
  } else if (cahier === "complet") {
    chemin = `${COLLECTION_ID}/${col.version}/BellaStudio_Mon_grand_cahier_GS_CP.pdf`; nom = "Mon-grand-cahier-GS-CP.pdf";
  } else if (cahier === "corriges") {
    if (!s.fondatrice) return NextResponse.json({ error: "Guide et corrigés réservés à l'adulte autorisé." }, { status: 403, headers: SANS_CACHE });
    chemin = `${COLLECTION_ID}/${col.version}/prive/BellaStudio_Corriges_Guide_GS_CP.pdf`; nom = "Mon-grand-cahier-GS-CP-guide-adulte.pdf";
  } else return NextResponse.json({ error: "Demande invalide." }, { status: 400, headers: SANS_CACHE });
  const sv = service(); if (!sv || !chemin) return NextResponse.json({ error: "Fichier non disponible." }, { status: 503, headers: SANS_CACHE });
  const { data, error } = await sv.storage.from(COMPARTIMENT).createSignedUrl(chemin, 120, { download: nom });
  if (error || !data?.signedUrl) return NextResponse.json({ error: "Fichier pas encore déposé sur ce serveur." }, { status: 404, headers: SANS_CACHE });
  return NextResponse.json({ url: data.signedUrl, nom, expire_dans_s: 120 }, { headers: SANS_CACHE });
}
