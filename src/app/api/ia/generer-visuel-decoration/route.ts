// src/app/api/ia/generer-visuel-decoration/route.ts
//
// Génération d'un visuel de décoration par IA — demande explicite de
// Renée-Lise ("Les deux : vos photos + génération IA"), fournisseur
// choisi par elle : OpenAI (gpt-image-1). Distinct de /api/ia/chat et
// /api/ia/decoration-menu qui, eux, appellent Anthropic — nécessite
// donc sa propre clé, OPENAI_API_KEY, jamais ANTHROPIC_API_KEY.
//
// L'image générée est uploadée dans le bucket stocks-images existant
// (même mécanisme que StocksF) puis enregistrée dans
// events_visuels_decoration avec notes="Généré par IA (gpt-image-1)"
// — jamais confondue avec une photo réelle fournie par Renée-Lise,
// la distinction reste visible dans la bibliothèque de visuels.
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { ouvrirGardeIA, texteTropLong } from "@/lib/gardeIA";
import { permisUtilisateur } from "@/lib/permissions";

const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SB_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export async function POST(req: NextRequest) {
  const authHeader = req.headers.get("authorization") || "";
  const token = authHeader.replace("Bearer ", "").trim();
  if (!token) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const sb = createClient(SB_URL, SB_KEY, { global: { headers: { Authorization: `Bearer ${token}` } } });
  const { data: { user }, error: authErr } = await sb.auth.getUser();
  if (authErr || !user) {
    return NextResponse.json({ error: "Votre session a expiré. Déconnectez-vous puis reconnectez-vous, et réessayez." }, { status: 401 });
  }

  const { data: profile } = await sb.from("profiles").select("role").eq("id", user.id).single();
  // Fondatrice, ou permission « ia.utiliser » accordée par elle (plus d'accès automatique de l'assistante).
  if (!profile || !(await permisUtilisateur(sb, "ia.utiliser", "*", profile.role))) {
    return NextResponse.json({ error: "Accès non autorisé" }, { status: 403 });
  }

  let body: any;
  try { body = await req.json(); }
  catch { return NextResponse.json({ error: "Payload invalide." }, { status: 400 }); }

  const { titre, occasion, theme, description, imageReferenceBase64, imageReferenceMediaType } = body;
  if (!titre || typeof titre !== "string" || !titre.trim()) {
    return NextResponse.json({ error: "Titre requis." }, { status: 400 });
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: "OPENAI_API_KEY non configurée dans Vercel → Settings → Environment Variables" }, { status: 500 });
  }

  const avecReference = typeof imageReferenceBase64 === "string" && imageReferenceBase64.length > 0;
  if (avecReference && imageReferenceBase64.length > 8_000_000) {
    return NextResponse.json({ error: "Photo de référence trop volumineuse (8 Mo max)." }, { status: 413 });
  }
  if (texteTropLong([titre, occasion || "", theme || "", description || ""], 4_000)) {
    return NextResponse.json({ error: "Texte trop long (4 000 caractères au maximum)." }, { status: 413 });
  }

  const prompt = [
    avecReference
      ? "À partir de cette photo de référence, propose une variation/déclinaison en décoration d'événement élégante,"
      : "Photographie professionnelle d'une décoration d'événement élégante,",
    occasion ? `occasion : ${occasion},` : "",
    theme ? `thème : ${theme},` : "",
    description ? `détails : ${description},` : "",
    "lumière naturelle, mise en scène soignée, style Bella'Studio (Guyane française), sans texte ni logo sur l'image.",
  ].filter(Boolean).join(" ");

  // Appelle /v1/images/edits (avec une photo de référence comme base)
  // ou /v1/images/generations (texte seul) selon ce que la fondatrice
  // a choisi dans le compositeur — demande explicite : la génération
  // doit marcher dans les deux cas, avec ou sans photo sélectionnée.
  const appelerOpenAI = async (model: string) => {
    if (avecReference) {
      const form = new FormData();
      const bytes = Buffer.from(imageReferenceBase64, "base64");
      form.append("image", new Blob([bytes], { type: imageReferenceMediaType || "image/png" }), "reference.png");
      form.append("prompt", prompt);
      form.append("model", model);
      form.append("size", "1024x1024");
      form.append("n", "1");
      return fetch("https://api.openai.com/v1/images/edits", {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}` },
        body: form,
      });
    }
    return fetch("https://api.openai.com/v1/images/generations", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({ model, prompt, size: "1024x1024", n: 1 }),
    });
  };

  // Plafond de consommation : une image est facturée à l'unité ; coût ESTIMÉ réservé (à ajuster d'après la facturation réelle)
  const g = await ouvrirGardeIA({ route: "ia/generer-visuel-decoration", userId: user.id, entreeMax: 0, sortieMax: 0, coutFixeEur: 0.25 });
  if (!g.ok) return NextResponse.json({ error: g.message }, { status: g.statut });

  try {
    // Noms de modèles confirmés le 11/11 depuis le compte OpenAI réel
    // de Renée-Lise (Project Settings → Limits → modèles "Image") —
    // gpt-image-1 et dall-e-3 n'existaient plus ("model does not
    // exist"), remplacés par la famille gpt-image-2.6. "sunburst" en
    // modèle principal, repli automatique sur "flare" si jamais
    // indisponible (ex. restriction spécifique) ; le modèle réel
    // utilisé est conservé dans les notes du visuel.
    const MODELE_PRINCIPAL = "gpt-image-2.6-sunburst";
    const MODELE_REPLI = "gpt-image-2.6-flare";
    let modeleUtilise = MODELE_PRINCIPAL;
    let genRes = await appelerOpenAI(MODELE_PRINCIPAL);
    if (!genRes.ok) {
      const errData = await genRes.json().catch(() => ({}));
      const errMsg: string = errData.error?.message || `Erreur OpenAI ${genRes.status}`;
      const modeleIndisponible = genRes.status === 400 && /does not exist|model_not_found|not have access/i.test(errMsg);
      if (!modeleIndisponible) {
        console.error("[ia/generer-visuel-decoration] OpenAI error:", errMsg);
        await g.garde.solder({ entree: 0, sortie: 0, modele: MODELE_PRINCIPAL, ok: false });
        return NextResponse.json({ error: errMsg }, { status: genRes.status });
      }
      modeleUtilise = MODELE_REPLI;
      genRes = await appelerOpenAI(MODELE_REPLI);
      if (!genRes.ok) {
        const errData2 = await genRes.json().catch(() => ({}));
        const errMsg2 = errData2.error?.message || `Erreur OpenAI ${genRes.status}`;
        console.error("[ia/generer-visuel-decoration] OpenAI error (repli):", errMsg2);
        await g.garde.solder({ entree: 0, sortie: 0, modele: MODELE_REPLI, ok: false });
        return NextResponse.json({ error: errMsg2 }, { status: genRes.status });
      }
    }
    const genData = await genRes.json();
    await g.garde.solder({ entree: 0, sortie: 0, modele: modeleUtilise, ok: true });
    let b64 = genData.data?.[0]?.b64_json as string | undefined;
    if (!b64 && genData.data?.[0]?.url) {
      const r = await fetch(genData.data[0].url);
      const buf = Buffer.from(await r.arrayBuffer());
      b64 = buf.toString("base64");
    }
    if (!b64) return NextResponse.json({ error: "Réponse OpenAI inattendue — aucune image reçue." }, { status: 502 });

    const binaire = Buffer.from(b64, "base64");
    const chemin = `decoration/ia-${Date.now()}.png`;
    const upload = await fetch(`${SB_URL}/storage/v1/object/stocks-images/${chemin}`, {
      method: "POST",
      headers: { apikey: SB_KEY, Authorization: `Bearer ${token}`, "Content-Type": "image/png" },
      body: binaire,
    });
    if (!upload.ok) return NextResponse.json({ error: "Échec de l'envoi de l'image générée au stockage." }, { status: 500 });
    const imageUrl = `${SB_URL}/storage/v1/object/public/stocks-images/${chemin}`;

    const { data: row, error: errInsert } = await sb.from("events_visuels_decoration").insert({
      titre: titre.trim(), occasion: occasion || null, theme: theme || null, image_url: imageUrl,
      notes: `Généré par IA (OpenAI ${modeleUtilise}${avecReference ? ", à partir d'une photo de référence" : ""}) — estimation visuelle, pas une photo réelle.`,
      created_by: user.id,
    }).select("*").single();
    if (errInsert) return NextResponse.json({ error: errInsert.message }, { status: 500 });

    return NextResponse.json({ ok: true, visuel: row });
  } catch (e: any) {
    console.error("[ia/generer-visuel-decoration] erreur:", e.message);
    await g.garde.solder({ entree: 0, sortie: 0, modele: "openai-image", ok: false });
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
