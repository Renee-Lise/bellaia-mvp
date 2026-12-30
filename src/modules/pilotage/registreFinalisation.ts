// ═══════════════════════════════════════════════════════════
// Pilotage → Bellaïa → Finalisation et mise en service : registre UNIQUE (demande de la fondatrice du 16/12/2026).
// Une seule source pour l'écran, l'inventaire (docs/pilotage/INVENTAIRE_FINALISATION.md, généré) et la feuille de route.
//
// Règles :
//  • L'avancement se compte en ÉTAPES PROUVÉES, jamais en pourcentage : une étape n'est atteinte que si une preuve
//    écrite est enregistrée ET que toutes les étapes précédentes le sont aussi. Une preuve isolée (ex. « en production »
//    sans test enregistré) est signalée comme incohérence, jamais comptée.
//  • « Vérifié en production » ≠ « déployé » ; « validé sur iPhone physique » n'est donné que par la fondatrice ;
//    « prêt à commercialiser » exige un parcours payant confirmé de bout en bout ET son accord écrit.
//  • Les décisions de la fondatrice sont lues en direct dans le centre des actions (bellaia_actions) ; ce registre ne
//    recopie pas les actions : il ne liste que les autorisations de mise en service, reliées à une action par sa clé.
//  • État des migrations : MESURÉ en production (lecture seule) le 16/12/2026 ; « à mesurer » si non vérifié.
// ═══════════════════════════════════════════════════════════

export type Etape = "developpe" | "teste" | "deploye" | "verifie_prod" | "iphone" | "commercialisable";
export const ETAPES: Etape[] = ["developpe", "teste", "deploye", "verifie_prod", "iphone", "commercialisable"];
export const LIBELLES_ETAPE: Record<Etape, string> = {
  developpe: "Développé", teste: "Testé", deploye: "Déployé", verifie_prod: "Vérifié en production",
  iphone: "Validé sur iPhone physique", commercialisable: "Prêt à commercialiser",
};
/** Critère mesurable de chaque étape (affiché à l'écran). */
export const CRITERES_ETAPE: Record<Etape, string> = {
  developpe: "Code ou contenu présent dans le dépôt (commit).",
  teste: "Tests automatisés verts enregistrés (unitaires, simulateur, base jetable ou bellaia-test).",
  deploye: "Sur main et servi en production (version vérifiée) ; migrations nécessaires appliquées.",
  verifie_prod: "Contrôle fait en production après déploiement (base, version servie, données réelles).",
  iphone: "Recette de la fondatrice sur son iPhone physique, consignée au registre.",
  commercialisable: "Parcours client payant confirmé de bout en bout et accord écrit de la fondatrice.",
};

export type Version = "V1" | "V2" | "V3";
export type Pole = "COMMUN" | "BSH" | "ODYSSEE" | "FOOD" | "EDITIONS" | "VILDOR";
export const LIBELLES_POLE: Record<Pole, string> = {
  COMMUN: "Commun", BSH: "Bella'Secret Home", ODYSSEE: "Bella'Odyssée", FOOD: "Bella'Food", EDITIONS: "Bella'Studio Éditions", VILDOR: "Vil'Dor Pâtisse",
};

export type Projet = {
  id: string; nom: string; pole: Pole; version: Version; objectif: string;
  /** preuve écrite par étape ; absente = non atteinte */
  preuves: Partial<Record<Etape, string>>;
  lot?: string; migrations?: string[]; commits?: string[]; dependances?: string[]; tests?: string;
  anomalies?: string[]; accordees?: string[]; manquantes?: string[]; prochaine: string; page?: string;
  /** blocage réel (hors simple GO) : tiers, validation, contenu à livrer */
  blocage?: string;
};

export type EtatMigration = "appliquee" | "preparee" | "privee" | "a_mesurer";
export type Migration = { num: string; objet: string; etat: EtatMigration; lot?: string; retourPrive?: boolean };
export type Lot = { id: string; nom: string; contenu: string; migrations: string[]; etat: string; decision: string; cleAction?: string; livre?: string };
/** Date de la dernière mise à jour du registre (à actualiser après chaque intervention, migration ou livraison). */
export const MAJ_REGISTRE = "28/12/2026";

// ── Migrations : état mesuré en production le 16/12/2026 (marqueurs de structure, lecture seule) ──
export const MIGRATIONS: Migration[] = [
  ...["0125", "0126", "0127", "0128", "0129", "0134", "0134a", "0155", "0157", "0159", "0162", "0163", "0164", "0166", "0167", "0168", "0169", "0170", "0171", "0173", "0174", "0175", "0176", "0177", "0178"]
    .map(num => ({ num, objet: "", etat: "appliquee" as EtatMigration })),
  { num: "0130", objet: "Éditions pédagogiques (texte créole des scènes)", etat: "preparee", lot: "E3" },
  { num: "0131", objet: "Agenda : disponibilités et réservations", etat: "appliquee", lot: "C1" },
  { num: "0132", objet: "Documents des hôtes BSH", etat: "preparee", lot: "B3" },
  { num: "0133", objet: "Messagerie : sécurité", etat: "preparee", lot: "S1" },
  { num: "0135", objet: "Candidatures", etat: "preparee", lot: "Q1" },
  { num: "0136", objet: "Suspensions d'accès", etat: "preparee", lot: "Q1" },
  { num: "0137", objet: "Missions et invitations", etat: "preparee", lot: "Q1" },
  { num: "0138", objet: "Droits par permission (paiements, réservations BSH)", etat: "preparee", lot: "S1", retourPrive: true },
  { num: "0139", objet: "Demandes clients (dont RGPD)", etat: "appliquee", lot: "C1" },
  { num: "0140", objet: "Tables notifications, journaux de paiement, précomptabilité", etat: "appliquee", lot: "C1" },
  { num: "0141", objet: "BSH Secret Agenda : continuité, studio", etat: "preparee", lot: "B3" },
  { num: "0142", objet: "Sécurité (fichier privé)", etat: "privee", lot: "S1" },
  { num: "0143", objet: "Bella'Food : offre du jour (À RÉVISER : antérieure à 0164, viderait le catalogue public)", etat: "preparee", lot: "C1" },
  { num: "0144", objet: "BSH Private Club, nominations", etat: "preparee", lot: "B3" },
  { num: "0145", objet: "Répertoire central", etat: "preparee", lot: "Q1" },
  { num: "0146", objet: "Missions cloisonnées par pôle", etat: "preparee", lot: "Q1" },
  { num: "0147", objet: "Fonctions rattachées à un pôle", etat: "preparee", lot: "Q1" },
  { num: "0148", objet: "Boutique numérique", etat: "preparee", lot: "C2" },
  { num: "0149", objet: "Paiements par entreprise (SumUp)", etat: "preparee", lot: "C1" },
  { num: "0150", objet: "Centre de missions complet", etat: "preparee", lot: "Q1" },
  { num: "0151", objet: "Atelier Vil'Dor par entreprise", etat: "preparee", lot: "V1" },
  { num: "0152", objet: "Arbitrages éditoriaux (adulte, studio seul)", etat: "preparee", lot: "B3" },
  { num: "0153", objet: "Atelier Vil'Dor : coûts, lots, rappel", etat: "preparee", lot: "V1" },
  { num: "0156", objet: "Chemin de recherche figé de 16 fonctions", etat: "preparee", lot: "S1" },
  { num: "0158", objet: "Voice Studio : sessions et stockage privé", etat: "preparee", lot: "E3" },
  { num: "0161", objet: "Fidélité (Loyalty)", etat: "preparee", lot: "C2" },
  { num: "0165", objet: "Caisse", etat: "preparee", lot: "C2" },
  { num: "0172", objet: "Cahiers pédagogiques GS-CP", etat: "appliquee", lot: "E1" },
  { num: "0179", objet: "Bellaïa Academy (formations, quiz, évaluations, planning, actions)", etat: "appliquee", lot: "A1" },
  { num: "0180", objet: "Academy vague 2 (préférences synchronisées, livrables, contenus de leçon, exercices et corrigés serveur, grille pratique)", etat: "appliquee", lot: "A2-ACAD" },
  { num: "0181", objet: "Sécurité du budget IA : fonctions de réservation et de solde réservées au serveur (appliquée le 23/12)", etat: "appliquee", lot: "S-IA", retourPrive: true },
  { num: "0182", objet: "Bellaïa Life (table privée de la fondatrice : famille, budget perso, courses, routines, démarches ; appliquée le 23/12)", etat: "appliquee", lot: "L1-LIFE" },
  { num: "0183", objet: "Atelier culinaire : idées sans formule et veille de prix tiers (deux tables privées, fondatrice seule, publication interdite ; appliquée le 25/12, sauvegardes COMPLET avant et après, contrôles prod 14/14)", etat: "appliquee", lot: "F-IDEES" },
];

