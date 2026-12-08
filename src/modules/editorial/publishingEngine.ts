// ═══════════════════════════════════════════════════════════
// Bellaïa Publishing Engine (nom provisoire) — moteur éditorial commun (04/12/2026).
// UNE seule définition des capacités, appliquée à DEUX maisons d'édition distinctes :
//   • Bella'Studio Éditions (jeunesse, pédagogie, édition généraliste)
//   • BSH Secret Éditions / BSH Edit (romans adultes, Secret Stories, sagas, audiovisuel) — noms provisoires
// Parité par construction : chaque capacité existe dans les deux maisons (mêmes codes, préfixe différent).
// Séparation stricte : permissions, contenus, bibliothèques, collaborateurs et identités visuelles distincts ;
// aucune permission d'une maison n'ouvre l'autre ; les contenus adultes n'entrent jamais côté jeunesse.
// Statut de chaque capacité : réel (pas de « simulé présenté comme opérationnel »).
// Testé : tests/unit/t_publishing_engine.js
// ═══════════════════════════════════════════════════════════
import { ouvrageAutorise } from "../voix/editorial";

export type Maison = "editions" | "bsh_edit";
export type Etat = "a_commencer" | "en_cours" | "developpe" | "teste_simulation" | "teste_base_isolee" | "a_valider_telephone" | "pret_deploiement" | "deploye_verifie" | "bloque";

export const MAISONS: Record<Maison, { nom: string; prefixe: string; public: "tout_public" | "majeurs"; couleur: string; espaces: string[] }> = {
  editions: { nom: "Bella'Studio Éditions", prefixe: "editions", public: "tout_public", couleur: "#5b1a3f", espaces: ["jeunesse", "editions", "motipy", "pedagogique"] },
  bsh_edit: { nom: "BSH Secret Éditions (provisoire)", prefixe: "bsh_edit", public: "majeurs", couleur: "#6B1A2B", espaces: ["after_dark", "secret_stories", "bsh", "adulte", "18plus"] },
};

/** Espaces de BSH Edit demandés par la fondatrice (appellations modifiables). */
export const ESPACES_BSH_EDIT = ["Secret Writing", "Secret Stories", "Secret Voice", "Secret Audio", "Secret Cinema", "Secret Design", "Secret Publishing", "Secret Business"];

/** Capacités communes : même liste pour les deux maisons. `etat` = état réel commun du composant partagé. */
export const CAPACITES: { code: string; libelle: string; etat: Etat; composant?: string }[] = [
  { code: "writing", libelle: "Writing Studio", etat: "developpe", composant: "modules/histoires, modules/editorial" },
  { code: "voix", libelle: "Voice Studio (dictée, commandes vocales)", etat: "teste_simulation", composant: "modules/voix" },
  { code: "audio", libelle: "Audio Studio (lecture audio, livres audio)", etat: "a_commencer" },
  { code: "illustration", libelle: "Illustration Studio", etat: "en_cours", composant: "modules/creation" },
  { code: "video", libelle: "Video Studio (mini-séries 9:16, bandes-annonces)", etat: "a_commencer" },
  { code: "mise_en_page", libelle: "Atelier de mise en page", etat: "en_cours", composant: "modules/editionsPedagogiques" },
  { code: "bibliotheque", libelle: "Bibliothèque centralisée", etat: "developpe", composant: "modules/bibliotheque" },
  { code: "manuscrits", libelle: "Manuscrits et versions (historique, restauration)", etat: "developpe", composant: "modules/voix/couches" },
  { code: "univers", libelle: "Personnages et univers narratifs", etat: "en_cours" },
  { code: "structure", libelle: "Chapitres, épisodes, saisons, collections", etat: "en_cours" },
  { code: "correction", libelle: "Correction et reformulation (règles ; IA non activée)", etat: "teste_simulation", composant: "modules/voix/couches" },
  { code: "coherence", libelle: "Contrôle de cohérence narrative", etat: "en_cours" },
  { code: "couvertures", libelle: "Création de couvertures", etat: "a_commencer" },
  { code: "collaborateurs", libelle: "Collaborateurs et missions", etat: "teste_base_isolee", composant: "bellaia_missions, bellaia_permissions" },
  { code: "lecture", libelle: "Lecture numérique", etat: "en_cours", composant: "modules/secretStories, modules/histoires" },
  { code: "exports", libelle: "Exports PDF, DOCX, EPUB et fichiers KDP", etat: "en_cours", composant: "modules/documents/docx" },
  { code: "droits", libelle: "Droits et licences", etat: "a_commencer" },
  { code: "catalogue", libelle: "Catalogue commercial, vente à l'unité, abonnements", etat: "a_commencer" },
  { code: "statistiques", libelle: "Statistiques de consultation et de vente", etat: "a_commencer" },
  { code: "programmation", libelle: "Publication programmée (jamais automatique sans validation)", etat: "a_commencer" },
];

/** Code de permission d'une capacité dans une maison : « editions.voix », « bsh_edit.voix »… */
export const permission = (maison: Maison, capacite: string) => `${MAISONS[maison].prefixe}.${capacite}`;

