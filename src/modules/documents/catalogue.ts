// Catalogue fusionné de Bellaïa Documents, sans doublon :
//  • DOC-001 à DOC-010 : modèles génériques du lot 1 (zip du 30/11) — modèles de RÉFÉRENCE ;
//  • PACK-xx : modèles du pack du 23/11, spécifiques à un pôle. Quand un PACK couvre le même besoin qu'un DOC,
//    il devient une VARIANTE du modèle de référence (champ variante_de), jamais un doublon ;
//  • BEL-01 à BEL-28 : rédactions originales du 30/11 complétant les 41 familles attendues (brouillons à vérifier).
import type { Modele } from "./moteur";
import { MODELES_DOC } from "./modelesDoc.generated";
import { MODELES_PACK } from "./modelesPack.generated";
import { MODELES_BELLAIA } from "./modelesBellaia";
import { CONFORMITE, type Conformite } from "./conformite";

export const VARIANTES: Record<string, string> = {
  "PACK-12": "DOC-001", // contrat de prestation événementielle → contrat de prestation de services
  "PACK-07": "DOC-007", // confidentialité (événement privé BSH) → engagement de confidentialité
  "PACK-05": "DOC-004", // candidature hôte / hôtesse → fiche de candidature
  "PACK-02": "DOC-008", // ordre de mission BSH → fiche de mission
  "PACK-04": "DOC-009", // autorisation image BSH → autorisation de droit à l'image
};
// Chaque modèle porte ses métadonnées de conformité (sources officielles lues le 30/11/2026, statut, points à adapter).
export type ModeleCatalogue = Modele & { variante_de?: string | null; conformite?: Conformite };
export const CATALOGUE: ModeleCatalogue[] = [
  ...MODELES_DOC.map(m => ({ ...m, variante_de: null })),
  ...MODELES_PACK.map(m => ({ ...m, variante_de: VARIANTES[m.id] ?? null })),
  ...MODELES_BELLAIA.map(m => ({ ...m, variante_de: null })),
].map(m => ({ ...m, conformite: CONFORMITE[m.id] }));
const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
/** Contrôle d'import : identifiants uniques, aucun titre identique entre deux modèles de référence. */
export function controlerCatalogue(c: ModeleCatalogue[] = CATALOGUE) {
  const ids = new Set<string>(); const titres = new Map<string, string>(); const erreurs: string[] = [];
  for (const m of c) {
    if (ids.has(m.id)) erreurs.push(`identifiant en double : ${m.id}`); ids.add(m.id);
    const t = norm(m.titre); if (!m.variante_de && titres.has(t)) erreurs.push(`doublon de titre : ${m.id} et ${titres.get(t)}`); if (!m.variante_de) titres.set(t, m.id);
    if (m.variante_de && !c.some(x => x.id === m.variante_de)) erreurs.push(`variante orpheline : ${m.id}`);
  }
  return erreurs;
}
