// Commandes vocales intermodules depuis la fiche cliente (15/12/2026). Règles pures, sans IA : la phrase est analysée,
// la fiche est retrouvée dans le CRM, puis l'écran s'ouvre avec un message ou un rendez-vous PRÉPARÉ.
// Rien n'est envoyé ni enregistré par la voix : la fondatrice vérifie puis valide à l'écran.
// Tests : tests/unit/t_voix_fiche.js
import type { CleModele } from "./actionsFiche";

export const CLE_CIBLE_FICHE = "bellaia_cible_fiche";
export type DemandeFiche = {
  action: "message" | "rdv" | "fiche";
  nom: string;
  modele?: CleModele | null;
  rdv?: { date: string; heure: string; duree_min: number; objet: string; lieu: string; pole: string };
  manquants?: string[];
  texte: string;
};

const sa = (s: string) => (s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9/ ]+/g, " ").replace(/\s+/g, " ").trim();
const JOURS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
const MOIS = ["janvier", "fevrier", "mars", "avril", "mai", "juin", "juillet", "aout", "septembre", "octobre", "novembre", "decembre"];
const NOMBRES: Record<string, number> = { une: 1, un: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10, onze: 11, midi: 12 };
const FIN_NOM = String.raw`(?=\s+(?:demain|aujourd|apr[eè]s[- ]demain|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|le\s+\d|l[ae]\s+semaine|à\s*\d|a\s*\d|à\s+midi|a\s+midi|vers\b|pour\b|afin\b|au sujet\b|concernant\b|sur\b|chez\b|ce\s|cet\s|cette\s)|\s*[,;.!?]|$)`;
const CIVILITE = String.raw`(?:la cliente\s+|le client\s+|madame\s+|monsieur\s+|mme\s+|m\.\s+|mlle\s+)?`;

/** Jour civil de Cayenne (UTC−3), au format AAAA-MM-JJ, décalé de n jours. */
function jourCayenne(maintenant: Date, n = 0): string { return new Date(maintenant.getTime() - 3 * 3600e3 + n * 864e5).toISOString().slice(0, 10); }

/** Date relative ou explicite (« demain », « vendredi », « le 22 décembre », « le 22/12 »). null si absente ou ambiguë. */
export function dateDepuis(s: string, maintenant: Date): string | null {
  if (/\bapres demain\b/.test(s)) return jourCayenne(maintenant, 2);
  if (/\bdemain\b/.test(s)) return jourCayenne(maintenant, 1);
  if (/\baujourd hui\b|\bce (matin|soir)\b|\bcet apres midi\b/.test(s)) return jourCayenne(maintenant, 0);
  const auj = new Date(jourCayenne(maintenant) + "T12:00:00Z");
  const explicite = s.match(/\ble (\d{1,2})(?:er)?(?: (janvier|fevrier|mars|avril|mai|juin|juillet|aout|septembre|octobre|novembre|decembre)| ?\/ ?(\d{1,2}))(?: ?\/? ?(\d{4}))?\b/);
  if (explicite) {
    const j = Number(explicite[1]); const m = explicite[2] ? MOIS.indexOf(explicite[2]) + 1 : Number(explicite[3]);
    if (!(j >= 1 && j <= 31 && m >= 1 && m <= 12)) return null;
    let an = explicite[4] ? Number(explicite[4]) : auj.getUTCFullYear();
    const d = new Date(Date.UTC(an, m - 1, j, 12));
    if (d.getUTCDate() !== j) return null;
    if (!explicite[4] && d.getTime() < auj.getTime()) { an += 1; }
    return `${an}-${String(m).padStart(2, "0")}-${String(j).padStart(2, "0")}`;
  }
  const js = s.match(/\b(lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)( prochain)?\b/);
  if (js) { const cible = JOURS.indexOf(js[1]); let n = (cible - auj.getUTCDay() + 7) % 7; if (n === 0) n = 7; return jourCayenne(maintenant, n); }
  return null;
}