// ── Lots cohérents (jamais toute la branche d'un coup) ──
export const LOTS: Lot[] = [
  { id: "M2", nom: "Verrou de maintenance en base", contenu: "0178 (interrupteur désactivé) ; ensuite bouton « Verrouiller aussi la base » dans le panneau", migrations: [], etat: "0178 appliquée le 16/12, interrupteur désactivé", decision: "Activation : seulement sur autorisation spécifique d'une maintenance", livre: "16/12/2026 (0178)" },
  { id: "P1", nom: "Tableau Finalisation et mise en service", contenu: "Ce registre, l'écran Pilotage → Bellaïa, la synthèse, l'inventaire généré", migrations: [], etat: "Testé (unitaires, simulateur)", decision: "GO accordé le 16/12" },
  { id: "C1", nom: "Commerce V1 : réservations, paiements, demandes", contenu: "Tables de paiement et notifications, SumUp par entreprise, disponibilités, offre du jour, demandes clients", migrations: ["0140", "0149", "0131", "0143", "0139"], etat: "C1a appliqué le 21/12 : 0140, 0131, 0139 en production (sauvegardes COMPLET avant et après chaque migration : 1707, 1917, 2045, 2054 ; empreintes profils/rôles/permissions identiques). 0143 v2 suspendue (catalogue Food conservé). 0149 : chaîne 0136→0145→0147→0149 répétée 4/4, sans GO production", decision: "GO du 21/12 exécuté pour C1a ; 0149 et ses dépendances : GO spécifique ; application SumUp à enregistrer", cleAction: "go_c1" },
  { id: "O2", nom: "Voix unique de Bellaïa", contenu: "Service vocal central, réglages (comparer 3 voix, choisir, verrouiller, secours explicite, restaurer)", migrations: [], etat: "Déployé le 21/12 (main 9cb3b9b, version servie vérifiée, 0 erreur)", decision: "GO du 16/12 exécuté ; choix de la voix sur iPhone par la fondatrice", livre: "21/12/2026 (9cb3b9b)" },
  { id: "O3", nom: "Voix : lecture naturelle et synchronisation", contenu: "Marques, montants, dates et heures lus naturellement (Bellaïa et raccourcis Siri) ; voix synchronisée avec le compte sans migration", migrations: [], etat: "Déployé le 21/12 (main 884e7fb, version servie vérifiée) avec la conservation des PDF de factures", decision: "GO du 21/12 exécuté", livre: "21/12/2026 (884e7fb)" },
  { id: "E1", nom: "Cahier GS-CP", contenu: "Écrans fondatrice / famille / enfant, routes serveur, corrigés réservés aux adultes", migrations: ["0172"], etat: "Déployé le 22/12 (main 9cb4a79, version servie vérifiée, 0 erreur) ; 117 fiches privées en brouillon ; PDF non déposés (secret manquant)", decision: "GO du 22/12 exécuté ; secret SUPABASE_SERVICE_KEY à enregistrer", cleAction: "go_0172", livre: "22/12/2026 (9cb4a79)" },
  { id: "A1", nom: "Bellaïa Academy", contenu: "Formations, leçons, supports privés, quiz (réponses serveur seul), évaluations validées par la fondatrice, compétences, planning, actions professionnelles", migrations: ["0179"], etat: "Déployé le 22/12 : 0179 appliquée (sauvegardes COMPLET 0524 et 1041, contrôles conformes, empreintes inchangées) ; code main 1b689a7 servi, 0 erreur ; espace confidentiel de la fondatrice", decision: "Recette iPhone physique ; vagues V11 suivantes (quiz)" },
  { id: "ONE-P2", nom: "Bellaïa One phase 2", contenu: "Page fondatrice « one » (essai), neuf espaces reliés aux écrans réels ; accueil actuel inchangé", migrations: [], etat: "Déployé le 22/12 : main 3d43d23 servi, 0 erreur ; accueil actuel conservé pendant l'essai", decision: "Recette comparative sur iPhone physique" },
  { id: "A2-ACAD", nom: "Academy vague 2", contenu: "Correction des quiz côté serveur avec nouvelle tentative, seuils provisoires 21/27 et 15/20 personnalisables, compétences acquises, livrables, préférences synchronisées avec le compte", migrations: ["0180"], etat: "Déployé le 22/12 : main 6de01fc servi, 0 erreur ; 0180 appliquée (bellaia-test 12/12, copie restaurée conforme, contrôles prod 15/15, sauvegardes COMPLET avant et après) ; import privé : 9 contenus, 9 exercices, 9 corrigés serveur, grille 20 pts (archive Drive privé)", decision: "Recette iPhone physique" },
  { id: "A3-ACAD", nom: "Academy : cours, exercice et grille", contenu: "Cours de chaque leçon, exercice pratique avec corrigé serveur après réponse (/api/academy/exercice), réponse enregistrable comme livrable, grille 20 points synchronisée", migrations: [], etat: "Déployé le 22/12 (main 72d093f, version servie vérifiée, 0 erreur) ; parcours de production contrôlé (transaction annulée) : contenus 9, exercices 9, critères 4, quiz 27, réponses et corrigés illisibles du navigateur, tentative client refusée, tentatives serveur, évaluation, livrable, action, seuils 21/27 et 15/20 synchronisés", decision: "Recette iPhone physique" },
  { id: "V-ACAD", nom: "Bellaïa Voice dans Academy (étape 1)", contenu: "Lecture de la leçon, de la consigne puis du corrigé de l'exercice, révision à voix haute des seules questions manquées après correction ; service vocal unique direBellaia (identité inchangée, ton « explication »), déblocage iPhone pendant le toucher, arrêt immédiat", migrations: [], etat: "Déployé le 22/12 (main 827aef1, version servie vérifiée, 0 erreur)", decision: "Recette iPhone physique (lecture vocale)" },
  { id: "I-ACAD", nom: "Academy : accompagnement interactif", contenu: "Questions orales (Bellaïa lit, écoute, comprend lettre / rang / texte, correction serveur enregistrée), révision ciblée des questions manquées (correction serveur partielle, non comptée dans le score officiel), suivi des acquis par leçon (seuils personnalisables) et bilan oral, tuteur : explication personnalisée via /api/chat existante (permission ia.utiliser, quotas 200/jour, budget plafonné 20 €/mois déjà en place), jamais de corrigé envoyé, secours sans IA signalé", migrations: [], etat: "Déployé le 22/12 (main fc10f60 = 3393f7b + IA du tuteur désactivée par défaut, activation manuelle synchronisée, consommation et budget restant, blocage strict au plafond via ia_reserver, réglages existants intégrés) : unitaires 42/42, simulateur 87/87, tsc 0", decision: "Recette iPhone physique ; accord de la fondatrice avant toute activation de l'IA" },
  { id: "S-IA", nom: "Budget IA : réservations sûres", contenu: "Code : réservation calculée sur un majorant réel des jetons, refus si plafond introuvable (5ee414a). Base : 0181 (réservation et solde exécutables par le serveur seul ; coût nul, négatif ou double solde refusés)", migrations: ["0181"], etat: "0181 appliquée le 23/12 après répétition sur copie restaurée (2/2, retour arrière identique) et sauvegarde COMPLET 2026-12-23-0042 ; contrôles en production : anonyme et connecté refusés, chemin serveur intact ; IA payante suspendue côté serveur (ia_limites.suspendu, aucune consommation sur 60 jours)", decision: "Aucune : réactivation de l'IA payante seulement sur décision de la fondatrice (Coûts IA)" },
  { id: "L1-LIFE", nom: "Bellaïa Life", contenu: "Ma journée (lue par la voix), famille et rendez-vous, budget personnel séparé du professionnel, courses par rayon, routines (samedi libre), démarches et échéances ; agenda existant", migrations: ["0182"], etat: "En production : code 866660a puis 62e2305 (voix : ajout de courses et démarches après « oui », journée perso) ; 0182 appliquée le 23/12 (sauvegardes COMPLET avant et après) : synchronisation par le compte, isolation vérifiée", decision: "Aucune ; reste la recette iPhone physique et le transfert des saisies locales" },
  { id: "E-V4", nom: "Atelier pédagogique V4", contenu: "Gabarits originaux (32), générateurs, contrôle qualité en 10 points, onglet « Gabarits et contrôle », fiches V4 en brouillon privé", migrations: [], etat: "En production (5b75a38, 25/12) : code seul, version servie vérifiée", decision: "Couvert par le GO code ; fiches V4 à valider par la fondatrice" },
  { id: "F-LOTS", nom: "Atelier recettes : lots structurés", contenu: "Import lot JSON, tableau CSV, texte dicté ; contrôles produits exclus ; doublons ; échelle, coût, marge, liste de courses avec inconnues ; brouillon privé", migrations: [], etat: "En production (5b75a38, 25/12) : code seul, sans migration (food_recettes, RLS fondatrice 0049), version servie vérifiée", decision: "Couvert par le GO code ; import réel = geste de la fondatrice" },
  { id: "F-PRESTA", nom: "Atelier prestations + synchronisation idées/veille", contenu: "Menus, buffets et coffrets gourmands pour Bella'Food, Vil'Dor Pâtisse et Bella'Events (univers en champ, fiches référencées par identifiant, enregistrées dans food_menus : aucune duplication) ; quantités par convive ou par coffret avec marge de sécurité ; rentabilité (matière, emballage, personnel, transport, location ; coût partiel signalé ; repères ×2,5 à ×4 jamais validés) ; liste de courses consolidée sur plusieurs prestations (conversion kg/L, regroupement, inconnues à préciser) ; planning J-n selon la conservation écrite ; cartes de menus et fiches produits imprimables (BROUILLON tant que non validées) ; devis brouillon lié dans Ventes → Devis (client et prix à compléter, aucun envoi, circuit commande puis facture existant) ; idées et veille synchronisées avec l'espace privé 0183 sans écraser le serveur ni effacer la copie de l'appareil ; bilan d'import distinguant rattachements faits et non faits", migrations: [], etat: "En production (7d924d6, 25/12 15:01 UTC, version servie vérifiée par /api/version ; retour arrière 15872d8) : code seul ; s'appuie sur 0183 (lot F-IDEES, appliquée le 25/12)", decision: "Aucune ; import global, validations et prix = gestes de la fondatrice" },
  { id: "F-BIBLIO-CORR", nom: "Bibliothèque culinaire : correction du lecteur gratuit et relecture sans IA", contenu: "Bilan de l'import complémentaire du 26/12 (complet) ; lecteur sans IA corrigé (vrai titre au lieu de l'en-tête de page, cause de 21 faux doublons ; étapes en page 2 ; fiches de technique ; tableaux de valorisation ignorés) ; relecture SANS IA (0 €) des fiches « IA nécessaire », faux doublons et brouillons mal titrés, sans suppression ni doublon ni écrasement d'une recette retouchée ; compteur « en attente » et bouton alignés ; erreurs : nom du document et cause explicite (9 PDF > 25 Mo, 1 fichier Drive 404) ; document non culinaire mis à classer", migrations: [], etat: "En production (d05fa18, servie le 27/12 21:46 UTC, vérifiée par /api/version, code seul ; retour arrière 7d924d6) ; relecture faite sur iPhone physique le 27/12 (101 fiches, 55 recettes récupérées, 0 doublon, 0 perte, 0 €) ; audit final et plan de finalisation (docs/food/PILOTAGE_FINALISATION_FICHES.md) le 28/12", decision: "Aucune ; relecture, validation des recettes et sort des 10 documents en erreur = gestes de la fondatrice" },
  { id: "F-RENTA-VALID", nom: "Food : validation rentabilité (décisions commerciales, 5 produits indisponibles, prix historiques distingués)", contenu: "Familles ajoutées : quiches et tartes salées 50, gâteaux entiers classiques 60, boissons revendues 60 (quiches individuelles en snacks 45, gâteaux personnalisés 60, cake design 65, boissons maison 65) ; Colombo de poulet, Poulet au lait de coco, Poulet boucané, Frites maison, Frites nature rendus indisponibles (disponible = false, réversible, fiches conservées, aucun prix fixé) ; route de commande : un produit indisponible bloque aussi le menu qui le contient ; prix conseillés et marges des recettes affichés comme historiques ; Prédictif sans marge calculée sur coût non vérifié ; checklist iPhone (docs/food/RECETTE_IPHONE_RENTABILITE.md ; dossier section 10)", migrations: [], etat: "Données : appliquées le 30/12 (sauvegarde privée 95a2d94 avec retour arrière ; catalogue public 91 produits tous avec prix ; tarifs inchangés). Code : en production 8d7681b (version servie vérifiée le 30/12 à 00 h 46 UTC, aucune erreur d\'exécution ; retour arrière : déploiement 4d2ecfb) ; non vérifié sur iPhone physique", decision: "Recette sur iPhone physique (checklist), puis saisie des premières données d'achat réelles ; prix futurs des 5 produits indisponibles ; TVA" },
  { id: "F-RENTA-CIBLES", nom: "Food : cibles de marge par famille, répartition au temps si renseignée, alertes distinctes, saisie pas à pas iPhone", contenu: "10 familles de marge en propositions modifiables (suppléments 40, crêpes et snacks 45, plats 50, menus 55, boissons maison 65, pâtisseries individuelles 60, gâteaux personnalisés 60, cake design 65, coffrets 60, buffets 60) ; répartition auto (au temps de production quand heures mensuelles et temps de fournée sont saisis, sinon par portion, jamais supposé) ; alertes vente à perte (dont perte certaine sur coûts connus), marge insuffisante, données manquantes (Rentabilité et Prestations) ; onglet Saisie pas à pas (achats, rendements, temps, emballages, heures) ; Fôh 50 euros signalé non vérifié ; écart 96 publics / 91 avec prix expliqué (5 produits visibles sans prix, catalogue non modifié) (docs/food/RENTABILITE_EXPLOITATION_2026-12-29.md, section 9)", migrations: [], etat: "Données : paramètres mis à jour le 30/12 (PARAM-RENTA : répartition auto + 10 cibles de famille ; sauvegarde privée 9f9ecba avec retour arrière ; 96 produits publics, 91 avec prix et 118 prix conseillés inchangés). Code : testé sur simulateur (unitaires 130/130, 112 fichiers ; iPhone 13 simulé 43/43, 17/17, 9/9, 24/24, 19/19) ; non vérifié sur iPhone physique", decision: "Confirmer les rattachements (quiches entières, gâteaux entiers, boissons revendues), heures de production mensuelles, prix ou masquage des 5 produits visibles sans prix, saisie des premières données réelles" },
  { id: "F-RENTA-PARAM", nom: "Food : paramètres prévisionnels, simulations, marges cibles, alertes de tarif, coûts non renseignés", contenu: "Paramètres prévisionnels enregistrés (20 €/h, 300 €/mois, 250 portions, marge 60 pour cent du prix ; TVA non renseignée) ; simulations 100/250/500/1000 portions ; marge sur prix ≠ majoration du coût (coefficient) ; répartition des charges par portion, au temps de production ou par prestation ; marges cibles par univers, catégorie et produit ; onglet Tarifs & alertes (aucun tarif modifié) ; coûts inconnus « À calculer » / « Non renseigné » et exclus des marges dans Food, Prestations, Idées et le configurateur ; calculateur corrigé (marge sur prix, n'écrit plus le prix de vente) ; suppression des coûts supposés à 40 pour cent (docs/food/RENTABILITE_EXPLOITATION_2026-12-29.md § 8)", migrations: [], etat: "Données : paramètres prévisionnels écrits le 29/12 (1 ligne technique inactive PARAM-RENTA ; sauvegarde privée f8a36b3 avec retour arrière ; 96 produits publics inchangés). Code : en production (4d2ecfb, servie le 29/12 14:41 UTC, vérifiée par /api/version ; code seul ; retour arrière c2b4e02) ; testé sur simulateur (unitaires 112/112 fichiers ; iPhone 13 simulé 37/37 + 9/9 ; non-régression 19/19, 24/24, 16/16) ; non vérifié sur iPhone physique", decision: "Confirmer ou ajuster les paramètres, TVA, cibles par catégorie (suppléments, crêpes, boissons), choix de répartition, tarifs sous le seuil de 3,00 € à 250 portions" },
  { id: "F-RENTABILITE", nom: "Food : rentabilité et mise en exploitation (matières, tickets, fiches de coût, lots)", contenu: "Écran Food › Production › Rentabilité : référentiel matières/emballages/consommables (stock_global FOOD, prix au kg/L/unité), lecture gratuite des tickets (Texte en direct) et PDF avec validation manuelle (food_achats), liens d'ingrédients réutilisés dans toutes les recettes, conversions jamais supposées, pertes, emballage déclaré, coût horaire, quote-part, revient, marges, seuil, prix conseillé, impact réel des lots et promotions (jamais validé) ; Fôh étiqueté hors vente (aucun produit lié) ; 5 versions de référence Masséna à valider ; alternatives gélatine affichées sans remplacement ; liste consolidée et checklist (docs/food/RENTABILITE_EXPLOITATION_2026-12-29.md)", migrations: [], etat: "Données : appliquées le 29/12 (sauvegarde privée 6a0a801 avec retour arrière, lot V-REF-2026-12-29 ; recettes actives et 96 produits publics inchangés). Code : en production (c2b4e02, servie le 29/12 11:52 UTC, vérifiée par /api/version ; code seul ; retour arrière d6f8edb) ; testé sur simulateur (unitaires 71/71 + 35/35, iPhone 13 simulé 26/26, non-régression 19/19, 24/24, 16/16) ; non vérifié sur iPhone physique", decision: "Paramètres (coût horaire, charges, volume, marge, TVA), prix d'achat via tickets, emballages, données des 8 fiches, Fôh, gélatine, versions Masséna, remises des lots" },
  { id: "F-COMMERCIAL", nom: "Food : finalisation commerciale (catalogue sécurisé, pilotage des fiches, assainissement)", contenu: "Masquage réversible de 20 produits (porc, alcool, merguez/saucisses non confirmées, crustacés) et 4 variantes, lot M-2026-12-28, sauvegarde privée d53fead ; gélatine : 18 recettes, origine inconnue, 5 alternatives proposées sans remplacement ; écran Food › Pilotage des fiches (état, manques, validations, potentiel, rentabilité, filtres, étiquettes réversibles, CSV) ; 1 fiche identique rattachée (Chantilly) ; 7 anomalies proposées ; fiches des 8 produits vendus (vérifié/estimé/manquant ; aucun prix d'achat en base) ; propositions commerciales sous réserve (docs/food/FINALISATION_COMMERCIALE_2026-12-28.md)", migrations: [], etat: "Données : masquage appliqué en production le 28/12 (public 116 → 96, variantes 21 → 17, 0 suppression). Code : en production (d6f8edb, servie le 28/12 18:12 UTC, vérifiée par /api/version ; code seul ; retour arrière d05fa18) ; testé sur simulateur (unitaires 33/33 + 46/46, iPhone 13 simulé 18/18, non-régression Food 24/24 et Prestations 16/16) ; non vérifié sur iPhone physique", decision: "Origine de la gélatine ; arbitrage des 4 fiches Massena plus complètes, de Cookies et du Thé glacé vides ; allergènes du Fôh ; prix d'achat, emballages et coût horaire ; remises des lots de 4 ; rétablissement éventuel des barquettes saucisse de poulet" },
  { id: "F-BIBLIO", nom: "Bibliothèque culinaire : import global, rattachements, adaptations, assistance, filtres", contenu: "Import global en un fichier et une confirmation (lots + idées + veille), rattachement sans écrasement des 9 mayonnaises (tags et notes ajoutés, rien remplacé), variante → idée (caramel vanille), adaptations originales des 6 refusées (sources intactes), crustacés « en attente de validation fondatrice », comptage boissons/univers corrigé, assistance fiche technique (emballage, production, allergènes évoqués, prix par coefficient, positionnement tiers, échelle et courses), filtres univers / catégorie / occasion / saveur / difficulté / rentabilité / validation ; moteur d'allergènes : lettres accentuées en début de mot (« Œufs »)", migrations: [], etat: "En production (15872d8, 25/12 05:52 UTC) : code seul, version servie vérifiée ; retour arrière 5aca72a", decision: "Aucune migration ; import réel = geste de la fondatrice ; 0183 appliquée ensuite (25/12)" },
  { id: "F-IDEES", nom: "Atelier culinaire : idées, veille et règles des lots 02/06", contenu: "Espace Idées et veille (copie privée sur l'appareil), fiche technique depuis une idée, règles sans alcool / crustacés / sanitaire / doublons internes / univers ; migration 0183 préparée", migrations: ["0183"], etat: "En production (5aca72a, 25/12) ; 0183 appliquée le 25/12 (sauvegardes COMPLET avant et après, contrôles prod 14/14)", decision: "Aucune" },
  { id: "O1", nom: "Bellaïa One phase 2", contenu: "Accueil intelligent, 4 verbes, 3 modes, recherche universelle (aperçu privé → accueil)", migrations: [], etat: "Testé (aperçu /apercu/one)", decision: "Validation de l'aperçu par la fondatrice, puis GO code" },
  { id: "S1", nom: "Sécurité restante", contenu: "Messagerie, droits par permission, fonctions durcies, correctif privé", migrations: ["0142", "0133", "0138", "0156"], etat: "Testé (chaîne complète)", decision: "GO par migration" },
  { id: "C2", nom: "Commerce V1 : boutique, caisse, fidélité", contenu: "Boutique numérique, caisse, fidélité", migrations: ["0148", "0165", "0161"], etat: "Testé", decision: "GO par migration ; caisse : réponse fiscale attendue" },
  { id: "Q1", nom: "Équipe et missions", contenu: "Candidatures, suspensions, missions, répertoire, fonctions par pôle, centre de missions", migrations: ["0135", "0136", "0137", "0146", "0145", "0147", "0150"], etat: "Testé (chaîne complète)", decision: "GO par migration, dans l'ordre du plan" },
  { id: "B3", nom: "BSH : agenda, club, hôtes, arbitrages", contenu: "Secret Agenda continuité, Private Club, documents des hôtes, arbitrages adultes", migrations: ["0141", "0144", "0132", "0152"], etat: "Testé", decision: "GO par migration" },
  { id: "E3", nom: "Éditions : créole, Voice Studio serveur", contenu: "Texte créole des scènes, enregistrement des sessions vocales", migrations: ["0130", "0158"], etat: "Testé", decision: "GO par migration" },
  { id: "V1", nom: "Vil'Dor : atelier entreprise", contenu: "Ingrédients, recettes, achats, coûts, lots", migrations: ["0151", "0153"], etat: "Testé", decision: "GO ; dépend de Q1 (0136, 0147)" },
  { id: "E2", nom: "Mo Ti-Péyi série 3", contenu: "Cartes série 3, jeu de cartes, catalogue des jeux", migrations: [], etat: "Testé (unitaires)", decision: "GO code à demander" },
];

