// ═══════════════════════════════════════════════════════════
// Mo Ti-Péyi — cartes de programmation, SÉRIE 1 (15/12/2026). Données pures, partagées par l'écran de jeu et la planche A4.
// Chaque carte correspond exactement à une commande du moteur (src/lib/motipyJeu.ts) : ce qui est imprimé se joue à l'écran.
// Seules les familles de PROGRAMMATION sont créées (aucune donnée factuelle) ; « Nature », « Événements » et « Récompenses »
// demandent des contenus à rédiger et valider par la fondatrice : elles restent « à créer », rien n'est inventé.
// Dessins : originaux, vectoriels (chemins SVG dans un carré 0–100), réutilisés tels quels dans le PDF.
// Tests : tests/unit/t_motipy_cartes.js
// ═══════════════════════════════════════════════════════════
import type { Carte, Dir, Niveau } from "../../lib/motipyJeu";

export type CleFamille = "deplacements" | "actions" | "nature" | "conditions" | "boucles" | "debogage" | "evenements" | "recompenses";
export type Famille = { cle: CleFamille; nom: string; couleur: string; fonce: string; clair: string; etat: "serie1" | "a_creer"; note: string };
export const FAMILLES: Famille[] = [
  { cle: "deplacements", nom: "Déplacements", couleur: "#1fa58c", fonce: "#0f5f51", clair: "#d9f3ec", etat: "serie1", note: "Flèches (maternelle), avancer et tourner (CP)." },
  { cle: "actions", nom: "Actions", couleur: "#f29e38", fonce: "#8a4b0c", clair: "#fdebd3", etat: "serie1", note: "Ramasser un fruit sur la case." },
  { cle: "boucles", nom: "Boucles", couleur: "#8e5bd6", fonce: "#4b2783", clair: "#ece2fa", etat: "serie1", note: "Répéter 2, 3, 4 ou 7 fois les cartes posées dessous." },
  { cle: "conditions", nom: "Conditions", couleur: "#3d8fd8", fonce: "#184f80", clair: "#dceafa", etat: "serie1", note: "Si un obstacle est devant : tourner, sinon avancer." },
  { cle: "debogage", nom: "Débogage", couleur: "#e2456b", fonce: "#7d1730", clair: "#fbdde5", etat: "serie1", note: "Loupe : trouver la carte fausse d'un programme (défis « programme cassé »)." },
  { cle: "nature", nom: "Nature", couleur: "#4f8f3a", fonce: "#244a18", clair: "#e2f0dc", etat: "a_creer", note: "Faune et flore de Guyane : textes et images à rédiger puis valider (aucun contenu inventé)." },
  { cle: "evenements", nom: "Événements", couleur: "#c9a96e", fonce: "#6b5326", clair: "#f5ecdb", etat: "a_creer", note: "Pluie, marée, nuit… : règles à définir avec la fondatrice." },
  { cle: "recompenses", nom: "Récompenses", couleur: "#d4af37", fonce: "#6d5714", clair: "#f8efcf", etat: "a_creer", note: "Étoiles et badges : barème à valider." },
];
export const OBJECTIF_PAR_FAMILLE = 120;

export type CarteSerie = {
  id: string; famille: CleFamille; titre: string; consigne: string; niveaux: Niveau[];
  icone: CleIcone; rotation?: number; nombre?: number;
  /** Commande du moteur ; null pour une carte d'outil (loupe de débogage) qui ne se pose pas dans le programme. */
  moteur: Carte | null;
};
export type CleIcone = "fleche" | "avancer" | "tourner_g" | "tourner_d" | "panier" | "boucle" | "condition" | "loupe";

const ROT: Record<Dir, number> = { E: 0, S: 90, O: 180, N: 270 };
const NOM_DIR: Record<Dir, string> = { N: "en haut", E: "à droite", S: "en bas", O: "à gauche" };
const fl = (d: Dir, i: number): CarteSerie => ({ id: `S1-DEP-0${i}`, famille: "deplacements", titre: `Flèche ${NOM_DIR[d]}`, consigne: `Ti-Colibri vole d'une case ${NOM_DIR[d]}.`, niveaux: ["PS", "MS", "GS"], icone: "fleche", rotation: ROT[d], moteur: { t: "fleche", d } });
const rep = (n: number, i: number): CarteSerie => ({ id: `S1-BOU-0${i}`, famille: "boucles", titre: `Répète ${n} fois`, consigne: `Pose des cartes sous celle-ci : elles sont jouées ${n} fois.`, niveaux: n > 4 ? ["CP"] : ["GS", "CP"], icone: "boucle", nombre: n, moteur: { t: "repeter", n, corps: [] } });

