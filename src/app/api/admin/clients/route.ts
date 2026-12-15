// Liaison Identity ↔ CRM ↔ Documents (15/12/2026) — réservé à la fondatrice.
//  • { action: "chercher", q }      → fiches CRM et comptes clients correspondant à la saisie (autocomplétion) ;
//  • { action: "coordonnees", client_crm?, profil_id? } → coordonnées rassemblées (fiche CRM, adresses CRM, compte lié).
// Lectures avec le jeton de la fondatrice (droits RLS existants). Seule exception : l'e-mail du compte client lié, lu côté
// serveur (auth) pour CE compte uniquement, jamais dans les résultats de recherche. Aucune écriture, aucune fusion,
// aucun changement de rôle ou de permission. Journal : noms des champs trouvés seulement (jamais de valeur ni d'identifiant).
import { NextRequest, NextResponse } from "next/server";
import { createClient, SupabaseClient } from "@supabase/supabase-js";

// Autonome (ne dépend d'aucun lot non déployé) : session vérifiée par Supabase avec le jeton de la personne.
const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "", SB_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "", SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
const SANS_CACHE = { "Cache-Control": "private, no-store, max-age=0" };
async function session(req: NextRequest): Promise<{ fondatrice: boolean; sb: SupabaseClient } | NextResponse> {
  const jeton = (req.headers.get("authorization") || "").replace("Bearer ", "").trim();
  if (!jeton || !SB_URL || !SB_KEY) return NextResponse.json({ error: "Connexion requise." }, { status: 401, headers: SANS_CACHE });
  const sb = createClient(SB_URL, SB_KEY, { global: { headers: { Authorization: `Bearer ${jeton}` } }, auth: { persistSession: false } });
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: "Session expirée : reconnectez-vous." }, { status: 401, headers: SANS_CACHE });
  const { data: profil } = await sb.from("profiles").select("role").eq("id", user.id).maybeSingle();
  return { fondatrice: profil?.role === "fondatrice", sb };
}
const service = (): SupabaseClient | null => (SB_URL && SERVICE ? createClient(SB_URL, SERVICE, { auth: { persistSession: false } }) : null);
import { chercherClients, coordonneesDepuis } from "@/modules/admin/coordonneesClient";

export const dynamic = "force-dynamic";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ROLES_CLIENTS = ["cliente", "client", "nouvel_utilisateur", "membre"];

export async function POST(req: NextRequest) {
  const s = await session(req); if (s instanceof NextResponse) return s;
  if (!s.fondatrice) return NextResponse.json({ error: "Réservé à la fondatrice." }, { status: 403, headers: SANS_CACHE });
  let b: any = {}; try { b = await req.json(); } catch { /* corps invalide */ }

  if (b?.action === "chercher") {
    const q = String(b.q || "").slice(0, 60);
    const [f, c] = await Promise.all([
      s.sb.from("bellaia_clients").select("id,nom,prenom,societe,telephone,whatsapp,email,preferences").limit(2000),
      s.sb.from("profiles").select("id,prenom,nom,telephone,role").in("role", ROLES_CLIENTS).limit(2000),
    ]);
    if (f.error && c.error) return NextResponse.json({ error: "Lecture impossible : réessayez." }, { status: 502, headers: SANS_CACHE });
    return NextResponse.json({ candidats: chercherClients(q, f.data || [], c.data || []), partiel: !!(f.error || c.error) }, { headers: SANS_CACHE });
  }

  if (b?.action === "coordonnees") {
    const idCrm = UUID.test(String(b.client_crm || "")) ? String(b.client_crm) : null;
    let idProfil = UUID.test(String(b.profil_id || "")) ? String(b.profil_id) : null;
    if (!idCrm && !idProfil) return NextResponse.json({ error: "Client invalide." }, { status: 400, headers: SANS_CACHE });
    const illisibles: string[] = [];
    let crm: any = null, adresses: any[] = [];
    if (idCrm) {
      const [r1, r2] = await Promise.all([
        s.sb.from("bellaia_clients").select("id,nom,prenom,societe,telephone,whatsapp,email,preferences").eq("id", idCrm).maybeSingle(),
        s.sb.from("bellaia_adresses").select("type,ligne1,ligne2,code_postal,commune,principale").eq("client_id", idCrm),
      ]);
      if (r1.error) illisibles.push("fiche CRM"); crm = r1.data || null;
      if (r2.error) illisibles.push("adresses CRM"); adresses = r2.data || [];
      if (!crm && !r1.error) return NextResponse.json({ error: "Fiche introuvable." }, { status: 404, headers: SANS_CACHE });
      const lien = crm?.preferences?.liens?.profil_cliente;
      if (!idProfil && UUID.test(String(lien || ""))) idProfil = String(lien);
    }
    let profil: any = null, emailCompte: string | null = null;
    if (idProfil) {
      const r3 = await s.sb.from("profiles").select("id,prenom,nom,telephone").eq("id", idProfil).maybeSingle();
      if (r3.error) illisibles.push("compte client"); profil = r3.data || null;
      const adm = service();
      if (adm) { try { const { data } = await adm.auth.admin.getUserById(idProfil); emailCompte = data?.user?.email || null; } catch { illisibles.push("e-mail du compte"); } }
      else illisibles.push("e-mail du compte");
    }
    const coordonnees = coordonneesDepuis({ crm, adresses, profil, emailCompte });
    // Preuve de fonctionnement en production SANS donnée personnelle : noms de champs uniquement (ni valeur, ni identifiant).
    console.info("[admin/clients] coordonnees", JSON.stringify({ trouves: Object.keys(coordonnees.valeurs), manquants: coordonnees.manquants, compte_lie: !!idProfil, illisibles }));
    return NextResponse.json({ coordonnees, illisibles }, { headers: SANS_CACHE });
  }
  return NextResponse.json({ error: "Action inconnue." }, { status: 400, headers: SANS_CACHE });
}
