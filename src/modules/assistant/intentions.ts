// ═══════════════════════════════════════════════════════════
// Bellaïa Personal Intelligence — compréhension des commandes (règles pures, niveau 1 gratuit, sans IA).
// Testé : tests/unit/t_assistant_intentions.js
// Chaque commande est reliée à une fonction RÉELLE de l'application (ouverture d'un écran, consultation du moteur
// interne, brouillon dans un formulaire existant, mémoire, Import Studio) ou annonce clairement qu'elle n'existe pas encore.
// Les actions sensibles (dépense, paiement, remboursement, publication, envoi externe, permissions, suppression,
// déclaration, signature, production) ne sont JAMAIS exécutées par la voix : Bellaïa le dit et demande de passer par l'écran.
// La reconnaissance de la voix n'est pas une authentification : seuls les droits de la session connectée comptent.
// ═══════════════════════════════════════════════════════════
import { demandeSuite, type DemandeSuite } from "./conversation";
import { comprendre as comprendreConsultation } from "../../lib/moteurInterne";
import { questionGuardian, type QuestionGuardian } from "../../lib/guardian/evaluation";
import { caisseVisible } from "../caisse/visibilite";
import { estQuestionFacturation } from "../../lib/facturationVocale";
import { analyserDemande, CLE_BROUILLON_PIECE } from "../admin/demandeFacture";
import { analyserDemandeFiche, CLE_CIBLE_FICHE } from "../crm/voixFiche";

