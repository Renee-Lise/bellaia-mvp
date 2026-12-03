# Stabilisation, sécurité et mise en service : phase 2 (03/12/2026)

**Préparation et tests isolés seulement.** Aucune migration, aucun déploiement, aucune dépense et aucune écriture en production sans GO.
- Rattaché aux exigences existantes : sécurité (bloc 2), Core (bloc 1), messagerie (bloc 7), Éditions (bloc 5).
- Détails nominatifs et RGPD : Drive privé uniquement.

## 1. Lot A-bis : fait et testé (commit `617efb4`), non déployé

| Correctif | Fichiers | Tests |
|---|---|---|
| Statut « a_decider » ; tout statut inconnu signalé | `SuiviExigences.tsx`, `lib/exigences.ts` | unitaires 10/10 ; écran 16/16 |
| Compteurs réconciliés (décisions personnelles, financières, validations, informations, accords inclus dans les GO) | `lib/exigences.ts` | idem |
| Badge = interventions personnelles regroupées ; 9 vues (décisions, validations, à fournir, Claude, Bellaïa Core, déléguées, bloquées, récurrentes, à clôturer) en plus des échues et terminées ; validation groupée ; clôture sur preuve | `lib/actionsRequises.ts`, `ActionsRequises.tsx` | unitaires 19/19 ; écrans 12/12 et 36/36 |
| Messagerie : message explicite tant que 0133 manque (**pas une correction** : la correction est la vague 2) | `messagingApi.ts`, `MessagingCenter.tsx` | écran 5/5 |
| Relevé figé et public du 30/11 supprimé ; accueil : version réellement servie | `PortailFondatrice.tsx`, `ValidationRapports.tsx` | écran 45/45 |
| Éditions : catalogue et atelier privé lus en base ; erreur réseau affichée comme telle, jamais comme 0 | `EditionsF.tsx` | compilation ; essai sur appareil à faire |
| Bandeau permanent hors production : environnement, commit, branche, base de production | `BandeauEnvironnement.tsx`, `lib/environnement.ts`, `next.config.js` | unitaires 7/7 |

Non-régression :
- TypeScript : 0 erreur ;
- tests unitaires : 36 fichiers sur 36 ;
- `next build` : 79 pages ;
- simulateurs iPhone 13 et Pixel 7 : boutons de l'accueil 81/81 (fondatrice), 49/49 (cliente), 42/42 (assistante) ; Documents 54/54 ; Moyens de paiement 64/64 ; Vil'Dor 40/40 ; Library 30/30 et 40/40 ; Accès et permissions 42/42 ; Secret Stories 12/12 ; espace pro 18/18 ; jeu de cartes 16/16 ; en-têtes iPhone 3/3 ; portails 12/12 ;
- **1 échec préexistant**, identique sur le lot A d'origine `4a91257` et donc non causé par le lot A-bis : arbitrages Studio, 23/24, assertion « pas de mode local » sur iPhone. À corriger dans le test ou l'écran.

**Clôture des 5 actions vérifiées** : préparée dans l'écran (« À clôturer », bouton « Clôturer avec cette preuve »). L'historique est enregistré par le déclencheur `trg_actions_hist` déjà en production. Rien n'est clôturé sans votre geste.

## 2. Sécurité Supabase

Réglages à vérifier ou appliquer par vous dans le tableau de bord. Gratuits ; le jeton ne permet pas de les lire (403).

| Réglage | Valeur demandée | Où |
|---|---|---|
| Expiration du jeton d'accès | 3 600 s | Project Settings → JWT Keys (ou Authentication → Sessions) |
| Détection et révocation des jetons de rafraîchissement réutilisés | activée | Authentication → Sessions |
| Intervalle de réutilisation | 10 s | idem |
| Journaux d'audit Auth | **activés le 03/12, écriture vérifiée** (16 événements : rafraîchissements et révocations de jetons) | Authentication → Audit logs |

- **Privilèges** : 0134a garantit le rôle « cliente » à l'inscription. Aucun parcours ne transmet de rôle. À vérifier dans le code avant la vague 2 : aucune lecture de `user_metadata` pour accorder un droit (contrôle par recherche, prévu dans la recette).
- **MFA (TOTP)** :
  - écran d'enrôlement, de vérification et de retrait (`supabase.auth.mfa.enroll`, `challenge`, `verify`, `unenroll`) dans Paramètres → Sécurité ;
  - niveau AAL2 exigé, côté serveur et dans les règles d'accès (`auth.jwt()->>'aal' = 'aal2'`), pour les opérations sensibles de la fondatrice (permissions, paiements, exports) ;
  - récupération : codes de secours imprimés et procédure documentée (désactivation par la fondatrice depuis un second facteur, ou via le tableau de bord Supabase) ;
  - **non obligatoire** avant des essais réussis d'inscription, de connexion et de récupération sur appareil.
