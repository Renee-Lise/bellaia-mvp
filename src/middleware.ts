// ═══════════════════════════════════════════════════════════
// Bellaïa — application côté serveur de la disponibilité (maintenance). 15/12/2026.
// INACTIF PAR DÉFAUT : ne s'applique que si BELLAIA_DISPONIBILITE_ACTIVE=1 (décision de la fondatrice).
// Récupération d'urgence : BELLAIA_FORCE_OUVERTURE=1 rouvre tout sans dépendre de la base.
// - Une indisponibilité de la configuration n'est JAMAIS une fermeture (dernière configuration connue, sinon ouvert).
// - Chaque compte est identifié par la base (disponibilite_mes_profils avec son jeton), jamais par le navigateur ;
//   le jeton n'est jamais journalisé ; le cache d'identité est indexé par son empreinte SHA-256.
// - BELLAIA_FORCE_OUVERTURE désactive SEULEMENT ce filtre : permissions (RLS), restrictions d'âge et blocages
//   sanitaires restent appliqués par la base et par les routes, inchangés.
// - Les rôles et permissions enregistrés ne sont jamais modifiés.
// ═══════════════════════════════════════════════════════════
import { NextResponse, type NextRequest } from "next/server";
import { deciderProfils, CONFIG_OUVERTE, type Config, type Profil } from "./lib/disponibiliteService";
import { classerChemin, pageMaintenanceHTML } from "./lib/disponibiliteRoutes";

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };

let cache: { config: Config; le: number } | null = null;
const identites = new Map<string, { profils: Profil[]; compte: string | null; le: number }>();  // clé = empreinte SHA-256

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

/** Empreinte SHA-256 du jeton : seule clé de cache (le jeton lui-même n'est jamais conservé ni écrit dans un journal). */
async function empreinte(jeton: string): Promise<string> {
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(jeton));
  return Array.from(new Uint8Array(h), b => b.toString(16).padStart(2, "0")).join("");
}
const NORMAUX = ["cliente", "prestataire", "partenaire", "hote", "assistante", "collaborateur", "fournisseur"];

/** Identification par la BASE (jamais par le navigateur) : tous les profils du compte (rôles multiples, partenaires).
 *  Jeton absent, invalide ou expiré → visiteur. Erreur réseau → visiteur, sans fermer pour autant les visiteurs
 *  si aucune règle ne les vise. */
async function identifier(url: string, cle: string, jeton: string | null): Promise<{ profils: Profil[]; compte: string | null }> {
  const visiteur = { profils: ["visiteur" as Profil], compte: null };
  if (!jeton) return visiteur;
  const k = await empreinte(jeton); const c = identites.get(k);
  if (c && Date.now() - c.le < 60_000) return c;
  const appel = (fn: string) => fetch(`${url}/rest/v1/rpc/${fn}`, { method: "POST", headers: { apikey: cle, Authorization: `Bearer ${jeton}`, "Content-Type": "application/json" }, body: "{}", cache: "no-store" });
  try {
    let profils: Profil[] = []; let compte: string | null = null;
    const r = await appel("disponibilite_mes_profils");
    if (r.ok) {
      const a = await r.json();
      profils = (Array.isArray(a?.profils) ? a.profils : []).filter((p: string) => p === "fondatrice" || p === "visiteur" || NORMAUX.includes(p));
      compte = typeof a?.compte === "string" ? a.compte : null;
    } else if (r.status === 404) {
      // Fonction absente (0177 non appliquée) : repli sur mes_acces, sans le profil « partenaire ».
      const r2 = await appel("mes_acces"); if (!r2.ok) return visiteur;
      const a = await r2.json();
      const roles: string[] = (Array.isArray(a?.roles) ? a.roles : []).map((x: any) => typeof x === "string" ? x : x?.role).filter(Boolean)
        .map((x: string) => ["qualite", "autre", "fondatrice_pole"].includes(x) ? "collaborateur" : x);
      const metier = [...new Set<Profil>([...(roles.filter(x => NORMAUX.includes(x)) as Profil[]), ...(a?.hote_bsh ? ["hote" as Profil] : [])])];
      profils = a?.fondatrice ? ["fondatrice"] : metier.length ? metier : ["cliente"];
    } else return visiteur;
    if (!profils.length) return visiteur;
    const v = { profils, compte, le: Date.now() }; identites.set(k, v); if (identites.size > 500) identites.clear();
    return v;
  } catch { return visiteur; }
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
  if (conf.general?.reserve && jeton && qui.compte && !qui.profils.includes("fondatrice")) {
    // La liste des comptes autorisés n'est jamais publiée : le serveur répond seulement pour le compte qui demande.
    try { const r = await fetch(`${url}/rest/v1/rpc/disponibilite_compte_autorise`, { method: "POST", headers: { apikey: cle, Authorization: `Bearer ${jeton}`, "Content-Type": "application/json" }, body: "{}", cache: "no-store" });
      if (r.ok && (await r.json()) === true) conf2 = { ...conf, autorises: [qui.compte] }; } catch { /* non autorisé par défaut */ }
  }
  const d = deciderProfils(conf2, qui.profils, { compte: qui.compte, pole: cls.pole, fonction: cls.fonction, lecture: cls.lecture, maintenant: new Date() });
  if (d.acces === "ok" || (d.acces === "lecture_seule" && cls.lecture)) return NextResponse.next();
  const entetes: Record<string, string> = { "Cache-Control": "no-store", "X-Bellaia-Disponibilite": d.situation };
  if (cls.api) return NextResponse.json({ erreur: d.titre, message: d.texte, reouverture: d.reouverture }, { status: 503, headers: entetes });
  return new NextResponse(pageMaintenanceHTML(d), { status: 503, headers: { ...entetes, "Content-Type": "text/html; charset=utf-8" } });
}