const P = (p: Projet) => p;
// ── Projets et modules (preuves : registre de production, fiches de lot, tests) ──
export const PROJETS: Projet[] = [
  // V1 — socle et fonctions communes
  P({ id: "securite_comptes", nom: "Sécurité des comptes et des rôles", pole: "COMMUN", version: "V1", objectif: "Rôles non modifiables par l'utilisateur, inscription fidèle, blocage serveur", migrations: ["0134", "0134a", "0168", "0169", "0171"],
    preuves: { developpe: "0134, 0134a, 0168, 0169, 0171", teste: "bellaia-test et chaîne complète (retours arrière)", deploye: "appliquées entre le 02/12 et le 15/12 (GO)", verifie_prod: "sauvegardes COMPLET avant/après ; empreintes des rôles identiques" },
    anomalies: ["Sécurité restante (lot S1) non appliquée : 0133, 0138, 0142, 0156"], accordees: ["GO 0134, 0134a, 0168, 0169, 0171"], manquantes: ["GO lot S1"], prochaine: "Demander le GO du lot S1 (0142 puis 0133, 0138, 0156)", page: "acces" }),
  P({ id: "maintenance", nom: "Disponibilité et maintenance", pole: "COMMUN", version: "V1", objectif: "Fermer temporairement tout ou partie de Bellaïa sans bloquer la fondatrice ni les paiements", lot: "B1", migrations: ["0176", "0177"], commits: ["3ccfad5"], tests: "service 50/50, simulateur 64/64",
    preuves: { developpe: "middleware, panneau, page de maintenance, connexion de secours", teste: "unitaires 50/50 ; simulateur 64/64", deploye: "main 3ccfad5 (16/12), 0177 appliquée", verifie_prod: "/api/disponibilite/etat = inactif ; 14/14 comptes identifiés ; 0 erreur" },
    anomalies: ["Contrôle serveur inactif par choix (variable non définie) : activation seulement sur autorisation"], accordees: ["GO 0177 et code du lot B1 (maintenance inactive)"], manquantes: ["Autorisation d'activer une maintenance réelle"], prochaine: "Recette iPhone du panneau (Compte → Administration)", page: "disponibilite" }),
  P({ id: "verrou_base", nom: "Verrou des écritures en base (maintenance)", pole: "COMMUN", version: "V1", objectif: "Refuser en base les écritures navigateur d'une fonctionnalité fermée, y compris pour un compte à plusieurs rôles", lot: "M2", migrations: ["0178"], commits: ["0e84cf2"], tests: "bellaia-test 24/24 ; copie réelle (run 49773007611)",
    preuves: { developpe: "0178 + retour arrière", teste: "bellaia-test 24/24 ; répétition sur copie de production : appliquée 2 fois, retour identique", deploye: "appliquée le 16/12 (GO) après la sauvegarde 2026-12-16-1044 COMPLET", verifie_prod: "empreintes des comptes, rôles, permissions et lignes identiques ; essai annulé 11/11 en production (compte à plusieurs rôles, accès direct, clé de service, fondatrice)" },
    accordees: ["GO 0178 (interrupteur désactivé)"], manquantes: ["Autorisation d'activer le verrou lors d'une maintenance réelle"], prochaine: "Bouton « Verrouiller aussi la base » dans le panneau (lot de code)", page: "disponibilite" }),
  P({ id: "illustrations", blocage: "6 pilotes à valider (A, B, C, I, T, Z, récupérés en 1080 px) ; 20 sujets à générer après validation (consignes prêtes)", nom: "Bibliothèque d'illustrations", pole: "EDITIONS", version: "V1", objectif: "Images validées, versions, droits (dont ChatGPT « sous réserve »), séparation adulte/jeunesse", lot: "B1", migrations: ["0176"], tests: "34/34",
    preuves: { developpe: "règles, écran, données", teste: "unitaires 34/34 ; simulateur", deploye: "main 3ccfad5, 0176 appliquée", verifie_prod: "contrôle fonctionnel 4/4 annulé ; compartiment privé ; anonyme bloqué ; registre initialisé le 16/12 : 26 fiches à produire, 0 validée, 0 publiée" },
    anomalies: ["Images réalistes ChatGPT pas encore livrées"], accordees: ["GO 0176", "Initialisation des 26 sujets sans publication ni validation (16/12)"], prochaine: "Importer les images livrées (origine, date, consigne, conditions), puis validation graphique par la fondatrice", page: "illustrations" }),
  P({ id: "documents", nom: "Documents, devis, factures, signature", pole: "COMMUN", version: "V1", objectif: "Pièces numérotées, verrou après signature, partage réel du PDF", migrations: ["0155", "0157", "0173", "0174"], tests: "Documents 17/17, factures 21/21, coordonnées 34/34",
    preuves: { developpe: "moteur, générateur, catalogue", teste: "Documents 17/17 ; factures 21/21", deploye: "A2-2, F1–F3, D1 (main 62c5794)", verifie_prod: "0174 : contrôle 8/8 en production" },
    anomalies: ["25 modèles « à compléter »", "Recette iPhone de la version actuelle à refaire"], prochaine: "Recette iPhone : créer un devis, le signer, le partager", page: "documents_bib" }),
  P({ id: "crm_identity", nom: "CRM 360°, Identity, notifications", pole: "COMMUN", version: "V1", objectif: "Fiche cliente unique, profil complet, centre des notifications", migrations: ["0169", "0175"], commits: ["097e54b", "07beacf"], tests: "CRM 21/21, identité 37/37, notifications 22/22",
    preuves: { developpe: "P1-A, P1-B, D1", teste: "CRM 21/21 ; identité 37/37 ; notifications 22/22", deploye: "main 097e54b puis 07beacf (15/12)", verifie_prod: "droits de lecture de la fondatrice vérifiés en production" },
    anomalies: ["Appel réel authentifié de /api/admin/clients : en attente de la première utilisation"], prochaine: "Recette iPhone : ouvrir une fiche CRM 360°", page: "crm" }),
  P({ id: "centre_actions", nom: "Centre des actions (5 catégories)", pole: "COMMUN", version: "V1", objectif: "Ne compter que ce que la fondatrice doit faire elle-même, avec preuves de clôture", migrations: ["0150"], tests: "centre 25/25",
    preuves: { developpe: "lib/actionsRequises.ts", teste: "centre des actions 25/25", deploye: "lots L1 et L2", verifie_prod: "compteur de production rapproché" },
    anomalies: ["Version complète (identifiant, pôle, preuves) attend 0150 (lot Q1)"], manquantes: ["GO 0150"], prochaine: "Inclure 0150 au lot Q1", page: "actions" }),
  P({ id: "brief", nom: "Brief du jour, brief vocal, raccourcis iOS", pole: "COMMUN", version: "V1", objectif: "Chaque matin, l'essentiel sans IA payante", migrations: ["0167", "0170"], tests: "brief 30/30, raccourcis 24/24",
    preuves: { developpe: "autopilot/brief, raccourci sécurisé", teste: "brief 30/30 ; raccourcis 24/24", deploye: "L2, L6 et 0170 (14/12)", verifie_prod: "0167 et CRON_SECRET vérifiés" },
    anomalies: ["Raccourci iOS jamais testé sur iPhone physique"], prochaine: "Recette iPhone du raccourci « Brief »", page: "brief" }),
  P({ id: "guardian", nom: "Bellaïa Guardian et sauvegardes", pole: "COMMUN", version: "V1", objectif: "Sauvegardes vérifiées, restauration, conformité sanitaire", migrations: ["0171"], tests: "Guardian 53/53",
    preuves: { developpe: "tableau, règles, blocage serveur", teste: "Guardian 53/53", deploye: "0171 et L4", verifie_prod: "sauvegarde COMPLET du 16/12 (243/243 tables, 26/26 auth) ; sauvegarde planifiée quotidienne active" },
    prochaine: "Aucune action bloquante", page: "guardian" }),
  P({ id: "pwa", nom: "Application installée sur l'iPhone", pole: "COMMUN", version: "V1", objectif: "Icône sur l'écran d'accueil, connexion conservée", tests: "recette physique du 08/12",
    preuves: { developpe: "manifeste et service worker", teste: "simulateurs iPhone 13 et Pixel 7", deploye: "lot v2", verifie_prod: "servie en production", iphone: "08/12 : installation, connexion conservée, réouverture (fondatrice)" },
    prochaine: "Refaire la recette après chaque lot visible" }),
  P({ id: "bellaia_one", blocage: "Phase 2 sur la branche (9 espaces sur les écrans existants, simulateur 88/88) ; Academy à créer ; validation de l'aperçu par la fondatrice", nom: "Bellaïa One (accueil intelligent)", pole: "COMMUN", version: "V1", objectif: "Créer / Gérer / Organiser / Développer, modes Essentiel/Professionnel/Expert, recherche universelle, reprise de projet", lot: "O1", tests: "t_bellaia_one",
    preuves: { developpe: "modules/one, aperçu /apercu/one", teste: "unitaires t_bellaia_one ; simulateur (captures)" },
    anomalies: ["Non branché sur l'accueil : aperçu privé seulement"], manquantes: ["Validation de l'aperçu", "GO code O1"], prochaine: "Faire valider l'aperçu, puis préparer le lot O1" }),
  P({ id: "voix_unique", blocage: "P0 ouvert : recette iPhone 4/8 ; P0-VOIX-2 en production (2d959e0, 22/12) : transcription, contexte, interruption, diagnostic Safari ; recette des 8 critères attendue", nom: "Voix unique de Bellaïa", pole: "COMMUN", version: "V1", objectif: "Une seule identité vocale dans toute l'application, sans remplacement silencieux", lot: "O3", tests: "unitaires 24/24 ; simulateur 13/13", page: "reglages_voix",
    preuves: { developpe: "syntheseVocale.ts (service central), réglages Bellaïa Voice, 5 écrans rebranchés", teste: "unitaires 24/24 ; simulateur iPhone 13 13/13 (deux passes) ; non-régression voix, brief, notifications, One", deploye: "lot O2, main 9cb3b9b ; lot O3 (lecture naturelle, synchronisation avec le compte), main 884e7fb (21/12)", verifie_prod: "/api/version = 884e7fb" },
    anomalies: ["Raccourcis iOS : lus par iOS ; même voix seulement si elle est choisie dans le raccourci", "Interruption à la voix pendant que Bellaïa parle : non prise en charge (micro coupé pour éviter l'auto-déclenchement) ; interruption au toucher disponible"], accordees: ["GO O2 (16/12)"], manquantes: ["GO code O3 (lecture naturelle, synchronisation)"], prochaine: "Écouter les 3 voix dans Réglages → Bellaïa Voice, choisir et verrouiller, puis recette iPhone" }),
  P({ id: "pilotage_finalisation", nom: "Pilotage → Finalisation et mise en service", pole: "COMMUN", version: "V1", objectif: "Un seul tableau : projets, étapes prouvées, migrations, lots, décisions", lot: "P1", tests: "t_pilotage_finalisation",
    preuves: { developpe: "modules/pilotage", teste: "unitaires et simulateur" }, accordees: ["GO P1 (16/12)"], prochaine: "Mise en production, puis actualisation après chaque livraison", page: "finalisation" }),
  P({ id: "paiements", blocage: "Application SumUp à enregistrer par la fondatrice ; 0149 dépend de 0136 et 0147", nom: "Paiements SumUp par entreprise", pole: "COMMUN", version: "V1", objectif: "Encaisser pour Bella'Studio et Vil'Dor séparément, confirmation serveur", lot: "C1", migrations: ["0140", "0149"],
    preuves: { developpe: "paiements/, lib/paiementsOrganisation", teste: "règles serveur et routes fermées testées" },
    anomalies: ["Aucun encaissement réel", "Application OAuth SumUp à enregistrer"], manquantes: ["GO 0140 et 0149", "Enregistrement de l'application SumUp (fondatrice)"], prochaine: "Préparer le parcours de paiement de test sur données isolées" }),
  P({ id: "caisse", blocage: "Réponse fiscale (SIE ou comptable) attendue", nom: "Caisse", pole: "COMMUN", version: "V1", objectif: "Encaisser espèces, carte, chèque ; clôture", lot: "C2", migrations: ["0165"],
    preuves: { developpe: "modules/caisse", teste: "unitaires et simulateur" }, anomalies: ["Masquée en production", "Réponse fiscale (SIE ou comptable) attendue"], manquantes: ["Réponse fiscale", "GO 0165"], prochaine: "Attendre la réponse fiscale" }),
  P({ id: "fidelite", nom: "Fidélité", pole: "COMMUN", version: "V2", objectif: "Programme de fidélité par pôle", lot: "C2", migrations: ["0161"],
    preuves: { developpe: "règles et écran", teste: "bellaia-test (A2-5)" }, manquantes: ["GO 0161"], prochaine: "Recette sur bellaia-test" }),
  // BSH
  P({ id: "bsh_boutique", blocage: "Parcours complet non testé de bout en bout", nom: "BSH : boutique, panier, commandes, stock", pole: "BSH", version: "V1", objectif: "Parcours inscription → commande confirmée", migrations: ["0148"],
    preuves: { developpe: "boutique BSH, panier" }, anomalies: ["Utilisé en production, mais aucune preuve de test du parcours complet enregistrée", "30 produits masqués (réversible)", "Boutique numérique : 0148 non appliquée"], prochaine: "Test de bout en bout du parcours sur bellaia-test" }),
  P({ id: "bsh_edit", nom: "BSH Edit", pole: "BSH", version: "V1", objectif: "Écriture et édition de l'ouvrage", migrations: ["0129"], tests: "production 10/10",
    preuves: { developpe: "17 rubriques", teste: "bellaia-test", deploye: "0129 le 10/12 (GO)", verifie_prod: "test en production 10/10" }, anomalies: ["Recette iPhone de la version déployée à confirmer"], prochaine: "Recette iPhone BSH Edit", page: "bsh" }),
  P({ id: "bsh_agenda_club", nom: "BSH : Secret Agenda, Private Club, hôtes", pole: "BSH", version: "V2", objectif: "Continuité, studio, club, nominations, documents des hôtes", lot: "B3", migrations: ["0141", "0144", "0132", "0152"],
    preuves: { developpe: "écrans et règles", teste: "0141 44/44 ; 0144 117/117" }, manquantes: ["GO lot B3"], prochaine: "Préparer le lot B3" }),
  P({ id: "bsh_games", nom: "BSH Secret Games", pole: "BSH", version: "V2", objectif: "Jeux en ligne pour adultes", preuves: { developpe: "8 jeux, 93 cartes", teste: "tirages de partie 16/16 (unitaires, base simulée)" }, anomalies: ["Deux tirages simultanés peuvent porter le même numéro de tour (aucune contrainte d'unicité ; correctif = migration, GO requis)"], prochaine: "Recette iPhone (adulte) ; contrainte d'unicité des tours à préparer" }),
  P({ id: "bsh_world", nom: "BSH World, Secret World, Moovii", pole: "BSH", version: "V2", objectif: "Monde virtuel, collections, multijoueur", preuves: {}, anomalies: ["Phase 1 : maquette seulement", "Multijoueur non opérationnel"], prochaine: "Gel du périmètre : terminer la phase 1 avant toute extension" }),
  // Odyssée
  P({ id: "odyssee_resa", blocage: "Parcours de réservation non vérifié depuis le 25/11", nom: "Bella'Odyssée : prestations et réservations", pole: "ODYSSEE", version: "V1", objectif: "Parcours inscription → réservation confirmée", lot: "C1", migrations: ["0131"],
    preuves: { developpe: "module Odyssée" }, anomalies: ["Fonctionnement non vérifié depuis le 25/11", "0131 (disponibilités) non appliquée"], prochaine: "Test de bout en bout de la réservation sur bellaia-test" }),
  P({ id: "odyssee_jeu", nom: "L'Odyssée guyanaise V7", pole: "ODYSSEE", version: "V2", objectif: "Jeu éducatif", preuves: { developpe: "V7", teste: "simulateur (contrôle parental)", deploye: "A2-1 (11/12)", verifie_prod: "empreinte vérifiée en base" }, prochaine: "Recette iPhone", page: "jeux" }),
  // Food
  P({ id: "food_commandes", blocage: "Parcours de commande non testé de bout en bout", nom: "Bella'Food : catalogue, recettes, commandes, allergènes", pole: "FOOD", version: "V1", objectif: "Parcours inscription → commande confirmée", migrations: ["0125", "0126"],
    preuves: { developpe: "catalogue, import de recettes, allergènes" }, anomalies: ["Utilisé en production, mais aucune preuve de test du parcours de commande enregistrée"], prochaine: "Test de bout en bout de la commande sur bellaia-test", page: "food" }),
  P({ id: "food_offre", blocage: "0143 antérieure à 0164 : à réviser avant tout GO", nom: "Offre du jour", pole: "FOOD", version: "V1", objectif: "Publier l'offre du jour", lot: "C1", migrations: ["0143"], preuves: { developpe: "pilotage, côté client", teste: "base jetable 8/8" }, manquantes: ["GO 0143"], prochaine: "Inclure au lot C1" }),
  P({ id: "food_lots_recettes", nom: "Atelier recettes : lots structurés (Bella'Food et Vil'Dor)", pole: "FOOD", version: "V1", objectif: "Importer lots, tableaux et textes dictés en brouillon privé, contrôler, dédupliquer, mettre à l'échelle et chiffrer sans inventer", lot: "F-BIBLIO",
    preuves: { developpe: "règles pures (exclusions, à vérifier, doublons, échelle, coût, marge, liste de courses avec inconnues) + panneau dans Food › Import ; lots 02/06 (25/12) : dénominations « sans alcool » sans assouplir les ingrédients, crustacés, sauces composées, validation sanitaire, doublons internes, rapprochements du lot, univers Bella'Food / Vil'Dor / Bella'Events", teste: "unitaires 107/107 + bibliothèque 69/69 ; simulateur iPhone 13 et Pixel 7 : lots 17/17, import global 24/24 ; plan réel des 6 lots contre la base (lecture seule, 306 fiches, 25/12) : 177 reçues, 161 à créer, 9 rattachées sans écrasement, 1 idée de variante, 0 à arbitrer, 6 refusées (6 adaptations proposées) ; boissons 26 ; univers 161 fiches distinctes dont 42 multi-univers", deploye: "5b75a38, 5aca72a puis 15872d8 (25/12)", verifie_prod: "/api/version = 15872d8" },
    anomalies: ["9 mayonnaises : fiches existantes sans quantités ; rattachement = notes et tags ajoutés, quantités source NON appliquées avant validation ; « Mayonnaise classique » existante sans huile", "Photos et PDF : transcription manuelle (aucune IA payante)", "12 fiches à crustacés ou mollusques : brouillon « en attente de validation fondatrice »"],
    manquantes: ["Import réel : geste de la fondatrice (Food › Import › Import global, un fichier, une confirmation)"], prochaine: "Importer le paquet global depuis l'iPhone, puis valider fiche par fiche (crustacés, adaptations, sanitaire)", page: "food" }),
  P({ id: "food_idees_veille", nom: "Atelier culinaire : idées et veille commerciale", pole: "FOOD", version: "V1", objectif: "Espace distinct pour les idées sans formule (génoises, briochettes, salades de fruits, menus) et la veille de prix tiers ; transformer une idée en fiche technique complète", lot: "F-IDEES", migrations: ["0183"],
    preuves: { developpe: "ideesVeille.ts (lecture, contrôles, fusion idempotente, comparaison en lecture seule, fiche technique avec grammages, rendement, 14 allergènes, coût, marge, prix proposé) + IdeesVeille.tsx (Food › Import)", teste: "unitaires 43/43 + bibliothèque 69/69 ; simulateur iPhone 13 et Pixel 7 19/19 et 24/24 (assistance fiche technique) ; 0183 sur base jetable PG16 : idempotente, fondatrice seule, anonyme refusé, retour arrière puis réapplication", deploye: "5aca72a puis 15872d8 (25/12), code seul", verifie_prod: "/api/version = 15872d8" },
    anomalies: ["Prix concurrents jamais copiés dans un tarif ; forfaits en « frs » non convertis tant que la devise n'est pas confirmée"],
    manquantes: ["Import global à lancer par la fondatrice (49 idées et 69 veilles enregistrées sur l'espace privé serveur 0183, copie de l'appareil conservée)"], prochaine: "Import global, puis validations", page: "food" }),
  P({ id: "food_prestations", nom: "Atelier prestations : menus, buffets, coffrets gourmands", pole: "FOOD", version: "V1", objectif: "Composer menus, buffets et coffrets pour Bella'Food, Vil'Dor Pâtisse et Bella'Events à partir des fiches existantes : quantités, rentabilité, courses, planning, supports imprimables, devis brouillon", lot: "F-PRESTA", migrations: [], commits: ["7d924d6"],
    preuves: { developpe: "prestations.ts (règles pures) + Prestations.tsx (Food › Prestations), stockage food_menus (fiches référencées, aucune copie), devis food_devis en brouillon", teste: "unitaires 37/37 + synchronisation 17/17 ; simulateur iPhone 13 et Pixel 7 16/16 (prestations), 20/20 (idées), 24/24, 17/17", deploye: "7d924d6 (25/12), code seul", verifie_prod: "/api/version = 7d924d6" },
    anomalies: ["Les fiches sans coût matière, rendement ou conservation donnent un coût partiel ou un planning « à valider » (jamais de valeur inventée)"],
    manquantes: ["Recette iPhone physique", "Prix proposés et supports à valider par la fondatrice avant toute diffusion"], prochaine: "Composer une première prestation réelle depuis l'iPhone (Food › Prestations)", page: "food" }),
  P({ id: "vildor_atelier", nom: "Vil'Dor : atelier et stocks", pole: "VILDOR", version: "V2", objectif: "Atelier indépendant de Bella'Studio", lot: "V1", migrations: ["0151", "0153"], preuves: { developpe: "accueil, atelier", teste: "simulateurs 34/34" }, manquantes: ["GO 0151 et 0153 (après Q1)"], prochaine: "Après le lot Q1" }),
  // Éditions
  P({ id: "library", nom: "Bellaïa Library", pole: "EDITIONS", version: "V1", objectif: "35 ouvrages", preuves: { developpe: "bibliotheque/", teste: "unitaires", deploye: "A2-0 (11/12)", verifie_prod: "accessible à la fondatrice" }, prochaine: "Recette iPhone", page: "library" }),
  P({ id: "atelier_pedago", nom: "Atelier pédagogique", pole: "EDITIONS", version: "V2", objectif: "Fiches, idées, missions ; gabarits originaux et contrôle qualité en 10 points", migrations: ["0159"], lot: "E-V4",
    preuves: { developpe: "écran et bibliothèque ; V4 (25/12) : 32 gabarits originaux (101 références analysées, 12 non converties), 10 générateurs, contrôle qualité mesuré, onglet « Gabarits et contrôle », 18 fiches V4 + corrigés en PDF (brouillons privés)", teste: "unitaires 70/70 ; simulateur gabarits 26/26 ; atelier 59/59", deploye: "A2-0 et 0159 appliquée ; V4 en production 5b75a38 (25/12)", verifie_prod: "sauvegarde après 0159 COMPLET" },
    anomalies: ["Créole guyanais du lexique non vérifié : relecture créolophone obligatoire", "Tracés cursifs (points de départ, liaisons) à vérifier sur épreuve imprimée", "Images de référence non versées au compartiment privé de production (import par l'atelier)"],
    manquantes: ["Validation des 18 fiches V4 par la fondatrice"], prochaine: "Relire les PDF V4 (dépôt privé) puis recette iPhone de l'onglet Gabarits", page: "atelier_pedago" }),
  P({ id: "gscp", blocage: "Images à agrandir à 35–45 mm avant toute publication", nom: "Cahier GS-CP (117 fiches)", pole: "EDITIONS", version: "V2", objectif: "Fiches imprimables, activités, corrigés réservés aux adultes", lot: "E1", migrations: ["0172"],
    preuves: { developpe: "CahierGSCP, routes /api/pedago/gscp", teste: "bellaia-test : 117 fiches, 200 exercices ; tests de fuite ; copie de production : 0172 appliquée, retour arrière, structure identique", deploye: "0172 en production le 21/12 ; import privé en brouillon (117 / 200 / 200), corrigés illisibles depuis le navigateur" },
    anomalies: ["Images à agrandir de 21 mm à 35–45 mm (300 dpi)", "Alphabet : 6 illustrations sur 26", "PDF du cahier non déposés : secret SUPABASE_SERVICE_KEY absent du dépôt privé"], manquantes: ["Secret SUPABASE_SERVICE_KEY dans le dépôt privé", "Code E1 (écrans) en lot séparé"], prochaine: "Relancer le workflow de production GS-CP (dépôt des PDF), puis livrer le lot E1" }),
  P({ id: "motipy", nom: "Mo Ti-Péyi : cartes et atelier", pole: "EDITIONS", version: "V2", objectif: "Jeu de cartes et fiches", lot: "E2", preuves: { developpe: "séries 1 à 3", teste: "unitaires", deploye: "séries 1 à 3 (1f30e67)" }, anomalies: ["960 = objectif de cartes (8 familles × 120), 22 créées ; pas un import de fichiers", "Agouti et crique encore vectoriels (charte réaliste)"], manquantes: [], prochaine: "Produire les familles suivantes (vers 960 cartes) ; police cursive vérifiée (Playwrite FR Trad, OFL 1.1)" }),
  P({ id: "ticode", nom: "Ti-Code Guyane V3 et Ti-Code Péyi", pole: "EDITIONS", version: "V2", objectif: "Jeux éducatifs", preuves: { developpe: "V3", teste: "simulateur t_ticode", deploye: "A2-1 (Guyane V3)", verifie_prod: "accessible à la fondatrice" }, anomalies: [], prochaine: "Ti-Code Péyi servi en production (vérifié le 23/12, 5 niveaux) ; recette iPhone ; fusion avec Guyane V3", page: "jeux" }),
  P({ id: "voice_studio", nom: "Voice Studio", pole: "EDITIONS", version: "V2", objectif: "Dictée, lecture, sessions", lot: "E3", migrations: ["0158"], preuves: { developpe: "écran, dictée", teste: "simulateur", deploye: "écran (dictée sur l'appareil)" }, anomalies: ["Enregistrement serveur attend 0158", "Vérification en production non consignée"], manquantes: ["GO 0158 (fiche prête ; copie restaurée : répétition concluante, scénarios 39/39)"], prochaine: "Sur GO : sauvegarde COMPLET, application 0158, contrôles annulés, sauvegarde après" }),
  P({ id: "print_studio", nom: "Print Studio", pole: "EDITIONS", version: "V2", objectif: "Étiquettes, cartes, planches imprimables", preuves: { developpe: "v2.1 et corrections V3", teste: "62/62", deploye: "lot L3", verifie_prod: "servi en production" }, anomalies: ["V3 Luxe non commencée"], prochaine: "Recette iPhone ; V3 Luxe après le gel", page: "print_studio" }),
  P({ id: "livres", nom: "Livres et ebooks (Ti-Colibri, P'tit Lion, coloriage)", pole: "EDITIONS", version: "V2", objectif: "Ouvrages terminés et exportés", preuves: { developpe: "tomes en base, page pilote de coloriage" }, anomalies: ["Coloriage : 19 pages après validation du style"], prochaine: "Validation du style de coloriage" }),
  // V3
  P({ id: "academy", nom: "Bellaïa Academy (DSA, Mini-DSA BV, BellaInvest, Maman Femme Cheffe…)", pole: "EDITIONS", version: "V2", objectif: "Parcours de formation privés, preuves d'apprentissage, actions concrètes pour Bella'Studio", page: "academy",
    migrations: ["0179", "0180"], preuves: { developpe: "Pack V11 et sprint vérifiés ; règles Academy ; écran AcademyEspace ; planning personnalisable (sabbat du samedi verrouillé, obligations, dates) ; migration 0179 v2 (espace confidentiel fondatrice) + retour arrière", teste: "unitaires 19/19 ; simulateur 21/21 ; bellaia-test v2 14/14 (annulé) ; copie de production : application x2, retour arrière identique, réapplication", deploye: "0179 et 0180 appliquées le 22/12 ; code main 72d093f (cours, exercice avec corrigé serveur, grille 20 pts ; quiz corrigé serveur, nouvelle tentative, seuils, compétences, livrables, synchronisation) ; données : 9 leçons Mini-DSA, 27 quiz, 9 contenus, 9 exercices, grille 20 pts ; Digital School séparée (4 leçons, S4 sans support)", verifie_prod: "version 6de01fc servie, 0 erreur ; contrôles 0180 15/15 ; parcours en session fondatrice annulée : contenus 9, exercices 9, corrigés et réponses illisibles navigateur, livrable et préférences écrits" },
    anomalies: [], manquantes: ["Recette iPhone physique", "IA du tuteur : désactivée, attend l'accord de la fondatrice sur la consommation", "Support S4 Digital School introuvable", "Seuils 21/27 et 15/20 et contenus rédigés à relire par la fondatrice"], prochaine: "Recette iPhone physique (parcours, voix, questions orales) ; Academy opérationnelle, priorité au commerce" }),
  P({ id: "life", nom: "Bellaïa Life (vie personnelle et familiale)", pole: "COMMUN", version: "V2", objectif: "Organiser famille, enfants, budget personnel, courses, routines et démarches au quotidien", page: "life", lot: "L1-LIFE", migrations: ["0182"], commits: ["866660a"],
    preuves: { developpe: "règles pures, stockage compte/appareil/hors ligne, écran LifeEspace, One (espace Life), navigation fondatrice", teste: "unitaires 26/26 + voix 19/19 ; simulateur iPhone 13 19/19 + voix 12/12 ; 0182 base jetable 17/17 et copie restaurée (2/2, retour arrière identique) ; production : fondatrice seule, autre compte 0 ligne, anonyme refusé", deploye: "code main 866660a (22/12) puis 62e2305 (voix ↔ Life, 23/12, version servie vérifiée) ; 0182 appliquée le 23/12" },
    manquantes: ["Recette iPhone physique (Life et voix)", "Transfert des saisies locales : bouton « Les transférer sur mon compte » à toucher sur chaque appareil utilisé"], prochaine: "Recette iPhone : ouvrir Life, transférer les saisies locales, dicter « ajoute du riz à la liste de courses » puis « oui »" }),
  P({ id: "v3_voice", nom: "Bellaïa Voice", pole: "COMMUN", version: "V3", objectif: "Conversation vocale", preuves: { developpe: "voix, intentions", teste: "conversation 42/42, intentions 46/46", deploye: "P1-A", verifie_prod: "0 erreur après déploiement" }, prochaine: "Recette iPhone de la voix", page: "voix" }),
  P({ id: "v3_memoire", nom: "Mémoire", pole: "COMMUN", version: "V3", objectif: "Mémoire de travail de Bellaïa", migrations: ["0162"], preuves: { developpe: "0162", teste: "bellaia-test", deploye: "0162 appliquée" }, anomalies: ["Vérification d'usage en production non consignée"], prochaine: "Contrôle en production" }),
  P({ id: "v3_intelligence", nom: "Intelligence centrale (Executive, Learning, Creative, Research, Vision/OCR, automatisations)", pole: "COMMUN", version: "V3", objectif: "Une seule intelligence, une seule expérience", preuves: {}, anomalies: ["Non commencé (gel du périmètre jusqu'à la V1)"], prochaine: "Après la V1" }),
];

