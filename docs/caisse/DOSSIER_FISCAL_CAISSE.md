# Bellaïa Caisse : dossier fiscal (mis à jour le 11/12/2026)

> **Statut : questions ouvertes.** Ce dossier ne tranche aucun point juridique. Il rassemble :
> - les références transmises par la fondatrice ;
> - ce que fait réellement le logiciel ;
> - les questions à faire confirmer **par écrit** par l'expert-comptable ou le service des impôts des entreprises (SIE).
>
> **Aucun encaissement réel en production** n'est autorisé à ce jour : la caisse est verrouillée en mode entraînement en production.
>
> **Aucune dépense de certification** ne sera engagée sans l'accord de la fondatrice.

## 1. Références transmises par la fondatrice (11/12/2026)

La fondatrice indique que ChatGPT a vérifié ces textes. Ils n'ont pas été relus ici dans leur version officielle : chacun doit être confirmé par le professionnel consulté, avec sa date de version.

| Référence | Objet indiqué | Point à confirmer |
|---|---|---|
| BOFiP **BOI-CF-COM-20-60** du 25/03/2026 | Contrôle et sanctions des obligations liées aux logiciels et systèmes de caisse | Sanctions applicables à une entreprise établie en Guyane, et conditions de leur application |
| BOFiP **BOI-TVA-DECLA-30-10-30** du 25/03/2026 | Obligation d'utiliser un logiciel ou système de caisse sécurisé (inaltérabilité, sécurisation, conservation, archivage) et justificatifs admis | Champ d'application : assujettis à la TVA réalisant des ventes à des particuliers |
| **Article 294 du CGI** | Guyane : la TVA n'y est provisoirement pas applicable | Conséquence pour l'obligation de caisse sécurisée et pour les mentions du ticket |
| **Article 125 de la loi de finances pour 2026** | Rétablit la possibilité d'une **attestation individuelle de l'éditeur** comme justificatif | Date d'effet, forme de l'attestation, possibilité pour un éditeur qui développe son propre logiciel |

## 2. Ce que fait le logiciel aujourd'hui (constaté dans le code et testé)

### Enregistrement et traçabilité
- **Ventes en ajout seul.** Une vente ne peut être ni modifiée ni supprimée. Une annulation est une vente inverse, justifiée et liée à l'originale.
- **Une annulation au plus.** Une vente ne peut être annulée qu'une fois, et une annulation ne s'annule pas.
- **Chaînage par empreinte SHA-256.** Chaque vente est chaînée à la précédente du même pôle, avec un verrou contre les écritures simultanées (migration 0165).
- **Sessions de caisse.** Ouverture avec fonds de caisse, puis clôture qui calcule le montant attendu et l'écart (juste, excédent ou manquant). Une seule session ouverte par pôle.
- **Numérotation continue par jour.** Format `C-AAAAMMJJ-NNNN`.

### Ticket
- **Mention obligatoire.** Chaque ticket porte : « Justificatif de vente — logiciel de caisse non certifié (pas d'attestation NF525). Ne vaut pas facture. »
- **TVA.** Le ticket n'affiche **aucun montant de TVA** tant que le régime n'est pas confirmé. Il indique « Régime de TVA à confirmer (Guyane — art. 294 du CGI) ».
- **Régimes déjà préparés** (un réglage les active après confirmation écrite) :
  - « TVA non applicable — art. 294 du CGI » ;
  - TVA par taux, selon les fiches articles.

### Mode entraînement
- **Fonctionnement.** Il n'enregistre rien : ni vente, ni stock, ni comptabilité, ni fidélité, ni chiffre d'affaires.
- **Signalement.** Un bandeau « MODE ENTRAÎNEMENT » le signale en permanence.
- **En production, il est forcé** tant que la fondatrice n'a pas donné son GO.

### Ce qui n'existe pas encore
- **Certification.** Ni NF525 ni attestation d'éditeur.
- **Archivage fiscal.** Pas encore de clôtures périodiques mensuelles et annuelles, ni d'archives signées exportables.
- **Facture.** Il n'y a pas encore de facture générée depuis la caisse.

## 3. Questions à poser (reprises dans la demande écrite)

1. **Obligation applicable ?** Une entreprise établie en Guyane, où la TVA n'est provisoirement pas applicable (art. 294 du CGI), est-elle soumise à l'obligation d'utiliser un logiciel de caisse sécurisé, au sens de BOI-TVA-DECLA-30-10-30 ?
2. **Mention sur les tickets et factures.** Quelle mention doit figurer ?
   - « TVA non applicable — art. 294 du CGI » ;
   - ou une autre formulation ;
   - ou aucune.
3. **Justificatif accepté.** Si l'obligation s'applique, quel justificatif est accepté depuis l'article 125 de la loi de finances pour 2026 ?
   - certificat d'un organisme accrédité ;
   - ou attestation individuelle de l'éditeur.
   - Une entreprise qui développe son propre logiciel peut-elle établir cette attestation ? Sous quelles conditions ?
4. **Exigences à respecter.** Quelles exigences techniques minimales l'attestation doit-elle couvrir : inaltérabilité, sécurisation, conservation, archivage ? Les dispositifs du § 2 sont-ils suffisants, ou que manque-t-il ?
5. **Activités concernées.** Quelles activités sont concernées : restauration, boutique, événements, prestations ? La réponse diffère-t-elle selon l'entreprise ou le pôle ?
6. **En attendant.** Quelle conduite tenir d'ici la réponse ? Par exemple, encaisser uniquement avec un terminal de paiement certifié et un registre papier.

## 4. Décisions qui en dépendent

| Réponse attendue | Effet dans Bellaïa |
|---|---|
| Régime de TVA | Réglage du ticket : `a_confirmer` → `non_applicable_294` ou `appliquee` |
| Obligation de caisse sécurisée oui ou non | GO encaissements réels possible, ou préparation de l'attestation et de l'archivage avant tout GO |
| Attestation d'éditeur admise | Rédaction du dossier technique de l'attestation, sans dépense. Une certification payante n'est envisagée qu'avec l'accord de la fondatrice |

Demande écrite prête à envoyer : `docs/caisse/DEMANDE_CONFIRMATION_SIE_COMPTABLE.md`.
