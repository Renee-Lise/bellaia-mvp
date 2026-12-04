// ═══════════════════════════════════════════════════════════
// Environnement réellement servi (figé à la compilation par next.config.js à partir des variables Vercel).
// production = branche main déployée ; preview = préversion d'une branche ; developpement = poste local.
// Tant que les préversions utilisent la base de PRODUCTION, elles l'annoncent en permanence (bandeau).
// Tests : tests/unit/t_environnement.js
// ═══════════════════════════════════════════════════════════
export type Environnement = "production" | "preversion" | "developpement";
export function environnementDe(vercelEnv?: string | null): Environnement {
  if (vercelEnv === "production") return "production";
  if (vercelEnv === "preview") return "preversion";
  return "developpement";
}
export const ENVIRONNEMENT: Environnement = environnementDe(process.env.NEXT_PUBLIC_ENVIRONNEMENT);
export const COMMIT = process.env.NEXT_PUBLIC_VERSION_APP || "locale";
export const BRANCHE = process.env.NEXT_PUBLIC_BRANCHE || "";
export function libelleEnvironnement(env: Environnement = ENVIRONNEMENT, commit = COMMIT, branche = BRANCHE): string {
  const nom = env === "production" ? "Production" : env === "preversion" ? "Préversion" : "Développement (local)";
  return `${nom} · commit ${commit}${branche && env !== "production" ? ` · branche ${branche}` : ""}`;
}
/** Bandeau : affiché hors production uniquement. `baseProduction` = la préversion lit et écrit la base réelle. */
export function texteBandeau(env: Environnement, baseProduction: boolean, commit = COMMIT, branche = BRANCHE): string | null {
  if (env === "production") return null;
  const base = baseProduction ? "reliée à la base de PRODUCTION : toute modification est réelle, ne faites pas d'essai d'écriture" : "base de test isolée";
  return `${libelleEnvironnement(env, commit, branche)} — ${base}.`;
}