// ── Règles d'avancement (pures, testées) ──
/** Nombre d'étapes atteintes : consécutives depuis « Développé », chacune avec une preuve non vide. */
export function etapesAtteintes(p: Pick<Projet, "preuves">): number {
  let n = 0;
  for (const e of ETAPES) { if ((p.preuves[e] || "").trim()) n++; else break; }
  return n;
}
/** Preuves présentes au-delà de la première étape manquante : signalées, jamais comptées. */
export function incoherences(p: Pick<Projet, "preuves">): Etape[] {
  const n = etapesAtteintes(p);
  return ETAPES.slice(n + 1).filter(e => (p.preuves[e] || "").trim());
}
export type Statut = "non_commence" | "en_cours" | "termine";
export const LIBELLES_STATUT: Record<Statut, string> = { non_commence: "Non commencé", en_cours: "En cours", termine: "Terminé" };
export function statut(p: Pick<Projet, "preuves">): Statut {
  const n = etapesAtteintes(p);
  return n === 0 ? "non_commence" : n === ETAPES.length ? "termine" : "en_cours";
}
/** Libellé d'avancement : toujours « n étapes sur 6 », jamais un pourcentage. */
export function avancement(p: Pick<Projet, "preuves">): string {
  const n = etapesAtteintes(p);
  return `${n} ${n > 1 ? "étapes" : "étape"} sur ${ETAPES.length}${n ? ` · ${LIBELLES_ETAPE[ETAPES[n - 1]]}` : ""}`;
}
export function etapeSuivante(p: Pick<Projet, "preuves">): Etape | null { return ETAPES[etapesAtteintes(p)] || null; }