export const CARTES_SERIE1: CarteSerie[] = [
  fl("N", 1), fl("E", 2), fl("S", 3), fl("O", 4),
  { id: "S1-DEP-05", famille: "deplacements", titre: "Avance", consigne: "Ti-Colibri avance d'une case, droit devant lui.", niveaux: ["CP"], icone: "avancer", moteur: { t: "avancer" } },
  { id: "S1-DEP-06", famille: "deplacements", titre: "Tourne à gauche", consigne: "Ti-Colibri tourne sur place, sans avancer.", niveaux: ["CP"], icone: "tourner_g", moteur: { t: "gauche" } },
  { id: "S1-DEP-07", famille: "deplacements", titre: "Tourne à droite", consigne: "Ti-Colibri tourne sur place, sans avancer.", niveaux: ["CP"], icone: "tourner_d", moteur: { t: "droite" } },
  { id: "S1-ACT-01", famille: "actions", titre: "Ramasse", consigne: "Ti-Colibri cueille le fruit de sa case.", niveaux: ["MS", "GS", "CP"], icone: "panier", moteur: { t: "ramasser" } },
  rep(2, 1), rep(3, 2), rep(4, 3), rep(7, 4),
  { id: "S1-CON-01", famille: "conditions", titre: "Si obstacle…", consigne: "Obstacle devant : tourne à droite. Sinon : avance.", niveaux: ["CP"], icone: "condition", moteur: { t: "si_obstacle", alors: [{ t: "droite" }], sinon: [{ t: "avancer" }] } },
  { id: "S1-DEB-01", famille: "debogage", titre: "La loupe", consigne: "Montre la carte fausse, puis remplace-la.", niveaux: ["GS", "CP"], icone: "loupe", moteur: null },
];

/** Chemins SVG (carré 0–100, centré sur 50,50). Mêmes données pour l'écran et le PDF. */
export const ICONES: Record<CleIcone, { traits: string[]; pleins: string[]; clairs?: string[] }> = {
  fleche: { pleins: ["M14 40 L56 40 L56 20 L88 50 L56 80 L56 60 L14 60 Z"], traits: [] },
  avancer: { pleins: ["M50 6 L80 38 L20 38 Z", "M41 46 L59 46 L59 58 L41 58 Z", "M41 66 L59 66 L59 76 L41 76 Z", "M43 84 L57 84 L57 92 L43 92 Z"], traits: [] },
  tourner_g: { pleins: ["M30 16 L8 38 L30 60 L30 46 C50 46 66 54 70 88 L86 88 C84 48 62 30 30 30 Z"], traits: [] },
  tourner_d: { pleins: ["M70 16 L92 38 L70 60 L70 46 C50 46 34 54 30 88 L14 88 C16 48 38 30 70 30 Z"], traits: [] },
  panier: { pleins: ["M14 44 L86 44 L76 86 L24 86 Z", "M24 44 C24 12 76 12 76 44 L66 44 C66 24 34 24 34 44 Z"], traits: [], clairs: ["M20 58 L80 58 L78.5 64 L21.5 64 Z", "M23 72 L77 72 L75.5 78 L24.5 78 Z"] },
  boucle: { pleins: ["M74 8 L92 28 L68 34 Z", "M26 92 L8 72 L32 66 Z"], traits: ["M80 30 C70 14 50 10 34 18 C18 26 12 44 16 58", "M20 70 C30 86 50 90 66 82 C82 74 88 56 84 42"] },
  condition: { pleins: ["M50 8 L82 40 L50 72 L18 40 Z"], traits: ["M50 72 L50 92", "M18 40 L4 40 L4 60", "M82 40 L96 40 L96 60"] },
  loupe: { pleins: [], traits: ["M42 14 A28 28 0 1 0 42.01 14 Z", "M62 62 L88 88"] },
};

export const familleDe = (c: CleFamille) => FAMILLES.find(f => f.cle === c)!;

/** Compteurs honnêtes : cartes réellement créées / objectif, par famille. */
export function avancement(cartes: CarteSerie[] = CARTES_SERIE1) {
  return FAMILLES.map(f => ({ cle: f.cle, nom: f.nom, creees: cartes.filter(c => c.famille === f.cle).length, objectif: OBJECTIF_PAR_FAMILLE, etat: f.etat }));
}

/** Carte de la série correspondant à une commande du moteur (pour afficher la vraie carte pendant le jeu). */
export function carteDe(c: Carte): CarteSerie | null {
  return CARTES_SERIE1.find(x => x.moteur && x.moteur.t === c.t && (c.t !== "fleche" || (x.moteur as any).d === c.d) && (c.t !== "repeter" || (x.moteur as any).n === c.n)) || null;
}

/** Coupe un texte en lignes d'au plus `max` caractères (mots entiers). */
export function couperLignes(texte: string, max: number): string[] {
  const l: string[] = []; let cur = "";
  for (const m of texte.split(/\s+/)) { if (cur && (cur + " " + m).length > max) { l.push(cur); cur = m; } else cur = cur ? cur + " " + m : m; }
  if (cur) l.push(cur); return l;
}
