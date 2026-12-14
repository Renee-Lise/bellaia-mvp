// GET /api/pedago/gscp : catalogue du cahier GS-CP pour la personne connectée.
// Fondatrice : toutes les fiches (brouillons compris, aperçu) ; autres comptes : fiches publiées seulement (RLS 0172).
// Réponse limitée à une LISTE BLANCHE de champs : jamais de corrigé, de liste de dictée ni de donnée adulte.
import { NextRequest, NextResponse } from "next/server";
import { session, indisponible, SANS_CACHE } from "@/lib/pedagoServeur";
import { COLLECTION_ID } from "@/modules/editions/gscp/regles";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const s = await session(req); if (s instanceof NextResponse) return s;
  const { data: col, error: eC } = await s.sb.from("pedago_collections").select("id,titre,version,statut,nb_fiches").eq("id", COLLECTION_ID).maybeSingle();
  if (eC) return indisponible(eC) || NextResponse.json({ error: "Lecture impossible." }, { status: 500, headers: SANS_CACHE });
  const { data: fiches, error } = await s.sb.from("pedago_fiches")
    .select("id,id_fiche,niveau,titre,domaine_editorial,domaines,competence,ordre,pdf_page,statut,version,controle,exercices:pedago_exercices(id,numero,type,consigne,mode,donnees_publiques)")
    .eq("collection_id", COLLECTION_ID).order("ordre");
  if (error) return indisponible(error) || NextResponse.json({ error: "Lecture impossible." }, { status: 500, headers: SANS_CACHE });
  const liste = (fiches || []).map((f: any) => ({
    id: f.id_fiche, ref: f.id, niveau: f.niveau, titre: f.titre, domaine_editorial: f.domaine_editorial, domaines: f.domaines || [],
    competence: f.competence, ordre: f.ordre, pdf_page: f.pdf_page, statut: f.statut, version: f.version,
    ...(s.fondatrice ? { controle: f.controle || [] } : {}),
    exercices: (f.exercices || []).sort((a: any, b: any) => a.numero - b.numero)
      .map((e: any) => ({ id: e.id, numero: e.numero, type: e.type, consigne: e.consigne, mode: e.mode, donnees: e.mode === "interactif" || e.mode === "adulte" ? e.donnees_publiques : null })),
  }));
  return NextResponse.json({ collection: col || null, fondatrice: s.fondatrice, fiches: liste }, { headers: SANS_CACHE });
}

/** PATCH (fondatrice) : statut et compétence d'une fiche. Le circuit est contrôlé par la base (0172). */
export async function PATCH(req: NextRequest) {
  const s = await session(req); if (s instanceof NextResponse) return s;
  if (!s.fondatrice) return NextResponse.json({ error: "Réservé à la fondatrice." }, { status: 403, headers: SANS_CACHE });
  const b = await req.json().catch(() => ({}));
  const maj: Record<string, unknown> = {};
  if (typeof b?.statut === "string") maj.statut = b.statut;
  if (typeof b?.competence === "string") maj.competence = b.competence.trim().slice(0, 500) || null;
  if (!b?.id || !Object.keys(maj).length) return NextResponse.json({ error: "Demande incomplète." }, { status: 400, headers: SANS_CACHE });
  const { data, error } = await s.sb.from("pedago_fiches").update(maj).eq("collection_id", COLLECTION_ID).eq("id_fiche", String(b.id)).select("id_fiche,statut,competence").maybeSingle();
  if (error) return indisponible(error) || NextResponse.json({ error: String(error.message || "Modification refusée.") }, { status: 409, headers: SANS_CACHE });
  if (!data) return NextResponse.json({ error: "Fiche introuvable." }, { status: 404, headers: SANS_CACHE });
  return NextResponse.json({ fiche: data }, { headers: SANS_CACHE });
}
