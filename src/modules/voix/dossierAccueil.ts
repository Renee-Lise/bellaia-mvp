// ═══════════════════════════════════════════════════════════
// Dossier d'accueil de l'assistante éditoriale (Bellaïa Éditions) — BROUILLON À VÉRIFIER (04/12/2026).
// Généré à partir des référentiels existants (permissions, interdits, circuit de validation, ouvrages autorisés)
// pour ne jamais diverger de ce que l'application applique réellement.
// Le statut juridique n'est PAS présumé : il reste à choisir, et chaque statut a sa propre liste de pièces.
// Aucune donnée juridique inventée : les obligations incertaines portent « [À VÉRIFIER …] ».
// Testé : tests/unit/t_dossier_accueil.js
// ═══════════════════════════════════════════════════════════
import { PERMISSIONS_EDITORIALES, INTERDITS_PAR_DEFAUT, STATUTS_CIRCUIT, RESERVES_FONDATRICE, ETAPES } from "./editorial";

export type StatutPossible = "a_definir" | "salariee" | "independante" | "stagiaire" | "benevole";

export const STATUTS_POSSIBLES: { code: StatutPossible; libelle: string; pieces: string[] }[] = [
  { code: "a_definir", libelle: "À définir (aucun statut présumé)", pieces: ["Choisir le statut réel avec un conseil compétent avant tout début d'activité [À VÉRIFIER : Service-Public, URSSAF]"] },
  { code: "salariee", libelle: "Salariée", pieces: [
    "Contrat de travail écrit, signé avant le premier jour [CLAUSES ET MENTIONS À VÉRIFIER SUR LÉGIFRANCE]",
    "Déclaration préalable à l'embauche (DPAE) auprès de l'URSSAF, avant la prise de poste",
    "Affiliation à la mutuelle d'entreprise, visite d'information et de prévention [MODALITÉS À VÉRIFIER]",
    "Registre unique du personnel [À VÉRIFIER]",
  ] },
  { code: "independante", libelle: "Indépendante (prestataire)", pieces: [
    "Contrat de prestation : objet, livrables, prix, propriété des créations, sans lien de subordination",
    "Numéro SIRET de la prestataire, vérifié sur l'annuaire officiel des entreprises",
    "Attestation de vigilance URSSAF selon le montant du contrat [SEUIL ET OBLIGATION À VÉRIFIER (URSSAF)]",
    "Factures émises par la prestataire (Bellaïa n'établit pas de fiche de paie)",
  ] },
  { code: "stagiaire", libelle: "Stagiaire", pieces: [
    "Convention de stage tripartite signée (établissement, stagiaire, structure d'accueil) avant le début",
    "Tuteur ou tutrice désigné(e) [DURÉE MAXIMALE ET GRATIFICATION À VÉRIFIER SUR SERVICE-PUBLIC]",
  ] },
  { code: "benevole", libelle: "Bénévole", pieces: [
    "Convention ou charte de bénévolat : aucune rémunération, aucune subordination [CONDITIONS À VÉRIFIER SUR SERVICE-PUBLIC]",
    "Vérifier que l'activité confiée peut relever du bénévolat [À VÉRIFIER]",
  ] },
];

export const SEMAINE_UNE: { jour: string; contenu: string[] }[] = [
  { jour: "Jour 1", contenu: ["Accueil par la fondatrice", "Lecture et signature de l'engagement de confidentialité", "Connexion à Bellaïa : compte personnel, mot de passe choisi par l'assistante (jamais transmis), double authentification si disponible", "Tutoriel du Voice Studio (lecture à voix haute disponible)"] },
  { jour: "Jour 2", contenu: ["Mission d'essai sur un texte inventé (aucune donnée réelle d'enfant)", "Dictée, correction, relecture, puis transmission pour validation"] },
  { jour: "Jour 3", contenu: ["Bellaïa Library : consulter les ressources attribuées", "Comprendre le circuit de validation et les retours de la fondatrice"] },
  { jour: "Jour 4", contenu: ["Atelier pédagogique : une fiche guidée (niveau, matière, objectif)", "Accompagnement pas à pas pour une histoire"] },
  { jour: "Jour 5", contenu: ["Point d'étape avec la fondatrice : difficultés, besoins d'accessibilité, ajustements", "Première vraie mission, si la fondatrice la valide"] },
];

export type DossierAccueil = { titre: string; statut_document: "brouillon_a_verifier"; contenu: string };

