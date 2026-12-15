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

## 15/12/2026 — Actions depuis la fiche cliente (branche, non déployé)
- Fichiers : `src/modules/crm/actionsFiche.ts` (règles pures), `ActionsFiche.tsx` (écran), `fiche360.ts` (source agenda `[crm:<id>]`, compteur de brouillons, devis en brouillon exclus de « en attente de réponse »), `Fiche360.tsx` (panneau intégré, rechargement discret), `ClientCenter.tsx` (bouton « Créer une commande » = bon de commande).
- Fonctions : actions en attente (reste à régler, devis envoyés, brouillons, rendez-vous, commandes, fiche à compléter) ; message préparé (relance, devis, confirmation RDV, remerciement) copié / WhatsApp texte seul / Mail, **jamais envoyé automatiquement** ; rendez-vous inscrit dans `calendar_events` (heure de Cayenne, repère CRM, sans `client_id` hérité) ; fidélité affichée « pas encore activé » (aucune table de points en base, aucun solde inventé).
- Tests : t_actions_fiche 16/16, t_fiche360 23/23, t_coordonnees_client 34/34, tsc 0, build OK, simulateur iPhone 13 t_crm_360 26/26 (capture `docs/crm/captures/crm360_05_actions.png`).
- Déploiement : nouveau périmètre → lot + GO requis (aucune migration).
- Prochaine action : commandes vocales intermodules (« prépare une relance pour X », « programme un rendez-vous avec X »).

## 15/12/2026 — Commandes vocales intermodules « fiche cliente » (branche, non déployé)
- Fichiers : `src/modules/crm/voixFiche.ts` (analyse pure : message, rendez-vous, ouverture de fiche ; dates/heures de Cayenne ; correspondance de fiches sans fusion), `assistant/intentions.ts` (branchement avant les actions sensibles + groupe d'aide « Fiche cliente »), `assistant/cerveau.ts` (réponse parlée), `crm/ClientCenter.tsx` (réception : fiche unique ouverte, homonymes → choix, inconnue → signalée, rien créé), `Fiche360.tsx` / `ActionsFiche.tsx` (préremplissage + bandeau « rien envoyé ni enregistré »).
- Exemples : « prépare un message de relance pour Camille », « programme un rendez-vous avec Camille demain à 10 h 30 pour un essayage », « ouvre la fiche d'Audélise », « actions en attente pour Audélise ».
- « Envoie un message à … » reste une action non exécutée par la voix.
- Tests : t_voix_fiche 26/26 ; non-régression t_assistant_intentions 46/46, t_conversation 42/42, t_guardian 53/53, t_facturation_vocale 22/22, t_demande_facture 17/17, t_voix 113/113, t_voix_espace 29/29, t_moteur_interne 73/73 ; tsc 0 ; build OK ; simulateur iPhone 13 t_voix_fiche 13/13 et t_crm_360 26/26 (captures `docs/crm/captures/voix_fiche_0*.png`).
- Prochaine action : brief vocal quotidien (actions en attente des fiches), puis livrables visuels jeux/éditions.

## 15/12/2026 — Brief quotidien : relances clientes (branche, non déployé)
- `src/modules/autopilot/brief.ts` : 14e lecture `factures_dues` (factures numérotées ni payées, ni annulées, ni brouillon). Elles sont regroupées par cliente dans « Ce que Bellaïa peut préparer ». Une échéance dépassée passe en urgent. Chaque ligne donne la phrase vocale à dire (« prépare un message de relance pour … »), qui ouvre la fiche avec le message préparé.
- Si cette lecture échoue, le brief le signale ; il n'affiche jamais « rien à relancer ».
- Tests : t_brief 33/33, t_brief_serveur 24/24, tsc 0.
