// ═══════════════════════════════════════════════════════════
// Bellaïa Play — catalogue des jeux et état RÉEL de chacun (règles pures, testées : tests/unit/t_jeux_catalogue.js).
// Règle : un jeu n'est présenté « Jouer » que s'il est réellement jouable. Les autres affichent leur état.
// Séparation stricte : jeunesse et adultes ne sont jamais mélangés (sections, couleurs, accès).
// Recherche du 10/12/2026 : 12 dépôts GitHub, 8 projets Vercel, Drive, 26 artefacts claude.ai.
// ═══════════════════════════════════════════════════════════

export type Public = "jeunesse" | "adulte";
export type Etat = "jouable" | "prototype" | "a_retrouver";
export type Lieu = "production" | "preversion" | "artefact_prive" | "branche" | "introuvable";
export type Lancement = { type: "route" | "externe"; url: string } | null;
export type CleAction = "jouer" | "previsualiser" | "administrer" | "contenus" | "niveaux" | "missions" | "joueurs" | "statistiques" | "acces" | "etat";

export type Jeu = {
  id: string; nom: string; public: Public; etat: Etat; lieu: Lieu; version: string; accroche: string;
  lancement: Lancement; admin: string | null;
  /** Jeu hébergé de façon privée dans Bellaïa (table jeux_ressources, migration 0163) : identifiant de la ressource. */
  integre?: string;
  fonctions: string[]; manques: string[]; joueurs: string; appareils: string; sauvegarde: string; source: string;
};

export const LIBELLE_ETAT: Record<Etat, string> = { jouable: "Jouable", prototype: "Prototype", a_retrouver: "Non retrouvé" };
export const LIBELLE_LIEU: Record<Lieu, string> = {
  production: "En production", preversion: "Préversion (branche de travail)", artefact_prive: "Artefact privé claude.ai", branche: "Branche de travail", introuvable: "Aucune version retrouvée",
};
export const LIBELLE_ACTION: Record<CleAction, string> = {
  jouer: "Jouer", previsualiser: "Prévisualiser", administrer: "Administrer", contenus: "Modifier les contenus", niveaux: "Ajouter des niveaux",
  missions: "Ajouter des missions", joueurs: "Gérer les joueurs", statistiques: "Statistiques", acces: "Gérer les accès", etat: "État réel du développement",
};