- **CAPTCHA** :
  - Cloudflare Turnstile est **déjà intégré au code** (inscription, connexion, mot de passe oublié), derrière l'interrupteur `NEXT_PUBLIC_TURNSTILE_SITE_KEY` ;
  - tests simulateur existants : avec et sans Turnstile ;
  - comparaison : Turnstile est gratuit, sans quota pratique pour cet usage, avec peu de friction et un widget invisible ; hCaptcha a une offre gratuite mais affiche davantage de défis ;
  - **recommandation : Turnstile** ;
  - ordre : clé de site dans Vercel (publique), clé secrète **dans Supabase seulement**, essais sur la préversion, puis activation dans Supabase (Attack Protection).
- **Centre de sécurité privé** (à développer, migration nécessaire) :
  - fonction `security definer` réservée à la fondatrice, en lecture de `auth.audit_log_entries` (événements natifs : connexions, mots de passe, MFA, invitations) ;
  - affichage à part des événements métier Bellaïa (rôles, permissions, suspensions, opérations administratives) ;
  - conservation de 12 mois puis purge planifiée ; taille surveillée par la sauvegarde ;
  - aucun accès pour les autres rôles.
- **Auth Hooks** : aucun ; aucune nécessité démontrée.
- **Offre payante** : aucune souscription. La protection contre les mots de passe compromis reste une décision de dépense.

## 3. SMTP et e-mails

| Solution | Offre gratuite (à revérifier sur la page tarifs le jour du choix) | Domaine et DNS | Remarques |
|---|---|---|---|
| Serveur Supabase par défaut | réservé aux essais, très faible débit | aucun | inadapté à la production |
| **Resend** | environ 3 000 e-mails par mois, 100 par jour, 1 domaine | domaine vérifié : SPF (include), DKIM (CNAME ou TXT), DMARC recommandé | intégration SMTP simple dans Supabase |
| **Brevo** | environ 300 e-mails par jour | domaine vérifié : SPF, DKIM, DMARC | interface en français |
| Comptes professionnels existants | à recenser par vous (aucun accès de ma part) | — | — |

- **Prérequis : un domaine à vous**, dont vous gérez les DNS. Une adresse en vercel.app ne suffit pas.
- **Modèles** : 13 modèles en français, générés de façon déterministe, dans `supabase/templates/emails/` (`generer.py`) :
  - charte : bleu nuit, doré, blanc et rose poudré ;
  - mise en page en tableaux, styles en ligne ;
  - variables officielles (`{{ .ConfirmationURL }}`, `{{ .Token }}`, `{{ .Email }}`, `{{ .NewEmail }}`, `{{ .OldEmail }}`, `{{ .Phone }}`, `{{ .OldPhone }}`, `{{ .Provider }}`, `{{ .FactorType }}`), à confirmer dans l'éditeur Supabase au moment de les coller.
- **Notifications de sécurité** (modèles 7 à 13) : à activer seulement après validation du SMTP et des tests de délivrabilité (Gmail, Outlook, Apple Mail, iCloud).

## 4. Environnements

| Environnement | Aujourd'hui | Cible |
|---|---|---|
| Développement | poste local et base simulée (`mockapp.js`) | inchangé |
| Préproduction | préversions Vercel **reliées à la base de production** (bandeau rouge depuis le lot A-bis) | second projet Supabase **gratuit** (l'organisation gratuite en autorise 2) avec la structure seule, sans donnée personnelle, et variables Vercel limitées à « Preview ». **À votre accord** : création d'un projet, même gratuit. |
| Production | `main` (`0b3c20a`) | lot A-bis après GO |

En attendant la base isolée : bandeau d'avertissement en place. Le blocage technique des écritures de test en préversion sera fait dans le lot suivant (garde unique dans les fonctions d'écriture), testé sur simulateur.

## 5. Messagerie : vague 2

- Ordre réel : **0134 → 0133 → 0138**.
  - 0133 ajoute `cree_par` et `type` : aucune colonne n'est ajoutée à part.
  - Tests existants : 38/38 sur base jetable et dans la chaîne complète.
- Recette après application :
  - conversation à deux, groupe, groupe Partenaires ;
  - ajout et retrait de participants par l'administratrice seulement ;
  - isolation entre entreprises et entre rôles (fondatrice, partenaire, assistante, hôte, cliente) ;
  - non-lus et notifications, historique, pièces jointes privées ;
  - reconnexion et actualisation, sur iPhone et Android.
- Retour arrière : fichier `rollback/0133…` testé (3 lignes conservées volontairement).

## 6. Secret Stories : vague 12

- 0129 puis 0152 (arbitrages).
- Le manuscrit adulte n'entre en base qu'après 0129. Les versions concurrentes sont conservées, avec séparation 18+ et jeunesse (règle `visible()` testée).
- Le mode simulation s'arrête de lui-même dès que les tables existent.

## 7. Bibliothèque

- Inventaire et aperçu d'import : `docs/editions/INVENTAIRE_DRIVE_2026-12-03.md` (16 tomes Ti-Colibri, 10 P'tit Lion). Écriture sur GO.
- Bibliothèque dynamique (recherche, couvertures, collections, progression, lecture, écoute, vidéo) : socle existant (`regles.ts`, `synchro.ts`).
- Mise à jour d'un ouvrage depuis une information validée : nouvelle version avec historique, conflits arbitrés (0150 et 0152).

