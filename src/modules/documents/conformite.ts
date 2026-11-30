// ═══════════════════════════════════════════════════════════
// Bellaïa Documents — métadonnées de conformité des 53 modèles (vérification documentaire du 30/11/2026).
// • Chaque source a été LUE le 30/11/2026 sur un site officiel autorisé ; l'extrait est une citation courte relevée
//   dans la page (les fiches service-public.fr et entreprendre.service-public.fr redirigent vers leurs domaines .gouv.fr).
// • Le texte du RGPD a été lu dans la reproduction publiée par la CNIL : EUR-Lex n'a pas pu être lu automatiquement.
// • Légifrance n'a pas pu être lu automatiquement : les articles de code cités par une fiche officielle sont notés
//   « texte Légifrance non lu automatiquement » et restent à relire avant usage.
// • Statut le plus haut : « références vérifiées sur sources officielles — relecture par un professionnel du droit
//   recommandée avant usage ». Aucun modèle n'est déclaré validé juridiquement ni conforme.
// Testé : tests/unit/t_documents.js
// ═══════════════════════════════════════════════════════════

export type StatutConformite = "references_verifiees" | "a_completer" | "hors_champ_verifiable";
export type SourceOfficielle = { libelle: string; url: string; consulte_le: string; version: string; extrait: string };
export type Conformite = {
  sources: SourceOfficielle[];
  /** Articles cités par une source lue, dont le texte officiel (Légifrance, EUR-Lex) n'a pas pu être lu automatiquement. */
  references_non_lues: string[];
  applicabilite: string;
  points_a_adapter: string[];
  statut: StatutConformite;
};

export const CONSULTE_LE = "30/11/2026";
export const DOMAINES_AUTORISES = ["eur-lex.europa.eu", "www.cnil.fr", "www.service-public.fr", "entreprendre.service-public.fr", "www.economie.gouv.fr", "www.legifrance.gouv.fr"];
export const LIBELLES_STATUT: Record<StatutConformite, string> = {
  references_verifiees: "Références vérifiées sur sources officielles — relecture par un professionnel du droit recommandée avant usage",
  a_completer: "Références à compléter — au moins une référence reste « à vérifier sur Légifrance »",
  hors_champ_verifiable: "Document opérationnel sans référence légale propre — sources de rappel uniquement",
};
/** Sources officielles qui n'ont pas pu être lues automatiquement le 30/11/2026 (une seule tentative, non répétée). */
export const SOURCES_NON_LISIBLES: { domaine: string; motif: string }[] = [
  { domaine: "www.legifrance.gouv.fr", motif: "texte Légifrance non lu automatiquement (accès refusé à l'outil de lecture)" },
  { domaine: "eur-lex.europa.eu", motif: "défi anti-robot (réponse vide) : le RGPD a été lu dans la reproduction publiée par la CNIL" },
  { domaine: "www.economie.gouv.fr", motif: "défi anti-robot Cloudflare (403) : fiches DGCCRF non lues" },
];

const L = CONSULTE_LE;
const RGPD_CNIL = "Règlement (UE) 2016/679, texte reproduit par la CNIL";
const SP = (f: string) => `https://www.service-public.fr/particuliers/vosdroits/${f}`;
const EP = (f: string) => `https://entreprendre.service-public.fr/vosdroits/${f}`;
const src = (libelle: string, url: string, version: string, extrait: string): SourceOfficielle => ({ libelle, url, consulte_le: L, version, extrait });

