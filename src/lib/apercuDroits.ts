// ═══════════════════════════════════════════════════════════
// Aperçus « voir comme » : droits utilisés pour chaque requête.
// Règle (demande de la fondatrice du 10/12/2026) : un aperçu ne doit JAMAIS utiliser les droits de la
// fondatrice pour présenter des données que la personne n'aurait pas. Pendant un aperçu, toute lecture
// part donc avec la clé publique (droits d'un visiteur, contrôlés par la base) ; un aperçu peut ainsi
// montrer MOINS que la personne réelle, jamais plus.
// Seules exceptions (jeton de la fondatrice), limitées et justifiées :
//   • « fondatrice_equipe » : liste qui sert à CHOISIR la personne (interface fondatrice, pas l'espace vu) ;
//   • les missions attribuées EXACTEMENT à la personne vue (`bellaia_missions?assigne_a=eq.<son id>`),
//     lignes que cette personne voit elle-même (missions qui lui sont attribuées).
// L'authentification (/auth/v1/…) n'est jamais modifiée (sinon l'aperçu déconnecterait la fondatrice).
// ═══════════════════════════════════════════════════════════

export type DroitsApercu = "fondatrice" | "visiteur" | "inchange";

let personneVue: string | null = null;
export function definirPersonneApercu(id: string | null) { personneVue = id && /^[0-9a-f-]{36}$/i.test(id) ? id.toLowerCase() : null; }
export function personneApercu() { return personneVue; }

const API_EXCEPTIONS = ["/api/auth/login", "/api/auth/logout", "/api/auth/signup"];

/** Droits à utiliser pour une requête émise pendant un aperçu. Fonction pure (testée). */
export function droitsRequeteApercu(url: string, methode: string, sbUrl: string, origine: string, personne: string | null = personneVue): DroitsApercu {
  let u: URL;
  try { u = new URL(url, origine); } catch { return "visiteur"; }
  const m = (methode || "GET").toUpperCase();
  const supabase = !!sbUrl && url.startsWith(sbUrl);
  if (supabase) {
    if (u.pathname.startsWith("/auth/v1/")) return "inchange";
    if (!u.pathname.startsWith("/rest/v1/") && !u.pathname.startsWith("/storage/v1/")) return "visiteur";
    if (u.pathname === "/rest/v1/rpc/fondatrice_equipe") return "fondatrice";
    if (u.pathname === "/rest/v1/bellaia_missions" && (m === "GET" || m === "HEAD") && personne) {
      const filtres = u.searchParams.getAll("assigne_a");
      // Un seul filtre, exactement « eq.<id de la personne vue> », sans clause « or » qui l'élargirait
      if (filtres.length === 1 && filtres[0].toLowerCase() === `eq.${personne}` && !u.searchParams.has("or") && !u.searchParams.has("and")) return "fondatrice";
    }
    return "visiteur";
  }
  if (u.origin === origine && u.pathname.startsWith("/api/")) {
    if (u.pathname.startsWith("/api/auth/") || API_EXCEPTIONS.includes(u.pathname)) return "inchange";
    return "visiteur";
  }
  return "inchange"; // autre site (polices, CDN) : aucun jeton Bellaïa n'y est envoyé
}
