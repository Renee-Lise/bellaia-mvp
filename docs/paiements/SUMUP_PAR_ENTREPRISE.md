# Paiements par entreprise : SumUp de Vil'Dor Pâtisse, indépendant de Bella'Studio

Ce document est rédigé à partir de la documentation officielle de SumUp (developer.sumup.com, consultée le 30/11/2026 : guides *OAuth 2.0*, *API Keys*, *Affiliate Keys*, *Webhooks*, *Refunds*, *Testing*, *Cloud API*, et la spécification OpenAPI).

**État au 30/11/2026 : préparé et testé, rien n'est activé.** Ni la migration 0149 ni le déploiement ne sont appliqués. Aucun encaissement réel n'a eu lieu.

## 1. Principe

- Chaque entreprise relie **son propre** compte SumUp.
  - Vil'Dor Pâtisse relie le compte professionnel d'Elsa LABRADOR.
  - Bella'Studio garde le sien.
- Chaque entreprise a ses propres connexions, transactions, encaissements, remboursements, versements, paramètres et autorisations.
- **Aucun repli** vers les identifiants de Bella'Studio n'est possible, à aucun niveau :
  - le module des entreprises ne lit jamais les variables `SUMUP_*` de Bella'Studio ;
  - la route historique de Bella'Studio refuse toute vente marquée Vil'Dor ou rattachée à une organisation (code `COMPTE_ENTREPRISE_REQUIS`) ;
  - en base, chaque opération porte le couple (compte, entreprise), protégé par une clé étrangère composée ;
  - un même compte marchand ne peut pas être relié à deux entreprises (index unique).
- **Indépendance financière.** La fondatrice de Bella'Studio n'a **aucun accès automatique** aux données de paiement de Vil'Dor.
  - Elle ne peut pas non plus s'accorder cet accès : un déclencheur sur les permissions l'en empêche.
  - Elle ne voit que ce que la dirigeante partage. Trois périmètres sont possibles : commandes de collaboration, chiffre d'affaires agrégé, état de la connexion.
- Les ventes directes, les commandes pour Bella'Studio et les collaborations sont distinguées (champ `nature`).
- Aucune commission ni aucun prélèvement automatique n'est prévu.
- Le dispositif est prêt pour d'autres entreprises partenaires et pour Stripe : le champ `prestataire` accepte déjà `stripe`, les connecteurs restent à écrire.

## 2. Ce que SumUp permet réellement

| Fonction | Disponibilité | Détail (documentation officielle) |
|---|---|---|
| Connexion du compte | Depuis Bellaïa | OAuth 2.0 « code d'autorisation » : `https://api.sumup.com/authorize` puis `/token`. Jeton d'accès d'environ 1 h, jeton de rafraîchissement de longue durée. |
| Informations du compte marchand | Depuis Bellaïa | `GET /v0.1/memberships`, puis `GET /v1/merchants/{code}`. Portée `user.profile_readonly`, accordée par défaut. |
| Historique des transactions | Depuis Bellaïa | `GET /v2.1/merchants/{code}/transactions/history`. Portée `transactions.history`, accordée par défaut. |
| Versements bancaires et frais | Depuis Bellaïa | `GET /v1.0/merchants/{code}/payouts` : versements et déductions, avec le champ `fee`. |
| Paiement en ligne (intégral, acompte, solde) | Sous condition | `POST /v0.1/checkouts` avec page hébergée par SumUp. Exige la portée **`payments`, vérifiée manuellement par SumUp**. Un acompte et un solde font deux paiements distincts. |
| Liens de paiement | Sous condition | Aucune API « liens de paiement » n'est documentée : un paiement avec page hébergée sert de lien. |
| Remboursement intégral ou partiel | Sous condition | `POST /v1.0/merchants/{code}/payments/{transaction_id}/refunds` (montant en centimes, facultatif). Portée `payments`. |
| Terminal (Solo, Cloud API) | Sous condition | Appairage du lecteur, clé d'affiliation (*Affiliate Key*) et portée `readers.write`. Testable avec Virtual Solo. Non développé à ce stade. |
| Notifications | Depuis Bellaïa | Envoi `POST {event_type: CHECKOUT_STATUS_CHANGED, id}`. **Aucune signature n'est documentée** : le paiement est donc toujours relu chez SumUp. Nouvelles tentatives à 1 min, 5 min, 20 min et 2 h. |
| Déconnexion côté SumUp | Dans SumUp | Aucun point de révocation n'est documenté. Bellaïa efface ses jetons ; l'autorisation de l'application se retire dans le compte SumUp. |
| Factures, TVA, paramètres de versement | Dans SumUp | Portée `user.payout-settings` non demandée. |

