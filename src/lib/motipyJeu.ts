// ═══════════════════════════════════════════════════════════
// Mo Ti-Péyi — moteur du jeu pédagogique de cartes (programmation débranchée, PS → CP).
// Code pur, sans dépendance, testé par tests/unit/t_motipy_jeu.js.
// Familles du cahier des charges : déplacements, actions, nature (cases du plateau), conditions,
// boucles, débogage, événements, récompenses.
// • PS / MS / GS : cartes FLÈCHES absolues (↑ ↓ ← →), programmes courts.
// • CP : cartes RELATIVES (avancer, tourner), boucles « répéter » et condition « si obstacle ».
// • Débogage : un programme contient UNE carte fausse ; l'enfant la trouve et la remplace.
// Les textes et défis sont des BROUILLONS : à relire par la fondatrice avant toute diffusion aux familles.
// ═══════════════════════════════════════════════════════════

export type Niveau = "PS" | "MS" | "GS" | "CP";
export type Dir = "N" | "E" | "S" | "O";
export type Pos = { x: number; y: number };
export type Carte =
  | { t: "fleche"; d: Dir }                       // Déplacements (maternelle)
  | { t: "avancer" } | { t: "gauche" } | { t: "droite" }   // Déplacements (CP)
  | { t: "ramasser" }                             // Actions
  | { t: "repeter"; n: number; corps: Carte[] }   // Boucles
  | { t: "si_obstacle"; alors: Carte[]; sinon: Carte[] } // Conditions
  // Série 2 (15/12/2026) : marche arrière, demi-tour, condition sur la case, boucle « jusqu'au carbet »
  | { t: "reculer" } | { t: "demi_tour" }
  | { t: "si_fruit"; alors: Carte[] }
  | { t: "jusqu_arrivee"; corps: Carte[] }
  // Série 3 (15/12/2026) : nature guyanaise — crique à sauter, animaux de passage, attente, conditions multiples
  | { t: "sauter" } | { t: "attendre" }
  | { t: "si_animal"; alors: Carte[]; sinon: Carte[] }
  | { t: "si_eau"; alors: Carte[]; sinon: Carte[] };
/** Animal de passage : occupe sa case tant que le temps (nombre d'actions jouées) est inférieur à `part`. */
export type Animal = { pos: Pos; nom: string; part: number };
export type Defi = {
  id: string; niveau: Niveau; titre: string; consigne: string;
  taille: { l: number; h: number }; depart: Pos; dir: Dir; arrivee: Pos;
  obstacles?: Pos[]; fruits?: Pos[];
  eau?: Pos[];                    // crique : on ne marche pas dedans, on la saute (une case d'eau au plus)
  animaux?: Animal[];             // animaux de passage : attendre qu'ils partent
  parfait?: number;               // nombre de cartes pour 3 étoiles (sinon 2 étoiles si réussi)
  cartes: Carte["t"][];           // cartes disponibles
  maxCartes: number;              // longueur maximale du programme (cartes posées)
  debogage?: Carte[];             // programme à réparer (une seule carte fausse)
};
export type Etat = { pos: Pos; dir: Dir; fruits: string[]; pas: number };
export type Resultat = { statut: "reussi" | "pas_arrive" | "obstacle" | "hors_plateau" | "fruits_manquants" | "trop_long" | "eau" | "animal" | "saut_impossible"; trace: Etat[]; message: string };

const VECT: Record<Dir, Pos> = { N: { x: 0, y: -1 }, E: { x: 1, y: 0 }, S: { x: 0, y: 1 }, O: { x: -1, y: 0 } };
const GAUCHE: Record<Dir, Dir> = { N: "O", O: "S", S: "E", E: "N" };
const DROITE: Record<Dir, Dir> = { N: "E", E: "S", S: "O", O: "N" };
const cle = (p: Pos) => `${p.x},${p.y}`;
export const MAX_PAS = 200;

/** Nombre de cartes posées (une boucle compte 1 + son contenu, comme sur la table). */
export function compterCartes(p: Carte[]): number {
  return p.reduce((n, c) => n + 1 + (c.t === "repeter" || c.t === "jusqu_arrivee" ? compterCartes(c.corps) : c.t === "si_obstacle" || c.t === "si_animal" || c.t === "si_eau" ? compterCartes(c.alors) + compterCartes(c.sinon) : c.t === "si_fruit" ? compterCartes(c.alors) : 0), 0);
}

