# Lot P1-A : conversation vocale, fiche client 360°, centre des notifications (code seul, sans migration)

Préparé le 15/12/2026. Statut : **développé et testé (unitaires + simulateur)**. Non déployé, non validé sur iPhone physique.

- **Décision demandée** : GO PRODUCTION, code seul.
  - Aucune migration, aucune nouvelle dépendance, aucun changement de droits ni de données.
  - Tout est en lecture seule, sauf « Marquer lue » sur une alerte. Cette écriture existait déjà, sur la colonne `lu` de `bellaia_notifications`.

## Inclus

1. **Bellaïa Voice : conversation continue.** Exigences du dossier de corrections P1 Voice et de la capture IMG_4162.
   - Relances sur la dernière réponse :
     - « Détaille », « Continue », « Répète » ;
     - « Commence par les commandes » ;
     - « Et les stocks ? » ;
     - « Parle-moi des missions ».
   - Le fil de la conversation est gardé 10 minutes, sur l'écran seulement. Il n'est ni enregistré ni envoyé.
   - Les réponses tirées du fil sont datées : « données lues à 08 h 31 ».
   - **Demande non comprise ≠ panne.**
     - Une demande non comprise n'affiche plus « ERREUR ». Le message de budget a disparu. Des exemples sont proposés.
     - Une vraie panne est nommée : « hors ligne », « serveur sans réponse », « session expirée » ou « erreur interne ». Elle n'est jamais présentée comme une incompréhension.
   - Nouvelles formules reconnues :
     - « Comment se passe la journée ? » et « Où en est-on ? » (lancent le brief) ;
     - « Merci Bellaïa » et « Parfait, merci » ;
     - l'appel en fin de phrase (« Continue Bellaïa », « Belaya »).
   - Catalogue « Que sais-tu faire ? » mis à jour. La facturation vocale y est décrite telle qu'elle est déployée en F3.
2. **CRM : onglet 360° de la fiche personne**, en lecture seule.
   - Documents commerciaux :
     - émis, réglé (statut « payé » uniquement) et reste à régler ;
     - brouillons comptés à part ;
     - devis en attente.
   - Commandes, rendez-vous, comptes et rôles liés (compte client, fiche hôte BSH).
   - Rapprochement en trois niveaux :
     - **lien** : identifiant explicite ;
     - **contact** : même téléphone ou courriel, avec équivalence +594 / 0694 ;
     - **nom** : prénom ET nom, toujours marqué « à vérifier ».
   - Les homonymes partiels sont exclus. **Aucune fusion automatique.**
   - Une lecture impossible affiche « Lecture impossible » et « — », jamais 0.
   - La tuile d'en-tête « CA total » est renommée « CA historique CRM ». Elle ne lit que l'historique CRM et contredisait la vue 360°.
3. **Centre universel des notifications**, réservé à la fondatrice.
   - Une seule boîte réunit :
     - les alertes reçues ;
     - les demandes de devis ;
     - les candidatures (hôtes BSH, professionnelles) ;
     - les paiements en attente (jamais présumés encaissés) ;
     - les nouveaux comptes à compléter.
   - Priorité (urgent, important, à voir) et pôle sont déduits par règles. Le motif est affiché : « Pourquoi : échéance dépassée ».
   - Filtres par priorité, par pôle, et lues ou non lues.
   - Compteur « à traiter ». Une source illisible est signalée (« Ce n'est pas aucune »).
   - « Marquer lue » n'est affiché comme fait que si le serveur le confirme. En cas de refus, l'alerte reste non lue avec un message.
   - « Ouvrir » mène à l'écran d'origine, par navigation interne sur un identifiant de page vérifié. Rien n'est clôturé depuis le centre.
   - La section des messages sortants est renommée « Messages aux clientes ». Elle précise que l'e-mail, WhatsApp et les SMS ne sont pas encore branchés.

## Exclus (à venir)

- Statut « traité » propre au centre, et notifications par pôle et par canal : migration à préparer.
- Consentements par finalité et par canal : migration à préparer.
- Identity L5 : lot P1-B, avec la migration 0169 et une validation distincte.

## Commits (branche → copie de main `lot-p1a`)

- 35b099d et e53a069 : voix.
- 0837c6c : CRM 360°.
- 18e4f91 : centre des notifications.
- Cherry-picks sans conflit sur `origin/main` 3aff650.

## Fichiers

- **Nouveaux** :
  - `src/modules/assistant/conversation.ts` ;
  - `src/modules/crm/fiche360.ts` et `Fiche360.tsx` ;
  - `src/modules/notifications/centre.ts` et `CentreNotifications.tsx`.
- **Modifiés** :
  - `src/modules/assistant/{intentions,cerveau}.ts` et `BellaiaVoix.tsx` ;
  - `src/modules/crm/ClientCenter.tsx` ;
  - `src/components/BellaiaApp.tsx` : chargement à la demande du centre, écoute `bellaia:aller`, libellés.

## Tests (sur le paquet `lot-p1a`)

- tsc : 0 erreur.
- Unitaires :
  - conversation 42/42 ;
  - intentions 46/46 ;
  - fiche 360° 21/21 ;
  - centre des notifications 22/22 ;
  - moteur interne 73/73 ;
  - brief 30/30 ;
  - facturation vocale 22/22 ;
  - demande de facture 17/17 ;
  - raccourcis 29/29.
- Build de production du paquet : réussi.
- Simulateur iPhone 13 (Chromium, **pas un iPhone réel**), **sur le paquet `lot-p1a` lui-même** (mêmes résultats sur la branche) :
  - conversation 11/11 ;
  - CRM 360° 12/12 ;
  - centre des notifications 15/15 ;
  - non-régression : voix 21/21, Signature 23/23, facture vocale 6/6.
- Test modifié et justifié : `t_assistant_intentions`, cas « inconnu ». Il attendait l'état « erreur » et le message de budget, ce que la recette iPhone IMG_4162 a demandé de supprimer.
- Défauts antérieurs, non liés au lot (identiques sur 72ae1fc) :
  - `t_centre_missions` 23/25 ;
  - `t_guardian` 51/53 ;
  - `t_erreurs_partage` 18/19.

## Risques

- **Faible.** Lectures supplémentaires limitées par les droits existants (RLS). Elles ne s'exécutent qu'à l'ouverture de l'onglet 360° ou de l'écran Notifications.

## Retour arrière

- Réactiver le déploiement précédent sur Vercel. Aucune donnée n'est à restaurer.

## Recette iPhone proposée (fondatrice)

1. Voix :
   - dire « Fais-moi le point », puis « Continue », puis « Commence par les commandes » ;
   - dire une phrase sans sens : l'état doit rester « Réponse », sans le mot « Erreur ».
2. CRM :
   - ouvrir la fiche d'Audélise, puis l'onglet 360° ;
   - vérifier les deux brouillons (90 € « préparé, pas encore émis ») et le lien avec le compte client.
3. Notifications : ouvrir Notifications, filtrer « Urgent », puis ouvrir un élément.
