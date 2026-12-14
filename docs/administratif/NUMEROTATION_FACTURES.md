# Numérotation des factures : registre des séries et proposition (14/12/2026)

Ce document ne contient aucune donnée personnelle : il figure dans le dépôt public.

## 1. Séries constatées

| Série | Source | État vérifié |
|---|---|---|
| `FAC-AAAA-NNNN`, `FAA-…`, `AV-…` | Moteur Bellaïa : fonction `bellaia_numeroter_piece`, migration 0108 | Aucun numéro attribué. Le compteur est vide en production. |
| `BF000NN` | Ancienne série (outil antérieur) | Seul `BF00004` est mentionné : client Bella'Food, 85 €, émission annoncée le 06/12/2026. Aucun original n'a été retrouvé, ni en base, ni dans le dépôt, ni sur le Drive connecté. `BF00001` à `BF00003` sont inconnues et ne doivent pas être recréées. |

## 2. Règle de numérotation

Article 242 nonies A de l'annexe II du CGI : chaque facture porte un numéro unique, fondé sur une séquence chronologique et continue. L'administration admet des séries distinctes lorsque les conditions d'exploitation le justifient. Exemples : des activités ou des établissements distincts.

**À confirmer avec le comptable** : le choix entre une série commune et des séries par pôle, et le traitement de la série BF.

## 3. Proposition

1. **Ne pas ouvrir définitivement la série Bellaïa** avant d'avoir clarifié la série BF :
   - si BF00001 à BF00004 ont été émises, importer leurs originaux en « archive ». Leur numéro d'origine est conservé tel quel ; aucun compteur Bellaïa n'est consommé ;
   - noter la date de bascule dans le registre (dernière BF → première FAC).
2. **Option A (recommandée pour une EI)** : une série commune `FAC-AAAA-NNNN` pour Bella'Studio. Le pôle figure sur la facture (nom commercial et logo), mais pas dans le numéro. C'est la solution la plus simple pour garantir la continuité.
3. **Option B** : des séries par pôle (par exemple `FAC-ODY-2026-0001`), seulement si le comptable confirme qu'elles sont justifiées. Elle demande une petite évolution du moteur, soumise à décision.

## 4. Garanties en place

| Garantie | Mécanisme | État |
|---|---|---|
| Numéro attribué par le serveur, à l'émission seulement | Le brouillon n'a pas de numéro ; la route `/api/admin/pieces/valider` appelle `bellaia_numeroter_piece` | En production (lot F1) |
| Aucun doublon | Colonne `numero` unique ; compteur incrémenté de façon atomique ; un document déjà numéroté renvoie son numéro | En production (0108) |
| Contrôles avant émission : champs obligatoires, Guardian, date réelle, chronologie | Route serveur | En production (lot F1) |
| Mêmes contrôles dans la base, sans contournement possible | Migration 0173 | **Proposée**, testée 12/12 sur base jetable, non appliquée |
| Validations simultanées | Verrou de ligne (0108) ; verrou par série et par année (0173) | Partiel en production ; complet avec 0173 |
| Facture émise verrouillée | Trigger `bellaia_pieces_controle` | En production (0108) |
| Correction | Avoir (« Créer à partir de ce document » → Avoir) | En production |
| Import des anciennes factures sans changer leur numéro | « Importer des factures PDF » → archive | En production (lot F1) |
| Registre par année et par entreprise, séries, trous, export CSV | Onglet « Registre des factures » | En production (lot F1) |

## 5. Vil'Dor Pâtisse

Vil'Dor Pâtisse est une entreprise indépendante, celle d'Elsa. Elle a son propre compte de paiement et ses données financières sont séparées.

Ses factures ne doivent jamais reprendre l'identité légale ni le SIRET de Bella'Studio, ni sa numérotation. Le pôle n'est donc pas ajouté au module de la fondatrice.

Son modèle doit être alimenté par les mentions légales validées de Vil'Dor et rester dans son espace.
