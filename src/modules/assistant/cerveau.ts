// ═══════════════════════════════════════════════════════════
// Bellaïa Personal Intelligence — exécution des intentions (niveau 1, gratuit). Testé : tests/unit/t_assistant_intentions.js
// Relie chaque intention à une fonction réelle : moteur interne (consultations), navigation, mémoire, Import Studio,
// brouillons dans les formulaires existants. Aucune donnée inventée : une lecture en échec est dite telle quelle.
// Niveaux : 1 moteur interne (ici) · 2 voix de l'appareil · 3 modèle libre/local (à l'étude) · 4 IA externe (sur autorisation).
// ═══════════════════════════════════════════════════════════
import { consulter } from "../../lib/moteurInterne";
import { composerBrief, lireBrief, texteBrief } from "../autopilot/brief";
import { COMMANDES, type Intention, type Cible } from "./intentions";
import { nouveau, confirmationAjout, correspondants, resumer, type Souvenir } from "./memoire";
import { repondreSuite, filDuBrief, texteIncompris, LIBELLE_RUBRIQUE, type Fil } from "./conversation";

import { repondreGuardian, dateFr, solutions } from "../../lib/guardian/evaluation";
import { REGISTRE } from "../../lib/registreFonctionnalites";
import type { Lecture } from "../../lib/guardian/client";
export type Etape = "attente" | "ecoute" | "transcription" | "analyse" | "action" | "reponse" | "erreur" | "confirmation";
export const LIBELLE_ETAPE: Record<Etape, string> = {
  attente: "En attente", ecoute: "À l'écoute", transcription: "Compréhension", analyse: "Réflexion", action: "Préparation d'une action",
  reponse: "Réponse", erreur: "Erreur", confirmation: "Confirmation requise",
};

export type Proposition = { libelle: string; page: string; bshSection?: string; brouillon?: { cle: string; valeur: any } };
export type Reponse = {
  texte: string; ouvrir?: Cible; propositions?: Proposition[]; confirmer?: { question: string; proposition: Proposition; action?: import("./lifeIntentions").ActionLife };
  memoire?: { ajout?: Souvenir; oubli?: string[] }; fil?: Fil; controle?: "stop" | "silence" | "parole" | "plus_lent" | "plus_vite" | "fermer"; importer?: boolean; etat?: Etape;
};
export type Contexte = { lire: (table: string, query: string) => Promise<any[]>; souvenirs: Souvenir[]; pagesConnues: string[]; maintenant?: Date; guardian?: () => Promise<Lecture>; prenom?: string;
  /** Dernière réponse utile (10 min, mémoire de l'écran uniquement) et dernier texte prononcé : pour « détaille », « continue », « répète ». */
  fil?: Fil | null; dernier?: string | null };

const p = (c: Cible): Proposition => ({ libelle: `Ouvrir ${c.libelle}`, page: c.page, bshSection: c.bshSection });
const connue = (c: Proposition | Cible | undefined, pages: string[]) => !!c && pages.includes(c.page);

async function consulterTout(questions: string[], ctx: Contexte): Promise<string[]> {
  const res: string[] = [];
  for (const q of questions) { const r = await consulter(q, ctx.lire, ctx.maintenant || new Date(), ctx.pagesConnues).catch(() => null); if (r?.texte) res.push(r.texte); }
  return res;
}