/** Bibliothèque des sources lues (extraits relevés dans les pages le 30/11/2026). */
export const S = {
  rgpd6: src("RGPD, article 6 — Licéité du traitement", "https://www.cnil.fr/fr/reglement-europeen-protection-donnees/chapitre2", RGPD_CNIL, "Le traitement n'est licite que si, et dans la mesure où, au moins une des conditions suivantes est remplie"),
  rgpd7: src("RGPD, article 7 — Conditions applicables au consentement (paragraphe 3)", "https://www.cnil.fr/fr/reglement-europeen-protection-donnees/chapitre2", RGPD_CNIL, "La personne concernée a le droit de retirer son consentement à tout moment."),
  rgpd9: src("RGPD, article 9 — Catégories particulières de données", "https://www.cnil.fr/fr/reglement-europeen-protection-donnees/chapitre2", RGPD_CNIL, "Le traitement des données à caractère personnel qui révèle l'origine raciale ou ethnique, les opinions politiques, les convictions religieuses ou philosophiques ou l'appartenance syndicale"),
  rgpd12: src("RGPD, article 12, paragraphe 3 — Délai de réponse", "https://www.cnil.fr/fr/reglement-europeen-protection-donnees/chapitre3", RGPD_CNIL, "dans un délai d'un mois à compter de la réception de la demande. Au besoin, ce délai peut être prolongé de deux mois, compte tenu de la complexité et du nombre de demandes."),
  rgpd13: src("RGPD, article 13 — Informations à fournir lors de la collecte", "https://www.cnil.fr/fr/reglement-europeen-protection-donnees/chapitre3", RGPD_CNIL, "le responsable du traitement lui fournit, au moment où les données en question sont obtenues, toutes les informations suivantes"),
  rgpd15_21: src("RGPD, articles 15 à 21 — Droits de la personne concernée", "https://www.cnil.fr/fr/reglement-europeen-protection-donnees/chapitre3", RGPD_CNIL, "Article 15 - Droit d'accès de la personne concernée […] Article 21 - Droit d'opposition"),
  rgpd28: src("RGPD, article 28 — Sous-traitant", "https://www.cnil.fr/fr/reglement-europeen-protection-donnees/chapitre4", RGPD_CNIL, "Le traitement par un sous-traitant est régi par un contrat ou un autre acte juridique"),
  rgpd30: src("RGPD, article 30 — Registre des activités de traitement", "https://www.cnil.fr/fr/reglement-europeen-protection-donnees/chapitre4", RGPD_CNIL, "tiennent un registre des activités de traitement effectuées sous leur responsabilité"),
  rgpd77: src("RGPD, article 77 — Réclamation auprès d'une autorité de contrôle", "https://www.cnil.fr/fr/reglement-europeen-protection-donnees/chapitre8", RGPD_CNIL, "toute personne concernée a le droit d'introduire une réclamation auprès d'une autorité de contrôle"),
  cookies: src("CNIL — Cookies et traceurs : que dit la loi ?", "https://www.cnil.fr/fr/cookies-et-autres-traceurs/que-dit-la-loi", "Page publiée le 29/09/2020, sans date de mise à jour affichée", "L’article 82 de la loi Informatique et Libertés transpose ces dispositions en droit français."),
  registre: src("CNIL — Le registre des activités de traitement", "https://www.cnil.fr/fr/RGPD-le-registre-des-activites-de-traitement", "Page CNIL en ligne le 30/11/2026", "Le registre est prévu par l’article 30 du RGPD"),
  recrutementCnil: src("CNIL — Recrutement et données personnelles dans les TPE/PME", "https://www.cnil.fr/fr/recrutement-et-donnees-personnelles-dans-les-tpepme-cinq-questions-incontournables-se-poser", "Page CNIL en ligne le 30/11/2026", "la collecte d’informations qui n’auraient pas de lien direct et nécessaire avec l'emploi proposé ou avec l’évaluation des aptitudes professionnelles des candidats est interdite"),
  durees: src("CNIL — Les durées de conservation des données", "https://www.cnil.fr/fr/passer-laction/les-durees-de-conservation-des-donnees", "Page CNIL en ligne le 30/11/2026", "Les données personnelles ne peuvent pas être conservées indéfiniment"),
  retractation: src("Service-Public — Achat à distance : droit de rétractation du consommateur (F10485)", SP("F10485"), "Fiche vérifiée le 01/01/2026 ; cite le Code de la consommation, articles L221-18 à L221-28", "vous avez le droit de changer d’avis sur votre achat pendant un délai minimum de 14 jours calendaires"),
  mediation: src("Entreprendre.Service-Public — Médiation des litiges de la consommation (F33338)", EP("F33338"), "Fiche vérifiée le 16/10/2026 ; cite le Code de la consommation, articles L611-1, L612-1 et L616-1", "Tout professionnel qui vend des biens ou fournit des services à des consommateurs doit désigner un médiateur de la consommation"),
  cgv: src("Entreprendre.Service-Public — Conditions générales de vente (F33527)", EP("F33527"), "Fiche vérifiée le 01/07/2026 ; cite le Code de commerce, article L441-1, et le Code de la consommation, articles L111-1 à L111-8 et L221-5 à L221-7", "Les informations suivantes doivent être données avant la conclusion du contrat de vente ou de prestation de services"),
  ecommerce: src("Entreprendre.Service-Public — Faire du commerce en ligne : règles à respecter (F23455)", EP("F23455"), "Fiche vérifiée le 19/06/2026", "En tant que professionnel, il est obligatoire de mentionner le droit de rétractation, en préciser les conditions, le délai et les modalités d'exercice"),
  mentionsSite: src("Entreprendre.Service-Public — Mentions obligatoires sur le site internet d'une entreprise (F37351)", EP("F37351"), "Fiche vérifiée le 13/10/2026 ; cite la loi n° 2004-575 du 21 juin 2004, articles 1-1, 1-2 et 19", "Un site internet professionnel doit permettre d’identifier facilement l’entreprise qui l’édite ainsi que son hébergeur"),
  rgpdEntreprise: src("Entreprendre.Service-Public — Obligations en matière de protection des données personnelles (F24270)", EP("F24270"), "Fiche vérifiée le 26/04/2024", "Une donnée personnelle ou « donnée à caractère personnel » est une information se rapportant à une personne physique identifiée ou identifiable"),
  paiementPro: src("Entreprendre.Service-Public — Délais de paiement entre professionnels et pénalités de retard (F23211)", EP("F23211"), "Fiche vérifiée le 07/08/2026 ; cite le Code de commerce, articles L441-1, L441-9 et L441-10", "Une indemnité forfaitaire pour frais de recouvrement est également appliquée. Son montant est égal à 40 €."),
  ecritTravail: src("Service-Public — Le contrat de travail d’un salarié est-il obligatoirement écrit ? (F15635)", SP("F15635"), "Fiche vérifiée le 11/05/2026 ; cite le Code du travail, articles L1221-1 à L1221-5", "En règle générale, un écrit n'est pas exigé pour un CDI à temps plein."),
  cdi: src("Service-Public — Conclusion d'un CDI pour un salarié (F1906)", SP("F1906"), "Fiche vérifiée le 20/11/2026", "Le CDI à temps partiel doit en revanche être écrit."),
  cdd: src("Service-Public — Conclusion d'un CDD (F36)", SP("F36"), "Fiche vérifiée le 21/08/2026 ; cite le Code du travail, articles L1242-12 à L1242-13", "Tous les contrats de travail à durée déterminée doivent être obligatoirement conclus par écrit"),
  essai: src("Service-Public — Période d'essai pour un salarié (F1643)", SP("F1643"), "Fiche vérifiée le 12/08/2026 ; cite le Code du travail, articles L1221-19 à L1221-26", "Non, la période d'essai n'est pas obligatoire."),
  convention: src("Service-Public — Convention collective (F78)", SP("F78"), "Fiche vérifiée le 30/10/2026", "La convention collective détermine les règles de droit du travail applicables à un secteur d'activité."),
  embauche: src("Entreprendre.Service-Public — Procédure et formalités d'embauche d'un salarié (F23107)", EP("F23107"), "Fiche vérifiée le 01/06/2026 ; cite le Code du travail, articles L1221-10 à L1221-12-1", "Lors de l'embauche d'un salarié, l'employeur doit le déclarer. Cette déclaration est appelée déclaration préalable à l'embauche (DPAE)."),
  stage: src("Entreprendre.Service-Public — Stages : obligations de l'employeur (F20559)", EP("F20559"), "Fiche vérifiée le 01/01/2026 ; cite le Code de l'éducation, articles L124-1 à L124-20", "Oui, le stagiaire doit signer une convention de stage."),
  image: src("Service-Public — Droit à l'image et respect de la vie privée (F32103)", SP("F32103"), "Fiche vérifiée le 06/05/2022 (ancienne : à revérifier) ; cite le Code civil, articles 7 à 16-14", "Votre accord doit être précis : sur quel support est diffusé l'image ? Dans quel objectif ? Pour quelle durée ?"),
  imageEnfant: src("Service-Public — Droit à l'image de l'enfant (F38464)", SP("F38464"), "Fiche vérifiée le 27/04/2026 ; cite le Code civil, article 371-1", "C'est aux parents de protéger en commun le droit à l'image de leur enfant mineur, dans le respect du droit à sa vie privée."),
  conformiteGarantie: src("Service-Public — Garantie légale de conformité (F11094)", SP("F11094"), "Fiche vérifiée le 17/08/2026 ; cite le Code de la consommation, articles L217-3 à L217-20", "Le défaut doit vous apparaître dans un délai de 2 ans à compter de la délivrance du bien"),
  vicesCaches: src("Service-Public — Garantie légale des vices cachés (F11007)", SP("F11007"), "Fiche vérifiée le 25/11/2025 ; cite le Code civil, articles 1641 à 1649", "Les conditions générales de vente (CGV) doivent inclure une information sur la garantie légale des vices cachés, sa mise en œuvre et son contenu."),
  arrhes: src("Service-Public — Acompte, avance, arrhes et avoir : quelles différences ? (F31187)", SP("F31187"), "Fiche vérifiée le 05/08/2025 ; cite le Code civil, article 1590, et le Code de la consommation, articles L214-1 à L214-3", "Les arrhes sont une partie de la somme que vous versez d'avance pour l'achat d'une marchandise ou d'une prestation de services."),
  cession: src("Entreprendre.Service-Public — Contrat de cession de droits d'auteur (F22667)", EP("F22667"), "Fiche vérifiée le 03/05/2024 ; cite le Code de la propriété intellectuelle, articles L131-3, L131-4 et L132-1 à L132-17", "Le contrat de cession de droits d'auteur doit être rédigé par écrit et doit énumérer limitativement les droits cédés."),
  sousTraitance: src("Entreprendre.Service-Public — Recourir à la sous-traitance (F36261)", EP("F36261"), "Fiche vérifiée le 27/06/2026 ; cite la loi n° 75-1334 du 31 décembre 1975", "La rédaction d'un contrat de sous-traitance n'est pas obligatoire, mais s'avère indispensable pour assurer une sécurité juridique optimale."),
  vigilance: src("Entreprendre.Service-Public — Comment obtenir une attestation de vigilance ? (F31422)", EP("F31422"), "Fiche vérifiée le 06/07/2026 ; cite le Code du travail, articles L8222-1 à L8222-7", "Elle est délivrée par l'Urssaf et doit être obligatoirement présentée pour tout contrat d'un montant égal ou supérieur à 5 000 € hors taxes."),
  conservation: src("Entreprendre.Service-Public — Délais de conservation des documents pour les entreprises (F10029)", EP("F10029"), "Fiche vérifiée le 01/07/2024 ; cite le Code de commerce, article L123-22", "Livre et registre comptable : livre journal, grand livre, livre d'inventaire, etc. — 10 ans à partir de la clôture de l'exercice"),
  recrutement: src("Service-Public — Candidat à une offre d'emploi : méthodes de recrutement autorisées (F1684)", SP("F1684"), "Fiche vérifiée le 20/02/2026 ; cite le Code du travail, articles L1221-6 à L1221-9", "Elles doivent avoir un lien direct et nécessaire avec l'emploi proposé ou avec l'évaluation de ses aptitudes."),
  discrimination: src("Service-Public — Discrimination au travail (F1642)", SP("F1642"), "Fiche vérifiée le 20/10/2025 ; cite le Code du travail, article L1132-1", "Il ne doit pas poser de questions injustifiées sur la vie privée, notamment si les informations demandées peuvent constituer un motif de discrimination"),
  epp: src("Service-Public — Entretien de parcours professionnel (F32040)", SP("F32040"), "Fiche vérifiée le 01/10/2026 ; cite le Code du travail, article L6315-1", "Il remplace l’entretien professionnel."),
  evaluation: src("Service-Public — Évaluation du salarié (F31854)", SP("F31854"), "Fiche vérifiée le 26/06/2025 ; cite le Code du travail, articles L1222-1 à L1222-5", "Les outils et méthodes d'évaluation choisis doivent uniquement permettre l'évaluation du travail accompli par le salarié."),
  signalement: src("Service-Public — Comment signaler un contenu illégal publié sur internet ? (F31979)", SP("F31979"), "Fiche vérifiée le 07/01/2026 ; cite le règlement (UE) 2022/2065", "Obligation pour les hébergeurs de mettre en place des mécanismes de signalement (article 16)"),
  responsabiliteContenus: src("Service-Public — Responsabilité des contenus publiés sur internet (F32075)", SP("F32075"), "Fiche vérifiée le 22/10/2025", "Les hébergeurs doivent conserver les données permettant d'identifier l'auteur des faits."),
  dsa: src("Entreprendre.Service-Public — Application du Digital Services Act (actualité A16089)", "https://entreprendre.service-public.fr/actualites/A16089", "Actualité publiée le 28/10/2022 (non mise à jour : à revérifier)", "établir des rapports de transparence portant sur leurs systèmes internes de traitement des réclamations et leurs activités de modération des contenus"),
  signatureScannee: src("Entreprendre.Service-Public — La signature scannée n'est pas une preuve suffisante (actualité A17339)", "https://entreprendre.service-public.fr/actualites/A17339", "Actualité publiée le 15/04/2024 ; cite le Code civil, article 1367", "la signature scannée ne bénéficie pas de la même fiabilité qu’une signature électronique"),
  allergenes: src("Entreprendre.Service-Public — Réglementation dans un bar ou un restaurant (F22387)", EP("F22387"), "Fiche vérifiée le 18/02/2025", "L'indication des allergènes dans les denrées non préemballées doit figurer sur le menu ou sur un cahier tenu à la disposition des clients."),
} satisfies Record<string, SourceOfficielle>;

