// ═══════════════════════════════════════════════════════════
// Bellaïa — mémoire structurée (règles pures + stockage). Testé : tests/unit/t_assistant_memoire.js
// • Chaque souvenir a une NATURE : fait, préférence, consigne, décision, proposition, hypothèse, objectif, projet.
//   Une proposition ou une hypothèse n'est JAMAIS présentée comme une décision ; seule la fondatrice peut valider.
// • Rien n'est inventé : la mémoire ne contient que ce qui a été dit ou saisi, avec sa date et sa source.
// • Consultable, corrigeable, supprimable. Stockage : table bellaia_memoire (migration 0162) si elle existe,
//   sinon cet appareil (repli explicite, signalé à l'écran).
// ═══════════════════════════════════════════════════════════
import type { NatureMemoire } from "./intentions";
import { norm } from "./intentions";

export type Souvenir = { id: string; nature: NatureMemoire; texte: string; pole: string | null; source: "voix" | "ecrit" | "import"; cree_le: string; modifie_le?: string | null };
export const LIBELLE_NATURE: Record<NatureMemoire, string> = {
  fait: "Fait", preference: "Préférence", consigne: "Consigne permanente", decision: "Décision validée", proposition: "Proposition (non validée)",
  hypothese: "Hypothèse (à vérifier)", objectif: "Objectif", projet: "Projet",
};
export const NATURES = Object.keys(LIBELLE_NATURE) as NatureMemoire[];

const POLES: [RegExp, string][] = [[/\bbsh\b|secret home|bsh edit/, "BSH"], [/odyssee/, "ODYSSEE"], [/bella ?food|\bfood\b|recette/, "FOOD"], [/mo ti peyi|ti colibri|p tit lion|editions?/, "EDITIONS"], [/vil ?dor/, "VILDOR"], [/even ?s|evenement/, "EVENTS"]];
export function poleDe(texte: string): string | null { const n = norm(texte); return POLES.find(([re]) => re.test(n))?.[1] ?? null; }

/** UUID v4 de repli (anciens navigateurs) : la table distante attend un uuid. */
function uuid4(): string { return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === "x" ? r : (r & 3) | 8).toString(16); }); }

export function nouveau(texte: string, nature: NatureMemoire, source: Souvenir["source"] = "voix", maintenant = new Date()): Souvenir {
  const t = texte.trim().replace(/\s+/g, " ");
  return { id: (typeof crypto !== "undefined" && (crypto as any).randomUUID?.()) || uuid4(), nature, texte: t.charAt(0).toUpperCase() + t.slice(1), pole: poleDe(t), source, cree_le: maintenant.toISOString() };
}

/** Ajoute sans doublon (même texte normalisé et même nature : la date est rafraîchie). */
export function ajouter(liste: Souvenir[], s: Souvenir): Souvenir[] {
  const i = liste.findIndex(x => norm(x.texte) === norm(s.texte) && x.nature === s.nature);
  if (i >= 0) { const c = [...liste]; c[i] = { ...c[i], modifie_le: s.cree_le }; return c; }
  return [s, ...liste];
}
export function corriger(liste: Souvenir[], id: string, champs: Partial<Pick<Souvenir, "texte" | "nature" | "pole">>, maintenant = new Date()): Souvenir[] {
  return liste.map(x => x.id === id ? { ...x, ...champs, modifie_le: maintenant.toISOString() } : x);
}
export function supprimer(liste: Souvenir[], id: string): Souvenir[] { return liste.filter(x => x.id !== id); }

/** Souvenirs correspondant à une demande d'oubli (« oublie que… ») : mots significatifs tous présents. */
export function correspondants(liste: Souvenir[], demande: string): Souvenir[] {
  const mots = norm(demande).split(" ").filter(m => m.length > 3);
  if (!mots.length) return [];
  return liste.filter(x => { const t = norm(x.texte); return mots.every(m => t.includes(m)); });
}

