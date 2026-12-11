// Bellaïa Caisse — accès aux données (droits de la personne connectée ; aucune clé de service).
// Table absente (migration 0165 non installée) : « indisponible », la caisse passe en mode entraînement, rien n'est enregistré.
import { sbSelect, sbInsert, sbRpc } from "../events/eventsAtelierLib";
import type { Article, Vente } from "./regles";

export type Pole = "FOOD" | "BSH" | "ODYSSEE";
export const POLES: { code: Pole; libelle: string }[] = [
  { code: "FOOD", libelle: "Bella'Food" }, { code: "BSH", libelle: "Bella'Secret Home" }, { code: "ODYSSEE", libelle: "Bella'Odyssée" },
];
export type Session = { id: string; pole: string; fond_centimes: number; ouverte_le: string; statut: "ouverte" | "fermee"; attendu_centimes?: number | null; ecart_centimes?: number | null; compte_centimes?: number | null };

const absente = (e: any) => /PGRST205|42P01|does not exist|404|Could not find the table/i.test(String(e?.message || e));
export class CaisseIndisponible extends Error { constructor() { super("Caisse non installée sur cette base (migration 0165)"); } }
async function garde<T>(f: () => Promise<T>): Promise<T> { try { return await f(); } catch (e) { if (absente(e)) throw new CaisseIndisponible(); throw e; } }

/** Prix en euros (numérique) → centimes ; prix absent ou nul : article non vendable (jamais de prix inventé). */
export const centimes = (euros: any): number | null => { const n = Number(euros); return isFinite(n) && n > 0 ? Math.round(n * 100) : null; };

export async function chargerArticles(pole: Pole): Promise<{ articles: Article[]; sansPrix: string[] }> {
  const sansPrix: string[] = []; const articles: Article[] = [];
  if (pole === "FOOD") {
    const l = await sbSelect<any>("catalogue_produits", "business_unit=eq.FOOD&disponible=is.true&statut=eq.actif&select=id,nom,prix,prix_promotion,tva,categorie_slug&order=ordre.asc,nom.asc&limit=500");
    for (const p of l) { const c = centimes(p.prix_promotion ?? p.prix); if (c == null) { sansPrix.push(p.nom); continue; }
      articles.push({ id: p.id, nom: p.nom, prix_centimes: c, tva: p.tva == null ? null : Number(p.tva), pole, categorie: p.categorie_slug }); }
  } else {
    const l = await sbSelect<any>("stocks", `univers=eq.${pole}&statut=eq.actif&select=id,nom,nom_produit,prix_vente,categorie&order=categorie.asc,nom.asc&limit=500`);
    for (const p of l) { const nom = p.nom || p.nom_produit || "Article"; const c = centimes(p.prix_vente); if (c == null) { sansPrix.push(nom); continue; }
      articles.push({ id: p.id, nom, prix_centimes: c, tva: null, pole, categorie: p.categorie }); }
  }
  return { articles, sansPrix };
}

export const sessionOuverte = (pole: Pole) => garde(async () => (await sbSelect<Session>("caisse_sessions", `pole=eq.${pole}&statut=eq.ouverte&select=*&limit=1`))[0] || null);
export const ouvrirSession = (pole: Pole, fond: number) => garde(async () => (await sbInsert<Session>("caisse_sessions", { pole, fond_centimes: fond }))[0]);
export const ventesSession = (session: string) => garde(() => sbSelect<Vente & { session_id: string }>("caisse_ventes", `session_id=eq.${session}&select=*&order=cree_le.asc`));
export const cloturerSession = (session: string, compte: number, commentaire?: string) => garde(() => sbRpc<Session>("caisse_cloturer", { p_session: session, p_compte: compte, p_commentaire: commentaire || null }));

/** Rang chronologique du jour (toutes caisses) pour le numéro « C-AAAAMMJJ-NNNN ». */
export async function rangDuJour(jour: Date): Promise<number> {
  const d = jour.toISOString().slice(0, 10).replace(/-/g, "");
  const l = await garde(() => sbSelect<{ numero: string }>("caisse_ventes", `numero=like.C-${d}-*&select=numero&order=numero.desc&limit=1`));
  return l[0] ? parseInt(l[0].numero.slice(-4), 10) + 1 : 1;
}
export async function enregistrerVente(session: string, v: Vente): Promise<Vente> {
  return garde(async () => (await sbInsert<Vente>("caisse_ventes", { session_id: session, numero: v.numero, pole: v.pole, total_centimes: v.total_centimes, rendu_centimes: v.rendu_centimes,
    lignes: v.lignes, paiements: v.paiements, annule_vente_id: v.annule_vente_id || null }))[0]);
}