export const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[’']/g, " ").replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
/** « Bellaïa » tel que la reconnaissance le transcrit souvent (même liste que Voice Studio). */
export const APPEL = /^(?:ok |dis |he |eh |hey )?(?:bellaia|bella ia|bella ya|bella i a|bel aya|belaya|bellaya|bella yah?|bella)\b\s*/;

export type Cible = { page: string; libelle: string; bshSection?: string; brouillon?: { cle: string; valeur: unknown } };
export type Intention =
  | { type: "ouvrir"; cible: Cible }
  | { type: "consulter"; questions: string[]; titre: string; ouvrir?: Cible }
  | { type: "brief" }
  | { type: "guardian"; question: QuestionGuardian }
  | { type: "mission"; texte: string }
  | { type: "idee"; texte: string; pole: string }
  | { type: "importer"; intention: string }
  | { type: "memoire_ajout"; texte: string; nature: NatureMemoire }
  | { type: "memoire_liste" }
  | { type: "memoire_oubli"; texte: string }
  | { type: "controle"; action: "stop" | "silence" | "parole" | "plus_lent" | "plus_vite" | "aide" | "fermer" }
  | { type: "sensible"; motif: string; ouvrir?: Cible }
  | { type: "indisponible"; quoi: string; ouvrir?: Cible }
  | { type: "salutation"; nature: "bonjour" | "bonsoir" | "comment_vas_tu" | "merci" | "qui_es_tu" | "bonne_nuit" }
  | { type: "suite"; demande: DemandeSuite }
  | { type: "inconnu"; phrase: string };
export type NatureMemoire = "fait" | "preference" | "consigne" | "decision" | "proposition" | "hypothese" | "objectif" | "projet";

/** Écrans ouvrables par la voix (identifiants existants de l'application). L'ordre compte : le plus précis d'abord. */
export const ECRANS: [RegExp, Cible][] = [
  [/guardian|securite|tableau de bord de (la )?securite|mes sauvegardes/, { page: "guardian", libelle: "Bellaïa Guardian" }],
  [/courrier (fiscal|de (confirmation|tva))|lettre (au |pour le )?(sie|comptable|service des impots)/, { page: "courrier_fiscal", libelle: "Courrier fiscal" }],
  ...(caisseVisible() ? [[/\bcaisse\b|encaisser|encaissement/, { page: "caisse", libelle: "Bellaïa Caisse" }] as [RegExp, Cible]] : []),
  [/\bbrief\b.*\b(ecran|page|ouvr)|ouvr\w* (le |mon )?brief/, { page: "brief", libelle: "Brief du jour" }],
  [/bsh edit|entre deux hommes/, { page: "bsh", libelle: "BSH Edit", bshSection: "bsh_edit" }],
  [/secret stories/, { page: "bsh", libelle: "Secret Stories", bshSection: "secret_stories" }],
  [/secret games|jeux bsh/, { page: "bsh", libelle: "BSH Secret Games", bshSection: "jeux" }],
  [/secret home|\bbsh\b/, { page: "bsh", libelle: "Bella'Secret Home" }],
  [/import studio|importer des fichiers|deposer des fichiers/, { page: "import_studio", libelle: "Import Studio" }],
  [/bellaia play|centre des jeux|les jeux|univers interactifs|ti code|odyssee guyanaise/, { page: "jeux", libelle: "Bellaïa Play" }],
  [/atelier pedagogique|fiches pedagogiques/, { page: "atelier_pedago", libelle: "Atelier pédagogique" }],
  [/mo ti peyi|motipy/, { page: "motipy", libelle: "Mo Ti-Péyi" }],
  [/voice studio|studio vocal/, { page: "voice_studio", libelle: "Voice Studio" }],
  [/odyssee/, { page: "odyssee", libelle: "Bella'Odyssée" }],
  [/vil ?dor/, { page: "partenaires", libelle: "Vil'Dor Pâtisse" }],
  [/bella ?food|\bfood\b|recettes?/, { page: "food", libelle: "Bella'Food" }],
  [/even ?s\b|evenementiel|bella events/, { page: "events", libelle: "Bella'Even's" }],
  [/editions?|ebooks?/, { page: "editions", libelle: "Éditions & ebooks" }],
  [/actions? requises?|mes actions/, { page: "actions", libelle: "Actions requises" }],
  [/calendrier|agenda/, { page: "calendrier", libelle: "Calendrier" }],
  [/planning/, { page: "planning", libelle: "Planning" }],
  [/missions?|equipe|assistante/, { page: "equipe", libelle: "Équipe et missions" }],
  [/finances?|chiffre d affaires/, { page: "finances", libelle: "Finances" }],
  [/compta/, { page: "compta", libelle: "Comptabilité" }],
  [/factures?|devis/, { page: "administratif", libelle: "Documents & factures" }],
  [/stocks?/, { page: "stocks", libelle: "Stocks" }],
  [/clientes?|crm/, { page: "crm", libelle: "Clientes" }],
  [/library|ouvrages/, { page: "library", libelle: "Bellaïa Library" }],
  [/documents?|fichiers/, { page: "documents_bib", libelle: "Bellaïa Documents" }],
  [/messages?|messagerie/, { page: "messagerie", libelle: "Messages" }],
  [/notifications?/, { page: "notifications", libelle: "Notifications" }],
  [/parametres|diagnostic|reglages/, { page: "parametres", libelle: "Paramètres et diagnostic" }],
  [/catalogue/, { page: "catalogue_admin", libelle: "Catalogue" }],
  [/core|rapports/, { page: "core_rapports", libelle: "Bellaïa Core" }],
  [/pilotage/, { page: "sig_pilotage", libelle: "Pilotage" }],
  [/organisation/, { page: "sig_organisation", libelle: "Organisation" }],
  [/creation/, { page: "sig_creation", libelle: "Création" }],
  [/automatisations?/, { page: "sig_automatisations", libelle: "Automatisations" }],
  [/poles?/, { page: "sig_poles", libelle: "Pôles" }],
  [/compte|profil/, { page: "sig_compte", libelle: "Compte" }],
  [/accueil/, { page: "dashboard", libelle: "Accueil" }],
];
export function cibleDe(s: string): Cible | null { const n = norm(s); return ECRANS.find(([re]) => re.test(n))?.[1] ?? null; }

const SENSIBLE: [RegExp, string, Cible?][] = [
  [/\b(paie|payer|paiement|regle[rz]?|encaisse[rz]?|vire(ment|r))\b/, "un paiement", { page: "finances", libelle: "Finances" }],
  [/\b(rembourse|remboursement)\b/, "un remboursement", { page: "finances", libelle: "Finances" }],
  [/\b(achete|acheter|commande(r)? chez|abonne|abonnement|souscri)\w*/, "une dépense"],
  [/\b(publie|publier|poste[rz]?|mettre en ligne)\b/, "une publication"],
  [/\b(envoie|envoyer|transmets|transmettre)\b.*\b(a|au|aux)\b/, "une communication externe"],
  [/\b(supprime|supprimer|efface|effacer|detruis)\b/, "une suppression de données"],
  [/\b(permission|droits? d acces|donne acces|retire l acces)\b/, "une modification des permissions", { page: "acces", libelle: "Accès & permissions" }],
  [/\b(signe|signer|signature)\b/, "une signature"],
  [/\b(declare|declaration|cnil|urssaf|impots)\b/, "une déclaration officielle"],
  [/\b(deploie|deployer|mise en production|migration)\b/, "une modification en production"],
];

const memoire = (s: string): { texte: string; nature: NatureMemoire } | null => {
  const m = s.match(/^(?:retiens|souviens toi|note|memorise|n oublie pas)(?: bien)?(?: que| de| ceci)?\s*:?\s*(.+)$/);
  if (!m) return null;
  const t = m[1].trim();
  const nature: NatureMemoire =
    /\b(c est decide|j ai decide|decision validee|je valide|c est valide)\b/.test(t) ? "decision"
    : /\b(je prefere|j aime|ma preference|toujours en|plutot)\b/.test(t) ? "preference"
    : /\b(toujours|jamais|ne jamais|il faut toujours|consigne)\b/.test(t) ? "consigne"
    : /\b(objectif|je veux atteindre|chiffre d affaires de)\b/.test(t) ? "objectif"
    : /\b(projet|je prepare|je lance)\b/.test(t) ? "projet"
    : /\b(peut etre|je pense que|il me semble|probablement)\b/.test(t) ? "hypothese"
    : /\b(idee|proposition|on pourrait|je propose)\b/.test(t) ? "proposition"
    : "fait";
  return { texte: t, nature };
};

/** Comprend une phrase (déjà transcrite). « Bellaïa, … » en tête est retiré. */
export const CLE_CIBLE_PRINT_STUDIO = "bellaia_print_studio_cible";
export type DemandePrintStudio = { entreprise: string; vue: "galerie" | "planche"; demande: string; commandes: boolean };
/** Reconnaît une demande de supports imprimés et l'entreprise visée (texte déjà normalisé, sans accents). */
export function demandePrintStudio(s: string): DemandePrintStudio | null {
  const objet = /\b(stickers?|autocollants?|etiquettes?|planches?( a4)?|cartes? de (fidelite|remerciement|visite|rendez ?vous|composition)|marque ?pages?|ex ?libris|sceaux?|certificats?|print studio|supports? imprim\w*|papeterie)\b/;
  const verbe = /\b(prepar\w*|cre\w*|fai[st]|genere\w*|ouvr\w*|imprim\w*|montre\w*)\b/;
  if (!objet.test(s) || (!verbe.test(s) && !/print studio/.test(s))) return null;
  const E: [RegExp, string][] = [
    [/\b(bsh|secret|coffrets? secret|bsh members)\b/, "BSH"], [/\b(vil ?d ?or|macarons?|kontes|biscuits?|petits? fours?|gateaux?)\b/, "VILDOR"],
    [/\b(food|jus|barquettes?|menus?( enfants?)?|pitaya|canne|groseille|mangue|desserts?|pots?)\b/, "FOOD"], [/\b(odyssee|cils|beaute|parfums?)\b/, "ODYSSEE"],
    [/\b(colibri|p ?tit lion|mo ti ?peyi|scolaires?|ecole|cahiers?|classeurs?)\b/, "MOTIPY"], [/\b(editions?|livres?|marque ?pages?|ex ?libris|autrice)\b/, "EDITIONS"],
  ];
  const entreprise = (E.find(([re]) => re.test(s)) || [, "BSH"])[1] as string;
  return { entreprise, vue: /\bplanches?\b/.test(s) ? "planche" : "galerie", demande: s, commandes: /\bcommandes?\b/.test(s) };
}
/** Salutations courantes, reconnues seules ou suivies d'un mot (« bonjour Bellaïa », « salut ça va »). */
export function salutation(s: string): Intention | null {
  if (/^(bonne nuit|a demain)\b/.test(s)) return { type: "salutation", nature: "bonne_nuit" };
  if (/^(merci( beaucoup| bien| infiniment| pour tout| pour ton aide| pour votre aide| c est parfait| c est note)?|c est gentil|super merci|top merci|parfait merci|parfait|tres bien merci|nickel|genial merci)$/.test(s)) return { type: "salutation", nature: "merci" };
  if (/^(qui es tu|tu es qui|presente toi|c est quoi bellaia)\b/.test(s)) return { type: "salutation", nature: "qui_es_tu" };
  if (/^(ca va|comment (ca )?vas? tu|comment allez vous|tu vas bien|comment ca va)\b/.test(s)) return { type: "salutation", nature: "comment_vas_tu" };
  const tete = s.match(/^(bonjour|bonsoir|salut|coucou|hello|bonne journee|bonne soiree|yo|re ?bonjour)\b\s*(.*)$/);
  if (!tete) return null;
  const reste = tete[2].replace(/^(bellaia|ma belle|madame)\b\s*/, "").trim();
  if (reste && !/^(ca va|comment (ca )?vas? tu|tu vas bien|comment allez vous)\b/.test(reste)) return null; // « bonjour, ouvre BSH » : la demande prime
  return { type: "salutation", nature: reste ? "comment_vas_tu" : /bonsoir|bonne soiree/.test(tete[1]) ? "bonsoir" : "bonjour" };
}
export function comprendre(phrase: string): Intention {
  const brut = phrase.trim();
  // Appel en tête (« Bellaïa, … ») ou en fin de phrase (« merci Bellaïa », « détaille Belaya »)
  const s = norm(brut).replace(APPEL, "").replace(/\s+(bellaia|bella ia|belaya|bellaya|bel aya|bella ya)$/, "").trim();
  if (!s) return { type: "inconnu", phrase: brut };
  // Relances qui dépendent de la réponse précédente (« détaille », « continue », « répète », « commence par les commandes »)
  { const d = demandeSuite(s); if (d) return { type: "suite", demande: d }; }
  // État de la journée → brief
  if (/^(comment (se passe|va|s annonce) (la|ma) journee|ou en (est|sommes) (on|nous)|qu est ce que j ai (de prevu )?aujourd hui|quoi de prevu( aujourd hui)?|qu y a t il aujourd hui|programme du jour|la journee)\b/.test(s)) return { type: "brief" };
  // Salutations et politesse (recette iPhone du 14/12 : « Bonjour » restait sans réponse). Phrase seule ou en tête.
  { const sal = salutation(s); if (sal) return sal; }
  const sansPolitesse = s.replace(/^(bonjour|bonsoir|salut|coucou|hello)\b\s*(bellaia\s*)?/, "").trim();
  if (sansPolitesse && sansPolitesse !== s) return comprendre(sansPolitesse);
  // Contrôle de la conversation
  if (/^(stop|arrete|tais toi|silence s il te plait|chut|attends)$/.test(s)) return { type: "controle", action: "stop" };
  if (/^(mode silencieux|ne parle plus|reponds par ecrit|sans la voix)$/.test(s)) return { type: "controle", action: "silence" };
  if (/^(parle|reponds a voix haute|active la voix|mode vocal)$/.test(s)) return { type: "controle", action: "parole" };
  if (/(parle|lis) (plus )?(lentement|moins vite)/.test(s)) return { type: "controle", action: "plus_lent" };
  if (/(parle|lis) plus vite/.test(s)) return { type: "controle", action: "plus_vite" };
  if (/^(aide|que sais tu faire|que peux tu faire|quelles sont tes commandes|liste des commandes)\b/.test(s)) return { type: "controle", action: "aide" };
  if (/^(ferme|quitte|au revoir|merci c est tout|a plus tard)\b/.test(s)) return { type: "controle", action: "fermer" };
  // Mémoire
  if (/^(qu as tu retenu|que sais tu de moi|ta memoire|montre (moi )?ta memoire|qu est ce que tu as retenu)/.test(s)) return { type: "memoire_liste" };
  const o = s.match(/^(?:oublie|efface de ta memoire|ne retiens plus)\s+(?:que\s+)?(.+)$/); if (o) return { type: "memoire_oubli", texte: o[1] };
  const m = memoire(s); if (m) return { type: "memoire_ajout", ...m };
  // Facturation (15/12/2026) : questions sur les factures, devis, encaissements et récapitulatifs → lecture des documents réels
  // (AVANT les actions sensibles : « quelles factures restent à régler ? » est une question, pas un paiement ; un ordre
  // comme « encaisse la facture » reste une action sensible, jamais exécutée)
  if (estQuestionFacturation(s)) return { type: "consulter", titre: "Facturation", questions: [brut], ouvrir: { page: "administratif", libelle: "Documents & factures" } };
  // Préparation d'un devis ou d'une facture (15/12/2026) : brouillon prérempli dans Documents & factures ; rien n'est émis.
  { const df = analyserDemande(brut); if (df) return { type: "ouvrir", cible: { page: "administratif", libelle: "Documents & factures", brouillon: { cle: CLE_BROUILLON_PIECE, valeur: df } } }; }
  // Fiche cliente (15/12/2026) : « prépare un message de relance pour X », « programme un rendez-vous avec X demain à 10 h »,
  // « ouvre la fiche de X » → fiche 360° avec le message ou le rendez-vous PRÉPARÉ. Rien n'est envoyé ni enregistré par la voix.
  { const fd = analyserDemandeFiche(brut, new Date()); if (fd) return { type: "ouvrir", cible: { page: "crm_central", libelle: fd.action === "message" ? `la fiche de ${fd.nom} (message préparé, non envoyé)` : fd.action === "rdv" ? `la fiche de ${fd.nom} (rendez-vous à vérifier${fd.manquants?.length ? ` ; à compléter : ${fd.manquants.join(", ")}` : ""})` : `la fiche de ${fd.nom}`, brouillon: { cle: CLE_CIBLE_FICHE, valeur: fd } } }; }
  // Actions sensibles : jamais exécutées à la voix
  for (const [re, motif, ouvrir] of SENSIBLE) if (re.test(s) && !/\b(prepare|brouillon|montre|combien|liste)\b/.test(s)) return { type: "sensible", motif, ouvrir };
  // Centre des actions (12/12/2026) : « traite toutes les tâches que tu peux gérer… et présente-moi celles qui nécessitent
  // mon intervention » → tri en 5 catégories, lecture seule ; aucune tâche n'est exécutée ni clôturée par la voix.
  // (15/12) « nécessitent mon intervention » seul reste une question Guardian (opérations + actions requises) ;
  // le Centre des actions répond quand on lui demande de TRIER/TRAITER les tâches.
  if (/\btrait\w* (toutes )?(les )?taches\b|\btaches? que tu peux (gerer|traiter)\b|\bcentre des actions\b/.test(s))
    return { type: "consulter", titre: "Centre des actions", questions: ["Centre des actions"], ouvrir: { page: "actions", libelle: "Centre des actions" } };
  // Print Studio (14/12/2026) : « prépare-moi les stickers BSH pour mes coffrets », « crée une planche A4 de mes étiquettes de jus
  // de pitaya »… → ouvre Print Studio sur la bonne entreprise. Rien n'est imprimé ni commandé par la voix.
  { const ps = demandePrintStudio(s); if (ps) return { type: "ouvrir", cible: { page: "print_studio", libelle: "Print Studio", brouillon: { cle: CLE_CIBLE_PRINT_STUDIO, valeur: ps } } }; }
  // Bellaïa Guardian : sauvegardes, restauration, anomalies, interventions (lecture seule, données datées)
  if (!/^(ouvre|ouvrir|affiche|va (a|dans|sur)|emmene moi|lance|accede a)\b/.test(s)) { const q = questionGuardian(s); if (q) return { type: "guardian", question: q }; }
  // Brief et compte rendu
  if (/\b(brief|compte rendu|point du jour|resume de (la|ma) journee|quoi de neuf|fais (moi )?le point|ma journee)\b/.test(s)) return { type: "brief" };
  // Brouillons dans les écrans existants
  const mi = s.match(/\b(?:prepare|cree|ajoute|nouvelle)\s+(?:une\s+)?mission(?:\s+pour\s+(?:mon|l)\s*assistante?(?:\s+editoriale)?)?\s*:?\s*(.*)$/); if (mi) return { type: "mission", texte: mi[1].trim() };
  const id = s.match(/\b(?:ajoute|note|garde|enregistre)\s+(?:cette\s+|une\s+|l\s+)?idee\s*(?:a|dans|pour)?\s*(mo ti peyi|motipy|ti colibri|p tit lion|bella ?food|odyssee|bsh|editions?)?\s*:?\s*(.*)$/);
  if (id) return { type: "idee", pole: id[1] || "", texte: id[2].trim() };
  if (/\b(classe|range|organise|analyse|importe)\b.*\b(fichiers?|documents?|recettes?|photo|capture|video|pdf|cette (recette|fiche|facture))\b/.test(s)) return { type: "importer", intention: brut };
  // Fonctions pas encore disponibles par la voix (ouverture de l'écran existant)
  if (/\b(prepare|cree|fais|redige)\b.*\b(devis|facture)\b/.test(s)) return { type: "indisponible", quoi: "La préparation d'un devis ou d'une facture par la voix", ouvrir: { page: "administratif", libelle: "Documents & factures" } };
  if (/\bcreneaux?\b|\bdisponibilites?\b/.test(s)) return { type: "indisponible", quoi: "La lecture des créneaux disponibles par la voix (tables en place depuis le 21/12, écran à relier)", ouvrir: { page: "calendrier", libelle: "Calendrier" } };
  if (/\b(prepare|redige|programme)\b.*\b(publications?|posts?|reseaux)\b/.test(s)) return { type: "indisponible", quoi: "La préparation des publications par la voix", ouvrir: { page: "editorial", libelle: "Éditorial" } };
  if (/\b(anomalies?|bugs?|erreurs? de bellaia|diagnostic)\b/.test(s)) return { type: "consulter", titre: "Diagnostic", questions: [], ouvrir: { page: "parametres", libelle: "Paramètres et diagnostic" } };
  // Consultations (moteur interne)
  if (/\bmissions?\b.*\bretard|\bretard\b/.test(s)) return { type: "consulter", titre: "Retards", questions: ["Qu'est-ce qui est en retard ?"], ouvrir: { page: "equipe", libelle: "Équipe et missions" } };
  if (/\b(dernier|derniere|mes)\s+manuscrits?\b|\bretrouve\b.*\bmanuscrit/.test(s)) return { type: "consulter", titre: "Manuscrits", questions: ["Où en sont mes manuscrits ?"], ouvrir: { page: "editions", libelle: "Éditions & ebooks" } };
  if (/\bplanning\b|\bprogramme\b.*\bsemaine|\bsemaine\b.*\b(organise|prepare)/.test(s)) return { type: "consulter", titre: "Ma semaine", questions: ["Quels rendez ?vous cette semaine ?", "Quelles échéances cette semaine ?"], ouvrir: { page: "calendrier", libelle: "Calendrier" } };
  if (/\b(analyse|bilan|combien)\b.*\b(ventes?|commandes?|chiffre)\b|\bmes ventes\b/.test(s)) return { type: "consulter", titre: "Ventes", questions: ["Quelles commandes ce mois ?", "Quels paiements ce mois ?"], ouvrir: { page: "finances", libelle: "Finances" } };
  // Ouverture d'un écran
  if (/^(ouvre|ouvrir|affiche|montre|va (a|dans|sur)|emmene moi|lance|accede a)\b/.test(s)) { const c = cibleDe(s); if (c) return { type: "ouvrir", cible: c }; }
  // Question libre de consultation (« Quels sont mes rendez-vous demain ? », « Mon programme aujourd'hui ») : le moteur
  // interne sait y répondre (sujet + période). Ajout du 21/12 après la recette iPhone : ces phrases tombaient en « inconnu ».
  { const q = comprendreConsultation(brut); if (q && q.sujet !== "aide" && q.sujet !== "orientation") return { type: "consulter", titre: TITRE_SUJET[q.sujet] || "Consultation", questions: [brut] }; }
  return { type: "inconnu", phrase: brut };
}
const TITRE_SUJET: Record<string, string> = { evenements: "Agenda", rendez_vous: "Rendez-vous", commandes: "Commandes", paiements: "Paiements", stocks: "Stocks", echeances: "Échéances", retards: "Retards", actions: "Actions requises", manuscrits: "Manuscrits", documents: "Documents", facturation: "Facturation" };

/** Catalogue affiché à la fondatrice (« Que sais-tu faire ? »). */
export const COMMANDES: { groupe: string; exemples: string[]; etat: "disponible" | "partiel" | "a_venir"; detail: string }[] = [
  { groupe: "Ouvrir un module", exemples: ["Ouvre BSH Edit", "Ouvre Bella'Food", "Montre-moi Bellaïa Play"], etat: "disponible", detail: "Tous les écrans de la navigation, y compris BSH Edit directement." },
  { groupe: "Consulter", exemples: ["Montre-moi les missions en retard", "Retrouve mon dernier manuscrit", "Analyse mes ventes", "Prépare mon planning de la semaine"], etat: "disponible", detail: "Lecture de vos données avec vos droits, sans crédit d'IA ; une donnée absente est signalée, jamais inventée." },
  { groupe: "Facturation", exemples: ["Prépare une facture pour Audélise avec deux crèmes ADEUS à 35 € l'unité", "Quelles factures restent à régler ?", "Quel montant ai-je facturé ce mois-ci ?", "Quel montant ai-je réellement encaissé ?", "Retrouve toutes les factures Bella'Odyssée", "Prépare mon récapitulatif pour la comptabilité", "Prépare mes devis en attente"], etat: "partiel", detail: "Lecture des documents réels : préparés, émis, réglés (confirmés) et impayés distingués. « Prépare une facture / un devis pour … avec … » ouvre un brouillon prérempli (cliente et prix retrouvés, seules les informations manquantes demandées) ; aucune émission ni aucun encaissement par la voix." },
  { groupe: "Brief et compte rendu", exemples: ["Fais-moi le point", "Comment se passe la journée ?", "Fais-moi un compte rendu"], etat: "disponible", detail: "Actions, retards, échéances, rendez ?vous et stocks du moment." },
  { groupe: "Préparer", exemples: ["Prépare une mission pour mon assistante : relire le tome 3", "Ajoute cette idée à Mo Ti-Péyi : un loto des fruits"], etat: "disponible", detail: "Le brouillon s'ouvre dans l'écran existant ; rien n'est enregistré sans votre validation." },
  { groupe: "Fichiers", exemples: ["Classe cette recette dans Bella'Food", "Organise mes fichiers"], etat: "partiel", detail: "Joignez le fichier dans la conversation : il est analysé par Import Studio. Enregistrement des originaux : migration 0160." },
  { groupe: "Mémoire", exemples: ["Retiens que je préfère les réunions le matin", "Qu'as-tu retenu ?", "Oublie que…"], etat: "disponible", detail: "Faits, préférences, consignes, décisions, propositions et hypothèses restent distincts ; consultables, corrigibles et supprimables." },
  { groupe: "Sécurité et sauvegardes (Guardian)", exemples: ["Est-ce que mes données sont sauvegardées ?", "Quand a eu lieu la dernière sauvegarde ?", "Est-ce que la restauration fonctionne ?", "Y a-t-il des anomalies techniques ?", "Est-ce que mes entreprises sont correctement protégées ?", "Quelles opérations nécessitent mon intervention ?"], etat: "disponible", detail: "Réponses tirées de l'état réel et daté des sauvegardes (dépôt privé, lecture seule) ; un contrôle impossible est dit comme tel, jamais « 0 sauvegarde »." },
  { groupe: "Conversation", exemples: ["Détaille", "Continue", "Répète", "Commence par les commandes", "Et les stocks ?", "Stop", "Mode silencieux", "Parle plus lentement"], etat: "disponible", detail: "Relances sur la dernière réponse (gardée 10 minutes sur cet écran, jamais enregistrée) ; interrompre, couper la voix, régler la vitesse." },
  { groupe: "Créneaux, publications", exemples: ["Montre-moi les créneaux disponibles", "Prépare mes publications"], etat: "a_venir", detail: "Pas encore possibles par la voix : Bellaïa le dit et ouvre l'écran correspondant." },
  { groupe: "Fiche cliente", exemples: ["Prépare un message de relance pour Camille", "Programme un rendez-vous avec Camille demain à 10 h pour un essayage", "Ouvre la fiche d'Audélise", "Quelles sont les actions en attente pour Audélise ?"], etat: "partiel", detail: "Ouvre la fiche 360° de la cliente retrouvée dans le CRM (choix demandé en cas d'homonymes) avec le message ou le rendez-vous préparé. L'envoi (WhatsApp, Mail) et l'enregistrement du rendez-vous se font à l'écran, jamais par la voix." },
  { groupe: "Actions sensibles", exemples: ["Paie la facture", "Publie le post", "Supprime…"], etat: "a_venir", detail: "Jamais exécutées par la voix : paiement, remboursement, publication, envoi externe, permissions, suppression, signature, déclaration, production." },
];