export function synthese(projets: Projet[]) {
  const parStatut: Record<Statut, number> = { non_commence: 0, en_cours: 0, termine: 0 };
  const parEtape: Record<Etape, number> = { developpe: 0, teste: 0, deploye: 0, verifie_prod: 0, iphone: 0, commercialisable: 0 };
  for (const p of projets) { parStatut[statut(p)]++; const n = etapesAtteintes(p); ETAPES.slice(0, n).forEach(e => parEtape[e]++); }
  const anomalies = projets.reduce((s, p) => s + (p.anomalies?.length || 0) + incoherences(p).length, 0);
  return { total: projets.length, parStatut, parEtape, anomalies };
}
export function etatMigrations(ms: Migration[] = MIGRATIONS) {
  const c: Record<EtatMigration, number> = { appliquee: 0, preparee: 0, privee: 0, a_mesurer: 0 };
  ms.forEach(m => c[m.etat]++);
  return c;
}

/** Autorisations de mise en service manquantes, sans doublon avec le centre des actions :
 *  une autorisation reliée (par la clé de lot) à une action ouverte n'est montrée qu'une fois, avec la mention du centre. */
export type ActionLue = { cle?: string | null; titre?: string | null; statut?: string | null };
export function autorisationsManquantes(projets: Projet[], lots: Lot[], actionsOuvertes: ActionLue[]) {
  const cles = new Set(actionsOuvertes.map(a => (a.cle || "").toLowerCase()).filter(Boolean));
  const vues = new Set<string>(); const res: { texte: string; projets: string[]; suiviCentre: boolean }[] = [];
  for (const p of projets) for (const m of p.manquantes || []) {
    const cle = m.trim().toLowerCase();
    if (vues.has(cle)) { res.find(r => r.texte.toLowerCase() === cle)!.projets.push(p.nom); continue; }
    vues.add(cle);
    const lot = lots.find(l => l.id === p.lot);
    res.push({ texte: m, projets: [p.nom], suiviCentre: !!(lot?.cleAction && cles.has(lot.cleAction)) });
  }
  return res;
}

