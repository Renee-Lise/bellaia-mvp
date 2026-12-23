// Bellaïa — intelligence centrale reliée à Bellaïa Life (23/12/2026). Règles pures.
// Compréhension : « ajoute du riz à la liste de courses », « note une démarche : passeport avant le 10 mars »,
// « ma journée perso ». Exécution contrôlée : toute écriture est PROPOSÉE puis confirmée (« oui ») avant d'être faite ;
// rien n'est ajouté au samedi, rien n'est mélangé avec le professionnel (espace Life uniquement).
import { norm } from "./intentions";
import { jourGuyane, phraseJour, syntheseJour, doublonCourse, valider, type ElementLife } from "../life/regles";
import { charger, ajouter, type ApiLife, type StoreLocal } from "../life/stockage";

export type IntentionLife =
  | { type: "life_ajout"; espace: "courses" | "demarches"; titre: string; echeance: string | null }
  | { type: "life_jour" };

const MOIS = ["janvier", "fevrier", "mars", "avril", "mai", "juin", "juillet", "aout", "septembre", "octobre", "novembre", "decembre"];

/** Retrouve dans la phrase d'origine (accents, majuscules) le fragment dont la forme normalisée est donnée. */
export function fragmentOriginal(brut: string, fragmentNorme: string): string {
  const mots = brut.split(/\s+/).filter(Boolean);
  for (let i = 0; i < mots.length; i++) for (let j = i + 1; j <= mots.length; j++) {
    const n = norm(mots.slice(i, j).join(" "));
    if (n === fragmentNorme) return mots.slice(i, j).join(" ").replace(/^[«"“'(]+|[»"”'),.;:!?]+$/g, "");
    if (n.length > fragmentNorme.length) break;
  }
  return fragmentNorme;
}

/** Date d'échéance à partir de « 10 mars [2027] » : l'année suivante si la date est déjà passée. */
export function echeanceDe(jour: number, mois: number, annee: number | null, aujourdhui: string): string | null {
  if (!(jour >= 1 && jour <= 31) || mois < 0 || mois > 11) return null;
  let a = annee ?? Number(aujourdhui.slice(0, 4));
  const iso = (y: number) => `${y}-${String(mois + 1).padStart(2, "0")}-${String(jour).padStart(2, "0")}`;
  if (annee == null && iso(a) < aujourdhui) a += 1;
  const d = iso(a); const t = new Date(d + "T12:00:00Z");
  return t.getUTCDate() === jour ? d : null;
}

export function comprendreLife(brut: string, aujourdhui = jourGuyane()): IntentionLife | null {
  const s = norm(brut).replace(/^(bellaia|bella ia|belaya)\s+/, "");
  if (/^(ma journee (perso|personnelle|familiale|en famille)|cote (famille|perso)|qu est ce que j ai (cote|en) (famille|perso)|(ouvre |dans )?bellaia life|ma vie (perso|personnelle)|(resume|point) (perso|famille|life))\b/.test(s)) return { type: "life_jour" };
  let m = s.match(/^(?:ajoute|rajoute|mets|met|note|inscris)\s+(?:moi\s+)?(.+?)\s+(?:a|sur|dans)\s+(?:la\s+|ma\s+)?liste\s+(?:de\s+|des\s+)?courses$/)
    || s.match(/^(?:liste de courses|courses)\s+(?:ajoute\s+)?(.+)$/);
  if (m) {
    const brutTitre = m[1].replace(/^(du|de la|de l|des|de|un|une|le|la|les)\s+/, "");
    if (brutTitre && brutTitre.length <= 80) return { type: "life_ajout", espace: "courses", titre: fragmentOriginal(brut, brutTitre), echeance: null };
  }
  m = s.match(/^(?:note|ajoute|cree|inscris)\s+(?:une\s+)?demarche\s+(.+)$/);
  if (m) {
    let corps = m[1]; let echeance: string | null = null;
    const d = corps.match(/\s+(?:avant|pour|d ici|au plus tard)\s+le\s+(\d{1,2})(?:er)?\s+([a-z]+)(?:\s+(\d{4}))?$/);
    if (d && MOIS.includes(d[2])) { echeance = echeanceDe(Number(d[1]), MOIS.indexOf(d[2]), d[3] ? Number(d[3]) : null, aujourdhui); corps = corps.slice(0, d.index); }
    if (corps.trim()) return { type: "life_ajout", espace: "demarches", titre: fragmentOriginal(brut, corps.trim()), echeance };
  }
  return null;
}

export type ActionLife = { type: "life_ajout"; element: Omit<ElementLife, "id"> };
export type ReponseLife = { texte: string; confirmer?: { question: string; action: ActionLife } };

/** Réponse de Bellaïa : lecture seule pour la journée ; proposition à confirmer pour toute écriture. */
export function repondreLife(i: IntentionLife, elements: ElementLife[] | null, aujourdhui = jourGuyane()): ReponseLife {
  if (i.type === "life_jour") {
    if (elements == null) return { texte: "Je n'arrive pas à lire Bellaïa Life pour le moment. Ouvrez Life pour voir vos dernières données enregistrées." };
    return { texte: phraseJour(syntheseJour(elements, aujourdhui)) };
  }
  const titre = i.titre.charAt(0).toUpperCase() + i.titre.slice(1);
  if (i.espace === "courses") {
    if (elements && doublonCourse(elements, titre)) return { texte: `« ${titre} » est déjà sur votre liste de courses : je n'ajoute rien.` };
    return { texte: `J'ajoute « ${titre} » à votre liste de courses (Bellaïa Life, espace personnel).`,
      confirmer: { question: "Je l'ajoute ?", action: { type: "life_ajout", element: { espace: "courses", titre, donnees: { rayon: "Autre", origine: "Bellaïa (voix)" }, echeance: null, statut: "actif" } } } };
  }
  const quand = i.echeance ? ` avant le ${i.echeance.split("-").reverse().join("/")}` : " (sans date)";
  return { texte: `Je note la démarche « ${titre} »${quand} dans Bellaïa Life.`,
    confirmer: { question: "Je l'enregistre ?", action: { type: "life_ajout", element: { espace: "demarches", titre, donnees: { pieces: [], origine: "Bellaïa (voix)" }, echeance: i.echeance, statut: "actif" } } } };
}

/** Exécution APRÈS confirmation explicite : relit l'état (compte, appareil ou hors ligne), revalide, refuse les doublons
 *  et n'écrit jamais hors ligne. Renvoie une phrase vraie (jamais « fait » si rien n'a été enregistré). */
export async function executerLife(api: ApiLife, local: StoreLocal | null, a: ActionLife): Promise<{ ok: boolean; texte: string }> {
  const err = valider(a.element);
  if (err.length) return { ok: false, texte: `Je n'ai rien enregistré : ${err[0]}` };
  const c = await charger(api, local);
  if (c.mode === "hors_ligne") return { ok: false, texte: "Je n'ai rien enregistré : vous semblez hors ligne. Réessayez une fois connectée." };
  if (a.element.espace === "courses" && doublonCourse(c.elements, a.element.titre)) return { ok: false, texte: `« ${a.element.titre} » est déjà sur votre liste : rien n'a été ajouté.` };
  try {
    await ajouter(api, local, c.mode, a.element);
    const ou = c.mode === "compte" ? "sur votre compte" : "sur cet appareil (la table du compte n'est pas encore installée)";
    return { ok: true, texte: `C'est enregistré dans Bellaïa Life, ${ou} : « ${a.element.titre} ».` };
  } catch (x) {
    return { ok: false, texte: `Je n'ai rien enregistré : ${String((x as any)?.message || x).slice(0, 140)}` };
  }
}