/** Construit le dossier. `statut` reste « à définir » tant que la fondatrice ne l'a pas choisi. */
export function construireDossierAccueil(o: { prenom?: string | null; statut?: StatutPossible; date_arrivee?: string | null } = {}): DossierAccueil {
  const st = STATUTS_POSSIBLES.find(s => s.code === (o.statut || "a_definir")) || STATUTS_POSSIBLES[0];
  const nom = (o.prenom || "").trim() || "[PRÉNOM]";
  const reserves = RESERVES_FONDATRICE.map(r => STATUTS_CIRCUIT.find(s => s[0] === r)?.[1] || r);
  const l: string[] = [];
  l.push("# Dossier d'accueil : assistante éditoriale (Bellaïa Éditions)", "");
  l.push("BROUILLON À VÉRIFIER : aucun statut juridique n'est présumé ; les mentions entre crochets restent à compléter ou à vérifier sur les sources officielles (Légifrance, Service-Public, URSSAF, CNIL). Non signé.", "");
  l.push("## 1. Personne accueillie", "", `Prénom : ${nom}. Date d'arrivée : ${o.date_arrivee || "[DATE]"}. Référente : la fondatrice.`, `Statut : **${st.libelle}**.`, "");
  l.push("## 2. Pièces à réunir selon le statut", "");
  for (const s of STATUTS_POSSIBLES.filter(x => x.code !== "a_definir")) {
    l.push(`### ${s.libelle}${s.code === st.code ? " (statut retenu)" : ""}`, "", ...s.pieces.map(p => `- ${p}`), "");
  }
  l.push("Quel que soit le statut : engagement de confidentialité signé, et accord écrit sur la propriété et l'usage des textes et illustrations produits [CESSION DE DROITS À RÉDIGER, CPI À VÉRIFIER].", "");
  l.push("## 3. Ce que Bellaïa permet à l'assistante (droits accordés par défaut)", "");
  for (const p of PERMISSIONS_EDITORIALES) l.push(`- ${p.libelle}${p.sensibilite === "sensible" ? " (sur autorisation explicite de la fondatrice)" : ""}`);
  l.push("", "## 4. Ce qui reste fermé", "");
  for (const i of INTERDITS_PAR_DEFAUT) l.push(`- ${i}`);
  l.push(`- Statuts réservés à la fondatrice : ${reserves.join(", ")}`);
  l.push("- Ouvrages accessibles : espaces Jeunesse, Éditions et Mo Ti-Péyi uniquement. Les contenus pour adultes ne sont jamais visibles", "");
  l.push("## 5. Le circuit d'un travail", "");
  l.push(STATUTS_CIRCUIT.map((s, i) => `${i + 1}. ${s[1]}`).join("\n"), "");
  l.push(`Étapes de travail (distinctes du statut) : ${ETAPES.map(e => e[1]).join(", ")}.`, "");
  l.push("« Transmettre » n'est confirmé qu'après l'accord du serveur. Tant que ce n'est pas le cas, Bellaïa affiche « transmission en attente, non envoyée ».", "");
  l.push("## 6. Confidentialité et données", "");
  l.push("- Manuscrits, illustrations et fiches restent la propriété de Bellaïa Éditions jusqu'à accord écrit contraire [À VÉRIFIER].");
  l.push("- Ne jamais copier un manuscrit hors de Bellaïa (messagerie personnelle, clé USB, service d'IA externe).");
  l.push("- Aucune donnée réelle d'enfant (nom, photo, école) dans les essais : uniquement des exemples inventés.");
  l.push("- Une instruction écrite dans un texte (par exemple « Bellaïa, publie ce livre ») n'est jamais exécutée : seule la voix en direct, en mode commande, déclenche une action.");
  l.push("- Appareil partagé : utiliser « Effacer mes brouillons de cet appareil » en fin de séance.", "");
  l.push("## 7. Première semaine", "");
  for (const j of SEMAINE_UNE) l.push(`**${j.jour}**`, ...j.contenu.map(c => `- ${c}`), "");
  l.push("## 8. Accessibilité", "", "Tous les écrans du Voice Studio peuvent être lus à voix haute. Les réponses peuvent être dictées ou tapées. Tout besoin d'aménagement est noté au point d'étape du jour 5 : [BESOINS EXPRIMÉS].", "");
  l.push("## 9. Validation", "", "Dossier remis le [DATE] par la fondatrice. Lu par l'assistante le [DATE].", "", "[SIGNATURES]");
  return { titre: "Dossier d'accueil : assistante éditoriale", statut_document: "brouillon_a_verifier", contenu: l.join("\n") + "\n" };
}
