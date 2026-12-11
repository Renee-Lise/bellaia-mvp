// ═══════════════════════════════════════════════════════════
// Registre des fonctionnalités et de leurs chemins d'accès (moteur interne sans IA payante).
// Il sert à ORIENTER : « où déposer / où retrouver / importer / créer » → la bonne rubrique, avec un bouton qui l'ouvre.
// Chaque entrée dit honnêtement où la fonction existe : production, préversion (branche) ou en préparation.
// Le bouton n'est proposé que si la page existe dans l'application installée.
// Testé : tests/unit/t_moteur_interne.js
// ═══════════════════════════════════════════════════════════
export type Disponibilite = "production" | "preversion" | "preparation";
export type Fonctionnalite = { id: string; libelle: string; chemin: string; page: string | null; disponibilite: Disponibilite; motsCles: RegExp; detail: string };

export const REGISTRE: Fonctionnalite[] = [
  { id: "guardian", libelle: "Sauvegardes et sécurité (Bellaïa Guardian)", chemin: "Accueil › Automatisations › Bellaïa Guardian", page: "guardian", disponibilite: "production",
    motsCles: /sauvegardes?|restauration|guardian|securite (de|des) (mes )?donnees|mes donnees sont(-| )elles protegees/,
    detail: "État réel et daté des sauvegardes (quotidienne, complète), de la dernière restauration vérifiée, des automatisations, des accès et des services. Lecture seule ; aucun secret affiché. En production (fondatrice) depuis le 11/12 ; lecture en direct dès que le jeton de lecture (G2) est configuré, sinon « Intervention requise »." },
  { id: "importer_classer", libelle: "Importer et classer (Import Studio)", chemin: "Accueil › Import Studio (ou Fichiers › Import Studio)", page: "import_studio", disponibilite: "production",
    motsCles: /ou (mettre|deposer|ranger|classer|envoyer|stocker|importer)|deposer (mes|des|un|une)|importer (mes|des|un|une) (fichiers?|documents?)|ranger (mes|des) (fichiers?|documents?)/,
    detail: "Dépôt unique : fichiers, photos, vidéos, audio, liens et idées dictées, reconnus et orientés vers leur pôle ; les cas incertains restent « À classer ». En production (fondatrice) depuis le 11/12 ; le classement se fait sur l'appareil (analyse réelle du contenu, OCR et transcription : en développement). Les dépôts par pôle ci-dessous restent valables." },
  { id: "importer_recettes", libelle: "Importer des recettes (Bella'Food)", chemin: "Food › Bella'Food › Importer", page: "food", disponibilite: "production",
    motsCles: /importer? (mes |des |une |les )?recettes?|recettes?.*(importer|deposer|ajouter)|ou (mettre|deposer).*(recettes?|fiches? techniques?)/,
    detail: "Fichiers, photos, Word, PDF, ZIP, texte collé ou lien ; originaux privés, empreinte anti-doublon, validation dans la Bibliothèque." },
  { id: "importer_fiches", libelle: "Importer des fiches pédagogiques", chemin: "Éditions › Atelier pédagogique › Importer", page: "atelier_pedago", disponibilite: "preversion",
    motsCles: /importer? (mes |des |les )?fiches?|fiches? pedagogiques?|(mo ?ti ?peyi|motipy).*(importer|deposer|ajouter)|ou (mettre|deposer).*fiches?/,
    detail: "PDF multipages découpés, ZIP, Word, images ; doublons, versions, reprise après coupure. Disponible en préversion ; en production : Mo Ti-Péyi › Atelier." },
  { id: "deposer_piece", libelle: "Déposer une facture, un devis, un document administratif", chemin: "Gestion › Fichiers", page: "documents", disponibilite: "production",
    motsCles: /(deposer|ranger|ajouter|importer).*(factures?|devis|contrats?|pieces?|justificatifs?|attestations?)|ou (mettre|deposer|ranger).*(factures?|devis|contrats?|justificatifs?)/,
    detail: "Pièces conservées en privé ; les devis et factures émis se créent dans Documents & factures." },
  { id: "retrouver_document", libelle: "Retrouver un document", chemin: "Organisation › Bellaïa Documents", page: "documents_bib", disponibilite: "production",
    motsCles: /ou (retrouver|trouver|sont|est)|retrouver (mes|un|une|le|la)|chercher (un|une|mes) (document|fichier)/,
    detail: "Modèles, documents générés et pièces ; Gestion › Fichiers pour les fichiers déposés ; Bellaïa Library pour les ouvrages." },
  { id: "ajouter_idee", libelle: "Ajouter une idée de production", chemin: "Éditions › Atelier pédagogique › Idées", page: "atelier_pedago", disponibilite: "preversion",
    motsCles: /(ajouter|noter|deposer|enregistrer) (une |mon |mes )?idees?|boite a idees|idee de (production|fiche|livre|jeu)/,
    detail: "Idée écrite ou dictée, photos, liens, fichiers ; transformable en mission. Disponible en préversion." },
  { id: "creer_mission", libelle: "Créer une mission", chemin: "Organisation › Équipe › ＋ Mission", page: "equipe", disponibilite: "production",
    motsCles: /(creer|attribuer|confier|ajouter|donner) (une |des )?missions?|nouvelle mission|mission (a|pour) (mon|mes|l')?assistante?/,
    detail: "Consignes, échéance, priorité, personne assignée ; suivi « À valider » puis validation." },
  { id: "dicter", libelle: "Dicter ou écrire à voix haute", chemin: "Organisation › Bellaïa Voice Studio", page: "voice_studio", disponibilite: "preversion",
    motsCles: /dicter|dictee|voice studio|a voix haute|outils? vocaux|vocal/,
    detail: "Dictée sur l'appareil, couches de texte, lecture à voix haute (sans IA payante)." },
  { id: "jeux", libelle: "Bellaïa Play, le centre des jeux", chemin: "Accueil › Univers interactifs", page: "jeux", disponibilite: "production",
    motsCles: /\bjeux?\b|ti.?code|odyssee guyanaise|secret games|secret world|moovii/,
    detail: "Tous les jeux et leur état réel : Ti-Code Guyane V3 et L'Odyssée guyanaise (jouables), Ti-Code Péyi, Secret Games, Secret World. Jeunesse et adultes séparés. En production (fondatrice) depuis le 11/12 ; aucun multijoueur présenté comme opérationnel." },
];

const sa = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[’']/g, "'");

/** Questions d'ORIENTATION (où / comment / importer / créer) : distinctes des CONSULTATIONS (combien, lesquels). */
export function estOrientation(question: string): boolean {
  const s = sa(question);
  return /\bou (mettre|deposer|ranger|classer|envoyer|stocker|importer|retrouver|trouver|sont|est|puis-je|je peux)\b|comment (importer|deposer|ajouter|creer|attribuer|dicter|trouver|retrouver)|\b(importer|deposer|ajouter|creer|attribuer|confier|dicter)\b.*\b(fichiers?|documents?|recettes?|fiches?|idees?|missions?|factures?|devis)\b|\bboite a idees\b|\bcentre des jeux\b/.test(s);
}

/** Fonctionnalités correspondant à une question d'orientation, de la plus précise à la plus générale. */
export function orienter(question: string): Fonctionnalite[] {
  const s = sa(question);
  const trouvees = REGISTRE.filter(f => f.motsCles.test(s));
  // « Où mettre mes fichiers ? » (sans type précis) : point d'entrée général + dépôts par pôle disponibles
  if (trouvees.length === 1 && trouvees[0].id === "importer_classer") return [trouvees[0], ...REGISTRE.filter(f => ["importer_recettes", "importer_fiches", "deposer_piece"].includes(f.id))];
  return trouvees.sort((a, b) => (a.id === "importer_classer" ? 1 : 0) - (b.id === "importer_classer" ? 1 : 0));
}

/** Une rubrique n'est présentée comme accessible que si sa page existe dans la version installée (pagesConnues). */
export function estAccessible(x: Fonctionnalite, pagesConnues?: string[]): boolean {
  if (!x.page || x.disponibilite === "preparation") return false;
  return !pagesConnues || pagesConnues.includes(x.page);
}

export function texteOrientation(f: Fonctionnalite[], pagesConnues?: string[]): string {
  if (!f.length) return "Je ne connais pas encore cette rubrique. Dites par exemple : « Où déposer une facture ? », « Importer mes recettes », « Créer une mission ».";
  const etat: Record<Disponibilite, string> = { production: "", preversion: " (préversion)", preparation: " (en préparation)" };
  const mention = (x: Fonctionnalite) => x.disponibilite !== "preparation" && x.page && pagesConnues && !pagesConnues.includes(x.page)
    ? " (pas encore dans cette version de l'application)" : etat[x.disponibilite];
  return "Voici où aller (sans IA payante) :\n" + f.map(x => `• ${x.libelle}${mention(x)} — ${x.chemin}\n  ${x.detail}`).join("\n");
}
