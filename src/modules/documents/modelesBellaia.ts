// ═══════════════════════════════════════════════════════════
// Bellaïa Documents — 28 modèles rédigés le 30/11/2026 pour compléter les 41 familles attendues (ATTENDUS, moteur.ts).
// Rédaction originale Bellaïa. AUCUNE donnée juridique ou d'entreprise inventée : identité, SIRET, TVA, montants, délais,
// autorisations et références incertaines restent des champs [ENTRE CROCHETS] à compléter, ou portent la mention
// « [RÉFÉRENCE À VÉRIFIER SUR LÉGIFRANCE] ». Seules sont citées des références dont l'existence est certaine (RGPD, CPI),
// et elles restent à revérifier avant usage. Tous les modèles naissent « brouillon_a_verifier » : conformité à vérifier
// sur sources officielles (Légifrance, Service-Public, CNIL, URSSAF, DGCCRF). Contenus 18+ et jeunesse : séparés.
// Vérification documentaire du 30/11/2026 : métadonnées et sources par modèle dans conformite.ts. Corrections : entretien
// de parcours professionnel (BEL-12), délai de l'article 12 §3 et retrait du consentement (article 7 §3) (BEL-21, BEL-26).
// Testé : tests/unit/t_documents.js
// ═══════════════════════════════════════════════════════════
import type { Modele } from "./moteur";

const SOURCE = "Rédaction originale Bellaïa du 30/11/2026 — conformité à vérifier sur sources officielles, non publiée";
const AVERT = "MODÈLE À PERSONNALISER — CONFORMITÉ À VÉRIFIER SUR SOURCES OFFICIELLES (Légifrance, Service-Public, CNIL, URSSAF, DGCCRF) — NON SIGNÉ";
const PARTIES = "Entre [ENTITÉ / NOM LÉGAL / SIRET / ADRESSE], ci-après « [PARTIE A] », et [NOM / RAISON SOCIALE / COORDONNÉES], ci-après « [PARTIE B] ». Les champs entre crochets sont renseignés avant toute signature ; aucune donnée absente n'est présumée.";
const DONNEES = "Les données personnelles échangées sont traitées uniquement pour l'exécution du présent document, conformément à la politique de confidentialité de [PARTIE A] et au règlement (UE) 2016/679 (RGPD). Chaque personne peut exercer ses droits auprès de [CONTACT DONNÉES PERSONNELLES].";
const LITIGES = "Le présent document est soumis au droit français. En cas de difficulté, les parties recherchent d'abord une solution amiable ; à défaut, le litige est porté devant la juridiction compétente selon les règles applicables [RÉFÉRENCE À VÉRIFIER SUR LÉGIFRANCE].";
const SIGNE = "Fait à [VILLE], le [DATE], en autant d'exemplaires que de parties.\n\n[SIGNATURES]";
const SIGNE_FICHE = "Établi le [DATE] par [PARTIE A].\n\n[SIGNATURES]";

type Def = [id: string, titre: string, pole: string, famille: string, juridique: boolean, corps: string];
const m = ([id, titre, pole, famille, juridique, corps]: Def): Modele =>
  ({ id, titre, pole, famille, juridique, statut: "brouillon_a_verifier", version: 1, source: SOURCE, contenu: `# ${titre}\n\n${AVERT}\n\n${corps.trim()}\n`, verifications: [] });

