// Bellaïa One — interprétation d'une demande écrite (moteur de RÈGLES, pas une intelligence générative).
// Réutilise comprendre() de l'assistant vocal ; à défaut, la recherche dans les fonctions.
// Rien n'est jamais exécuté ici : on propose d'OUVRIR un écran existant, la fondatrice confirme sur place.
import { comprendre } from "../assistant/intentions";
import { chercher, fiche, type Resultat } from "./one";

export type Reponse = {
  texte: string;
  page?: string;
  brouillon?: { cle: string; valeur: unknown };
  brief?: boolean;
  voix?: boolean;
  resultats?: Resultat[];
};

export function interpreter(phrase: string, prenom = ""): Reponse {
  const p = String(phrase || "").trim();
  if (!p) return { texte: "Écrivez ou dictez ce que vous souhaitez faire." };
  const i = comprendre(p);
  const nom = (page: string, lib?: string) => lib || fiche(page)?.libelle || page;
  switch (i.type) {
    case "ouvrir": return { texte: `J'ouvre ${nom(i.cible.page, i.cible.libelle)}.${i.cible.brouillon ? " Un brouillon est prérempli : rien n'est émis ni envoyé." : ""}`, page: i.cible.page, brouillon: i.cible.brouillon };
    case "consulter": return i.ouvrir ? { texte: `${i.titre} : j'ouvre ${nom(i.ouvrir.page, i.ouvrir.libelle)} avec les données réelles.`, page: i.ouvrir.page } : { texte: `${i.titre} : cette question se traite avec Bellaïa Voice.`, voix: true };
    case "brief": return { texte: "Voici votre briefing du jour.", brief: true };
    case "sensible": return { texte: `Action sensible (${i.motif}) : rien n'est exécuté automatiquement.${i.ouvrir ? ` Je peux ouvrir ${nom(i.ouvrir.page, i.ouvrir.libelle)} pour que vous décidiez.` : ""}`, page: i.ouvrir?.page };
    case "indisponible": return { texte: `${i.quoi} n'est pas encore disponible.${i.ouvrir ? ` L'écran le plus proche est ${nom(i.ouvrir.page, i.ouvrir.libelle)}.` : ""}`, page: i.ouvrir?.page };
    case "salutation": return { texte: i.nature === "merci" ? "Avec plaisir." : `${i.nature === "bonsoir" ? "Bonsoir" : "Bonjour"}${prenom ? " " + prenom : ""}. Que souhaitez-vous faire ?` };
    case "mission": case "idee": case "importer": case "memoire_ajout": case "memoire_liste": case "memoire_oubli": case "guardian": case "suite":
      return { texte: "Cette demande se traite avec Bellaïa Voice, qui vous demandera confirmation avant tout enregistrement.", voix: true };
    default: {
      const r = chercher(p);
      return r.length ? { texte: r.length === 1 ? `Une fonction correspond : ${r[0].libelle}.` : `${r.length} fonctions correspondent.`, resultats: r } : { texte: "Je n'ai trouvé aucune fonction correspondante. Rien n'a été exécuté." };
    }
  }
}