// ── Synthèse « en bref » (demande du 16/12) : sept rubriques, uniquement des faits mesurés ──
export function vueSynthese(projets: Projet[] = PROJETS, lots: Lot[] = LOTS) {
  const n = (p: Projet) => etapesAtteintes(p);
  return {
    termines: projets.filter(p => n(p) === ETAPES.length),
    enService: projets.filter(p => n(p) >= 4 && n(p) < ETAPES.length),
    resteATerminer: projets.filter(p => n(p) < ETAPES.length),
    pretsADeployer: projets.filter(p => n(p) === 2),
    blocages: projets.filter(p => (p.blocage || "").trim()),
    prochainesLivraisons: lots.filter(l => !l.livre).slice(0, 4),
    livres: lots.filter(l => l.livre),
    commercialisables: projets.filter(p => !!(p.preuves.commercialisable || "").trim() && n(p) === ETAPES.length),
  };
}

/** Inventaire en Markdown, généré depuis ce registre (aucune saisie en double). */
export function inventaireMarkdown(date: string, projets: Projet[] = PROJETS, lots: Lot[] = LOTS, ms: Migration[] = MIGRATIONS): string {
  const s = synthese(projets), em = etatMigrations(ms);
  const l: string[] = [];
  l.push(`# Inventaire de finalisation et de mise en service (${date})`, "",
    "Généré depuis `src/modules/pilotage/registreFinalisation.ts` (`node scripts/pilotage/generer_inventaire.js`). Ne pas modifier à la main.", "",
    "Avancement = étapes **prouvées et consécutives** sur 6. Aucun pourcentage. Une preuve isolée est signalée, jamais comptée.", "",
    ...ETAPES.map((e, i) => `${i + 1}. **${LIBELLES_ETAPE[e]}** : ${CRITERES_ETAPE[e]}`), "",
    `**Synthèse** : ${s.total} projets ; ${s.parStatut.termine} terminés, ${s.parStatut.en_cours} en cours, ${s.parStatut.non_commence} non commencés.`,
    `Étapes atteintes : ${ETAPES.map(e => `${LIBELLES_ETAPE[e]} ${s.parEtape[e]}`).join(" · ")}. Anomalies ouvertes : ${s.anomalies}.`, "",
    `**Migrations** (mesurées en production le ${MAJ_REGISTRE}) : ${em.appliquee} appliquées depuis 0125, ${em.preparee} préparées et non appliquées, ${em.privee} privée.`, "");
  const vs = vueSynthese(projets, lots);
  l.push("## En bref", "",
    `- **Terminé (6 étapes)** : ${vs.termines.map(p => p.nom).join(", ") || "aucun projet"}.`,
    `- **En service (vérifié en production)** : ${vs.enService.map(p => p.nom).join(", ") || "aucun"}.`,
    `- **Reste à terminer** : ${vs.resteATerminer.length} projets.`,
    `- **Prêt à déployer (testé, non déployé)** : ${vs.pretsADeployer.map(p => p.nom).join(", ") || "aucun"}.`,
    `- **Blocages** : ${vs.blocages.map(p => `${p.nom} (${p.blocage})`).join(" ; ") || "aucun"}.`,
    `- **Prochaines livraisons** : ${vs.prochainesLivraisons.map(x => `${x.id} ${x.nom}`).join(" ; ")}.`,
    `- **Commercialisable** : ${vs.commercialisables.map(p => p.nom).join(", ") || "aucune fonctionnalité à ce jour (critère : parcours payant confirmé et accord écrit)"}.`,
    "- **Décisions en attente** : lues en direct dans le centre des actions (écran).", "");
  for (const v of ["V1", "V2", "V3"] as Version[]) {
    l.push(`## ${v}`, "", "| Projet | Pôle | Avancement | Lot | Migrations | Anomalies | Autorisations manquantes | Prochaine action |", "|---|---|---|---|---|---|---|---|");
    for (const p of projets.filter(x => x.version === v)) {
      const inc = incoherences(p).map(e => `preuve « ${LIBELLES_ETAPE[e]} » isolée, non comptée`);
      l.push(`| ${p.nom} | ${LIBELLES_POLE[p.pole]} | ${avancement(p)} | ${p.lot || "—"} | ${(p.migrations || []).join(", ") || "—"} | ${[...(p.anomalies || []), ...inc].join(" ; ") || "—"} | ${(p.manquantes || []).join(" ; ") || "—"} | ${p.prochaine} |`);
    }
    l.push("");
  }
  l.push("## Lots", "", "| Lot | Nom | Contenu | Migrations | État | Décision |", "|---|---|---|---|---|---|");
  lots.forEach(x => l.push(`| ${x.id} | ${x.nom} | ${x.contenu} | ${x.migrations.join(", ") || "aucune"} | ${x.etat} | ${x.decision} |`));
  l.push("", "## Migrations préparées, non appliquées", "", "| Migration | Objet | Lot |", "|---|---|---|");
  ms.filter(m => m.etat !== "appliquee").forEach(m => l.push(`| ${m.num} | ${m.objet} | ${m.lot || "—"} |`));
  l.push("");
  return l.join("\n");
}