export function executer(defi: Defi, programme: Carte[]): Resultat {
  const obst = new Set((defi.obstacles || []).map(cle));
  const fruitsDefi = new Set((defi.fruits || []).map(cle));
  const eau = new Set((defi.eau || []).map(cle));
  const animalSur = (p: Pos) => (defi.animaux || []).find(a => a.pos.x === p.x && a.pos.y === p.y && e.pas < a.part) || null;
  let e: Etat = { pos: { ...defi.depart }, dir: defi.dir, fruits: [], pas: 0 };
  const trace: Etat[] = [{ ...e, pos: { ...e.pos }, fruits: [...e.fruits] }];
  const fin = (statut: Resultat["statut"], message: string): Resultat => ({ statut, trace, message });
  if (compterCartes(programme) > defi.maxCartes) return fin("trop_long", `Programme trop long : ${defi.maxCartes} cartes au maximum.`);
  const devant = (): Pos => ({ x: e.pos.x + VECT[e.dir].x, y: e.pos.y + VECT[e.dir].y });
  const bloque = (p: Pos) => obst.has(cle(p)) || p.x < 0 || p.y < 0 || p.x >= defi.taille.l || p.y >= defi.taille.h;
  let erreur: Resultat | null = null;
  const bouger = (d: Dir, garderDir?: Dir) => {
    const v = VECT[d]; const n = { x: e.pos.x + v.x, y: e.pos.y + v.y };
    if (n.x < 0 || n.y < 0 || n.x >= defi.taille.l || n.y >= defi.taille.h) { erreur = fin("hors_plateau", "Ti-Colibri sort du plateau."); return; }
    if (obst.has(cle(n))) { erreur = fin("obstacle", "Ti-Colibri se cogne contre un obstacle."); return; }
    if (eau.has(cle(n))) { erreur = fin("eau", "Ti-Colibri tombe dans la crique : il fallait sauter."); return; }
    const a = animalSur(n); if (a) { erreur = fin("animal", `Ti-Colibri dérange ${a.nom} : il fallait attendre qu'il passe.`); return; }
    e = { ...e, pos: n, dir: garderDir || d, pas: e.pas + 1 };
    trace.push({ ...e, pos: { ...e.pos }, fruits: [...e.fruits] });
  };
  const jouer = (liste: Carte[]) => {
    for (const c of liste) {
      if (erreur) return;
      if (e.pas > MAX_PAS) { erreur = fin("trop_long", "Le programme ne s'arrête pas."); return; }
      switch (c.t) {
        case "fleche": bouger(c.d); break;
        case "avancer": bouger(e.dir); break;
        case "gauche": e = { ...e, dir: GAUCHE[e.dir], pas: e.pas + 1 }; trace.push({ ...e, pos: { ...e.pos }, fruits: [...e.fruits] }); break;
        case "droite": e = { ...e, dir: DROITE[e.dir], pas: e.pas + 1 }; trace.push({ ...e, pos: { ...e.pos }, fruits: [...e.fruits] }); break;
        case "ramasser": {
          const k = cle(e.pos);
          if (fruitsDefi.has(k) && !e.fruits.includes(k)) e = { ...e, fruits: [...e.fruits, k] };
          e = { ...e, pas: e.pas + 1 }; trace.push({ ...e, pos: { ...e.pos }, fruits: [...e.fruits] }); break;
        }
        case "repeter": for (let i = 0; i < Math.max(0, Math.min(c.n, 10)); i++) jouer(c.corps); break;
        case "si_obstacle": jouer(bloque(devant()) ? c.alors : c.sinon); break;
        case "reculer": bouger(DROITE[DROITE[e.dir]], e.dir); break;   // recule d'une case sans se retourner
        case "demi_tour": e = { ...e, dir: DROITE[DROITE[e.dir]], pas: e.pas + 1 }; trace.push({ ...e, pos: { ...e.pos }, fruits: [...e.fruits] }); break;
        case "si_fruit": { const k = cle(e.pos); if (fruitsDefi.has(k) && !e.fruits.includes(k)) jouer(c.alors); break; }
        case "attendre": e = { ...e, pas: e.pas + 1 }; trace.push({ ...e, pos: { ...e.pos }, fruits: [...e.fruits] }); break;
        case "sauter": {
          const m = devant(), v = VECT[e.dir], n = { x: m.x + v.x, y: m.y + v.y };
          if (!eau.has(cle(m))) { erreur = fin("saut_impossible", "Il n'y a pas de crique à sauter devant Ti-Colibri."); break; }
          if (n.x < 0 || n.y < 0 || n.x >= defi.taille.l || n.y >= defi.taille.h || obst.has(cle(n)) || eau.has(cle(n)) || animalSur(n)) { erreur = fin("saut_impossible", "Ti-Colibri ne peut pas atterrir de l'autre côté."); break; }
          e = { ...e, pos: n, pas: e.pas + 1 }; trace.push({ ...e, pos: { ...e.pos }, fruits: [...e.fruits] }); break;
        }
        case "si_animal": jouer(animalSur(devant()) ? c.alors : c.sinon); break;
        case "si_eau": jouer(eau.has(cle(devant())) ? c.alors : c.sinon); break;
        case "jusqu_arrivee": {
          let tours = 0;
          while (!erreur && !(e.pos.x === defi.arrivee.x && e.pos.y === defi.arrivee.y)) {
            if (++tours > 50 || !c.corps.length) { erreur = fin("trop_long", "La boucle ne mène pas au carbet."); break; }
            const avant = e.pas; jouer(c.corps); if (erreur) break; if (e.pas === avant) { erreur = fin("trop_long", "La boucle ne fait pas avancer Ti-Colibri."); break; }
          }
          break;
        }
      }
    }
  };
  jouer(programme);
  if (erreur) return erreur;
  if (e.pos.x !== defi.arrivee.x || e.pos.y !== defi.arrivee.y) return fin("pas_arrive", "Ti-Colibri n'est pas encore arrivé au carbet.");
  if (fruitsDefi.size && e.fruits.length < fruitsDefi.size) return fin("fruits_manquants", `Il manque ${fruitsDefi.size - e.fruits.length} fruit(s) à ramasser.`);
  return fin("reussi", "Bravo ! Ti-Colibri est arrivé.");
}