const NL = (x: string) => `${x} — texte Légifrance non lu automatiquement`;
const NL_EU = (x: string) => `${x} — texte EUR-Lex non lu automatiquement`;
const ARTICLE_LITIGES = "Clause « juridiction compétente » : règle de compétence non vérifiée (marqueur « [RÉFÉRENCE À VÉRIFIER SUR LÉGIFRANCE] » conservé)";
const RGPD_CLAUSE = [S.rgpd6, S.rgpd13];
const c = (statut: StatutConformite, applicabilite: string, sources: SourceOfficielle[], points_a_adapter: string[], references_non_lues: string[] = []): Conformite =>
  ({ statut, applicabilite, sources, points_a_adapter, references_non_lues });

const PRESTATION_CONSO = [S.cgv, S.arrhes, S.retractation, S.mediation];
const INDEPENDANT = [S.vigilance, S.sousTraitance, S.signatureScannee];
const IMAGE = [S.image, S.imageEnfant, S.rgpd6, S.rgpd7];
const CONFIDENTIALITE = "Protection légale du secret des affaires (Code de commerce) non vérifiée : aucune fiche officielle lue sur ce point";

export const CONFORMITE: Record<string, Conformite> = {
  // ── Lot 1 (DOC-xxx) ──
  "DOC-001": c("references_verifiees", "Prestation de services d'une entreprise à un client (professionnel ou consommateur). Avec un consommateur : informations précontractuelles, médiateur et, en cas de contrat à distance ou hors établissement, droit de rétractation sauf exception.", PRESTATION_CONSO,
    ["Qualifier expressément le versement initial (arrhes ou acompte)", "Nommer le médiateur de la consommation réellement désigné", "Mention de TVA de l'entreprise émettrice", "Vérifier si une exception au droit de rétractation s'applique (prestation à date déterminée)"],
    [NL("Code de la consommation, articles L111-1 à L111-8, L221-18 à L221-28, L612-1"), NL("Code civil, article 1590")]),
  "DOC-002": c("a_completer", "Collaboration avec un travailleur indépendant immatriculé, sans lien de subordination. Ne convient pas à une relation salariée.", INDEPENDANT,
    ["Attestation de vigilance à demander pour un contrat d'au moins 5 000 € HT", "Risque de requalification en salariat : conditions réelles d'exécution à vérifier (source URSSAF ou Légifrance non lue)", "Droits sur les livrables : cession écrite et limitative si nécessaire"],
    [NL("Code du travail, articles L8222-1 à L8222-7"), "Critères de requalification en contrat de travail : aucune source officielle lue (à vérifier sur Légifrance)"]),
  "DOC-003": c("hors_champ_verifiable", "Description interne d'un poste. Les mentions de l'offre et de la fiche ne doivent comporter aucun critère discriminatoire.", [S.discrimination, S.recrutement],
    ["Critères liés au poste uniquement", "Convention collective et classification à vérifier"], [NL("Code du travail, article L1132-1")]),
  "DOC-004": c("references_verifiees", "Recueil d'une candidature (salariat, stage, mission). Information des candidats au moment de la collecte.", [S.rgpd13, S.rgpd6, S.recrutementCnil, S.recrutement, S.durees, S.rgpd77],
    ["Base légale, destinataires et durée de conservation à renseigner", "Ne recueillir que des informations en lien direct et nécessaire avec le poste"], [NL("Code du travail, articles L1221-6 à L1221-9")]),
  "DOC-005": c("references_verifiees", "Réservation d'une prestation à date déterminée. Les prestations de loisirs fournies à une date déterminée font partie des exceptions au droit de rétractation (fiche F10485).", PRESTATION_CONSO,
    ["Qualifier expressément arrhes ou acompte", "Indiquer l'exception au droit de rétractation lorsqu'elle s'applique, sinon le délai et le formulaire", "Médiateur réellement désigné"],
    [NL("Code de la consommation, articles L221-28 et L214-1 à L214-3")]),
  "DOC-006": c("references_verifiees", "Site ou application d'une entreprise : identification de l'éditeur, du directeur de la publication et de l'hébergeur.", [S.mentionsSite, S.ecommerce, S.rgpdEntreprise],
    ["Hébergeur : nom, adresse et téléphone", "Mention de TVA et immatriculation réelles, jamais présumées", "Lien vers la politique de confidentialité distincte des CGV et des CGU"],
    [NL("Loi n° 2004-575 du 21 juin 2004, articles 1-1, 1-2 et 19")]),
  "DOC-007": c("a_completer", "Engagement contractuel de confidentialité entre parties (prestataires, partenaires, bénévoles).", [S.rgpd6, S.rgpd28],
    ["Définir précisément les informations protégées et la durée", CONFIDENTIALITE], ["Secret des affaires (Code de commerce) : aucune source officielle lue"]),
  "DOC-008": c("hors_champ_verifiable", "Fiche opérationnelle de mission (consignes, horaires, contacts).", [S.rgpd6],
    ["Ne pas y faire figurer de données personnelles inutiles"]),
  "DOC-009": c("references_verifiees", "Autorisation de captation et de diffusion de l'image d'une personne identifiable. Mineur : autorisation des titulaires de l'autorité parentale.", IMAGE,
    ["Support, objectif et durée précis", "Retrait du consentement possible à tout moment", "Mineur : accord des deux parents lorsqu'ils exercent l'autorité parentale en commun"],
    [NL("Code civil, articles 9 et 371-1")]),
  "DOC-010": c("hors_champ_verifiable", "Suivi interne de fabrication ou de réalisation d'un ouvrage.", [], ["Aucune donnée personnelle superflue"]),
  // ── Pack du 23/11 (PACK-xx) ──
  "PACK-01": c("a_completer", "Mission ponctuelle d'un hôte ou d'une hôtesse indépendant(e) pour Bella'Secret Home, sans lien de subordination.", [...INDEPENDANT, S.image],
    ["Attestation de vigilance (contrat d'au moins 5 000 € HT)", "Risque de requalification en salariat (source non lue)", "Droit à l'image : autorisation distincte"],
    [NL("Code du travail, articles L8222-1 à L8222-7"), "Critères de requalification : aucune source officielle lue"]),
  "PACK-02": c("hors_champ_verifiable", "Ordre de mission opérationnel (variante de la fiche de mission).", [S.rgpd6], ["Aucune donnée personnelle superflue"]),
  "PACK-03": c("references_verifiees", "Charte de comportement et de confidentialité des intervenants Bella'Secret Home ; enregistrements soumis à autorisation.", [S.image, S.rgpd6, S.rgpd9],
    ["Ne jamais recueillir de données de santé ou d'intimité sans base légale (article 9)", "Autorisations d'image distinctes et précises"], [NL("Code civil, article 9")]),
  "PACK-04": c("references_verifiees", "Autorisation d'image pour un événement Bella'Secret Home (variante de DOC-009).", IMAGE,
    ["Support, objectif et durée précis", "Retrait possible à tout moment"], [NL("Code civil, articles 9 et 371-1")]),
  "PACK-05": c("references_verifiees", "Candidature d'hôte ou d'hôtesse (variante de DOC-004).", [S.rgpd13, S.recrutementCnil, S.recrutement, S.discrimination],
    ["Joindre l'information prévue à l'article 13 du RGPD", "Questions limitées au poste"], [NL("Code du travail, articles L1132-1 et L1221-6 à L1221-9")]),
  "PACK-06": c("hors_champ_verifiable", "Feuille de présence opérationnelle d'un événement.", [S.rgpd6, S.durees], ["Durée de conservation à fixer"]),
  "PACK-07": c("a_completer", "Confidentialité d'un événement privé entre adultes : aucune activité intime ni donnée de santé imposée.", [S.rgpd9, S.image, S.rgpd7],
    [CONFIDENTIALITE, "Aucune donnée de santé recueillie sans base légale (article 9)"], ["Secret des affaires et protection de la vie privée : textes non lus sur Légifrance"]),
  "PACK-08": c("a_completer", "Mission de conseil d'un consultant indépendant ; cession de droits éventuelle.", [...INDEPENDANT, S.cession],
    ["Cession de droits écrite et limitative (droits, étendue, destination, lieu, durée)", "Attestation de vigilance", "Requalification en salariat : source non lue"],
    [NL("Code de la propriété intellectuelle, articles L131-3 et L131-4"), NL("Code du travail, articles L8222-1 à L8222-7")]),
  "PACK-12": c("references_verifiees", "Prestation événementielle Bella'Events (variante de DOC-001).", PRESTATION_CONSO,
    ["Arrhes ou acompte", "Exception au droit de rétractation pour une prestation à date déterminée", "Médiateur réellement désigné"],
    [NL("Code de la consommation, articles L221-28 et L612-1")]),
  "PACK-13": c("hors_champ_verifiable", "Validation d'une épreuve par le client avant production.", [], ["Date et identité du validant"]),
  "PACK-14": c("hors_champ_verifiable", "Fiche technique interne d'une recette. Les allergènes sont relevés depuis les étiquettes et fiches fournisseurs, jamais supposés.", [S.allergenes],
    ["Allergènes : source documentaire de chaque ingrédient", "Exclusions maison : porc, alcool, canard, foie gras"]),
  "PACK-15": c("hors_champ_verifiable", "Registre interne des achats et des marges (outil de gestion, pas une pièce comptable).", [S.conservation],
    ["Conserver les factures d'achat d'origine selon les délais de conservation applicables"], [NL("Code de commerce, article L123-22")]),
  "PACK-16": c("hors_champ_verifiable", "Confirmation d'un rendez-vous déjà convenu.", [S.rgpd6], ["Rappeler les conditions d'annulation applicables"]),
  "PACK-17": c("a_completer", "Mission d'assistance administrative Vilo'Assistance ; aucune représentation sans mandat spécifique.", [S.rgpd28, S.rgpd9, S.signatureScannee],
    ["Mandat spécifique écrit pour toute représentation (règles du mandat non vérifiées)", "Accord de sous-traitance des données si l'assistante traite des données pour le client (article 28)"],
    ["Règles du mandat (Code civil) : aucune source officielle lue"]),
  "PACK-18": c("hors_champ_verifiable", "Attestation de remise d'un bien ou d'un document.", [], ["Description et état du bien remis"]),
  // ── Rédactions du 30/11 (BEL-xx) ──
  "BEL-01": c("a_completer", "Partenariat entre entreprises indépendantes, sans société ni mandat.", RGPD_CLAUSE,
    [ARTICLE_LITIGES, "Répartition des responsabilités sur les données personnelles"]),
  "BEL-02": c("a_completer", "Fourniture de produits ou de matériel entre professionnels. Produits alimentaires : traçabilité et allergènes.", [S.paiementPro, S.cgv, S.allergenes, ...RGPD_CLAUSE],
    ["Pénalités de retard et indemnité forfaitaire pour frais de recouvrement (40 €) entre professionnels", "Réglementation produit applicable : marqueur conservé", ARTICLE_LITIGES],
    [NL("Code de commerce, articles L441-9 et L441-10")]),
  "BEL-03": c("a_completer", "Sous-traitance d'une prestation ; accord de traitement des données si le sous-traitant traite des données personnelles.", [S.sousTraitance, S.vigilance, S.rgpd28, ...RGPD_CLAUSE],
    ["Contenu obligatoire du contrat au titre de l'article 28 du RGPD en annexe", "Attestation de vigilance (contrat d'au moins 5 000 € HT)", ARTICLE_LITIGES],
    [NL("Loi n° 75-1334 du 31 décembre 1975"), NL("Code du travail, articles L8222-1 à L8222-7")]),
  "BEL-04": c("a_completer", "Location de matériel ou d'espace pour une durée déterminée ; exclut le bail d'habitation et le bail commercial.", RGPD_CLAUSE,
    ["Règles du louage (Code civil) non vérifiées : marqueurs conservés", "État des lieux ou fiche de remise annexés", ARTICLE_LITIGES], ["Code civil, louage de choses : aucune source officielle lue"]),
  "BEL-05": c("a_completer", "Contrat de travail salarié uniquement, après vérification du statut réel (stage : convention de stage ; indépendant : autre modèle).", [S.ecritTravail, S.cdi, S.cdd, S.essai, S.convention, S.embauche, S.stage, ...RGPD_CLAUSE],
    ["CDD et CDI à temps partiel : écrit obligatoire", "Contrat écrit rédigé en français", "Déclaration préalable à l'embauche", "Convention collective, minima et durée d'essai à vérifier", "Rupture : règles non vérifiées (marqueur conservé)"],
    [NL("Code du travail, articles L1221-1 à L1221-5, L1221-10 à L1221-12-1, L1221-19 à L1221-26, L1242-12 à L1242-13"), NL("Code de l'éducation, articles L124-1 à L124-20")]),
  "BEL-06": c("a_completer", "Contrat d'auteur (édition) ; œuvres jeunesse et adultes jamais réunies dans un même contrat.", [S.cession, ...RGPD_CLAUSE],
    ["Chaque droit cédé mentionné distinctement (étendue, destination, lieu, durée)", "Rémunération proportionnelle par principe ; forfait seulement dans les cas prévus", "Clauses propres au contrat d'édition (articles L132-1 et suivants) à vérifier"],
    [NL("Code de la propriété intellectuelle, articles L131-3, L131-4 et L132-1 à L132-17")]),
  "BEL-07": c("a_completer", "Commande d'illustrations avec cession de droits ; jeunesse et adultes séparés.", [S.cession, ...RGPD_CLAUSE],
    ["Cession écrite et limitative", "Rémunération proportionnelle ou forfait dans les cas prévus", ARTICLE_LITIGES], [NL("Code de la propriété intellectuelle, articles L131-3 et L131-4")]),
  "BEL-08": c("a_completer", "Licence d'exploitation (droit d'usage sans transfert de propriété).", [S.cession, ...RGPD_CLAUSE],
    ["Étendue, destination, territoire et durée de la licence", ARTICLE_LITIGES], [NL("Code de la propriété intellectuelle, article L131-3")]),
  "BEL-09": c("a_completer", "Cession de droits patrimoniaux d'auteur ; les droits moraux ne se cèdent pas.", [S.cession, ...RGPD_CLAUSE],
    ["Énumération limitative des droits cédés", "Rémunération : règles applicables à vérifier (marqueur conservé)"], [NL("Code de la propriété intellectuelle, articles L131-3 et L131-4")]),
  "BEL-10": c("a_completer", "Compte rendu d'entretien de recrutement.", [S.recrutement, S.discrimination, S.recrutementCnil, S.durees],
    ["Liste des critères protégés : à relire sur Légifrance (marqueur conservé)", "Durée de conservation de la fiche en cas de refus"], [NL("Code du travail, articles L1132-1 et L1221-6 à L1221-9")]),
  "BEL-11": c("hors_champ_verifiable", "Accueil et intégration d'une nouvelle personne.", [S.rgpd6], ["Remise des documents internes applicables"]),
  "BEL-12": c("a_completer", "Évaluation professionnelle. Pour un salarié, l'entretien de parcours professionnel remplace l'entretien professionnel (référence corrigée le 30/11/2026).", [S.evaluation, S.epp],
    ["Méthodes d'évaluation limitées au travail accompli", "Entretien de parcours professionnel : périodicité et contenu à vérifier"], [NL("Code du travail, articles L1222-1 à L1222-5 et L6315-1")]),
  "BEL-13": c("hors_champ_verifiable", "Suivi interne des compétences et formations.", [S.evaluation], ["Critères objectifs liés aux fonctions"]),
  "BEL-14": c("hors_champ_verifiable", "Répartition interne des responsabilités.", [], ["Aucune délégation de pouvoir implicite"]),
  "BEL-15": c("a_completer", "Demande de report d'une réservation.", [S.arrhes],
    ["Sort des arrhes ou de l'acompte selon le contrat", "Droits impératifs du consommateur : marqueur conservé"], [NL("Code civil, article 1590"), NL("Code de la consommation, articles L214-1 à L214-3")]),
  "BEL-16": c("a_completer", "Notification d'annulation d'une réservation.", [S.arrhes, S.retractation],
    ["Arrhes : perte par le client ou restitution du double par le professionnel (fiche F31187)", "Droits impératifs : marqueur conservé"], [NL("Code de la consommation, articles L214-1 à L214-3 et L221-18 à L221-28")]),
  "BEL-17": c("hors_champ_verifiable", "Constat contradictoire de l'état d'un bien ou d'un espace (hors bail d'habitation).", [], ["Photos datées et signatures des deux parties"]),
  "BEL-18": c("hors_champ_verifiable", "Préparation interne d'un événement ; aucun mineur dans les événements adultes.", [S.allergenes], ["Allergènes : relevés sur documents fournisseurs"]),
  "BEL-19": c("a_completer", "Ventes à des consommateurs ou à des professionnels (règles différentes).", [S.cgv, S.ecommerce, S.retractation, S.conformiteGarantie, S.vicesCaches, S.mediation, S.paiementPro, ...RGPD_CLAUSE],
    ["Informations précontractuelles complètes", "Droit de rétractation : délai minimum de 14 jours calendaires (vente à distance), exceptions, formulaire type et, le cas échéant, fonctionnalité de rétractation en ligne", "Garanties légales de conformité et des vices cachés", "Médiateur réellement désigné", "Entre professionnels : pénalités et indemnité forfaitaire"],
    [NL("Code de la consommation, articles L111-1 à L111-8, L221-5 à L221-7, L221-18 à L221-28, L217-3 à L217-20, L612-1"), NL("Code civil, articles 1641 à 1649"), NL("Code de commerce, article L441-1")]),
  "BEL-20": c("a_completer", "Utilisation d'un service en ligne ; espaces adultes séparés de la jeunesse.", [S.signalement, S.responsabiliteContenus, S.dsa, S.mentionsSite, ...RGPD_CLAUSE],
    ["Mécanisme de signalement accessible (article 16 du règlement (UE) 2022/2065)", "Vérification de l'âge : modalités non vérifiées", ARTICLE_LITIGES],
    [NL_EU("Règlement (UE) 2022/2065"), NL("Loi n° 2004-575 du 21 juin 2004")]),
  "BEL-21": c("a_completer", "Information des personnes dont l'entreprise traite les données (site, application, clients).", [S.rgpd13, S.rgpd6, S.rgpd15_21, S.rgpd7, S.rgpd77, S.durees, S.rgpdEntreprise],
    ["Tableau finalité / base légale / durée", "Directives après décès : référence non vérifiée (marqueur conservé)", "Âge du consentement numérique des mineurs : à vérifier (CNIL)"],
    [NL_EU("Règlement (UE) 2016/679 (lu dans la reproduction CNIL)"), "Loi Informatique et Libertés, directives post mortem : texte Légifrance non lu automatiquement"]),
  "BEL-22": c("references_verifiees", "Sites et applications déposant des traceurs.", [S.cookies, S.rgpd7],
    ["Liste réelle des traceurs relevés", "Refuser aussi simple qu'accepter", "Durée de conservation du choix : recommandation CNIL à vérifier"],
    ["Loi Informatique et Libertés, article 82 — texte Légifrance non lu automatiquement (citée par la CNIL)"]),
  "BEL-23": c("a_completer", "Contrats conclus à distance ou hors établissement avec un consommateur, hors exceptions.", [S.retractation, S.ecommerce],
    ["Reproduction exacte du formulaire type réglementaire : à relire sur Légifrance (marqueur conservé)", "Délai minimum de 14 jours calendaires et point de départ selon bien ou service", "Fonctionnalité de rétractation en ligne : existence et emplacement si elle est proposée"],
    [NL("Code de la consommation, articles L221-18 à L221-28 et R221-3")]),
  "BEL-24": c("a_completer", "Politique d'annulation des réservations et commandes ; complète les CGV.", [S.arrhes, S.retractation, S.mediation],
    ["Barème d'annulation : propositions à valider", "Droits impératifs : marqueur conservé"], [NL("Code de la consommation, articles L214-1 à L214-3 et L221-18 à L221-28")]),
  "BEL-25": c("references_verifiees", "Registre tenu par chaque entreprise responsable de traitement (dérogation partielle sous 250 salariés selon l'article 30, paragraphe 5).", [S.rgpd30, S.registre, S.rgpd6, S.rgpd9, S.durees],
    ["Une fiche par traitement", "Registre distinct si l'entreprise agit aussi comme sous-traitant"], [NL_EU("Règlement (UE) 2016/679 (lu dans la reproduction CNIL)")]),
  "BEL-26": c("references_verifiees", "Demande d'exercice des droits adressée à l'entreprise responsable du traitement.", [S.rgpd12, S.rgpd15_21, S.rgpd7, S.rgpd77],
    ["Délai : un mois, prolongeable de deux mois avec information motivée dans le premier mois", "Pièce d'identité seulement en cas de doute raisonnable"], [NL_EU("Règlement (UE) 2016/679 (lu dans la reproduction CNIL)")]),
  "BEL-27": c("a_completer", "Modération des espaces communautaires ; séparation stricte jeunesse / adultes.", [S.signalement, S.responsabiliteContenus, S.dsa],
    ["Signalement aux autorités : marqueur conservé", "Motivation et contestation des décisions"], [NL_EU("Règlement (UE) 2022/2065")]),
  "BEL-28": c("references_verifiees", "Règles de vie des espaces communautaires ; mécanisme de signalement.", [S.signalement, S.responsabiliteContenus, S.dsa],
    ["Lien vers la charte de modération", "Espaces adultes jamais accessibles aux mineurs"], [NL_EU("Règlement (UE) 2022/2065")]),
};