/** Parité : les deux maisons exposent exactement les mêmes capacités. */
export function capacitesDe(maison: Maison) { return CAPACITES.map(c => ({ ...c, permission: permission(maison, c.code) })); }

/** Une personne accède à une capacité d'une maison seulement avec la permission de CETTE maison (ou si fondatrice). */
export function peutUtiliser(o: { fondatrice?: boolean; permissions: string[] }, maison: Maison, capacite: string): boolean {
  if (o.fondatrice) return true;
  const p = permission(maison, capacite);
  return o.permissions.includes(p) || o.permissions.includes(`${MAISONS[maison].prefixe}.*`);
}

/** Un ouvrage appartient à une maison selon son espace ; les contenus adultes ne vont jamais côté jeunesse, et inversement. */
export function maisonDe(espace: string | null | undefined, collection?: string | null): Maison | null {
  if (ouvrageAutorise(espace, collection)) return "editions";
  const e = String(espace || "").toLowerCase();
  if (MAISONS.bsh_edit.espaces.includes(e) || /secret|after[-_ ]?dark|adulte|18/.test(String(collection || "").toLowerCase())) return "bsh_edit";
  return null;
}

/** Filtre de recherche / bibliothèque / exports / notifications : ne garde que les éléments de la maison demandée ET autorisés. */
export function filtrer<T extends { espace?: string | null; collection?: string | null }>(elements: T[], maison: Maison, o: { fondatrice?: boolean; permissions: string[] }): T[] {
  if (!peutUtiliser(o, maison, "bibliotheque")) return [];
  return elements.filter(x => maisonDe(x.espace, x.collection) === maison);
}

// ── Formats de sortie et suivi des adaptations ────────────────────────
export const FORMATS = ["papier", "ebook", "audio", "mini_serie", "interactif", "bande_annonce", "extraits"] as const;
export type Format = typeof FORMATS[number];
/** Une adaptation devient « à mettre à jour » si le manuscrit a changé depuis la version qui l'a produite. Rien n'est remplacé automatiquement. */
export function adaptationsObsoletes(versionManuscrit: number, adaptations: { format: Format; depuisVersion: number; publiee?: boolean }[]) {
  return adaptations.filter(a => a.depuisVersion < versionManuscrit).map(a => ({ ...a, action: a.publiee ? "mise à jour à valider (version publiée conservée)" : "à régénérer après validation" }));
}

// ── Abonnements BSH (préparés, JAMAIS actifs sans autorisation) ────────
export type Offre = { code: "hebdo" | "mensuel" | "annuel"; libelle: string; prix_eur: number; duree_jours: number; renouvellement_auto: boolean; resiliable: boolean; contenus: string[] };
/** Tarifs indiqués par la fondatrice le 04/12/2026 ; contenus inclus et règles modifiables. */
export const OFFRES_BSH: Offre[] = [
  { code: "hebdo", libelle: "Hebdomadaire", prix_eur: 4.99, duree_jours: 7, renouvellement_auto: true, resiliable: true, contenus: ["secret_stories"] },
  { code: "mensuel", libelle: "Mensuelle", prix_eur: 14.99, duree_jours: 30, renouvellement_auto: true, resiliable: true, contenus: ["secret_stories", "secret_audio"] },
  { code: "annuel", libelle: "Annuelle", prix_eur: 89.99, duree_jours: 365, renouvellement_auto: true, resiliable: true, contenus: ["secret_stories", "secret_audio", "secret_cinema"] },
];
export const ACTIVATION_ABONNEMENTS = { active: false, raison: "Aucun paiement réel sans autorisation ; compatibilité des prestataires de paiement avec des contenus pour adultes à vérifier avant toute activation." };
/** Contrôle d'une configuration d'offres avant enregistrement. */
export function controlerOffres(offres: Offre[]): string[] {
  const e: string[] = [];
  const codes = new Set<string>();
  for (const o of offres) {
    if (codes.has(o.code)) e.push(`offre en double : ${o.code}`); codes.add(o.code);
    if (!(o.prix_eur > 0) || Math.round(o.prix_eur * 100) !== o.prix_eur * 100) e.push(`${o.code} : prix invalide`);
    if (!(o.duree_jours > 0)) e.push(`${o.code} : durée invalide`);
    if (!o.resiliable) e.push(`${o.code} : la résiliation doit rester possible`);
    if (!o.contenus.length) e.push(`${o.code} : aucun contenu inclus`);
  }
  const p = Object.fromEntries(offres.map(o => [o.code, o.prix_eur / o.duree_jours]));
  if (p.annuel && p.mensuel && p.annuel > p.mensuel) e.push("l'annuel revient plus cher par jour que le mensuel");
  return e;
}
/** Accès d'un abonnement : réservé aux majeurs vérifiés, dans la période de validité. */
export function accesAbonnement(o: { majeurVerifie: boolean; debut: string; offre: Offre; resilie_le?: string | null }, maintenant = new Date()): boolean {
  if (!o.majeurVerifie || ACTIVATION_ABONNEMENTS.active === false) return false;
  const fin = new Date(new Date(o.debut).getTime() + o.offre.duree_jours * 86400000);
  return maintenant >= new Date(o.debut) && maintenant < fin;
}