export const JEUX: Jeu[] = [
  { id: "ticode_guyane", nom: "Ti-Code Guyane", public: "jeunesse", etat: "jouable", lieu: "artefact_prive", version: "V3 (14/11/2026)",
    accroche: "Jouer, apprendre et découvrir la Guyane avec Ti-Colibri, de la petite section au CM2.",
    lancement: { type: "externe", url: "https://claude.ai/artifact/QoK9Yh3oMvnhYt9qRPu6pC" }, admin: null, integre: "ticode_guyane",
    fonctions: ["Plateaux de programmation par cartes", "Activités par niveau (PS au CM2)", "22 communes de Guyane et défi", "Livres lus à voix haute", "Loto illustré", "Fiches A4 à imprimer avec corrigés", "Réglages de lecture (taille, interligne, fond, voix)", "Espace adulte"],
    manques: ["Textes et images à valider avant publication", "Carte IGN sourcée", "Montée en gamme graphique"],
    joueurs: "Solo, sans compte", appareils: "iPhone, tablette, ordinateur", sauvegarde: "Sur l'appareil", source: "Intégré à Bellaïa (stockage privé) ; original : artefact privé, copie dans le dépôt privé de sauvegarde" },
  { id: "odyssee_guyanaise", nom: "L'Odyssée guyanaise", public: "jeunesse", etat: "jouable", lieu: "artefact_prive", version: "V7 (13/11/2026)",
    accroche: "Grand parcours en 3D au cœur du territoire : 80 cases, lianes et serpents, 54 cartes.",
    lancement: { type: "externe", url: "https://claude.ai/artifact/GpRzDHGsDDNgni6hEgRtZ7" }, admin: null, integre: "odyssee_guyanaise",
    fonctions: ["Plateau 3D (WebGL) de 80 cases", "54 cartes en 7 familles", "1 à 6 joueurs, jetons faune guyanaise", "4 niveaux, dont Petits explorateurs", "Questions à cocher, lecture à voix haute", "Mode découverte et carnet de l'explorateur", "Parties sauvegardées", "Jeu en ligne par code de salle (bêta, uniquement dans claude.ai)"],
    manques: ["Jeu en ligne entre appareils (bêta seulement dans claude.ai)", "Livret pédagogique et plateau imprimables (non retrouvés)", "Montée en gamme graphique"],
    joueurs: "1 à 6 sur le même appareil", appareils: "iPhone, tablette, ordinateur (WebGL)", sauvegarde: "Sur l'appareil, dans Bellaïa", source: "Intégré à Bellaïa (stockage privé) ; original : artefact privé, copie dans le dépôt privé de sauvegarde" },
  { id: "ticode_peyi", nom: "Ti-Code Péyi : le premier vol", public: "jeunesse", etat: "jouable", lieu: "preversion", version: "Scène 1 (10/12/2026)",
    accroche: "Aide Ti-Colibri à rejoindre son nid en programmant son vol.",
    lancement: { type: "route", url: "/jeux/ti-code-peyi" }, admin: null,
    fonctions: ["5 niveaux : séquences, boucles, débogage", "Commandes en icônes, « Répète »", "Erreurs expliquées à l'écran et à voix haute", "Étoiles et progression"],
    manques: ["Fusion avec Ti-Code Guyane V3", "Décors de niveau premium", "Espace parent ou enseignant"],
    joueurs: "Solo", appareils: "iPhone, tablette, ordinateur", sauvegarde: "Sur l'appareil", source: "Branche de travail, testé sur simulateur iPhone 13" },
  { id: "motipy_cartes", nom: "Mo Ti-Péyi : jeu de cartes", public: "jeunesse", etat: "prototype", lieu: "branche", version: "Séries 1 et 2 (15/12/2026)",
    accroche: "Jeu de cartes de programmation : séries 1 à 3 illustrées (22 cartes), 19 défis de la PS au CP, étoiles et missions, planche A4 imprimable.",
    lancement: null, admin: "motipy",
    fonctions: ["19 défis (PS, MS, GS, CP) : flèches, avancer, tourner, reculer, demi-tour, ramasser, sauter la crique, attendre, boucles (dont « jusqu'au carbet »), conditions (obstacle, fruit, animal, crique), débogage", "22 cartes illustrées (séries 1 à 3, dessins originaux)", "Plateau dessiné (Ti-Colibri, carbet, tronc, fruit, crique, agouti, tortue)", "Récompenses : 1 à 3 étoiles ; 3 missions avec badge", "Planche A4 recto verso (63 × 88 mm, traits de coupe)"],
    manques: ["938 cartes restantes sur l'objectif de 960", "Familles Événements et Récompenses : cartes physiques à rédiger et valider (étoiles et missions existent dans le moteur)", "Consignes et défis à valider", "Fusion avec le moteur Ti-Code"],
    joueurs: "Solo", appareils: "Web", sauvegarde: "Aucune", source: "Branche de travail" },
  { id: "secret_games", nom: "BSH Secret Games", public: "adulte", etat: "jouable", lieu: "production", version: "En production",
    accroche: "Jeux de cartes pour adultes, en couple ou entre amies.",
    lancement: { type: "route", url: "/bsh/secret-games" }, admin: "bsh",
    fonctions: ["Choix du jeu en cartes", "Tirage animé", "Multijoueur tour par tour", "Reprise après coupure réseau"], manques: ["Modernisation graphique demandée"],
    joueurs: "Multijoueur en ligne", appareils: "iPhone, ordinateur", sauvegarde: "Base de données (parties)", source: "Production" },
  { id: "secret_world", nom: "BSH Secret World", public: "adulte", etat: "prototype", lieu: "branche", version: "Phase 1",
    accroche: "Monde à explorer : Grand Hall et Red Room.",
    lancement: { type: "route", url: "/bsh/secret-world" }, admin: null,
    fonctions: ["Exploration isométrique de 2 salles"], manques: ["3D", "Avatars", "Manoir d'environ 20 pièces", "Multijoueur", "Voix"],
    joueurs: "Solo", appareils: "Web", sauvegarde: "Aucune", source: "Branche de travail" },
  { id: "moovii", nom: "BSH Moovii", public: "adulte", etat: "a_retrouver", lieu: "introuvable", version: "—",
    accroche: "Aucune version retrouvée : 12 dépôts, 8 projets Vercel, Drive et 26 artefacts vérifiés le 10/12.",
    lancement: null, admin: null, fonctions: [], manques: ["Une source à transmettre par Import Studio, si elle existe ailleurs"],
    joueurs: "—", appareils: "—", sauvegarde: "—", source: "Introuvable à ce jour" },
];

/** Jeux d'un univers (jamais de mélange jeunesse / adultes). */
export function jeuxDe(p: Public): Jeu[] { return JEUX.filter(j => j.public === p); }

/** Actions proposées pour un jeu : disponible, ou « à développer » (jamais un bouton qui ne fait rien). */
export function actionsDe(j: Jeu): { cle: CleAction; disponible: boolean; cible?: string }[] {
  const jouable = j.etat === "jouable" && (!!j.integre || !!j.lancement);
  const peutVoir = !!j.lancement || !!j.integre;
  const cibleJeu = j.integre ? `jeu:${j.integre}` : j.lancement?.url;
  return [
    { cle: "jouer", disponible: jouable, cible: jouable ? cibleJeu : undefined },
    { cle: "previsualiser", disponible: peutVoir && !jouable, cible: peutVoir && !jouable ? cibleJeu : undefined },
    { cle: "administrer", disponible: !!j.admin, cible: j.admin || undefined },
    { cle: "contenus", disponible: j.id === "secret_games", cible: j.id === "secret_games" ? "bsh" : undefined },
    { cle: "niveaux", disponible: false }, { cle: "missions", disponible: false }, { cle: "joueurs", disponible: false },
    { cle: "statistiques", disponible: false }, { cle: "acces", disponible: j.public === "adulte" && !!j.admin, cible: j.public === "adulte" && j.admin ? "acces" : undefined },
    { cle: "etat", disponible: true },
  ];
}

export function compter() {
  return { total: JEUX.length, jouables: JEUX.filter(j => j.etat === "jouable").length, prototypes: JEUX.filter(j => j.etat === "prototype").length, introuvables: JEUX.filter(j => j.etat === "a_retrouver").length };
}
