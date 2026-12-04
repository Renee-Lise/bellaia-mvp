"use client";
// ═══════════════════════════════════════════════════════════
// Application installée (PWA) : actions sur l'appareil (04/12/2026). Règles pures : src/lib/pwa.ts.
// Aucune action ne supprime un brouillon, la session de la base servie, le panier ou une partie en cours.
// Le service worker n'est jamais désinscrit (il porte les notifications) : il est seulement mis à jour.
// ═══════════════════════════════════════════════════════════
import { CLES_SESSION, jetonDeCetteBase, planReinitialisation, type PlanReinitialisation } from "./pwa";
import { journaliser } from "./versionApp";

const URL_SB = () => process.env.NEXT_PUBLIC_SUPABASE_URL || "";

function cles(): string[] {
  try { return Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i) || "").filter(Boolean); } catch { return []; }
}

/**
 * Au démarrage : une session enregistrée pour une AUTRE base Supabase (ancienne configuration, préversion
 * réinstallée, changement de base) est écartée, au lieu d'envoyer un jeton que la base actuelle refuserait.
 * Ne touche à rien si l'origine du jeton est indéterminable. Renvoie true si une session a été écartée.
 */
export function ecarterSessionAutreBase(): boolean {
  try {
    const jeton = localStorage.getItem("bellaia_token");
    if (!jeton || jetonDeCetteBase(jeton, URL_SB()) !== false) return false;
    CLES_SESSION.forEach(k => localStorage.removeItem(k));
    journaliser("session_autre_base_ecartee");
    return true;
  } catch { return false; }
}

/** Aperçu de ce que la réinitialisation fera (affiché avant confirmation). */
export function apercuReinitialisation(): PlanReinitialisation & { cles: string[] } {
  const c = cles();
  return { ...planReinitialisation(c, URL_SB()), cles: c };
}

/** Réinitialise le cache : caches du navigateur, caches reconnus du stockage local, mise à jour du service worker. */
export async function reinitialiserCache(): Promise<{ cachesNavigateur: number; clesSupprimees: number }> {
  let cachesNavigateur = 0;
  try {
    if (typeof caches !== "undefined") {
      const noms = await caches.keys();
      await Promise.all(noms.map(n => caches.delete(n)));
      cachesNavigateur = noms.length;
    }
  } catch { /* Cache Storage indisponible */ }
  const plan = planReinitialisation(cles(), URL_SB());
  plan.supprimer.forEach(k => { try { localStorage.removeItem(k); } catch { /* stockage indisponible */ } });
  await mettreAJourServiceWorker();
  journaliser("cache_reinitialise", { detail: `${plan.supprimer.length} cle(s), ${cachesNavigateur} cache(s)` });
  return { cachesNavigateur, clesSupprimees: plan.supprimer.length };
}

/** Demande au navigateur de récupérer la dernière version du service worker (sans le désinscrire). */
export async function mettreAJourServiceWorker(): Promise<number> {
  try {
    if (!("serviceWorker" in navigator)) return 0;
    const regs = await navigator.serviceWorker.getRegistrations();
    await Promise.all(regs.map(r => r.update().catch(() => undefined)));
    return regs.length;
  } catch { return 0; }
}

/** Rechargement complet de l'application (l'écran courant est déjà mémorisé par versionApp). */
export function actualiser() {
  journaliser("actualisation_manuelle");
  try { window.location.reload(); } catch { /* rien */ }
}

/** Dernière mise à jour constatée sur cet appareil (première ouverture d'une nouvelle version). */
const CLE_VUE = "bellaia-version-vue";
export function noterVersionVue(version: string): { version: string; depuis: string } | null {
  try {
    const avant = JSON.parse(localStorage.getItem(CLE_VUE) || "null");
    if (avant?.version === version) return avant;
    const v = { version, depuis: new Date().toISOString() };
    localStorage.setItem(CLE_VUE, JSON.stringify(v));
    return v;
  } catch { return null; }
}