/** Phrase de restitution : la nature est toujours dite, une proposition n'est jamais présentée comme décidée. */
export function resumer(liste: Souvenir[], max = 8): string {
  if (!liste.length) return "Je n'ai encore rien retenu. Dites par exemple : « Retiens que je préfère les rendez-vous le matin ».";
  const lignes = liste.slice(0, max).map(x => `• ${LIBELLE_NATURE[x.nature]} : ${x.texte}`);
  return `J'ai retenu ${liste.length} élément${liste.length > 1 ? "s" : ""}${liste.length > max ? ` (les ${max} plus récents)` : ""} :\n${lignes.join("\n")}`;
}

export function confirmationAjout(s: Souvenir): string {
  return s.nature === "proposition" || s.nature === "hypothese"
    ? `C'est noté comme ${LIBELLE_NATURE[s.nature].toLowerCase()} : je ne le traiterai pas comme une décision tant que vous ne l'aurez pas validé.`
    : `C'est noté (${LIBELLE_NATURE[s.nature].toLowerCase()}).`;
}

// ── Stockage : table distante si présente, sinon appareil ─────────────────
export const CLE_LOCALE = "bellaia_memoire_v1";
export type Depot = { lire: () => Promise<Souvenir[]>; ecrire: (s: Souvenir) => Promise<void>; maj: (s: Souvenir) => Promise<void>; effacer: (id: string) => Promise<void>; distant: boolean };

export function depotLocal(stock: Pick<Storage, "getItem" | "setItem"> | null): Depot {
  const lire = async () => { try { const v = JSON.parse(stock?.getItem(CLE_LOCALE) || "[]"); return Array.isArray(v) ? v : []; } catch { return []; } };
  const sauver = (l: Souvenir[]) => { try { stock?.setItem(CLE_LOCALE, JSON.stringify(l.slice(0, 500))); } catch { /* stockage plein */ } };
  return { distant: false, lire,
    ecrire: async s => sauver(ajouter(await lire(), s)),
    maj: async s => sauver((await lire()).map(x => x.id === s.id ? s : x)),
    effacer: async id => sauver(supprimer(await lire(), id)) };
}

/** Dépôt Supabase (table bellaia_memoire, RLS : chaque personne ne voit que sa mémoire). null si la table est absente. */
export async function depotDistant(url: string, cle: string, jeton: string, f: typeof fetch = fetch): Promise<Depot | null> {
  const h = { apikey: cle, Authorization: `Bearer ${jeton}`, "Content-Type": "application/json" };
  try { const r = await f(`${url}/rest/v1/bellaia_memoire?select=id&limit=1`, { headers: h }); if (!r.ok) return null; } catch { return null; }
  const req = async (chemin: string, init: RequestInit = {}) => { const r = await f(`${url}/rest/v1/${chemin}`, { ...init, headers: { ...h, ...(init.headers || {}) } }); if (!r.ok) throw new Error(`mémoire : erreur ${r.status}`); return r; };
  return { distant: true,
    // la préférence technique de voix (syncIdentite.ts) n'est jamais un souvenir : filtrée de la mémoire et de la conversation
    lire: async () => ((await (await req("bellaia_memoire?select=id,nature,texte,pole,source,cree_le,modifie_le&order=cree_le.desc&limit=500")).json()) as Souvenir[]).filter(x => !String(x?.texte || "").startsWith("[identite_vocale] ")),
    ecrire: async s => { await req("bellaia_memoire", { method: "POST", body: JSON.stringify({ id: s.id, nature: s.nature, texte: s.texte, pole: s.pole, source: s.source }), headers: { Prefer: "return=minimal" } }); },
    maj: async s => { await req(`bellaia_memoire?id=eq.${s.id}`, { method: "PATCH", body: JSON.stringify({ nature: s.nature, texte: s.texte, pole: s.pole }), headers: { Prefer: "return=minimal" } }); },
    effacer: async id => { await req(`bellaia_memoire?id=eq.${id}`, { method: "DELETE", headers: { Prefer: "return=minimal" } }); } };
}