/** Contrôle : chaque modèle a ses métadonnées ; sources autorisées et datées ; aucun statut « validé » ; cohérence avec les marqueurs. */
export function controlerConformite(modeles: { id: string; contenu: string }[], table: Record<string, Conformite> = CONFORMITE): string[] {
  const erreurs: string[] = [];
  for (const m of modeles) {
    const k = table[m.id];
    if (!k) { erreurs.push(`${m.id} : métadonnées de conformité absentes`); continue; }
    if (!(k.statut in LIBELLES_STATUT)) erreurs.push(`${m.id} : statut inconnu ${k.statut}`);
    for (const s of k.sources) {
      let h = ""; try { h = new URL(s.url).hostname; } catch { h = ""; }
      if (!DOMAINES_AUTORISES.includes(h)) erreurs.push(`${m.id} : source hors liste autorisée ${s.url}`);
      if (s.consulte_le !== CONSULTE_LE || !s.extrait.trim() || !s.libelle.trim()) erreurs.push(`${m.id} : source incomplète ${s.libelle}`);
    }
    const marqueur = /VÉRIFIER SUR LÉGIFRANCE/.test(m.contenu);
    if (k.statut !== "a_completer" && marqueur) erreurs.push(`${m.id} : marqueur « à vérifier » présent, statut ${k.statut} impossible`);
    if (k.statut === "references_verifiees" && !k.sources.length) erreurs.push(`${m.id} : aucune source lue`);
    if (!k.applicabilite.trim()) erreurs.push(`${m.id} : applicabilité absente`);
    if (/\bvalid[ée]e?s?\s+juridiquement\b|\bconforme\b/i.test([k.applicabilite, ...k.points_a_adapter].join(" "))) erreurs.push(`${m.id} : formulation de validation interdite`);
  }
  return erreurs;
}
