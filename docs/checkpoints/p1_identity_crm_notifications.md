# Checkpoint : priorité 1 (Identity, CRM, notifications, voix)

Dernière mise à jour : 15/12/2026 (après-midi). **En production : P1-A (097e54b), D1 + complément (62c5794), 0174, 0169, P1-B (07beacf).** Ordre fixé par la fondatrice : Identity, CRM, notifications, puis voix et mémoire.

## Fait (branche `claude/session-sdcuy0`, non déployé)

| Livrable | Commits | Unitaires | Simulateur iPhone 13 |
|---|---|---|---|
| Voix : conversation continue, « non compris » distinct d'une panne | 35b099d, e53a069 | conversation 42/42, intentions 46/46 | conversation 11/11 ; voix 21/21, Signature 23/23, facture vocale 6/6 |
| CRM : onglet 360° (documents, commandes, rendez-vous, rôles), aucune fusion | 0837c6c | fiche 360° 21/21 | 12/12 |
| Centre universel des notifications (sans migration) | 18e4f91 | centre 22/22 | 15/15 |

- Captures :
  - `docs/assistant/captures/conversation_0*.png` ;
  - `docs/crm/captures/crm360_0*.png` ;
  - `docs/notifications/captures/cn_01_centre.png`.
- Fiche du lot : `docs/deploiement/LOT_P1A.md`.
- Paquet `lot-p1a` : copie de main et 4 cherry-picks, tsc 0, unitaires OK. Sur le paquet : build OK ; simulateur conversation 11/11, CRM 360° 12/12, notifications 15/15, voix 21/21, Signature 23/23, facture vocale 6/6.

## Identity (L5)

- Code prêt sur la branche :
  - complétion du profil ;
  - statuts distincts (37/37) ;
  - route d'inscription corrigée.
- Migration 0169 prête :
  - testée sur bellaia-test, avec retour arrière ;
  - recopie fidèle de la date de naissance, sans jamais la valider comme preuve d'âge ;
  - rattrapage tracé, identifiants inchangés.
- **Demande une validation distincte** (lot P1-B).

## Reste à faire (après les mises en production du 15/12)

1. Recette iPhone : voix (« Fais-moi le point » puis « Continue »), fiche d'Audélise → 360° et « Créer une facture », Notifications, complétion d'un profil incomplet.
2. Preuve réelle de la route `/api/admin/clients` : trace anonyme dans le journal Vercel dès la première ouverture d'un document lié (journal conservé 1 h).
3. Notifications V2 (statuts créée/envoyée/reçue/lue/traitée, préférences, consentements, rappels, push, lecture vocale) : migration à préparer, GO distinct.
4. Fiche cliente : commande, rendez-vous, message, fidélité, actions en attente ; puis accès vocal.
5. P2 : atelier pédagogique (0159) et 117 fiches GS-CP.

## Historique : reste à faire (avant le 15/12 après-midi)

1. GO P1-A, puis déploiement, vérification de la version servie et recette iPhone.
2. GO distinct pour 0169 et le lot P1-B (Identity).
3. Migration « notifications v2 » : statut traité, pôle, canal, préférences. Puis consentements par finalité et par canal.
4. Mémoire conversationnelle : rattacher le fil aux souvenirs validés (pas de mémorisation automatique).
5. P2 : atelier pédagogique et 117 fiches GS-CP.

## Blocages

- Aucun technique.
- Production : GO de la fondatrice requis (P1-A code seul ; P1-B avec 0169).