**Frais.** Aucun frais lié à l'API n'est mentionné dans la documentation. Les frais de transaction sont ceux du contrat SumUp de chaque entreprise ; Bellaïa les relit dans les versements (champ `fee`).

**Tests.** SumUp propose des comptes marchands de test (bac à sable) et des cartes de test : aucun argent réel n'y circule.

## 3. Sécurité

- Jetons chiffrés en AES-256-GCM (clé `PAIEMENTS_CLE_CHIFFREMENT`, côté serveur), stockés dans `paiement_secrets`.
  - Cette table n'a aucune politique d'accès : seul le serveur la lit.
  - Ni la dirigeante ni la fondatrice ne peuvent la lire (testé).
- L'état OAuth est à usage unique, valable 10 minutes, et conservé seulement en empreinte.
- Le mot de passe SumUp n'est jamais demandé : la connexion se fait sur la page de SumUp.
- Les droits sont toujours vérifiés côté serveur, et relus en base pour le compte connecté.
- Un paiement n'est jamais confirmé sur simple redirection du navigateur :
  - le statut vient de SumUp, relu par le serveur ;
  - le montant, la devise, la référence et le marchand sont comparés à ce qui était attendu ;
  - en cas d'écart : anomalie journalisée, rien n'est validé.
- Protection contre le double encaissement :
  - un seul paiement en attente par commande (index unique) ;
  - une clé d'idempotence par demande ;
  - une réservation en base avant l'appel à SumUp.
- Protection contre le double traitement des notifications : une même transition (compte, paiement, statut, montant) n'est appliquée qu'une fois.
- Remboursements :
  - une demande, puis une confirmation explicite (saisie « REMBOURSER ») dans les 10 minutes ;
  - une seule confirmation peut aboutir ;
  - permission distincte `paiements.rembourser`.
- Journal propre à chaque entreprise (`paiement_journal`), sans jeton ni donnée de carte. Aucune donnée de carte n'est stockée.
- Encaissements réels :
  - possibles seulement si la dirigeante les active **et** si les autorisations de l'entreprise sont validées (`ventes_actives`) ;
  - sinon : mode préparation (simulation) ou compte de test SumUp.

## 4. Permissions