/** Recherche d'une solution la plus courte (vérifie que chaque défi est faisable). Cartes simples seulement. */
export function solutionMinimale(defi: Defi): Carte[] | null {
  const simples: Carte[] = [];
  for (const t of defi.cartes) {
    if (t === "fleche") (["N", "E", "S", "O"] as Dir[]).forEach(d => simples.push({ t: "fleche", d }));
    else if (t === "avancer" || t === "gauche" || t === "droite" || t === "ramasser" || t === "reculer" || t === "demi_tour" || t === "sauter" || t === "attendre") simples.push({ t } as Carte);
  }
  const fruits = (defi.fruits || []).map(cle);
  type Noeud = { pos: Pos; dir: Dir; f: string[]; prog: Carte[] };
  const vus = new Set<string>(); const file: Noeud[] = [{ pos: defi.depart, dir: defi.dir, f: [], prog: [] }];
  const obst = new Set((defi.obstacles || []).map(cle)); const eau = new Set((defi.eau || []).map(cle));
  const libre = (p: Pos, t: number) => !(p.x < 0 || p.y < 0 || p.x >= defi.taille.l || p.y >= defi.taille.h || obst.has(cle(p)) || eau.has(cle(p))
    || (defi.animaux || []).some(a => a.pos.x === p.x && a.pos.y === p.y && t < a.part));
  const temps = !!(defi.animaux || []).length; // avec des animaux, le temps fait partie de l'état
  while (file.length) {
    const n = file.shift()!;
    if (n.pos.x === defi.arrivee.x && n.pos.y === defi.arrivee.y && n.f.length === fruits.length) return n.prog;
    if (n.prog.length >= 24) continue;
    for (const c of simples) {
      let pos = n.pos, dir = n.dir, f = n.f; const t = n.prog.length;
      if (c.t === "fleche" || c.t === "avancer") { const d = c.t === "fleche" ? c.d : dir; const p = { x: pos.x + VECT[d].x, y: pos.y + VECT[d].y };
        if (!libre(p, t)) continue; pos = p; dir = d; }
      else if (c.t === "reculer") { const d = DROITE[DROITE[dir]]; const p = { x: pos.x + VECT[d].x, y: pos.y + VECT[d].y };
        if (!libre(p, t)) continue; pos = p; }
      else if (c.t === "sauter") { const m = { x: pos.x + VECT[dir].x, y: pos.y + VECT[dir].y }, p = { x: m.x + VECT[dir].x, y: m.y + VECT[dir].y };
        if (!eau.has(cle(m)) || !libre(p, t)) continue; pos = p; }
      else if (c.t === "attendre") { if (!temps) continue; }
      else if (c.t === "demi_tour") dir = DROITE[DROITE[dir]];
      else if (c.t === "gauche") dir = GAUCHE[dir]; else if (c.t === "droite") dir = DROITE[dir];
      else if (c.t === "ramasser") { const k = cle(pos); if (!fruits.includes(k) || f.includes(k)) continue; f = [...f, k].sort(); }
      const k = `${cle(pos)}|${dir}|${f.join(";")}${temps ? "|" + Math.min(t + 1, 30) : ""}`; if (vus.has(k)) continue; vus.add(k);
      file.push({ pos, dir, f, prog: [...n.prog, c] });
    }
  }
  return null;
}

