// Bellaïa — route lue par les Raccourcis iOS / Siri (14/12/2026).
// GET /api/assistant/raccourci?q=brief&mode=resume|complet&discret=1
//   En-tête : Authorization: Bearer <jeton d'appareil> (associé depuis Bellaïa ; jamais une clé de service).
// Réponse : { texte } prêt à être lu à voix haute (action « Énoncer le texte »), et { titre } pour une notification.
// • Brief : brief du jour préparé côté serveur ; s'il manque, préparation à la demande (même règles que la tâche
//   planifiée, appel serveur à serveur), sinon le dernier brief disponible, annoncé comme tel. Rien n'est inventé.
// • Lecture seule : aucune action n'est exécutée depuis un raccourci.
// • Mode discret : comptes et pôles uniquement (haut-parleur, écran verrouillé).
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { createHash } from "crypto";
import { controlerAppareil, formeJetonValide, texteOral, type Portee } from "@/lib/raccourcis";
import { jourCayenne } from "@/modules/autopilot/brief";

export const dynamic = "force-dynamic";
const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "", SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
const NS = { "Cache-Control": "no-store, max-age=0" };
const reponse = (texte: string, statut = 200, titre = "Bellaïa") => NextResponse.json({ texte, titre }, { status: statut, headers: NS });

export async function GET(req: NextRequest) {
  const u = new URL(req.url);
  const q = (u.searchParams.get("q") || "brief") as Portee;
  const mode = u.searchParams.get("mode") === "complet" ? "complet" : "resume";
  const discret = u.searchParams.get("discret") === "1";
  const jeton = (req.headers.get("authorization") || "").replace("Bearer ", "").trim();
  if (!formeJetonValide(jeton)) return reponse("Cet appareil n'est pas associé à Bellaïa. Associez-le depuis Bellaïa, Réglages vocaux.", 401);
  if (!SB_URL || !SERVICE) return reponse("Bellaïa est momentanément indisponible (configuration du serveur).", 503);
  const sb = createClient(SB_URL, SERVICE);
  const empreinte = createHash("sha256").update(jeton).digest("hex");
  const { data: app, error: eA } = await sb.from("bellaia_appareils").select("id,user_id,libelle,portees,expire_le,revoque_le,nb_usages").eq("jeton_empreinte", empreinte).maybeSingle();
  if (eA) return reponse("L'association des appareils n'est pas encore activée sur le serveur.", 503);
  const c = controlerAppareil(app as any, q);
  if (c.ok === false) { const r = c as { raison: string; statut: number }; return reponse(r.raison, r.statut); }
  await sb.from("bellaia_appareils").update({ dernier_usage: new Date().toISOString(), nb_usages: ((app as any).nb_usages || 0) + 1 }).eq("id", (app as any).id);
  const { data: profil } = await sb.from("profiles").select("prenom,role").eq("id", (app as any).user_id).maybeSingle();
  if (profil?.role !== "fondatrice") return reponse("Accès réservé à la fondatrice.", 403);

  if (q !== "brief") return reponse("Cette rubrique n'est pas encore disponible par raccourci. Le brief, oui : demandez « Bellaïa, mon brief ».", 501);

  const jour = jourCayenne(new Date());
  const lireDernier = async () => (await sb.from("bellaia_briefs").select("jour,type,contenu,genere_le").eq("type", "matin").order("jour", { ascending: false }).limit(1).maybeSingle()).data as any;
  let b = await lireDernier();
  if ((!b || b.jour !== jour) && process.env.CRON_SECRET) {
    // Préparation à la demande : appel serveur à serveur de la même route que la tâche planifiée (le secret reste côté serveur).
    try { await fetch(new URL("/api/cron/brief", u.origin), { headers: { Authorization: `Bearer ${process.env.CRON_SECRET}` }, cache: "no-store" }); } catch { /* le dernier brief connu sera lu */ }
    b = await lireDernier();
  }
  if (!b?.contenu) return reponse("Je n'ai encore aucun brief à vous lire : il n'a pas pu être préparé. Rien n'est inventé ; ouvrez Bellaïa pour le détail.", 200);
  const texte = texteOral(b.contenu, { prenom: profil?.prenom || undefined, mode, discret, perime: b.jour !== jour });
  return reponse(texte, 200, "Brief Bellaïa");
}
