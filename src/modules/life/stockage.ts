// Bellaïa Life — stockage. Compte (table life_elements, migration 0182, lecture et écriture réservées à la propriétaire)
// quand elle existe ; sinon, appareil seulement (dit clairement à l'écran). Erreur réseau : jamais « vide » — on affiche
// les dernières données connues, datées.
import type { ElementLife } from "./regles";

export type ModeLife = "compte" | "appareil" | "hors_ligne";
export type ApiLife = {
  select: (table: string, query: string) => Promise<any[]>;
  insert: (table: string, rows: any) => Promise<any[]>;
  update: (table: string, id: string, patch: any) => Promise<any[]>;
  remove: (table: string, id: string) => Promise<unknown>;
};
export type StoreLocal = { getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem(k: string): void };

export const TABLE = "life_elements";
export const CLE_APPAREIL = "bellaia_life_v1";
export const CLE_CACHE = "bellaia_life_cache_v1";

export const tableAbsente = (x: unknown) => /does not exist|42P01|PGRST205|404|schema cache/i.test(String((x as any)?.message || x));

const lire = (s: StoreLocal | null, k: string): any => { try { const v = s?.getItem(k); return v ? JSON.parse(v) : null; } catch { return null; } };
const ecrire = (s: StoreLocal | null, k: string, v: any) => { try { s?.setItem(k, JSON.stringify(v)); } catch { /* stockage plein ou interdit */ } };
const nouvelId = () => (typeof crypto !== "undefined" && (crypto as any).randomUUID ? (crypto as any).randomUUID() : "l-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8));

export type Chargement = { mode: ModeLife; elements: ElementLife[]; depuis: string | null; locauxATransferer: number };

export async function charger(api: ApiLife, local: StoreLocal | null): Promise<Chargement> {
  const appareil: ElementLife[] = lire(local, CLE_APPAREIL) || [];
  try {
    const rows = await api.select(TABLE, "select=id,espace,titre,donnees,echeance,statut,cree_le,modifie_le&statut=neq.archive&order=cree_le.asc&limit=2000");
    const elements = (rows || []).map(norm);
    ecrire(local, CLE_CACHE, { quand: new Date().toISOString(), elements });
    return { mode: "compte", elements, depuis: null, locauxATransferer: appareil.length };
  } catch (x) {
    if (tableAbsente(x)) return { mode: "appareil", elements: appareil, depuis: null, locauxATransferer: 0 };
    const cache = lire(local, CLE_CACHE);
    return { mode: "hors_ligne", elements: cache?.elements || [], depuis: cache?.quand || null, locauxATransferer: 0 };
  }
}

function norm(r: any): ElementLife {
  return { id: String(r.id), espace: r.espace, titre: String(r.titre || ""), donnees: r.donnees && typeof r.donnees === "object" ? r.donnees : {}, echeance: r.echeance || null, statut: r.statut || "actif", cree_le: r.cree_le, modifie_le: r.modifie_le };
}

/** Ajout : sur le compte, ou sur l'appareil si la table n'existe pas encore. Refusé hors ligne (aucune perte silencieuse). */
export async function ajouter(api: ApiLife, local: StoreLocal | null, mode: ModeLife, e: Omit<ElementLife, "id">): Promise<ElementLife> {
  if (mode === "hors_ligne") throw new Error("Hors ligne : enregistrement impossible pour le moment, réessayez une fois connectée.");
  if (mode === "appareil") {
    const el: ElementLife = { ...e, id: nouvelId(), cree_le: new Date().toISOString() };
    ecrire(local, CLE_APPAREIL, [...(lire(local, CLE_APPAREIL) || []), el]); return el;
  }
  const [r] = await api.insert(TABLE, { espace: e.espace, titre: e.titre, donnees: e.donnees, echeance: e.echeance || null, statut: e.statut });
  return norm(r);
}

export async function modifier(api: ApiLife, local: StoreLocal | null, mode: ModeLife, id: string, patch: Partial<ElementLife>): Promise<void> {
  if (mode === "hors_ligne") throw new Error("Hors ligne : modification impossible pour le moment.");
  if (mode === "appareil") { ecrire(local, CLE_APPAREIL, (lire(local, CLE_APPAREIL) || []).map((x: ElementLife) => (x.id === id ? { ...x, ...patch } : x))); return; }
  const p: any = {}; for (const k of ["titre", "donnees", "echeance", "statut"] as const) if (k in patch) p[k] = (patch as any)[k];
  await api.update(TABLE, id, { ...p, modifie_le: new Date().toISOString() });
}

export async function supprimer(api: ApiLife, local: StoreLocal | null, mode: ModeLife, id: string): Promise<void> {
  if (mode === "hors_ligne") throw new Error("Hors ligne : suppression impossible pour le moment.");
  if (mode === "appareil") { ecrire(local, CLE_APPAREIL, (lire(local, CLE_APPAREIL) || []).filter((x: ElementLife) => x.id !== id)); return; }
  await api.remove(TABLE, id);
}

/** Transfert des saisies faites sur l'appareil vers le compte (une fois 0182 appliquée), sans doublon, puis effacement local. */
export async function transfererVersCompte(api: ApiLife, local: StoreLocal | null, existants: ElementLife[]): Promise<number> {
  const locaux: ElementLife[] = lire(local, CLE_APPAREIL) || [];
  const cle = (e: ElementLife) => `${e.espace}|${e.titre.trim().toLowerCase()}|${e.echeance || ""}`;
  const deja = new Set(existants.map(cle));
  const aEnvoyer = locaux.filter(e => !deja.has(cle(e)));
  if (aEnvoyer.length) await api.insert(TABLE, aEnvoyer.map(e => ({ espace: e.espace, titre: e.titre, donnees: e.donnees, echeance: e.echeance || null, statut: e.statut })));
  try { local?.removeItem(CLE_APPAREIL); } catch { /* rien */ }
  return aEnvoyer.length;
}