export async function repondre(i: Intention, ctx: Contexte): Promise<Reponse> {
  switch (i.type) {
    case "controle": {
      if (i.action === "aide") return { texte: "Voici ce que je sais faire :\n" + COMMANDES.map(c => `• ${c.groupe}${c.etat === "a_venir" ? " (pas encore par la voix)" : c.etat === "partiel" ? " (en partie)" : ""} : « ${c.exemples[0]} »`).join("\n") };
      const t = { stop: "", silence: "Mode silencieux : je réponds par écrit.", parole: "Je vous réponds de nouveau à voix haute.", plus_lent: "Je parle plus lentement.", plus_vite: "Je parle plus vite.", fermer: "À tout à l'heure." }[i.action];
      return { texte: t, controle: i.action };
    }
    case "ouvrir":
      if (!connue(i.cible, ctx.pagesConnues)) return { texte: `${i.cible.libelle} n'est pas encore dans cette version de l'application.`, etat: "erreur" };
      if (i.cible.page === "print_studio" && i.cible.brouillon) { const v = i.cible.brouillon.valeur as { entreprise: string; vue: string; commandes: boolean };
        return { texte: `J'ouvre Print Studio sur ${v.entreprise === "BSH" ? "Bella'Secret Home" : v.entreprise}. Choisissez les modèles${v.vue === "planche" ? " puis ajoutez-les à la planche A4" : ""} : rien n'est imprimé ni commandé automatiquement.${v.commandes ? " La préparation à partir des commandes n'est pas encore reliée." : ""}`, ouvrir: i.cible, etat: "action" }; }
      if (i.cible.page === "crm_central" && i.cible.brouillon) { const d = i.cible.brouillon.valeur as { action: string; nom: string; modele?: string | null; rdv?: { date: string; heure: string; objet: string }; manquants?: string[] };
        const quoi = d.action === "message" ? (d.modele ? "Le message est préparé : relisez-le, puis copiez-le ou ouvrez WhatsApp ou Mail. Rien n'est envoyé automatiquement." : "Choisissez le modèle de message : rien n'est envoyé automatiquement.")
          : d.action === "rdv" ? `Le rendez-vous est prérempli${d.manquants?.length ? ` ; il manque : ${d.manquants.join(", ")}` : ""}. Vérifiez puis touchez « Enregistrer dans le calendrier » : rien n'est enregistré sans vous.` : "Vous y trouverez les actions en attente, les documents, les règlements et les rendez-vous.";
        return { texte: `J'ouvre la fiche de ${d.nom} dans le CRM. ${quoi} S'il existe plusieurs fiches à ce nom, je vous laisse choisir.`, ouvrir: i.cible, etat: "action" }; }
      if (i.cible.page === "administratif" && i.cible.brouillon) { const d = i.cible.brouillon.valeur as { type: string; client: string | null; lignes: { designation: string; qte: number; pu: number | null }[] };
        const lignes = d.lignes.map(l => `${l.qte} × ${l.designation}${l.pu !== null ? ` à ${l.pu.toFixed(2).replace(".", ",")} €` : ""}`).join(", ");
        return { texte: `Je prépare un brouillon de ${d.type}${d.client ? ` pour ${d.client}` : ""}${lignes ? ` : ${lignes}` : ""}. Je retrouve la fiche et les prix, puis je vous indique uniquement ce qui manque. Rien n'est émis ni envoyé.`, ouvrir: i.cible, etat: "action" }; }
      return { texte: `J'ouvre ${i.cible.libelle}.`, ouvrir: i.cible, etat: "action" };
    case "consulter": {
      if (!i.questions.length) return { texte: `${i.titre} : j'ouvre l'écran correspondant.`, ouvrir: connue(i.ouvrir, ctx.pagesConnues) ? i.ouvrir : undefined };
      const textes = await consulterTout(i.questions, ctx);
      const texte = textes.length ? textes.join("\n\n") : `${i.titre} : aucune donnée lisible pour le moment (réseau ou droits). Rien n'est inventé.`;
      const ouvrir = i.ouvrir && connue(i.ouvrir, ctx.pagesConnues) ? i.ouvrir : undefined;
      return { texte, propositions: ouvrir ? [p(ouvrir)] : [], fil: { origine: "consulter", titre: i.titre, texte, le: (ctx.maintenant || new Date()).getTime(), ...(ouvrir ? { ouvrir: { page: ouvrir.page, libelle: ouvrir.libelle } } : {}) } };
    }
    case "guardian": {
      const ouvrir: Proposition[] = connue({ libelle: "", page: "guardian" }, ctx.pagesConnues) ? [{ libelle: "Ouvrir Bellaïa Guardian", page: "guardian" }] : [];
      const l = ctx.guardian ? await ctx.guardian().catch(() => null) : null;
      if (!l || !l.rapport) return { texte: `Je ne peux pas lire l'état des sauvegardes en ce moment${l?.erreur ? ` (${l.erreur})` : ""} : contrôle impossible. Cela ne veut pas dire qu'il n'y a pas de sauvegarde.`, propositions: ouvrir, etat: "erreur" };
      const avert = l.source === "dernier_connu" ? `Attention : lecture en direct impossible (${l.erreur || "réseau"}). Voici le dernier état connu, du ${dateFr(l.rapport.date)}.\n` : "";
      const indisponibles = REGISTRE.filter(f => f.disponibilite !== "production").map(f => ({ libelle: f.libelle, chemin: f.chemin, disponibilite: f.disponibilite }));
      let texte = avert + repondreGuardian(i.question, l.rapport, { indisponibles });
      if (i.question === "interventions") { const a = await consulterTout(["Quelles actions requises ?"], ctx); if (a.length) texte += "\n\nActions requises dans Bellaïa :\n" + a.join("\n"); }
      if (i.question === "solutions" || i.question === "rapport") {
        const missions: Proposition[] = solutions(l.rapport).filter(x => x.qui !== "automatique").slice(0, 3)
          .map(x => ({ libelle: `Préparer la mission : ${x.libelle}`, page: "equipe", brouillon: { cle: "bellaia_brouillon_mission", valeur: { titre: x.mission.titre, details: x.mission.details, origine: "Bellaïa Guardian" } } }))
          .filter(x => connue(x, ctx.pagesConnues));
        return { texte, propositions: [...missions, ...ouvrir] };
      }
      return { texte, propositions: ouvrir };
    }
    case "brief": {
      // Brief Autopilot : 10 rubriques par règles (brief.ts), lu avec le jeton de la personne connectée.
      const maintenant = ctx.maintenant || new Date();
      const b = composerBrief(await lireBrief(ctx.lire, maintenant), maintenant);
      const decisions = ctx.souvenirs.filter(s => s.nature === "objectif" || s.nature === "consigne").slice(0, 3);
      const rappel = decisions.length ? `\n\nÀ garder en tête :\n${decisions.map(d => `• ${d.texte}`).join("\n")}` : "";
      const texte = texteBrief(b, 3) + rappel;
      return { texte, fil: filDuBrief(b.sections, texte, 3, maintenant.getTime()),
        propositions: [{ libelle: "Ouvrir le brief du jour", page: "brief" }, { libelle: "Ouvrir les actions requises", page: "actions" }, { libelle: "Ouvrir le calendrier", page: "calendrier" }].filter(x => connue(x, ctx.pagesConnues)) };
    }
    case "mission": {
      const pr: Proposition = { libelle: "Ouvrir le brouillon de mission", page: "equipe", brouillon: { cle: "bellaia_brouillon_mission", valeur: { titre: i.texte ? i.texte.charAt(0).toUpperCase() + i.texte.slice(1, 120) : "", details: i.texte || "", origine: "Bellaïa (voix)" } } };
      if (!connue(pr, ctx.pagesConnues)) return { texte: "L'écran des missions n'est pas disponible dans cette version.", etat: "erreur" };
      return { texte: i.texte ? `Je prépare la mission « ${i.texte} ». Vérifiez la personne, la date et le pôle, puis enregistrez : rien n'est créé sans votre validation.` : "Je prépare une mission vide. Dites-moi son objet, ou complétez le formulaire.",
        confirmer: { question: "Ouvrir le brouillon de mission ?", proposition: pr }, etat: "confirmation" };
    }
    case "idee": {
      if (!i.texte) return { texte: "Quelle idée voulez-vous que je note ?", etat: "attente" };
      return { texte: `Idée notée dans Import Studio${i.pole ? ` pour ${i.pole}` : ""} : « ${i.texte} ». Elle y est orientée vers le bon atelier.`, importer: true, propositions: connue({ page: "import_studio", libelle: "" }, ctx.pagesConnues) ? [{ libelle: "Voir dans Import Studio", page: "import_studio" }] : [] };
    }
    case "importer":
      return { texte: "Joignez le fichier avec le trombone : je l'analyse dans Import Studio et je vous propose son classement. Je ne décris jamais le contenu d'un fichier que je n'ai pas pu lire.", importer: true };
    case "memoire_ajout": { const s = nouveau(i.texte, i.nature, "voix", ctx.maintenant); return { texte: confirmationAjout(s), memoire: { ajout: s } }; }
    case "memoire_liste": return { texte: resumer(ctx.souvenirs) };
    case "memoire_oubli": {
      const c = correspondants(ctx.souvenirs, i.texte);
      if (!c.length) return { texte: "Je ne trouve rien de tel dans ma mémoire : rien n'a été supprimé." };
      return { texte: `Je retire ${c.length} élément${c.length > 1 ? "s" : ""} de ma mémoire : ${c.map(x => `« ${x.texte} »`).join(", ")}. Vous pouvez le vérifier dans « Mémoire ».`, memoire: { oubli: c.map(x => x.id) } };
    }
    case "sensible":
      return { texte: `C'est ${i.motif} : je ne l'exécute jamais à la voix. Faites-le depuis l'écran, où une confirmation vous sera demandée.`, propositions: i.ouvrir && connue(i.ouvrir, ctx.pagesConnues) ? [p(i.ouvrir)] : [], etat: "confirmation" };
    case "indisponible":
      return { texte: `${i.quoi} n'existe pas encore. ${i.ouvrir && connue(i.ouvrir, ctx.pagesConnues) ? `Je peux ouvrir ${i.ouvrir.libelle}.` : ""}`.trim(), propositions: i.ouvrir && connue(i.ouvrir, ctx.pagesConnues) ? [p(i.ouvrir)] : [] };
    case "suite": {
      const maintenant = ctx.maintenant || new Date();
      const r = repondreSuite(i.demande, ctx.fil, ctx.dernier, maintenant.getTime());
      if (!r.sansContexte) return { texte: r.texte, fil: r.fil, propositions: r.ouvrir && connue(r.ouvrir, ctx.pagesConnues) ? [{ libelle: `Ouvrir ${r.ouvrir.libelle}`, page: r.ouvrir.page }] : [] };
      // Rubrique citée sans brief récent (« commence par les commandes ») : le brief est recalculé à partir des données réelles.
      if (i.demande.rubrique) {
        const b = composerBrief(await lireBrief(ctx.lire, maintenant), maintenant);
        const fil = filDuBrief(b.sections, "", 0, maintenant.getTime());
        const r2 = repondreSuite(i.demande, fil, null, maintenant.getTime());
        return { texte: r2.texte || `Je ne trouve pas ${LIBELLE_RUBRIQUE[i.demande.rubrique]} dans le brief.`, fil: r2.fil, propositions: [{ libelle: "Ouvrir le brief du jour", page: "brief" }].filter(x => connue(x, ctx.pagesConnues)) };
      }
      return { texte: r.texte, propositions: [{ libelle: "Mon brief", page: "brief" }].filter(x => connue(x, ctx.pagesConnues)) };
    }
    case "salutation": {
      const h = Number(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hour12: false, timeZone: "America/Cayenne" }).formatToParts(ctx.maintenant || new Date()).find(x => x.type === "hour")?.value ?? 12);
      const prenom = ctx.prenom ? ` ${ctx.prenom}` : "";
      const salut = h >= 18 || h < 4 ? "Bonsoir" : "Bonjour";
      const t = {
        bonjour: `${salut}${prenom} ! Je suis là. Voulez-vous votre brief, vos priorités ou ouvrir un espace ?`,
        bonsoir: `Bonsoir${prenom} ! Souhaitez-vous le bilan de la journée ou vos priorités de demain ?`,
        comment_vas_tu: `${salut}${prenom} ! Tout fonctionne de mon côté. Et vous ? Je peux vous faire le point quand vous voulez.`,
        merci: "Avec plaisir. Je reste à votre disposition.",
        qui_es_tu: "Je suis Bellaïa, votre assistante. Je lis vos données avec vos droits, je prépare des brouillons et j'ouvre les bons écrans ; je n'exécute jamais seule une action sensible. Dites « Que sais-tu faire ? » pour la liste.",
        bonne_nuit: `Bonne nuit${prenom}. Votre brief sera prêt demain matin.`,
      }[i.nature];
      return { texte: t, propositions: i.nature === "bonjour" || i.nature === "comment_vas_tu" ? [{ libelle: "Mon brief", page: "brief" }, { libelle: "Centre des actions", page: "actions" }].filter(x => ctx.pagesConnues.includes(x.page)) : [] };
    }
    case "inconnu": default: {
      // Dernier recours niveau 1 : le moteur interne (orientation, consultations) ; sinon on le dit.
      const r = await consulter((i as any).phrase || "", ctx.lire, ctx.maintenant || new Date(), ctx.pagesConnues).catch(() => null);
      if (r) return { texte: r.texte, propositions: (r.actions || []).filter(a => ctx.pagesConnues.includes(a.page)).map(a => ({ libelle: a.libelle, page: a.page })) };
      // Demande non comprise : ce n'est pas une erreur (état « réponse »), et aucune mention de budget (recette iPhone IMG_4162).
      return { texte: texteIncompris((i as any).phrase || ""), etat: "reponse" };
    }
  }
}
