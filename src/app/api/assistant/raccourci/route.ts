// Bellaïa — route lue par les Raccourcis iOS / Siri / Raccourcis vocaux (14-15/12/2026).
// GET /api/assistant/raccourci?q=brief|soir|notifications|commandes|priorites&mode=resume|complet&discret=1&rubrique=<clé>
//   En-tête : Authorization: Bearer <jeton d'appareil> (associé depuis Compte → Réglages → Bellaïa Voice ;
//   jamais une clé de service). Le jeton ne doit pas figurer dans l'URL : il serait conservé dans les journaux.
// Réponse : { texte, titre } — texte prêt à être lu (« Énoncer le texte »).
// • Brief : préparé côté serveur vers 7 h ; s'il manque, préparation à la demande (serveur à serveur), sinon dernier
//   brief annoncé comme tel. `rubrique` lit le détail d'une seule rubrique.
// • Lecture seule : aucune action n'est exécutée depuis un raccourci. Mode discret : comptes et pôles uniquement.
import { NextRequest, NextResponse } from "next/server";
import { normaliserOral } from "@/lib/voix/syntheseVocale";
import { createClient } from "@supabase/supabase-js";
import { createHash } from "crypto";
import { controlerAppareil, formeJetonValide, texteOral, texteRubrique, texteListe, porteeDe, compterDebit, discretImpose } from "@/lib/raccourcis";
import { jourCayenne } from "@/modules/autopilot/brief";

export const dynamic = "force-dynamic";
const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "", SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
const NS = { "Cache-Control": "no-store, max-age=0" };
// Texte lu par Siri : marques, montants, dates et heures normalisés comme dans Bellaïa (même lexique, voix d'iOS).
const reponse = (texte: string, statut = 200, titre = "Bellaïa") => NextResponse.json({ texte: normaliserOral(texte), titre }, { status: statut, headers: NS });
const euros = (n: any) => (Number(n) || 0).toFixed(2).replace(".", ",") + " €";

export async function GET(req: NextRequest) {
  const u = new URL(req.url);
  const q = u.searchParams.get("q") || "brief";
  const mode = u.searchParams.get("mode") === "complet" ? "complet" : "resume";
  const demandeDiscret = u.searchParams.get("discret") === "1";
  const rubrique = u.searchParams.get("rubrique");
  const portee = porteeDe(q);
  if (!portee) return reponse("Je ne connais pas cette demande.", 400);
  const jeton = (req.headers.get("authorization") || "").replace("Bearer ", "").trim();
  if (!formeJetonValide(jeton)) return reponse("Cet appareil n'est pas associé à Bellaïa. Associez-le depuis Compte, Réglages, Bellaïa Voice.", 401);
  if (!SB_URL || !SERVICE) return reponse("Bellaïa est momentanément indisponible (configuration du serveur).", 503);
  const sb = createClient(SB_URL, SERVICE);
  const empreinte = createHash("sha256").update(jeton).digest("hex");
  const { data: app, error: eA } = await sb.from("bellaia_appareils").select("id,user_id,libelle,portees,expire_le,revoque_le,nb_usages,fenetre_debut,fenetre_nb").eq("jeton_empreinte", empreinte).maybeSingle();
  if (eA) return reponse("L'association des appareils n'est pas encore activée sur le serveur.", 503);
  const c = controlerAppareil(app as any, portee);
  if (c.ok === false) { const r = c as { raison: string; statut: number }; return reponse(r.raison, r.statut); }
  const debit = compterDebit(app as any);
  await sb.from("bellaia_appareils").update({ dernier_usage: new Date().toISOString(), nb_usages: ((app as any).nb_usages || 0) + 1, fenetre_debut: debit.fenetre_debut, fenetre_nb: debit.fenetre_nb }).eq("id", (app as any).id);
  if (debit.refuse) return reponse("Trop de demandes depuis cet appareil : réessayez dans quelques minutes.", 429);
  // Le jeton est enregistré dans le raccourci de l'iPhone : sans la portée « detail », la lecture reste discrète.
  const discret = discretImpose((app as any).portees || [], demandeDiscret);
  const { data: profil } = await sb.from("profiles").select("prenom,role").eq("id", (app as any).user_id).maybeSingle();
  if (profil?.role !== "fondatrice") return reponse("Accès réservé à la fondatrice.", 403);
  const lire = async (table: string, f: (x: any) => any) => { const { data, error } = await f(sb.from(table)); return error ? null : (data as any[]) || []; };

  if (q === "brief" || q === "soir") {
    const type = q === "soir" ? "soir" : "matin"; const jour = jourCayenne(new Date());
    const dernier = async () => (await sb.from("bellaia_briefs").select("jour,type,contenu").eq("type", type).order("jour", { ascending: false }).limit(1).maybeSingle()).data as any;
    let b = await dernier();
    if ((!b || b.jour !== jour) && process.env.CRON_SECRET) {
      try { await fetch(new URL("/api/cron/brief", u.origin), { headers: { Authorization: `Bearer ${process.env.CRON_SECRET}` }, cache: "no-store" }); } catch { /* dernier brief connu */ }
      b = await dernier();
    }
    if (!b?.contenu) return reponse(type === "soir" ? "Aucun bilan du soir n'est disponible : activez-le dans les réglages du brief." : "Je n'ai encore aucun brief à vous lire : il n'a pas pu être préparé. Rien n'est inventé ; ouvrez Bellaïa pour le détail.");
    if (rubrique) return reponse(texteRubrique(b.contenu, rubrique, { discret }), 200, "Brief Bellaïa");
    return reponse(texteOral(b.contenu, { prenom: profil?.prenom || undefined, mode, discret, perime: b.jour !== jour }), 200, type === "soir" ? "Bilan du soir" : "Brief Bellaïa");
  }
  if (q === "notifications") {
    const l = await lire("bellaia_notifications", t => t.select("type,titre,created_at").eq("lu", false).order("created_at", { ascending: false }).limit(30));
    return reponse(texteListe("Notifications non lues", l && l.map(n => String(n.titre || n.type || "Notification")), { discret, vide: "Aucune notification non lue." }), 200, "Notifications");
  }
  if (q === "commandes") {
    const l = await lire("bellaia_commandes", t => t.select("reference,bu,client_nom,statut,total,created_at").not("statut", "in", "(LIVREE,livree,TERMINEE,terminee,ANNULEE,annulee)").order("created_at", { ascending: false }).limit(30));
    return reponse(texteListe("Commandes en cours", l && l.map(x => `${x.reference || "Commande"}${x.bu ? ` (${x.bu})` : ""}, ${x.client_nom || "client à identifier"}, ${euros(x.total)}, ${String(x.statut || "").toLowerCase()}`), { discret, vide: "Aucune commande en cours." }), 200, "Commandes");
  }
  if (q === "priorites") {
    const l = await lire("bellaia_actions", t => t.select("titre,priorite,bloque,date_limite").in("statut", ["a_faire", "en_cours", "reporte"]).or("priorite.eq.1,bloque.eq.true").order("priorite", { ascending: true }).limit(30));
    return reponse(texteListe("Vos priorités", l && l.map(a => `${a.titre}${a.bloque ? " (bloquée)" : ""}${a.date_limite ? `, avant le ${String(a.date_limite).slice(8, 10)}/${String(a.date_limite).slice(5, 7)}` : ""}`), { discret, vide: "Aucune priorité urgente ou bloquée." }), 200, "Priorités");
  }
  return reponse("Cette rubrique n'est pas encore disponible par raccourci.", 501);
}
