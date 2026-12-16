// ═══════════════════════════════════════════════════════════
// Bellaïa — application côté serveur de la disponibilité (maintenance). 15/12/2026.
// INACTIF PAR DÉFAUT : ne s'applique que si BELLAIA_DISPONIBILITE_ACTIVE=1 (décision de la fondatrice).
// Récupération d'urgence : BELLAIA_FORCE_OUVERTURE=1 rouvre tout sans dépendre de la base.
// - Une indisponibilité de la configuration n'est JAMAIS une fermeture (dernière configuration connue, sinon ouvert).
// - La fondatrice est reconnue par le serveur (mes_acces avec son jeton), jamais par un simple indicateur côté client.
// - Les rôles et permissions enregistrés ne sont jamais modifiés.
// ═══════════════════════════════════════════════════════════
import { NextResponse, type NextRequest } from "next/server";
import { decider, CONFIG_OUVERTE, type Config, type Profil } from "./lib/disponibiliteService";
import { classerChemin, pageMaintenanceHTML } from "./lib/disponibiliteRoutes";

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };

let cache: { config: Config; le: number } | null = null;
const identites = new Map<string, { profil: Profil; compte: string | null; le: number }>();

async function lireConfig(url: string, cle: string): Promise<Config> {
  if (cache && Date.now() - cache.le < Number(process.env.BELLAIA_DISPONIBILITE_CACHE_MS ?? 30_000)) return cache.config;
  try {
    const r = await fetch(`${url}/rest/v1/rpc/disponibilite_publique`, { method: "POST", headers: { apikey: cle, "Content-Type": "application/json" }, body: "{}", cache: "no-store" });
    if (!r.ok) throw new Error(String(r.status));
    const c = (await r.json()) as Config | null;
    cache = { config: c && typeof c === "object" ? { ...CONFIG_OUVERTE, ...c } : CONFIG_OUVERTE, le: Date.now() };
  } catch { if (!cache) return CONFIG_OUVERTE; /* configuration illisible : on garde la dernière connue, sinon ouvert */ }
  return cache!.config;
}

async function identifier(url: string, cle: string, jeton: string | null): Promise<{ profil: Profil; compte: string | null }> {
  if (!jeton) return { profil: "visiteur", compte: null };
  const k = jeton; const c = identites.get(k); // clé = jeton complet (une partie du jeton pourrait être commune à deux comptes)
  if (c && Date.now() - c.le < 60_000) return c;
  try {
    const r = await fetch(`${url}/rest/v1/rpc/mes_acces`, { method: "POST", headers: { apikey: cle, Authorization: `Bearer ${jeton}`, "Content-Type": "application/json" }, body: "{}", cache: "no-store" });
    if (!r.ok) return { profil: "visiteur", compte: null };
    const a = await r.json(); const sub = JSON.parse(atob(jeton.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).sub || null;
    // mes_acces renvoie des objets { role, organisation_id, … } (bellaia_roles actifs), pas des chaînes.
    const roles: string[] = (Array.isArray(a?.roles) ? a.roles : []).map((x: any) => typeof x === "string" ? x : x?.role).filter(Boolean);
    // Rôles du personnel sans profil dédié (qualite, autre, fondatrice_pole) : traités comme collaborateur, jamais comme cliente.
    const norm = roles.map(x => ["qualite", "autre", "fondatrice_pole"].includes(x) ? "collaborateur" : x);
    const profil: Profil = a?.fondatrice ? "fondatrice" : (["assistante", "prestataire", "hote", "collaborateur", "fournisseur"].find(x => norm.includes(x)) as Profil) || (a?.hote_bsh ? "hote" : "cliente");
    const v = { profil, compte: sub, le: Date.now() }; identites.set(k, v); if (identites.size > 500) identites.clear();
    return v;
  } catch { return { profil: "visiteur", compte: null }; }
}

export async function middleware(req: NextRequest) {
  if (process.env.BELLAIA_DISPONIBILITE_ACTIVE !== "1" || process.env.BELLAIA_FORCE_OUVERTURE === "1") return NextResponse.next();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || ""; const cle = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
  if (!url || !cle) return NextResponse.next();
  const cls = classerChemin(req.nextUrl.pathname, req.method);
  if (cls.essentiel) return NextResponse.next();
  const conf = await lireConfig(url, cle);
  if (!conf.general && !Object.keys(conf.profils).length && !Object.keys(conf.poles).length && !Object.keys(conf.fonctions).length) return NextResponse.next();
  const jeton = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "") || decodeURIComponent(req.cookies.get("bellaia_acces")?.value || "") || null;
  const qui = await identifier(url, cle, jeton);
  let conf2 = conf;
  if (conf.general?.reserve && jeton && qui.compte && qui.profil !== "fondatrice") {
    // La liste des comptes autorisés n'est jamais publiée : le serveur répond seulement pour le compte qui demande.
    try { const r = await fetch(`${url}/rest/v1/rpc/disponibilite_compte_autorise`, { method: "POST", headers: { apikey: cle, Authorization: `Bearer ${jeton}`, "Content-Type": "application/json" }, body: "{}", cache: "no-store" });
      if (r.ok && (await r.json()) === true) conf2 = { ...conf, autorises: [qui.compte] }; } catch { /* non autorisé par défaut */ }
  }
  const d = decider(conf2, { profil: qui.profil, compte: qui.compte, pole: cls.pole, fonction: cls.fonction, lecture: cls.lecture, maintenant: new Date() });
  if (d.acces === "ok" || (d.acces === "lecture_seule" && cls.lecture)) return NextResponse.next();
  const entetes: Record<string, string> = { "Cache-Control": "no-store", "X-Bellaia-Disponibilite": d.situation };
  if (cls.api) return NextResponse.json({ erreur: d.titre, message: d.texte, reouverture: d.reouverture }, { status: 503, headers: entetes });
  return new NextResponse(pageMaintenanceHTML(d), { status: 503, headers: { ...entetes, "Content-Type": "text/html; charset=utf-8" } });
}
