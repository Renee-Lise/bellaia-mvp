// Exécution d'un plan d'import confirmé par la fondatrice (un seul geste) :
//  • « créer » → fiche en brouillon privé (food_recettes, RLS fondatrice) ;
//  • « rattacher » → AJOUT d'un tag et d'une note datée sur la fiche existante (rien n'est écrasé) ;
//  • idées (fichiers, variantes, adaptations) et veille → copie privée sur l'appareil (0183 non appliquée).
// Jamais : publication, prix, catalogue, suppression.
import { creerRecette, majRecette } from "./foodApi";
import { versRecette, patchRattachement, type Decision, type Lot } from "./lotsRecettes";
import { sourceDe } from "./bibliothequeCulinaire";
import { lireMemoire, ecrireMemoire } from "./inspirationLocale";
import type { Idee, Veille } from "./ideesVeille";
import type { Recette } from "./foodTypes";

export type Bilan = { crees: number; rattachees: number; echecs: string[]; idees: number; veille: number; copieLocale: boolean };
export async function executerImport(decisions: Decision[], lots: Lot[], existantes: Recette[], inspiration?: { idees: Idee[]; veille: Veille[] }): Promise<Bilan> {
  const b: Bilan = { crees: 0, rattachees: 0, echecs: [], idees: 0, veille: 0, copieLocale: true };
  for (const d of decisions) {
    const s = sourceDe(lots, d.ref); if (!s) continue;
    if (d.action === "creer") {
      const res = await creerRecette(versRecette(s.r, s.lot, d.constats));
      if (res.ok) b.crees++; else b.echecs.push(`${d.titre} : ${res.error}`);
    } else if (d.action === "rattacher" && d.cible && d.comparaison) {
      const ex = existantes.find(e => e.id === d.cible);
      if (!ex) { b.echecs.push(`${d.titre} : fiche cible introuvable, rattachement non fait`); continue; }
      const res = await majRecette(ex.id, patchRattachement(s.r, s.lot, ex, d.comparaison));
      if (res.ok) b.rattachees++; else b.echecs.push(`${d.titre} : rattachement refusé`);
    }
  }
  if (inspiration) {
    const m = lireMemoire(); const avant = { i: m.idees.length, v: m.veille.length };
    const vusI = new Set(m.idees.map(x => x.ref)), vusV = new Set(m.veille.map(x => x.ref));
    const idees = [...m.idees, ...inspiration.idees.filter(x => !vusI.has(x.ref))], veille = [...m.veille, ...inspiration.veille.filter(x => !vusV.has(x.ref))];
    b.copieLocale = ecrireMemoire({ ...m, idees, veille }); b.idees = idees.length - avant.i; b.veille = veille.length - avant.v;
  }
  return b;
}
