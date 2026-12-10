# Bellaïa POS — Caisse & Encaissements : cadrage et état (10/12/2026)

## État réel

| Élément | État |
|---|---|
| Moteur de caisse (`src/lib/pos/caisse.ts`) : totaux, remises, règlements mixtes, acomptes, monnaie à rendre, plafond espèces, comptage des billets et pièces, journal sans modification possible (contre-opérations, chaîne d'empreintes), situation et clôture avec écart justifié, CA par catégorie hors dépôts bancaires | **Développé · testé** (unitaires 30/30) · non déployé |
| Interface tactile de caisse (Signature) | Non commencée |
| Tables (caisses, sessions, journal, ventes, lignes, règlements), droits RLS (caissier ou vendeur sans accès aux finances globales), caisse Vil'Dor indépendante | Non commencées ; **migration à préparer puis à tester sur bellaia-test** |
| Raccordement à la facturation (moteur Documents), aux stocks, au CRM et au livre des recettes | Non commencé ; les moteurs existants seront réutilisés |
| Carte, Apple Pay et Google Pay, liens de paiement | Selon le prestataire de chaque entreprise (SumUp par entreprise : migration 0149, non appliquée). Jamais annoncés comme actifs sans configuration |
| Paiement fractionné ou différé (Alma, Klarna, Scalapay) | Contrat et agrément de chaque prestataire nécessaires : **dépense et engagement, accord de la fondatrice requis** |
| Caisse hors connexion | Étude seulement ; jamais annoncée comme disponible avant validation |

## Conformité (voir `docs/administratif/FISCALITE_GUYANE.md`)

- **Principes appliqués par conception** : inaltérabilité, sécurisation, conservation, archivage. Bellaïa POS n'est **ni certifié, ni présenté comme conforme**.
- **Obligation de logiciel certifié (article 286 du CGI)** : son application en Guyane, où la TVA n'est pas applicable, est à confirmer par le comptable.
- **Plafond espèces de 1 000 €** : appliqué par défaut.
- **Remise d'espèces en banque** : mouvement de trésorerie, jamais du chiffre d'affaires. C'est garanti par le moteur et testé.

## Phases réalistes

1. **Avant le 15/12** (sans dépense) :
   - migration POS préparée et testée sur base jetable puis sur bellaia-test ;
   - interface de caisse en préversion, avec espèces, virement, chèque, ticket PDF et journal ;
   - mise en production uniquement sur votre GO.
2. **Après le 15/12** : carte bancaire via SumUp par entreprise (après 0149 et votre test réel), multi-caisses, rapprochements, rapports mensuels.
3. **Plus tard, sur décision** : paiement fractionné (contrats), caisse hors connexion (après étude et validation).

**Non réalisable d'ici le 15/12** : paiement fractionné (contrats tiers), certification, mode hors connexion validé.
