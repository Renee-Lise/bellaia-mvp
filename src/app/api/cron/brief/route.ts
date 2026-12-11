// GET /api/cron/brief — Bellaïa Autopilot : brief préparé CÔTÉ SERVEUR, même application fermée (12/12/2026).
// • Appelée par les tâches planifiées Vercel (vercel.json, créneaux horaires de Guyane) ; FERMÉE sans CRON_SECRET
//   (contrairement à l'ancienne route des occasions, elle ne s'exécute jamais sans secret).
// • Lit les réglages (0167) : heure du matin, soir facultatif, fermetures, notification. Prépare au plus un brief
//   par jour et par type (unicité en base) ; notifie l'appareil de la fondatrice une seule fois, si autorisé.
// • Mêmes règles que le brief de l'écran (brief.ts) + sauvegardes (Guardian) + objectif financier s'il est saisi.
//   Une table illisible est signalée, jamais comptée « 0 » ; rien n'est inventé ; rien n'est envoyé à une cliente.
// • Réponse : un compte rendu technique sans aucune donnée métier.
import { NextRequest, NextResponse } from "next/server";
import { composerBrief, lireBrief, texteBrief, jourCayenne } from "@/modules/autopilot/brief";
import { normaliserReglages, creneauAExecuter, completerBrief, doitNotifier, titreNotification, type TypeBrief, type Sauvegarde } from "@/modules/autopilot/planification";
import { evaluer, dateFr } from "@/lib/guardian/evaluation";
import { mesurerGithub, mesurerSupabase } from "@/lib/guardian/mesures";
import { envoyerPushFondatrice } from "@/lib/pushSend";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return NextResponse.json({ ok: false, raison: "CRON_SECRET absent : préparation automatique désactivée." }, { status: 503 });
  if ((req.headers.get("authorization") || "") !== `Bearer ${secret}`) return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
  const URL_SB = process.env.NEXT_PUBLIC_SUPABASE_URL, CLE = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!URL_SB || !CLE) return NextResponse.json({ ok: false, raison: "Configuration serveur incomplète." }, { status: 503 });
  const { createClient } = await import("@supabase/supabase-js");
  const SB = createClient(URL_SB, CLE);
  // Horloge de test : lue UNIQUEMENT hors Vercel (banc d'essai local), jamais en préversion ni en production.
  const horlogeTest = !process.env.VERCEL && process.env.BELLAIA_HORLOGE_TEST ? new Date(process.env.BELLAIA_HORLOGE_TEST) : null;
  const maintenant = horlogeTest && !isNaN(horlogeTest.getTime()) ? horlogeTest : new Date(); const jour = jourCayenne(maintenant);

  const { data: rRow, error: eR } = await SB.from("bellaia_brief_reglages").select("*").eq("id", true).maybeSingle();
  if (eR) return NextResponse.json({ ok: false, raison: "Réglages illisibles (migration 0167 absente ?)." }, { status: 503 });
  const reglages = normaliserReglages(rRow);
  const { data: faitsRows, error: eF } = await SB.from("bellaia_briefs").select("type").eq("jour", jour);
  if (eF) return NextResponse.json({ ok: false, raison: "Historique illisible." }, { status: 503 });
  const type: TypeBrief | null = creneauAExecuter(reglages, maintenant, (faitsRows || []).map((x: any) => x.type));
  if (!type) return NextResponse.json({ ok: true, action: "rien", jour });

  // Lectures avec la clé de service (données de la fondatrice uniquement ; rien n'est renvoyé dans la réponse).
  const lire = async (table: string, query: string) => {
    const r = await fetch(`${URL_SB}/rest/v1/${table}?${query}`, { headers: { apikey: CLE, Authorization: `Bearer ${CLE}` }, cache: "no-store" });
    if (!r.ok) throw new Error(String(r.status)); return r.json();
  };
  const base = composerBrief(await lireBrief(lire, maintenant), maintenant);

  let sauvegarde: Sauvegarde = null;
  try {
    const [github, supabase] = await Promise.all([mesurerGithub(), mesurerSupabase()]);
    if (github.etat === "jeton_absent") sauvegarde = null;
    else if (github.etat !== "ok") sauvegarde = "illisible";
    else { const rap = evaluer({ maintenant: maintenant.toISOString(), github, supabase, version: {}, vercel: { etat: "non_configure" } }); sauvegarde = { statut: rap.statut, resume: rap.resume, date: dateFr(github.guardian?.date) }; }
  } catch { sauvegarde = "illisible"; }

  let caMois: number | null | "illisible" = null;
  if (reglages.objectif_ca_mensuel) {
    try { const l = await lire("v_dashboard_finances", "select=encaisse_mois&limit=1"); caMois = Array.isArray(l) && l[0] && Number.isFinite(Number(l[0].encaisse_mois)) ? Number(l[0].encaisse_mois) : "illisible"; }
    catch { caMois = "illisible"; }
  }

  const brief = completerBrief(base, { type, reglages, maintenant, sauvegarde, caMois });
  const { data: cree, error: eI } = await SB.from("bellaia_briefs").insert({ jour, type, resume: brief.resume, texte: texteBrief(brief), contenu: brief, tables_illisibles: brief.tablesIllisibles }).select("id").maybeSingle();
  if (eI) {
    if (eI.code === "23505") return NextResponse.json({ ok: true, action: "deja_prepare", jour, type }); // relance concurrente : aucun doublon
    return NextResponse.json({ ok: false, raison: "Brief non enregistré." }, { status: 500 });
  }
  let notifie = false;
  if (doitNotifier(reglages, maintenant, brief)) {
    const n = titreNotification(brief, type);
    // « Envoyée » uniquement si le service de notification a accepté au moins un envoi.
    const acceptes = await envoyerPushFondatrice({ titre: n.titre, message: n.message, url: "/?ouvrir=brief", tag: `brief_${type}_${jour}` });
    if (acceptes > 0) {
      await SB.from("bellaia_briefs").update({ notifie_le: new Date().toISOString() }).eq("id", cree!.id);
      notifie = true;
    }
  }
  return NextResponse.json({ ok: true, action: "prepare", jour, type, notifie, tablesIllisibles: brief.tablesIllisibles.length });
}