| Personne | Droits sur les paiements de Vil'Dor |
|---|---|
| Elsa (fonction « fondatrice du pôle » de l'organisation, migration 0147) | Tous : consulter, configurer, encaisser, rembourser, exporter |
| Personne autorisée par Elsa | Uniquement les actions accordées (`paiement_accorder`), éventuellement avec date d'expiration |
| Fondatrice de Bella'Studio | Aucun accès automatique ; vue agrégée limitée à ce qu'Elsa partage |
| Compte suspendu | Aucun accès |

## 5. Fichiers

- `supabase/migrations/0149_paiements_par_entreprise.sql` et son retour arrière `rollback/0149_paiements_par_entreprise_rollback.sql` (préparés, **non appliqués**).
- `src/modules/paiements/multiEntreprises.ts` : règles (routage, permissions, statuts, montants, notifications, remboursements, tableau de bord).
- `src/lib/sumupOrganisation.ts` : client SumUp par entreprise et chiffrement.
- `src/lib/paiementsOrganisation/` : service, dépôt Supabase, contexte des routes.
- `src/app/api/paiements/organisation/[action]/route.ts` : routes `sumup-connecter`, `sumup-retour`, `sumup-verifier`, `sumup-synchroniser`, `sumup-deconnecter`, `payer`, `statut`, `notification`, `rembourser-demande` et `rembourser-confirmer`.
- `src/app/paiement/organisation/page.tsx` : retour du navigateur (affiche le statut relu par le serveur).
- `src/modules/paiements/MoyensPaiementEntreprise.tsx` : écran « Paramètres → Moyens de paiement → SumUp » et tableau de bord financier, intégrés à l'espace Vil'Dor.

## 6. Tests

| Test | Résultat |
|---|---|
| Règles (`tests/unit/t_paiements_multi.js`) | 61/61 |
| Service avec un faux SumUp à deux marchands indépendants (`tests/unit/t_paiements_service.js`) | 56/56 |
| Migration 0149 sur la réplique de la production (`supabase/tests/0149_paiements/scenarios.sql`), dans la chaîne complète des 20 migrations | 40/40, retour arrière et réapplication sans erreur, structure identique après retour arrière |
| Écran sur simulateurs iPhone 13 et Pixel 7 (Android) (`tests/iphone/t_moyens_paiement.js`) | 44/44 |
| iPhone et Android **réels** | Non faits |
| Paiement réel ou compte de test SumUp réel | Non faits (aucun accès SumUp configuré) |

Points couverts :
- connexion et déconnexion ;
- isolation des transactions ;
- paiements simulés ;
- paiements échoués ;
- acomptes et soldes ;
- remboursements ;
- notifications dupliquées ;
- expiration des autorisations ;
- tentatives d'accès non autorisées.

## 7. Étapes de configuration (après accord de la fondatrice)

1. Sauvegarde complète restaurée avec le verdict « COMPLET », puis application de 0147 et 0149 dans l'ordre du plan consolidé.
2. Rattacher Elsa à l'organisation Vil'Dor avec la fonction « fondatrice du pôle ». Ne modifier ni son compte ni son mot de passe.
3. Enregistrer l'application OAuth « Bellaïa » dans SumUp :
   - adresse : me.sumup.com → Paramètres → Pour les développeurs → applications OAuth ;
   - adresse de redirection : `https://<domaine de l'application>/api/paiements/organisation/sumup-retour`.
   L'application identifie Bellaïa ; elle ne donne accès à aucun compte marchand tant que la marchande n'a pas donné son accord.
4. Demander à SumUp la portée `payments` (vérification manuelle par SumUp). Sans elle, la connexion fonctionne en lecture seule : transactions, profil, versements.
5. Dans Vercel, sur l'environnement de prévisualisation d'abord : `PAIEMENTS_ORGANISATION_ACTIF=true`, `PAIEMENTS_CLE_CHIFFREMENT` (32 octets en base64), `SUMUP_OAUTH_CLIENT_ID`, `SUMUP_OAUTH_CLIENT_SECRET`, `NEXT_PUBLIC_APP_URL`. Ces valeurs se saisissent dans Vercel, jamais dans une conversation ni dans le dépôt.
6. Elsa connecte d'abord un **compte de test SumUp**, puis vérifie, synchronise et simule.
7. Elsa connecte son compte réel. Les encaissements restent désactivés tant que la fondatrice n'a pas validé les autorisations (`ventes_actives`) et qu'Elsa ne les a pas activés.

## 8. Assistant de configuration guidé (30/11)

Onglet par défaut de Paramètres › Moyens de paiement : **Configuration guidée**. Règle pure `assistantSumup()` dans `src/modules/paiements/multiEntreprises.ts`.

| N° | Étape | Qui agit | Comment le statut est établi |
|---|---|---|---|
| 1 | Module activé dans la base | Fondatrice | Tables 0149 présentes (sinon « bloqué », la préparation continue) |
| 2 | Service ouvert sur le serveur | Fondatrice | Code serveur `PAIEMENTS_FERMES` ou `CHIFFREMENT_NON_CONFIGURE` = bloqué ; vérifié au premier essai |
| 3 | Application Bellaïa enregistrée chez SumUp | Fondatrice | Code `APPLICATION_OAUTH_ABSENTE` = bloqué |
| 4 | Compte SumUp de l'entreprise connecté | Dirigeante | Statut du compte ; codes d'erreur traduits en phrases (compte déjà relié, plusieurs comptes marchands…) |
| 5 | Essai avec un compte de test | Dirigeante | Mode bac à sable recommandé avant tout encaissement |
| 6 | Transactions et versements synchronisés | Dirigeante | Portée de lecture accordée + date de dernière synchronisation |
| 7 | Autorisation d'encaisser (« payments ») | SumUp | Accordée après vérification manuelle par SumUp |
| 8 | Encaissements réels | Fondatrice | **Désactivés volontairement** ; actifs seulement si compte réel + « payments » + activation explicite |

L'écran affiche aussi : fonctions disponibles maintenant, fonctions pas encore activées, autorisations SumUp manquantes, opérations qui restent dans SumUp. Aucun champ de mot de passe ou de clé.

Tests : `tests/unit/t_assistant_sumup.js` 21/21 ; `tests/iphone/t_moyens_paiement.js` 64/64 (iPhone 13 et Pixel 7, base et routes simulées).