/** Débogage : indique la première carte à partir de laquelle le programme échoue (aide pour l'adulte). */
export function premiereCarteFautive(defi: Defi, programme: Carte[]): number | null {
  if (executer(defi, programme).statut === "reussi") return null;
  for (let i = 0; i < programme.length; i++) {
    const r = executer({ ...defi, arrivee: { x: -1, y: -1 }, fruits: [] }, programme.slice(0, i + 1));
    if (r.statut === "obstacle" || r.statut === "hors_plateau") return i;
  }
  return programme.length - 1;
}

const F = (d: Dir): Carte => ({ t: "fleche", d });
/** Défis BROUILLONS (3 par niveau), à relire avant diffusion. Thème : nature guyanaise (fleuve, carbet, fruits). */
export const DEFIS: Defi[] = [
  { id: "ps-1", niveau: "PS", titre: "Le chemin du carbet", consigne: "Aide Ti-Colibri à rejoindre le carbet.", taille: { l: 4, h: 1 }, depart: { x: 0, y: 0 }, dir: "E", arrivee: { x: 3, y: 0 }, cartes: ["fleche"], maxCartes: 4 },
  { id: "ps-2", niveau: "PS", titre: "Vers la pirogue", consigne: "Descends jusqu'à la pirogue.", taille: { l: 1, h: 4 }, depart: { x: 0, y: 0 }, dir: "S", arrivee: { x: 0, y: 3 }, cartes: ["fleche"], maxCartes: 4 },
  { id: "ps-3", niveau: "PS", titre: "Le coin du jardin", consigne: "Avance puis descends.", taille: { l: 3, h: 3 }, depart: { x: 0, y: 0 }, dir: "E", arrivee: { x: 2, y: 2 }, cartes: ["fleche"], maxCartes: 5 },
  { id: "ms-1", niveau: "MS", titre: "Le tronc tombé", consigne: "Contourne le tronc pour rejoindre le carbet.", taille: { l: 4, h: 3 }, depart: { x: 0, y: 1 }, dir: "E", arrivee: { x: 3, y: 1 }, obstacles: [{ x: 1, y: 1 }, { x: 2, y: 1 }], cartes: ["fleche"], maxCartes: 6 },
  { id: "ms-2", niveau: "MS", titre: "La mangue", consigne: "Ramasse la mangue puis rentre au carbet.", taille: { l: 4, h: 4 }, depart: { x: 0, y: 0 }, dir: "E", arrivee: { x: 3, y: 3 }, fruits: [{ x: 2, y: 0 }], cartes: ["fleche", "ramasser"], maxCartes: 8 },
  { id: "ms-3", niveau: "MS", titre: "Le caïman dort", consigne: "Passe loin du caïman.", taille: { l: 4, h: 4 }, depart: { x: 0, y: 3 }, dir: "N", arrivee: { x: 3, y: 0 }, obstacles: [{ x: 1, y: 2 }, { x: 2, y: 1 }], cartes: ["fleche"], maxCartes: 6 },
  { id: "gs-1", niveau: "GS", titre: "Deux fruits", consigne: "Ramasse le maracudja et la goyave.", taille: { l: 5, h: 4 }, depart: { x: 0, y: 0 }, dir: "E", arrivee: { x: 4, y: 3 }, fruits: [{ x: 3, y: 0 }, { x: 1, y: 3 }], obstacles: [{ x: 2, y: 2 }], cartes: ["fleche", "ramasser"], maxCartes: 14 },
  { id: "gs-2", niveau: "GS", titre: "La crique", consigne: "Trouve le passage sur les roches.", taille: { l: 5, h: 5 }, depart: { x: 0, y: 4 }, dir: "N", arrivee: { x: 4, y: 0 }, obstacles: [{ x: 1, y: 4 }, { x: 1, y: 3 }, { x: 3, y: 0 }, { x: 2, y: 2 }, { x: 3, y: 2 }], cartes: ["fleche"], maxCartes: 10 },
  { id: "gs-3", niveau: "GS", titre: "Le programme cassé", consigne: "Une carte est fausse : trouve-la et remplace-la.", taille: { l: 4, h: 3 }, depart: { x: 0, y: 0 }, dir: "E", arrivee: { x: 3, y: 2 }, obstacles: [{ x: 2, y: 0 }], cartes: ["fleche"], maxCartes: 6, debogage: [F("E"), F("E"), F("E"), F("S"), F("E")] },
  { id: "cp-1", niveau: "CP", titre: "Avancer et tourner", consigne: "Ti-Colibri regarde vers la droite. Utilise avancer et tourner.", taille: { l: 4, h: 4 }, depart: { x: 0, y: 0 }, dir: "E", arrivee: { x: 3, y: 3 }, cartes: ["avancer", "gauche", "droite"], maxCartes: 8 },
  { id: "cp-2", niveau: "CP", titre: "La grande boucle", consigne: "Répète pour faire le tour de la mare.", taille: { l: 5, h: 5 }, depart: { x: 0, y: 4 }, dir: "N", arrivee: { x: 4, y: 4 }, obstacles: [{ x: 1, y: 1 }, { x: 1, y: 2 }, { x: 1, y: 3 }, { x: 1, y: 4 }, { x: 2, y: 1 }, { x: 3, y: 1 }, { x: 2, y: 2 }, { x: 2, y: 3 }, { x: 2, y: 4 }, { x: 3, y: 2 }, { x: 3, y: 3 }, { x: 3, y: 4 }], cartes: ["avancer", "gauche", "droite", "repeter"], maxCartes: 9 },
  { id: "cp-3", niveau: "CP", titre: "Si un obstacle…", consigne: "Avance tout droit ; s'il y a un obstacle, tourne.", taille: { l: 5, h: 3 }, depart: { x: 0, y: 0 }, dir: "E", arrivee: { x: 4, y: 2 }, cartes: ["avancer", "gauche", "droite", "repeter", "si_obstacle"], maxCartes: 8 },
  // Série 2 (brouillons, 15/12/2026) — chaque défi exige la nouvelle carte (la limite de cartes empêche de la contourner)
  { id: "cp-4", niveau: "CP", titre: "Marche arrière", consigne: "Ti-Colibri regarde le mur. Ramène-le au carbet sans te retourner.", taille: { l: 4, h: 1 }, depart: { x: 3, y: 0 }, dir: "E", arrivee: { x: 0, y: 0 }, cartes: ["avancer", "gauche", "droite", "reculer", "demi_tour"], maxCartes: 3 },
  { id: "cp-5", niveau: "CP", titre: "Jusqu'au carbet", consigne: "Avec deux cartes seulement : avance jusqu'à ce que Ti-Colibri arrive.", taille: { l: 6, h: 1 }, depart: { x: 0, y: 0 }, dir: "E", arrivee: { x: 5, y: 0 }, cartes: ["avancer", "jusqu_arrivee"], maxCartes: 2 },
  { id: "cp-6", niveau: "CP", titre: "Les fruits du chemin", consigne: "Sur le chemin, ramasse chaque fruit… seulement s'il y en a un.", taille: { l: 6, h: 1 }, depart: { x: 0, y: 0 }, dir: "E", arrivee: { x: 5, y: 0 }, fruits: [{ x: 1, y: 0 }, { x: 3, y: 0 }, { x: 4, y: 0 }], cartes: ["avancer", "ramasser", "jusqu_arrivee", "si_fruit"], maxCartes: 4 },
  // Série 3 (brouillons, 15/12/2026) — crique, animaux de passage, conditions ; chaque défi exige la nouvelle carte
  { id: "cp-7", niveau: "CP", titre: "Le saut de la crique", consigne: "Une petite crique coupe le chemin : saute-la pour rejoindre le carbet.", taille: { l: 5, h: 1 }, depart: { x: 0, y: 0 }, dir: "E", arrivee: { x: 4, y: 0 }, eau: [{ x: 2, y: 0 }], cartes: ["avancer", "sauter"], maxCartes: 3, parfait: 3 },
  { id: "cp-8", niveau: "CP", titre: "L'agouti traverse", consigne: "Un agouti traverse le sentier. Attends qu'il soit passé.", taille: { l: 4, h: 1 }, depart: { x: 0, y: 0 }, dir: "E", arrivee: { x: 3, y: 0 }, animaux: [{ pos: { x: 2, y: 0 }, nom: "l'agouti", part: 3 }], cartes: ["avancer", "attendre"], maxCartes: 6, parfait: 5 },
  { id: "cp-9", niveau: "CP", titre: "Les tortues du sentier", consigne: "Deux tortues avancent lentement. Avec 4 cartes : si un animal est devant, attends ; sinon, avance.", taille: { l: 6, h: 1 }, depart: { x: 0, y: 0 }, dir: "E", arrivee: { x: 5, y: 0 }, animaux: [{ pos: { x: 2, y: 0 }, nom: "la tortue", part: 3 }, { pos: { x: 4, y: 0 }, nom: "la petite tortue", part: 7 }], cartes: ["avancer", "attendre", "si_animal", "jusqu_arrivee"], maxCartes: 4, parfait: 4 },
  { id: "cp-10", niveau: "CP", titre: "Les deux criques", consigne: "Avec 4 cartes : si l'eau est devant, saute ; sinon, avance — jusqu'au carbet.", taille: { l: 7, h: 1 }, depart: { x: 0, y: 0 }, dir: "E", arrivee: { x: 6, y: 0 }, eau: [{ x: 2, y: 0 }, { x: 5, y: 0 }], cartes: ["avancer", "sauter", "si_eau", "jusqu_arrivee"], maxCartes: 4, parfait: 4 },
];