const DEFS: Def[] = [
  // ── Contrats (9) ──
  ["BEL-01", "Contrat de partenariat", "COMMUN", "contrats", true, `
## Article 1 — Parties

${PARTIES}

## Article 2 — Objet du partenariat

Les parties s'associent pour [DESCRIPTION DU PROJET OU DE L'ACTION COMMUNE]. Le partenariat n'emporte ni création de société, ni mandat, ni lien de subordination entre les parties.

## Article 3 — Engagements de chaque partie

Engagements de [PARTIE A] : [ENGAGEMENTS DE LA PARTIE A]. Engagements de [PARTIE B] : [ENGAGEMENTS DE LA PARTIE B]. Chaque partie reste seule responsable de ses obligations légales, sociales et fiscales.

## Article 4 — Durée

Le partenariat prend effet le [DATE] pour une durée de [DURÉE DU PARTENARIAT]. Il est renouvelé uniquement par accord écrit.

## Article 5 — Conditions financières

Répartition des coûts et des recettes : [RÉPARTITION FINANCIÈRE]. Montant éventuel : [MONTANT ET DEVISE]. Régime de TVA : [À VÉRIFIER SELON OPÉRATION ET TERRITOIRE]. Aucune commission n'est due sans stipulation expresse.

## Article 6 — Communication et marques

L'usage du nom, du logo ou des marques de l'autre partie est limité à [SUPPORTS AUTORISÉS] et soumis à validation préalable écrite.

## Article 7 — Confidentialité et données

Les informations non publiques échangées restent confidentielles pendant [DURÉE DE CONFIDENTIALITÉ]. ${DONNEES}

## Article 8 — Résiliation

Chaque partie peut résilier avec un préavis de [PRÉAVIS] notifié par écrit, ou sans préavis en cas de manquement grave non corrigé dans le délai de [DÉLAI DE MISE EN DEMEURE].

## Article 9 — Droit applicable

${LITIGES}

## Article 10 — Signatures

${SIGNE}`],
  ["BEL-02", "Contrat de fourniture", "COMMUN", "contrats", true, `
## Article 1 — Parties

${PARTIES} [PARTIE A] est l'acheteur ; [PARTIE B] est le fournisseur.

## Article 2 — Objet

Le fournisseur livre les produits suivants : [DÉSIGNATION, RÉFÉRENCES ET QUANTITÉS]. Les spécifications techniques et sanitaires figurent en annexe [RÉFÉRENCE DE L'ANNEXE].

## Article 3 — Commandes et livraisons

Les commandes sont passées par [CANAL DE COMMANDE]. Délai de livraison convenu : [DÉLAI DE LIVRAISON]. Lieu de livraison : [LIEU]. Le transfert des risques intervient à [MOMENT DU TRANSFERT DES RISQUES].

## Article 4 — Qualité, traçabilité et non-conformité

Le fournisseur garantit la conformité des produits à la réglementation applicable [RÉFÉRENCE À VÉRIFIER SUR LÉGIFRANCE] et fournit les informations de traçabilité et d'allergènes lorsque les produits sont alimentaires. Toute non-conformité est signalée dans le délai de [DÉLAI DE RÉCLAMATION] ; modalités de reprise ou de remplacement : [MODALITÉS].

## Article 5 — Prix et paiement

Prix : [MONTANT ET DEVISE] selon le tarif annexé. Régime de TVA : [À VÉRIFIER SELON OPÉRATION ET TERRITOIRE]. Conditions de paiement : [CONDITIONS DE PAIEMENT]. Pénalités de retard et indemnités éventuelles : [RÉFÉRENCE À VÉRIFIER SUR LÉGIFRANCE]. Aucun tarif non validé n'est présumé accepté.

## Article 6 — Exclusions de gamme

Le fournisseur s'engage à respecter la charte de produits de [PARTIE A] : [PRODUITS EXCLUS DE LA GAMME].

## Article 7 — Durée et résiliation

Durée : [DURÉE]. Résiliation avec un préavis de [PRÉAVIS] notifié par écrit.

## Article 8 — Données et droit applicable

${DONNEES} ${LITIGES}

## Article 9 — Signatures

${SIGNE}`],
  ["BEL-03", "Contrat de sous-traitance", "COMMUN", "contrats", true, `
## Article 1 — Parties

${PARTIES} [PARTIE A] est le donneur d'ordre ; [PARTIE B] est le sous-traitant.

## Article 2 — Objet

Le sous-traitant réalise [DESCRIPTION PRÉCISE DES TRAVAUX OU PRESTATIONS] pour le compte du donneur d'ordre, dans le cadre du marché ou de la commande [RÉFÉRENCE].

## Article 3 — Indépendance

Le sous-traitant exécute sa mission en toute indépendance, avec ses propres moyens et son propre personnel, sans lien de subordination. Il justifie de son immatriculation et de ses obligations sociales et fiscales selon la réglementation applicable [RÉFÉRENCE À VÉRIFIER SUR LÉGIFRANCE].

## Article 4 — Délais et livrables

Calendrier : [CALENDRIER]. Livrables : [LIVRABLES]. Procédure de réception : [MODALITÉS DE RÉCEPTION].

## Article 5 — Prix et paiement

Prix : [MONTANT ET DEVISE]. Régime de TVA : [À VÉRIFIER SELON OPÉRATION ET TERRITOIRE]. Échéances : [ÉCHÉANCES DE PAIEMENT].

## Article 6 — Assurances et responsabilité

Le sous-traitant est titulaire d'une assurance de responsabilité professionnelle : [ASSUREUR ET NUMÉRO DE POLICE]. Limites de responsabilité : [CLAUSE À ADAPTER].

## Article 7 — Confidentialité, propriété et données

Les documents remis restent la propriété du donneur d'ordre. Droits sur les livrables : [ANNEXE DES DROITS]. Lorsque le sous-traitant traite des données personnelles pour le compte du donneur d'ordre, un accord de sous-traitance de données conforme à l'article 28 du RGPD est annexé. ${DONNEES}

## Article 8 — Résiliation et droit applicable

Résiliation pour manquement après mise en demeure restée sans effet pendant [DÉLAI DE MISE EN DEMEURE]. ${LITIGES}

## Article 9 — Signatures

${SIGNE}`],
  ["BEL-04", "Contrat de location", "COMMUN", "contrats", true, `
## Article 1 — Parties

${PARTIES} [PARTIE A] est le loueur ; [PARTIE B] est le locataire.

## Article 2 — Bien loué

Désignation : [DÉSIGNATION DU BIEN, DU MATÉRIEL OU DE L'ESPACE]. Quantité et état : constatés par l'état des lieux ou la fiche de remise annexés. Le présent modèle vise la location de matériel ou d'espace pour une durée déterminée ; il ne convient pas à un bail d'habitation ou commercial, soumis à des règles propres [RÉFÉRENCE À VÉRIFIER SUR LÉGIFRANCE].

## Article 3 — Durée et lieu

Du [DATE DE DÉBUT] au [DATE DE FIN]. Lieu d'utilisation : [LIEU]. Toute prolongation fait l'objet d'un accord écrit.

## Article 4 — Prix, dépôt de garantie et paiement

Loyer : [MONTANT ET DEVISE]. Dépôt de garantie : [MONTANT DU DÉPÔT]. Régime de TVA : [À VÉRIFIER SELON OPÉRATION ET TERRITOIRE]. Modalités de restitution du dépôt : [MODALITÉS].

## Article 5 — Obligations du locataire

Utiliser le bien conformément à sa destination, ne pas le sous-louer sans accord écrit, le restituer dans l'état constaté à la remise, hors usure normale, et signaler sans délai tout dommage.

## Article 6 — Assurance et responsabilité

Assurance du locataire : [ASSURANCE]. Le locataire répond des dégradations survenues pendant la location, sauf force majeure ou fait du loueur.

## Article 7 — Restitution

Restitution le [DATE DE FIN] à [LIEU DE RESTITUTION], avec état des lieux contradictoire de sortie.

## Article 8 — Données et droit applicable

${DONNEES} ${LITIGES}

## Article 9 — Signatures

${SIGNE}`],
  ["BEL-05", "Contrat de travail adapté au statut réel", "COMMUN", "contrats", true, `
## Préalable obligatoire

Ce modèle ne s'utilise qu'après vérification du statut réel de la relation : salariat, apprentissage, stage, bénévolat ou prestation indépendante relèvent de régimes différents. La qualification dépend des conditions effectives d'exécution, pas de l'intitulé. Statut retenu : [STATUT RÉEL VÉRIFIÉ]. Convention collective applicable : [CONVENTION COLLECTIVE ET IDCC À VÉRIFIER]. Les mentions obligatoires, durées maximales, périodes d'essai et minima de rémunération sont à vérifier sur Légifrance et Service-Public avant toute signature [RÉFÉRENCE À VÉRIFIER SUR LÉGIFRANCE].

## Article 1 — Parties

Entre [ENTITÉ / NOM LÉGAL / SIRET / ADRESSE], ci-après « l'employeur », et [NOM, PRÉNOM, ADRESSE DU SALARIÉ], ci-après « le salarié ».

## Article 2 — Nature du contrat

Type de contrat : [CDI / CDD AVEC MOTIF LÉGAL / AUTRE]. Motif et terme si contrat à durée déterminée : [MOTIF ET TERME]. Date d'embauche : [DATE].

## Article 3 — Fonctions

Emploi : [INTITULÉ DU POSTE], classification [CLASSIFICATION CONVENTIONNELLE]. Missions principales : selon la fiche de poste annexée.

## Article 4 — Période d'essai

Durée : [DURÉE DE LA PÉRIODE D'ESSAI CONFORME À LA LOI ET À LA CONVENTION]. Renouvellement : [POSSIBLE / IMPOSSIBLE, CONDITIONS].

## Article 5 — Lieu et durée du travail

Lieu de travail : [LIEU]. Durée du travail : [DURÉE HEBDOMADAIRE OU MODALITÉ D'AMÉNAGEMENT]. Horaires : [HORAIRES].

## Article 6 — Rémunération

Rémunération brute : [MONTANT ET DEVISE] par [PÉRIODICITÉ], au moins égale aux minima légaux et conventionnels en vigueur. Accessoires : [PRIMES ET AVANTAGES].

## Article 7 — Congés, protection sociale et santé

Congés payés selon la loi et la convention collective. Organismes de retraite complémentaire et de prévoyance : [ORGANISMES]. Visite d'information et de prévention : [À ORGANISER SELON LA RÉGLEMENTATION].

## Article 8 — Obligations professionnelles

Confidentialité, respect de la charte professionnelle et du règlement intérieur s'il existe. ${DONNEES}

## Article 9 — Rupture

La rupture du contrat obéit aux règles légales et conventionnelles applicables au type de contrat retenu [RÉFÉRENCE À VÉRIFIER SUR LÉGIFRANCE].

## Article 10 — Signatures

${SIGNE}`],
  ["BEL-06", "Contrat d'auteur", "STUDIO", "contrats", true, `
## Article 1 — Parties

Entre [ENTITÉ / NOM LÉGAL / SIRET / ADRESSE], ci-après « l'éditeur », et [NOM / RAISON SOCIALE / COORDONNÉES], ci-après « l'auteur ».

## Article 2 — Œuvre

Titre provisoire : [TITRE DE L'ŒUVRE]. Description : [GENRE, FORMAT, NOMBRE DE SIGNES OU DE PAGES]. Public visé : [JEUNESSE / TOUT PUBLIC / ADULTES]. Une œuvre destinée à la jeunesse et une œuvre réservée aux adultes ne sont jamais réunies dans un même contrat ni dans une même collection ; une publication destinée à la jeunesse respecte la réglementation propre à ces publications [RÉFÉRENCE À VÉRIFIER SUR LÉGIFRANCE].

## Article 3 — Droits cédés

Conformément au Code de la propriété intellectuelle (article L131-3, à revérifier avant usage), chaque droit cédé est mentionné distinctement, avec son étendue, sa destination, son lieu et sa durée : droit de reproduction [ÉTENDUE], droit de représentation [ÉTENDUE], formats [PAPIER / NUMÉRIQUE / AUDIO], territoires [TERRITOIRES], durée [DURÉE DE LA CESSION]. Tout droit non mentionné reste à l'auteur.

## Article 4 — Remise du manuscrit

Date de remise : [DATE]. Le manuscrit reste la propriété intellectuelle de l'auteur ; il n'est ni publié ni diffusé sans bon à tirer signé.

## Article 5 — Rémunération

Rémunération proportionnelle aux recettes de l'exploitation : [TAUX PAR FORMAT]. À-valoir éventuel : [MONTANT ET DEVISE]. Reddition des comptes : [PÉRIODICITÉ]. Les cas de rémunération forfaitaire sont limités par la loi [RÉFÉRENCE À VÉRIFIER SUR LÉGIFRANCE].

## Article 6 — Obligations de l'éditeur

Publication dans le délai de [DÉLAI DE PUBLICATION], exploitation permanente et suivie, diffusion commerciale conforme aux usages.

## Article 7 — Garanties de l'auteur

L'auteur garantit l'originalité de l'œuvre et l'absence d'atteinte aux droits de tiers.

## Article 8 — Fin du contrat

Cas de résiliation et de retour des droits : [CLAUSES À ADAPTER] [RÉFÉRENCE À VÉRIFIER SUR LÉGIFRANCE].

## Article 9 — Données et droit applicable

${DONNEES} ${LITIGES}

## Article 10 — Signatures

${SIGNE}`],
  ["BEL-07", "Contrat d'illustration", "STUDIO", "contrats", true, `
## Article 1 — Parties

Entre [ENTITÉ / NOM LÉGAL / SIRET / ADRESSE], ci-après « le commanditaire », et [NOM / RAISON SOCIALE / COORDONNÉES], ci-après « l'illustrateur ».

## Article 2 — Commande

Nombre et nature des illustrations : [NOMBRE, FORMAT, TECHNIQUE]. Ouvrage ou support : [TITRE DE L'OUVRAGE OU SUPPORT]. Public visé : [JEUNESSE / TOUT PUBLIC / ADULTES] — les illustrations jeunesse et adultes font l'objet de commandes séparées.

## Article 3 — Calendrier et validations

Esquisses le [DATE], version finale le [DATE]. Nombre de séries de corrections incluses : [NOMBRE DE RETOURS]. Fichiers livrés : [FORMATS ET RÉSOLUTION].

## Article 4 — Droits cédés

Chaque droit cédé est mentionné distinctement, avec son étendue, sa destination, son lieu et sa durée (Code de la propriété intellectuelle, article L131-3, à revérifier avant usage) : reproduction [ÉTENDUE], représentation [ÉTENDUE], adaptation [OUI / NON], produits dérivés [OUI / NON], territoires [TERRITOIRES], durée [DURÉE]. Les originaux physiques restent la propriété de l'illustrateur sauf stipulation contraire.

## Article 5 — Rémunération

Rémunération : [MONTANT ET DEVISE ET/OU POURCENTAGE]. Régime de TVA et cotisations : [À VÉRIFIER SELON OPÉRATION ET TERRITOIRE]. Échéances : [ÉCHÉANCES].

## Article 6 — Crédits et garanties

Mention du nom de l'illustrateur : [MODALITÉS DU CRÉDIT]. L'illustrateur garantit l'originalité des créations ; aucune ressemblance avec un personnage protégé n'est recherchée.

## Article 7 — Données et droit applicable

${DONNEES} ${LITIGES}

## Article 8 — Signatures

${SIGNE}`],
  ["BEL-08", "Contrat de licence", "COMMUN", "contrats", true, `
## Article 1 — Parties

${PARTIES} [PARTIE A] est le concédant ; [PARTIE B] est le licencié.

## Article 2 — Objet de la licence

Le concédant autorise le licencié à utiliser [ŒUVRE, MARQUE, LOGICIEL OU CONTENU CONCERNÉ], sans transfert de propriété.

## Article 3 — Étendue

Nature : [EXCLUSIVE / NON EXCLUSIVE]. Usages autorisés : [USAGES]. Supports : [SUPPORTS]. Territoire : [TERRITOIRE]. Durée : [DURÉE]. Sous-licence : [AUTORISÉE / INTERDITE]. Tout usage non mentionné est interdit.

## Article 4 — Redevance

Redevance : [MONTANT ET DEVISE OU POURCENTAGE]. Régime de TVA : [À VÉRIFIER SELON OPÉRATION ET TERRITOIRE]. Relevés d'exploitation : [PÉRIODICITÉ].

## Article 5 — Garanties et contrôle

Le concédant garantit être titulaire des droits concédés. Le licencié respecte la charte graphique et soumet les usages à validation : [MODALITÉS DE VALIDATION].

## Article 6 — Fin de la licence

À l'expiration ou en cas de résiliation, le licencié cesse tout usage dans le délai de [DÉLAI D'ÉCOULEMENT DES STOCKS].

## Article 7 — Données et droit applicable

${DONNEES} ${LITIGES}

## Article 8 — Signatures

${SIGNE}`],
  ["BEL-09", "Contrat de cession de droits", "COMMUN", "contrats", true, `
## Article 1 — Parties

${PARTIES} [PARTIE B] est le cédant, titulaire des droits ; [PARTIE A] est le cessionnaire.

## Article 2 — Œuvre concernée

[DÉSIGNATION PRÉCISE DE L'ŒUVRE : TEXTE, PHOTOGRAPHIE, MUSIQUE, VIDÉO, DESSIN].

## Article 3 — Droits cédés

Chaque droit cédé fait l'objet d'une mention distincte, avec son étendue, sa destination, son lieu et sa durée (Code de la propriété intellectuelle, article L131-3, à revérifier avant usage) :

- droit de reproduction : [ÉTENDUE ET SUPPORTS] ;
- droit de représentation : [ÉTENDUE ET MODES DE DIFFUSION] ;
- droit d'adaptation : [OUI / NON ET PÉRIMÈTRE] ;
- territoire : [TERRITOIRE] ;
- durée : [DURÉE].

Tout droit non expressément cédé reste au cédant. Le droit moral de l'auteur est inaliénable.

## Article 4 — Prix

Rémunération : [MONTANT ET DEVISE ET/OU POURCENTAGE], selon les règles de rémunération applicables [RÉFÉRENCE À VÉRIFIER SUR LÉGIFRANCE]. Régime de TVA et cotisations : [À VÉRIFIER SELON OPÉRATION ET TERRITOIRE].

## Article 5 — Garanties

Le cédant garantit être l'auteur ou le titulaire des droits et l'absence de droits de tiers non déclarés : [DROITS DE TIERS ÉVENTUELS].

## Article 6 — Données et droit applicable

${DONNEES} ${LITIGES}

## Article 7 — Signatures

${SIGNE}`],

  // ── Recrutement et organisation (5) ──
  ["BEL-10", "Fiche d'entretien", "COMMUN", "recrutement", false, `
## Informations

Candidature : [NOM DU CANDIDAT]. Poste : [INTITULÉ DU POSTE]. Date : [DATE]. Mode : [SUR PLACE / VISIOCONFÉRENCE / TÉLÉPHONE]. Personnes présentes : [INTERVIEWERS].

## Grille d'évaluation (critères liés au poste uniquement)

- Compétences techniques : [OBSERVATIONS] — note [NOTE / 5]
- Expérience utile : [OBSERVATIONS] — note [NOTE / 5]
- Organisation et autonomie : [OBSERVATIONS] — note [NOTE / 5]
- Relation client et travail en équipe : [OBSERVATIONS] — note [NOTE / 5]
- Disponibilités et conditions pratiques : [OBSERVATIONS]

## Règle de non-discrimination

Seules sont recueillies les informations ayant un lien direct et nécessaire avec le poste. Aucune question sur l'origine, la religion, la situation de famille, la santé, la grossesse, l'orientation sexuelle, l'appartenance syndicale ou toute autre caractéristique protégée [RÉFÉRENCE À VÉRIFIER SUR LÉGIFRANCE].

## Conclusion

Avis : [FAVORABLE / RÉSERVÉ / DÉFAVORABLE]. Motifs objectifs : [MOTIFS]. Suite donnée : [SUITE]. Durée de conservation de la fiche en cas de refus : [DURÉE DE CONSERVATION À VÉRIFIER (CNIL)].

${SIGNE_FICHE}`],
  ["BEL-11", "Fiche d'intégration", "COMMUN", "recrutement", false, `
## Personne accueillie

Nom : [NOM]. Fonction : [FONCTION]. Statut réel : [SALARIÉ / INDÉPENDANT / STAGIAIRE / BÉNÉVOLE]. Date d'arrivée : [DATE]. Référent : [RÉFÉRENT].

## Avant l'arrivée

- Contrat ou convention signé selon le statut réel : [OUI / NON]
- Accès Bellaïa créés avec les seules permissions nécessaires : [PERMISSIONS ACCORDÉES]
- Matériel remis (fiche de remise signée) : [MATÉRIEL]

## Premier jour

- Présentation de l'équipe, des lieux et des consignes de sécurité
- Remise et lecture de la charte professionnelle et de la politique de confidentialité
- Formation aux outils : [OUTILS]

## Premier mois

Objectifs : [OBJECTIFS]. Point d'étape prévu le [DATE DU POINT D'ÉTAPE]. Formations complémentaires : [FORMATIONS].

## Validation

Intégration terminée le [DATE DE FIN D'INTÉGRATION]. Observations : [OBSERVATIONS].

${SIGNE_FICHE}`],
  ["BEL-12", "Fiche d'évaluation", "COMMUN", "recrutement", false, `
## Informations

Personne évaluée : [NOM]. Fonction : [FONCTION]. Période évaluée : [PÉRIODE]. Évaluateur : [ÉVALUATEUR]. Date : [DATE].

## Objectifs de la période

| Objectif | Résultat | Commentaire |
|---|---|---|
| [OBJECTIF 1] | [ATTEINT / PARTIEL / NON ATTEINT] | [COMMENTAIRE] |
| [OBJECTIF 2] | [ATTEINT / PARTIEL / NON ATTEINT] | [COMMENTAIRE] |

## Compétences observées

Qualité du travail : [OBSERVATIONS]. Fiabilité et respect des délais : [OBSERVATIONS]. Relation client et équipe : [OBSERVATIONS].

## Expression de la personne évaluée

[COMMENTAIRES DE LA PERSONNE ÉVALUÉE]

## Objectifs et besoins pour la période suivante

Objectifs : [OBJECTIFS SUIVANTS]. Formations souhaitées : [FORMATIONS]. Moyens nécessaires : [MOYENS].

## Règles

L'évaluation repose sur des critères objectifs liés aux fonctions. La personne évaluée en reçoit une copie et peut y ajouter ses observations. Pour un salarié, les entretiens obligatoires suivent leurs propres règles, notamment l'entretien de parcours professionnel, qui remplace l'entretien professionnel (Code du travail, article L6315-1, cité par Service-Public, fiche vérifiée le 01/10/2026) [RÉFÉRENCE À VÉRIFIER SUR LÉGIFRANCE].

${SIGNE_FICHE}`],
  ["BEL-13", "Fiche de suivi des compétences", "COMMUN", "recrutement", false, `
## Personne

Nom : [NOM]. Fonction : [FONCTION]. Date de mise à jour : [DATE].

## Compétences

| Compétence | Niveau actuel | Niveau visé | Preuve ou observation | Échéance |
|---|---|---|---|---|
| [COMPÉTENCE 1] | [DÉBUTANT / AUTONOME / EXPERT] | [NIVEAU VISÉ] | [PREUVE] | [ÉCHÉANCE] |
| [COMPÉTENCE 2] | [DÉBUTANT / AUTONOME / EXPERT] | [NIVEAU VISÉ] | [PREUVE] | [ÉCHÉANCE] |

## Habilitations et certifications

[HABILITATIONS, CERTIFICATIONS, DATES DE VALIDITÉ] — une habilitation expirée retire la mission correspondante jusqu'à renouvellement.

## Formations suivies et prévues

Suivies : [FORMATIONS SUIVIES]. Prévues : [FORMATIONS PRÉVUES].

${SIGNE_FICHE}`],
  ["BEL-14", "Fiche d'attribution des responsabilités", "COMMUN", "recrutement", false, `
## Objet

La présente fiche précise qui décide, qui exécute, qui est consulté et qui est informé pour chaque activité de [PÔLE OU ENTREPRISE]. Elle ne crée aucun droit en dehors de ceux accordés dans Bellaïa par la fondatrice ou la dirigeante concernée.

## Matrice des responsabilités

| Activité | Décide | Exécute | Consulté | Informé |
|---|---|---|---|---|
| [ACTIVITÉ 1] | [NOM] | [NOM] | [NOM] | [NOM] |
| [ACTIVITÉ 2] | [NOM] | [NOM] | [NOM] | [NOM] |

## Délégations particulières

Signature : [PERSONNES HABILITÉES ET LIMITES]. Engagement de dépenses : [PLAFOND ET PERSONNES]. Accès aux données financières : [PERSONNES AUTORISÉES]. Aucune délégation financière ou globale n'est présumée.

## Durée et révision

Valable du [DATE] jusqu'à révision. Toute modification est datée et conservée dans l'historique.

${SIGNE_FICHE}`],

  // ── Réservations et événements (4) ──
  ["BEL-15", "Demande de report", "COMMUN", "reservations", false, `
## Réservation concernée

Référence : [RÉFÉRENCE]. Prestation : [PRESTATION]. Date initiale : [DATE]. Lieu : [LIEU]. Client : [PARTIE B].

## Demande

Demandée par : [CLIENT / PRESTATAIRE]. Motif : [MOTIF DU REPORT]. Nouvelles dates proposées : [DATES PROPOSÉES].

## Conditions du report

Conditions prévues au contrat ou aux conditions générales : [CLAUSE DE REPORT APPLICABLE]. Frais éventuels : [MONTANT ET DEVISE OU « AUCUN »]. Les acomptes versés sont reportés sur la nouvelle date, sauf stipulation contraire : [STIPULATION]. Les droits impératifs du consommateur sont préservés [RÉFÉRENCE À VÉRIFIER SUR LÉGIFRANCE].

## Réponse

Décision : [ACCEPTÉ / REFUSÉ / CONTRE-PROPOSITION]. Nouvelle date retenue : [NOUVELLE DATE]. Motif en cas de refus : [MOTIF].

Fait à [VILLE], le [DATE].

[SIGNATURES]`],
  ["BEL-16", "Annulation", "COMMUN", "reservations", true, `
## Réservation concernée

Référence : [RÉFÉRENCE]. Prestation : [PRESTATION]. Date prévue : [DATE]. Client : [PARTIE B]. Prestataire : [PARTIE A].

## Notification d'annulation

Partie à l'origine : [CLIENT / PRESTATAIRE]. Date de notification : [DATE DE NOTIFICATION]. Motif (facultatif pour le client, sauf stipulation contraire) : [MOTIF].

## Conséquences financières

Sommes versées : [MONTANT ET DEVISE]. Conditions d'annulation applicables (contrat, conditions générales, politique d'annulation) : [CLAUSE APPLICABLE]. Montant remboursé : [MONTANT REMBOURSÉ]. Montant conservé et justification : [MONTANT CONSERVÉ ET MOTIF]. Délai et moyen de remboursement : [DÉLAI ET MOYEN].

Les droits impératifs du consommateur (droit de rétractation lorsqu'il s'applique, garanties légales) ne peuvent être réduits par ce document [RÉFÉRENCE À VÉRIFIER SUR LÉGIFRANCE]. Une annulation du fait du prestataire, hors force majeure, donne lieu au remboursement intégral des sommes versées, sans préjudice d'autres droits.

## Accusé de réception

Annulation enregistrée le [DATE D'ENREGISTREMENT] sous la référence [RÉFÉRENCE D'ANNULATION].

[SIGNATURES]`],
  ["BEL-17", "État des lieux", "COMMUN", "reservations", false, `
## Informations

Lieu ou matériel : [LIEU OU DÉSIGNATION DU MATÉRIEL]. Référence : [RÉFÉRENCE]. Type : [ENTRÉE / SORTIE]. Date et heure : [DATE] à [HEURE]. Présents : [PARTIE A] et [PARTIE B].

## Constat pièce par pièce ou élément par élément

| Élément | État constaté | Observations | Photo (référence) |
|---|---|---|---|
| [ÉLÉMENT 1] | [NEUF / BON / USAGÉ / DÉGRADÉ] | [OBSERVATIONS] | [RÉFÉRENCE PHOTO] |
| [ÉLÉMENT 2] | [NEUF / BON / USAGÉ / DÉGRADÉ] | [OBSERVATIONS] | [RÉFÉRENCE PHOTO] |

## Relevés

Compteurs éventuels : [RELEVÉS]. Clés ou badges remis : [NOMBRE ET DÉSIGNATION].

## Comparaison (état des lieux de sortie)

Différences avec l'entrée, hors usure normale : [DIFFÉRENCES]. Retenue envisagée sur le dépôt de garantie et justificatifs : [RETENUE ET JUSTIFICATIFS].

## Réserves

Réserves de [PARTIE B] : [RÉSERVES]. Le document est établi contradictoirement ; chaque partie en conserve un exemplaire.

Fait à [VILLE], le [DATE].

[SIGNATURES]`],
  ["BEL-18", "Fiche de préparation événementielle", "EVENTS", "reservations", false, `
## Événement

Nom : [NOM DE L'ÉVÉNEMENT]. Référence : [RÉFÉRENCE]. Date : [DATE]. Horaires : [HORAIRES]. Lieu : [LIEU]. Client : [PARTIE B]. Responsable : [RESPONSABLE DE L'ÉVÉNEMENT]. Nombre d'invités attendus : [NOMBRE D'INVITÉS].

## Public

Public : [TOUT PUBLIC / FAMILLES ET ENFANTS / ADULTES UNIQUEMENT]. Un événement réservé aux adultes n'accueille aucun mineur et n'est jamais présenté dans les supports destinés à la jeunesse ; contrôle de l'âge à l'entrée : [MODALITÉS].

## Rétroplanning

| Échéance | Tâche | Responsable | Statut |
|---|---|---|---|
| [DATE] | [TÂCHE] | [RESPONSABLE] | [À FAIRE / FAIT] |

## Logistique

Matériel : [LISTE DU MATÉRIEL ET FICHE DE REMISE]. Décoration : [DÉCORATION]. Traiteur et allergènes signalés : [TRAITEUR ET ALLERGÈNES]. Équipe sur place : [ÉQUIPE ET HORAIRES]. Transport et accès : [ACCÈS].

## Sécurité et autorisations

Capacité du lieu : [CAPACITÉ]. Assurance : [ASSURANCE]. Autorisations ou déclarations éventuelles (mairie, préfecture, SACEM…) : [AUTORISATIONS À VÉRIFIER — AUCUNE N'EST PRÉSUMÉE]. Contact d'urgence : [CONTACT D'URGENCE].

## Droit à l'image

Photographies ou vidéos prévues : [OUI / NON]. Autorisations recueillies : [AUTORISATIONS DE DROIT À L'IMAGE].

## Validation

Validée par le client le [DATE DE VALIDATION].

[SIGNATURES]`],

  // ── Documents juridiques (10) ──
  ["BEL-19", "Conditions générales de vente", "COMMUN", "juridique", true, `
## Article 1 — Vendeur

[ENTITÉ / NOM LÉGAL / SIRET / ADRESSE]. Forme juridique : [FORME JURIDIQUE]. Contact : [CONTACT CLIENT]. Mention TVA : [À VÉRIFIER SELON OPÉRATION ET TERRITOIRE].

## Article 2 — Champ d'application

Les présentes conditions s'appliquent aux ventes de [PRODUITS OU PRESTATIONS] conclues avec [CLIENTS CONSOMMATEURS / PROFESSIONNELS]. Les règles applicables aux consommateurs et aux professionnels diffèrent : à vérifier sur Légifrance et DGCCRF [RÉFÉRENCE À VÉRIFIER SUR LÉGIFRANCE].

## Article 3 — Commande

Étapes de la commande : [ÉTAPES]. Le contrat est conclu à [MOMENT DE LA CONCLUSION]. Une confirmation récapitulative est adressée au client.

## Article 4 — Prix

Les prix sont indiqués en [DEVISE], [TTC / HT], hors frais de livraison précisés avant validation. Les tarifs non validés ne sont pas publiés.

## Article 5 — Paiement

Moyens de paiement acceptés : [MOYENS DE PAIEMENT]. Acompte éventuel : [CONDITIONS D'ACOMPTE]. Les paiements en ligne sont traités par le prestataire de paiement de l'entreprise ; aucune donnée de carte n'est conservée par Bellaïa.

## Article 6 — Livraison ou exécution

Délai : [DÉLAI DE LIVRAISON OU D'EXÉCUTION]. Zone : [ZONE]. Retard : [CONSÉQUENCES DU RETARD SELON LA LOI].

## Article 7 — Droit de rétractation

Existence, délai, exceptions et modalités du droit de rétractation : [CLAUSE À RÉDIGER SELON LA NATURE DES PRODUITS OU PRESTATIONS] [RÉFÉRENCE À VÉRIFIER SUR LÉGIFRANCE]. Un formulaire de rétractation est mis à disposition lorsque le droit s'applique.

## Article 8 — Garanties légales

Le client bénéficie des garanties légales de conformité et des vices cachés dans les conditions prévues par la loi [RÉFÉRENCE À VÉRIFIER SUR LÉGIFRANCE].

## Article 9 — Annulation et remboursement

Voir la politique d'annulation et de remboursement : [LIEN OU ANNEXE].

## Article 10 — Données personnelles

${DONNEES}

## Article 11 — Réclamations et médiation

Réclamation : [CONTACT RÉCLAMATION]. Médiateur de la consommation : [NOM ET COORDONNÉES DU MÉDIATEUR À DÉSIGNER] — aucun médiateur n'est indiqué tant qu'il n'est pas réellement désigné.

## Article 12 — Droit applicable

${LITIGES}

Version du [DATE].`],
  ["BEL-20", "Conditions générales d'utilisation", "COMMUN", "juridique", true, `
## Article 1 — Objet

Les présentes conditions encadrent l'accès et l'utilisation de [NOM DU SERVICE OU DE L'APPLICATION], édité par [ENTITÉ / NOM LÉGAL / SIRET / ADRESSE].

## Article 2 — Accès et compte

L'accès à certains espaces nécessite un compte personnel. L'utilisateur garantit l'exactitude des informations fournies et protège ses identifiants ; l'éditeur ne demande jamais de mot de passe par message. Conditions d'âge : [ÂGE MINIMAL ET CONSENTEMENT PARENTAL À VÉRIFIER].

## Article 3 — Espaces réservés aux adultes

Les espaces et contenus réservés aux personnes majeures sont accessibles uniquement après vérification de l'âge [MODALITÉS DE VÉRIFICATION À VÉRIFIER SELON LA RÉGLEMENTATION] et restent strictement séparés des espaces destinés à la jeunesse. Aucun mineur n'y a accès.

## Article 4 — Règles d'utilisation

Sont interdits : les contenus illicites, haineux, harcelants ou portant atteinte à la vie privée ; l'usurpation d'identité ; toute tentative d'accès non autorisé. Le règlement des espaces communautaires et la charte de modération s'appliquent.

## Article 5 — Contenus publiés par les utilisateurs

L'utilisateur reste titulaire de ses contenus et accorde à l'éditeur une autorisation limitée à [ÉTENDUE DE LA LICENCE] pour les besoins du service. Signalement d'un contenu : [MOYEN DE SIGNALEMENT].

## Article 6 — Propriété intellectuelle

Les éléments du service (textes, illustrations, marques, logiciels) sont protégés ; toute reproduction non autorisée est interdite.

## Article 7 — Responsabilité et disponibilité

Le service est fourni avec diligence ; des interruptions peuvent intervenir pour maintenance. Limites de responsabilité : [CLAUSE À ADAPTER SELON LE PUBLIC].

## Article 8 — Suspension et suppression du compte

En cas de manquement, le compte peut être suspendu après information de l'utilisateur, sauf urgence. L'utilisateur peut supprimer son compte à tout moment depuis [CHEMIN DANS L'APPLICATION].

## Article 9 — Données personnelles

${DONNEES}

## Article 10 — Modification et droit applicable

Les utilisateurs sont informés de toute modification significative. ${LITIGES}

Version du [DATE].`],
  ["BEL-21", "Politique de confidentialité", "COMMUN", "juridique", true, `
## 1. Responsable du traitement

[ENTITÉ / NOM LÉGAL / SIRET / ADRESSE]. Contact pour les données personnelles : [CONTACT DONNÉES PERSONNELLES]. Délégué à la protection des données : [NOM OU « NON DÉSIGNÉ »].

## 2. Données traitées, finalités et bases légales

| Finalité | Données | Base légale (article 6 du RGPD) | Durée de conservation |
|---|---|---|---|
| [FINALITÉ 1] | [CATÉGORIES DE DONNÉES] | [CONTRAT / OBLIGATION LÉGALE / CONSENTEMENT / INTÉRÊT LÉGITIME] | [DURÉE À VÉRIFIER (CNIL)] |
| [FINALITÉ 2] | [CATÉGORIES DE DONNÉES] | [BASE LÉGALE] | [DURÉE] |

## 3. Destinataires

[DESTINATAIRES ET SOUS-TRAITANTS : HÉBERGEMENT, PAIEMENT, MESSAGERIE]. Les données d'une entreprise ne sont jamais communiquées à une autre entreprise utilisant Bellaïa.

## 4. Transferts hors de l'Union européenne

[TRANSFERTS ÉVENTUELS ET GARANTIES APPLICABLES].

## 5. Vos droits

Vous disposez des droits d'accès, de rectification, d'effacement, de limitation, de portabilité et d'opposition (articles 15 à 21 du RGPD), ainsi que du droit de retirer votre consentement à tout moment (article 7, paragraphe 3, du RGPD) et de définir des directives sur le sort de vos données après votre décès [RÉFÉRENCE À VÉRIFIER SUR LÉGIFRANCE]. Demande : [CONTACT DONNÉES PERSONNELLES] ou formulaire d'exercice des droits. Vous pouvez introduire une réclamation auprès de la CNIL.

## 6. Mineurs

Les données de mineurs sont traitées avec des garanties renforcées ; âge du consentement numérique et accord parental : [RÈGLES À VÉRIFIER (CNIL)]. Aucun mineur n'accède aux espaces réservés aux adultes.

## 7. Sécurité

Mesures : chiffrement des échanges, contrôle des accès par rôle, journalisation, sauvegardes : [MESURES COMPLÉMENTAIRES].

## 8. Cookies

Voir la politique de cookies : [LIEN].

Mise à jour du [DATE].`],
  ["BEL-22", "Politique de cookies", "COMMUN", "juridique", true, `
## 1. Qu'est-ce qu'un traceur ?

Un cookie ou traceur est un fichier ou un identifiant lu ou déposé sur votre appareil lors de la consultation de [NOM DU SITE OU DE L'APPLICATION], édité par [PARTIE A].

## 2. Règle applicable

Les traceurs non strictement nécessaires au service exigent votre consentement préalable, libre et révocable (article 82 de la loi Informatique et Libertés et lignes directrices de la CNIL, à revérifier avant publication).

## 3. Traceurs utilisés

| Nom | Émetteur | Finalité | Durée | Consentement requis |
|---|---|---|---|---|
| [NOM DU TRACEUR] | [ÉMETTEUR] | [FINALITÉ] | [DURÉE] | [OUI / NON (STRICTEMENT NÉCESSAIRE)] |

Cette liste reflète les traceurs réellement déposés, relevés le [DATE] ; elle est mise à jour à chaque changement.

## 4. Gérer vos choix

Accepter, refuser ou personnaliser : [MOYEN D'ACCÈS AU GESTIONNAIRE DE CONSENTEMENT]. Refuser doit être aussi simple qu'accepter. Durée de conservation du choix : [DURÉE À VÉRIFIER (CNIL)].

## 5. Contact

[CONTACT DONNÉES PERSONNELLES].`],
  ["BEL-23", "Formulaire de rétractation", "COMMUN", "juridique", true, `
## Avant d'utiliser ce formulaire

Ce formulaire ne s'utilise que si le droit de rétractation s'applique au contrat (vente à distance ou hors établissement, hors exceptions légales). Délai, point de départ et exceptions : [À VÉRIFIER SUR LÉGIFRANCE SELON LA NATURE DU CONTRAT]. La reproduction du modèle officiel de formulaire figurant dans le Code de la consommation est à vérifier avant publication [RÉFÉRENCE À VÉRIFIER SUR LÉGIFRANCE].

## Formulaire

(Veuillez compléter et renvoyer le présent formulaire uniquement si vous souhaitez vous rétracter du contrat.)

À l'attention de [ENTITÉ / NOM LÉGAL / SIRET / ADRESSE], [CONTACT CLIENT] :

Je vous notifie par la présente ma rétractation du contrat portant sur la vente du bien ou la prestation de services ci-dessous :

- Commandé le : [DATE DE COMMANDE] / reçu le : [DATE DE RÉCEPTION]
- Référence de la commande : [RÉFÉRENCE]
- Nom du consommateur : [NOM DU CONSOMMATEUR]
- Adresse du consommateur : [ADRESSE DU CONSOMMATEUR]
- Date : [DATE]

Signature du consommateur (uniquement en cas de notification sur papier) :

[SIGNATURES]`],
  ["BEL-24", "Politique d'annulation et de remboursement", "COMMUN", "juridique", true, `
## 1. Champ d'application

La présente politique s'applique aux réservations et commandes de [PRODUITS OU PRESTATIONS] auprès de [PARTIE A]. Elle complète les conditions générales de vente et ne réduit aucun droit impératif du consommateur [RÉFÉRENCE À VÉRIFIER SUR LÉGIFRANCE].

## 2. Annulation par le client

| Délai avant la date prévue | Montant remboursé |
|---|---|
| [DÉLAI 1] | [POURCENTAGE OU MONTANT] |
| [DÉLAI 2] | [POURCENTAGE OU MONTANT] |

Les produits réalisés sur mesure ou personnalisés suivent les règles particulières suivantes : [RÈGLES].

## 3. Report

Un report peut être demandé jusqu'à [DÉLAI DE DEMANDE DE REPORT], dans la limite des disponibilités, selon la fiche « Demande de report ».

## 4. Annulation par l'entreprise

En cas d'annulation du fait de l'entreprise, hors force majeure, le client est remboursé intégralement des sommes versées dans le délai de [DÉLAI DE REMBOURSEMENT], ou se voit proposer un report qu'il est libre de refuser.

## 5. Modalités de remboursement

Remboursement par le moyen de paiement initial, sauf accord exprès du client. Les frais du prestataire de paiement : [TRAITEMENT DES FRAIS]. Aucun remboursement n'est déclenché sans vérification de l'opération d'origine.

## 6. Contact

[CONTACT CLIENT]. Version du [DATE].`],
  ["BEL-25", "Registre des traitements de données", "COMMUN", "juridique", true, `
## Objet

Registre tenu au titre de l'article 30 du RGPD (à revérifier avant usage) par [ENTITÉ / NOM LÉGAL / SIRET / ADRESSE]. Responsable : [RESPONSABLE DU REGISTRE]. Mise à jour : [DATE]. Un registre distinct est tenu par chaque entreprise utilisant Bellaïa.

## Fiche de traitement (une par traitement)

- Nom du traitement : [NOM DU TRAITEMENT]
- Finalité(s) : [FINALITÉS]
- Base légale : [BASE LÉGALE (ARTICLE 6 DU RGPD)]
- Catégories de personnes concernées : [PERSONNES CONCERNÉES]
- Catégories de données : [CATÉGORIES DE DONNÉES]
- Données sensibles (article 9 du RGPD) : [OUI / NON ET JUSTIFICATION]
- Destinataires : [DESTINATAIRES]
- Sous-traitants : [SOUS-TRAITANTS ET CONTRATS]
- Transferts hors Union européenne : [TRANSFERTS ET GARANTIES]
- Durées de conservation : [DURÉES À VÉRIFIER (CNIL)]
- Mesures de sécurité : [MESURES TECHNIQUES ET ORGANISATIONNELLES]
- Analyse d'impact nécessaire : [OUI / NON ET MOTIF]

## Historique des modifications

| Date | Modification | Par |
|---|---|---|
| [DATE] | [MODIFICATION] | [AUTEUR] |`],
  ["BEL-26", "Formulaire d'exercice des droits RGPD", "COMMUN", "juridique", true, `
## Destinataire

[ENTITÉ / NOM LÉGAL / SIRET / ADRESSE] — [CONTACT DONNÉES PERSONNELLES].

## Votre identité

Nom et prénom : [NOM ET PRÉNOM]. Adresse électronique : [ADRESSE ÉLECTRONIQUE]. Une pièce justificative n'est demandée qu'en cas de doute raisonnable sur votre identité.

## Droit exercé (articles 15 à 21 du RGPD ; retrait du consentement : article 7, paragraphe 3)

- [ ] Accès à mes données
- [ ] Rectification
- [ ] Effacement
- [ ] Limitation du traitement
- [ ] Portabilité
- [ ] Opposition
- [ ] Retrait de mon consentement

Précisions : [PRÉCISIONS SUR LA DEMANDE].

## Traitement de la demande (réservé à l'entreprise)

Reçue le [DATE DE RÉCEPTION]. Réponse au plus tard dans le délai prévu à l'article 12, paragraphe 3, du RGPD : un mois à compter de la réception de la demande, prolongeable de deux mois compte tenu de la complexité et du nombre de demandes, la personne étant informée de la prolongation et de ses motifs dans le premier mois (texte vérifié le 30/11/2026 dans la reproduction publiée par la CNIL) : [DATE LIMITE]. Réponse apportée le [DATE DE RÉPONSE] : [RÉPONSE]. En cas de refus, motif et voies de recours (réclamation auprès de la CNIL) : [MOTIF].

Fait le [DATE].

[SIGNATURES]`],
  ["BEL-27", "Charte de modération", "COMMUN", "juridique", true, `
## 1. Objet

La présente charte décrit comment [PARTIE A] modère les contenus et échanges publiés dans [ESPACES CONCERNÉS].

## 2. Contenus retirés

Contenus manifestement illicites, haineux ou discriminatoires, harcèlement, atteintes à la vie privée ou au droit à l'image, usurpation d'identité, spam, contenus sexuels hors des espaces adultes autorisés, et tout contenu sexuel impliquant ou visant des mineurs, signalé sans délai aux autorités compétentes [RÉFÉRENCE À VÉRIFIER SUR LÉGIFRANCE].

## 3. Séparation des publics

Les espaces destinés à la jeunesse et les espaces réservés aux adultes sont strictement séparés ; un contenu adulte publié dans un espace jeunesse est retiré immédiatement et le compte suspendu.

## 4. Signalement

Tout utilisateur peut signaler un contenu par [MOYEN DE SIGNALEMENT]. Le signalement est examiné dans le délai de [DÉLAI D'EXAMEN].

## 5. Mesures graduées

Avertissement, retrait du contenu, suspension temporaire, exclusion définitive. Chaque mesure est motivée, datée et consignée dans le journal de modération.

## 6. Contestation

L'utilisateur peut contester une décision auprès de [CONTACT DE RECOURS] dans le délai de [DÉLAI DE CONTESTATION] ; la décision est réexaminée par une personne différente lorsque c'est possible.

## 7. Modérateurs

Les modérateurs sont désignés par [PARTIE A], tenus à la confidentialité et n'accèdent qu'aux contenus nécessaires à leur mission.

Version du [DATE].`],
  ["BEL-28", "Règlement des espaces communautaires", "COMMUN", "juridique", true, `
## 1. Bienvenue

Les espaces communautaires de [NOM DU SERVICE] permettent d'échanger dans le respect de chacun. En y participant, vous acceptez le présent règlement et la charte de modération.

## 2. Accès

Espaces ouverts : [LISTE DES ESPACES]. Âge minimal : [ÂGE MINIMAL]. Espaces réservés aux adultes : accès après vérification de l'âge, sans aucun lien depuis les espaces jeunesse.

## 3. Règles de conduite

- Respecter les autres membres, leurs opinions et leurs limites.
- Ne publier que des contenus dont vous détenez les droits.
- Ne jamais partager les données personnelles d'autrui sans son accord, ni de photo d'une personne identifiable sans autorisation.
- Pas de publicité ni de sollicitation commerciale sans autorisation.
- Signaler tout comportement dangereux ou inapproprié.

## 4. Confidentialité des échanges

Ce qui est partagé dans un espace privé y reste ; captures et diffusions externes sont interdites sans l'accord des personnes concernées.

## 5. Sanctions

Les manquements donnent lieu aux mesures prévues par la charte de modération.

## 6. Contact

[CONTACT DE LA COMMUNAUTÉ]. Version du [DATE].`],
];

export const MODELES_BELLAIA: Modele[] = DEFS.map(m);