## 8. Audio Studio

- ElevenLabs : formule « paiement à l'usage », 10 000 caractères par mois, 0 utilisé (relevé du 03/12).
  - Le pilote 1 (environ 7 000 caractères) tient dans le quota, mais **sa gratuité n'est pas confirmée** : aucune génération sans votre accord.
- Solutions gratuites : synthèse vocale du système (Web Speech, sur l'appareil, non exportable) pour une préécoute ; enregistrement de votre voix (MP3 ou M4A importés).

## 9. Médiathèque

- **Stockage réel au 03/12** : 235 Mo (`events-medias` 225 Mo, 726 fichiers ; `stocks-images` 9,9 Mo, 7 fichiers ; autres compartiments vides).
- Pire cas pendant la duplication : environ 470 Mo sur 1 Go (corrige l'estimation de 490 Mo).
- Plan v2 inchangé. Les originaux des 28 papeteries corrigées sont au Drive privé.

## 10. Conditions avant toute migration ou mise en production (liste de contrôle)

1. Sauvegarde de la nuit au verdict COMPLET (archive publiée, retéléchargée, déchiffrée, restaurée).
2. Ordre et dépendances : plan des vagues et répétition PostgreSQL 17 sur copie de sauvegarde.
3. Élévation de privilèges à l'inscription : 0134a en production, et contrôle rejoué.
4. Règles d'accès et fichiers : scénarios de la chaîne complète (551/551 en dernier passage, 0153 44/44, 0155 59/59).
5. Tests fonctionnels et de sécurité, TypeScript 0, `next build`.
6. Retour arrière : fichier `rollback/` testé, et déploiement précédent promouvable dans Vercel.
7. Présentation des changements, puis **votre autorisation finale**.

## 11. Mise à jour du 03/12, matin : contrôles avant le GO du lot A-bis

| Contrôle | Résultat |
|---|---|
| Sauvegarde réelle | **Anomalie corrigée** : le planificateur GitHub n'avait jamais déclenché la sauvegarde (rien à 02:17 le 03/12). Sauvegarde lancée à la main à 05:03 UTC : **COMPLET** (exécution 47039794621 : 203/203 tables, 26/26 tables auth, 14 comptes, 0 orphelin, restaurée dans une base PostgreSQL 17 jetable). Dépôt privé `ab26fe0` : 3 créneaux planifiés, garde « déjà faite aujourd'hui », alerte si aucune réussite depuis 26 h. À confirmer demain. |
| Compatibilité avec le schéma déployé | Colonnes lues par le lot A-bis présentes en production (`histoires_tomes`, `bellaia_actions`, `bellaia_documents`). Déclencheur d'historique des actions (0112) présent. **Aucune dépendance à une migration non appliquée.** |
| Périmètre du déploiement | Code de l'application = lot A (`4a91257`) + fichiers du lot A-bis, rien d'autre. Les migrations du dépôt ne sont jamais appliquées par Vercel. |
| Anomalie Studio préexistante | **Corrigée** : c'était une course dans le test (lecture avant la fin du chargement). Le test attend désormais le chargement : 24/24. |
| Reclassement des actions | 11 catégories : décisions, validations, informations, Claude, Bellaïa Core, collaborateurs, partenaires, prestataires, bloquées, récurrentes, terminées avec preuve. Responsable, dépendances, prochaine étape et preuve pour chacune des 61 actions. Badge = interventions personnelles **immédiatement réalisables** (20). |
| Retour arrière | Vercel › Deployments › déploiement de production précédent › Promote to Production ; puis `git revert -m 1` de la fusion. |
| Permissions par rôle | Écrans : boutons de l'accueil 81/81 (fondatrice), 49/49 (cliente), 42/42 (assistante) ; Accès et permissions 42/42. |

**Sécurité (lecture seule)** : 203 tables, 333 politiques (toutes permissives), 20 vues, 0 table sans RLS, 10 tables RLS sans politique (aucun accès par l'API). 0134a présente (`20261202235437`). Analyse détaillée et priorités : document privé du 03/12 (Drive).

**Environnement de test** : l'organisation Supabase compte 2 projets, dont « Ti-Panier », inactif (en pause). Pour créer ou réactiver une base de test gratuite, il faut soit réactiver ce projet en pause, soit le remplacer, ce qui est **votre décision** (rien n'a été touché).

**Bella'Food** : 148 produits ; 116 visibles, dont **112 non commandables** (allergènes non renseignés : blocage par la base et par le serveur, conforme aux CGV) et 4 commandables. 135 produits ont une recette mais aucun allergène : leur régularisation partira des recettes, avec l'assistant du lot A-bis et votre validation fiche par fiche.

**Bibliothèque** : aperçu d'import (Drive privé) ; les 22 manuscrits retrouvés (Ti-Colibri 1-16, P'tit Lion 5-10) correspondent tous à une fiche existante ; aucune création. P'tit Lion 1-4 : comparaison des versions à faire avant import.