/** Récompense : 0 étoile si échec ; 3 étoiles si le programme est aussi court que le « parfait » du défi ; sinon 2. */
export function etoiles(defi: Defi, programme: Carte[]): 0 | 2 | 3 {
  if (executer(defi, programme).statut !== "reussi") return 0;
  return compterCartes(programme) <= (defi.parfait ?? defi.maxCartes) ? 3 : 2;
}

/** Missions : suites de défis ; la récompense (badge) s'obtient quand tous les défis sont réussis. */
export type Mission = { id: string; titre: string; recit: string; defis: string[]; badge: string };
export const MISSIONS: Mission[] = [
  { id: "m-carbet", titre: "La tournée du carbet", recit: "Ti-Colibri apprend à se déplacer autour du carbet.", defis: ["ps-1", "ps-2", "ps-3"], badge: "Petite plume" },
  { id: "m-fruits", titre: "La cueillette", recit: "Ramasser les fruits du jardin créole sans se cogner.", defis: ["ms-2", "gs-1", "cp-6"], badge: "Panier de fruits" },
  { id: "m-foret", titre: "Le sentier de la forêt", recit: "Sauter les criques et laisser passer les animaux.", defis: ["cp-7", "cp-8", "cp-9", "cp-10"], badge: "Ami de la forêt" },
];
export function progressionMission(m: Mission, reussis: Set<string>): { faits: number; total: number; badge: boolean } {
  const faits = m.defis.filter(d => reussis.has(d)).length;
  return { faits, total: m.defis.length, badge: faits === m.defis.length };
}

export const LIBELLES: Record<string, string> = { fleche: "Flèche", avancer: "Avancer", gauche: "Tourner à gauche", droite: "Tourner à droite", ramasser: "Ramasser", repeter: "Répéter", si_obstacle: "Si obstacle", reculer: "Reculer", demi_tour: "Demi-tour", si_fruit: "Si fruit", jusqu_arrivee: "Répète jusqu'au carbet", sauter: "Sauter la crique", attendre: "Attendre", si_animal: "Si un animal est devant", si_eau: "Si la crique est devant" };