/** Heure (« à 10 h 30 », « 14 heures », « 9h », « à midi », « 3 heures de l'après-midi »). null si absente. */
export function heureDepuis(s: string): string | null {
  if (/\b(a|vers|pour) midi\b/.test(s)) return "12:00";
  const m = s.match(/\b(?:a|vers|pour) (\d{1,2}|une|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|onze) ?(?:h|heures?)(?: ?(\d{2})| et demie| et quart| moins le quart)?\b/) || s.match(/\b(\d{1,2}) ?h ?(\d{2})?\b/);
  if (!m) return null;
  let h = NOMBRES[m[1]] ?? Number(m[1]); let min = m[2] ? Number(m[2]) : 0;
  if (/et demie/.test(m[0])) min = 30; else if (/et quart/.test(m[0])) min = 15; else if (/moins le quart/.test(m[0])) { h -= 1; min = 45; }
  if (h < 12 && /\b(de l apres midi|du soir)\b/.test(s.slice(m.index || 0, (m.index || 0) + m[0].length + 25))) h += 12;
  if (!(h >= 0 && h <= 23 && min >= 0 && min <= 59)) return null;
  return `${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
}

function modeleDepuis(s: string): CleModele | null {
  if (/\b(relance|paiement|impaye|regler|reglement|facture)\b/.test(s)) return "relance_paiement";
  if (/\bdevis\b/.test(s)) return "devis";
  if (/\b(confirm\w*|rendez vous|rdv)\b/.test(s)) return "confirmation_rdv";
  if (/\b(remerci\w*|merci)\b/.test(s)) return "remerciement";
  return null;
}

const propre = (n: string) => n.replace(/\s+/g, " ").replace(/^(de |d’|d')/i, "").trim();

/**
 * Analyse une phrase. Reconnaît :
 *  - « prépare un message de relance pour Camille Fictive » → message préparé (jamais envoyé) ;
 *  - « programme un rendez-vous avec Camille demain à 10 h pour un essayage » → rendez-vous prérempli (jamais enregistré seul) ;
 *  - « ouvre la fiche de Camille », « actions en attente pour Camille » → fiche 360°.
 */
export function analyserDemandeFiche(texte: string, maintenant: Date): DemandeFiche | null {
  const brut = (texte || "").replace(/^\s*(ok |dis |hey )?bella[iïy]a?\s*,?\s*/i, "").trim();
  const s = sa(brut);
  // Rendez-vous
  if (/\b(programme|planifie|prends|fixe|cale|organise|ajoute|prevois|cree)\b.*\b(rendez vous|rdv)\b/.test(s) && /\bavec\b/.test(s)) {
    const n = new RegExp(String.raw`\bavec\s+` + CIVILITE + String.raw`(.+?)` + FIN_NOM, "i").exec(brut);
    if (!n || !propre(n[1])) return null;
    const objet = (/\b(?:pour|au sujet d[eu']?|concernant)\s+(?:un |une |l'|l’|le |la |les |son |sa |ses )?([^,.;]+?)(?=\s+(?:demain|aujourd|apr[eè]s|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|le\s+\d|à\s*\d|a\s*\d|à midi|a midi|vers|chez|au |à l|a l)\b|\s*[,;.!?]|$)/i.exec(brut.slice(n.index + n[0].length)) || [])[1] || "";
    const lieu = (/(?:^|\s)(?:à|a|au|chez)\s+(l['’]atelier|la boutique|domicile|son domicile|distance|cayenne|kourou|matoury|r[ée]mire[- ]montjoly|saint[- ]laurent[^,.;]*)/i.exec(brut) || [])[1] || "";
    const date = dateDepuis(s, maintenant) || ""; const heure = heureDepuis(s) || "";
    const duree = (s.match(/\b(\d{2,3}) ?min(?:utes?)?\b/) || [])[1]; const dh = (s.match(/\bpendant (une|deux|trois|\d) heures?\b/) || [])[1];
    const duree_min = duree ? Number(duree) : dh ? (NOMBRES[dh] ?? Number(dh)) * 60 : 60;
    const manquants = [!date && "date", !heure && "heure", !objet.trim() && "objet"].filter(Boolean) as string[];
    return { action: "rdv", nom: propre(n[1]), rdv: { date, heure, duree_min, objet: objet.trim().replace(/^./, c => c.toUpperCase()), lieu: lieu.trim().replace(/^./, c => c.toUpperCase()), pole: "" }, manquants, texte: brut };
  }
  // Message préparé (l'envoi lui-même reste une action manuelle)
  if (/\b(prepare|redige|ecris|compose)\b.*\b(message|relance|rappel|sms|whatsapp|mail|courriel|remerciement|confirmation)\b/.test(s) && !/\b(facture|devis)\b.*\bavec\b/.test(s)) {
    const n = new RegExp(String.raw`(?:^|\s)(?:pour|à|a)\s+` + CIVILITE + String.raw`(?!confirmer|remercier|relancer|lui\b|rappeler)(.+?)` + FIN_NOM, "i").exec(brut);
    if (!n || !propre(n[1]) || /^(la|le|les|mon|ma|mes|son|sa|ses|un|une)$/i.test(propre(n[1]))) return null;
    return { action: "message", nom: propre(n[1]), modele: modeleDepuis(s), texte: brut };
  }
  // Fiche 360° (ouverture, actions en attente, historique commercial, règlements)
  const f = new RegExp(String.raw`\b(?:fiche|historique(?: commercial)?|actions? en attente|reglements?|règlements?|documents?)\s+(?:client[e]?\s+)?(?:de|d['’]|pour|du client|de la cliente)\s*` + CIVILITE + String.raw`(.+?)` + FIN_NOM, "i").exec(brut);
  if (f && /\b(ouvre|affiche|montre|consulte|quelle|quelles|quels?|qu est ce|donne|liste|voir)\b|\bactions? en attente\b/.test(s) && propre(f[1]).length >= 3 && !/^(ma|mes|la|les|cette|ce)\b/i.test(propre(f[1])))
    return { action: "fiche", nom: propre(f[1]), texte: brut };
  return null;
}

/** Fiches CRM dont le nom contient tous les mots (≥ 3 lettres) du nom dicté. Aucune fusion, aucune création. */
export function fichesCorrespondantes<T extends { nom?: string | null; prenom?: string | null; societe?: string | null }>(nom: string, fiches: T[]): T[] {
  const mots = sa(nom).split(/[\s-]+/).filter(w => w.length >= 3);
  if (!mots.length) return [];
  return (fiches || []).filter(f => { const c = sa([f.prenom, f.nom, f.societe].filter(Boolean).join(" ")).replace(/-/g, " "); return mots.every(w => new RegExp(`\\b${w}`).test(c)); });
}
