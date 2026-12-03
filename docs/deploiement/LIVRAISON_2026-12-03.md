# Livraison consolidée du 03/12/2026 (ordre de mission de la fondatrice)

Développé, testé, déployé, vérifié sur appareil : l'état de chaque point est précisé. Coût engagé : **0 €**. Détails nominatifs et RGPD : Drive privé.

## 1. Registre des décisions
`docs/decisions/REGISTRE_DECISIONS.md` : les 12 décisions sont enregistrées ; 9 actions sont mises à jour en base, avec historique.

## 2. Décompte des actions
- 61 actions : 4 réglées par décision, **57 ouvertes**.
- Les 57 ouvertes se répartissent ainsi :
  - 14 validations et 6 décisions ;
  - 7 informations à fournir ;
  - 3 décisions prises dont l'exécution est en cours ;
  - 2 validations techniques ;
  - 5 tâches de Claude ;
  - 6 tâches de partenaires et 5 de prestataires ;
  - 7 bloquées, 1 récurrente, 1 terminée avec preuve à confirmer.
- **Badge : 14 interventions personnelles réalisables immédiatement.**
- Code : `src/lib/actionsRequises.ts` ; tests unitaires 25/25.

## 3. Dossier CNIL
Drive privé : « Dossier notification CNIL — prêt à examiner ».
- Champs du téléservice préremplis.
- Champs administratifs à compléter par vous : raison sociale, SIRET, adresse, contact, motif exact du retard.
- Distinction entre données potentiellement accessibles et accès constatés (accès : **non déterminable**).
- Nombre de personnes réconcilié : 8 certaines, environ 19-20 possibles, davantage non exclu.
- Articles 33 et 34 vérifiés ; messages aux personnes préparés séparément.
- **Rien n'est envoyé.**

## 4. Environnement de test Supabase
- Projet **`bellaia-test`** (`ypxqpecnrxxpqqmnngkz`) : offre gratuite, région UE, créé le 03/12. Il est vide : aucune donnée réelle.
- Flux de chargement prêt dans le dépôt privé (`environnement_test.yml`, commit `78fc979`) :
  - il charge la structure seule de la dernière sauvegarde vérifiée ;
  - les fichiers de données sont effacés avant toute connexion ;
  - il ajoute ensuite des données fictives ;
  - un garde-fou refuse toute adresse de production.
- **Bloqué** par le secret `TEST_DB_URL` (chaîne « Session pooler » de bellaia-test), à saisir par vous dans le dépôt privé.
- Ensuite : variables Vercel limitées aux préversions et pointant vers bellaia-test ; comptes de test fictifs.
- Le bandeau d'environnement du lot A-bis signale toute préversion encore reliée à la production.

## 5. Sauvegarde et restauration
| Preuve | Résultat |
|---|---|
| Sauvegarde du 03/12, 05:06 UTC (exécution 47039794621) | **COMPLET** : archive publiée, retéléchargée, déchiffrée ; 203/203 tables ; 26/26 tables auth ; 14 comptes ; 0 orphelin ; restaurée dans PostgreSQL 17 jetable |
| Planificateur | anomalie corrigée (`ab26fe0`) : 3 créneaux, garde « déjà faite aujourd'hui », alerte au-delà de 26 h. Premier déclenchement automatique à confirmer le 04/12 |

## 6. Dossier de déploiement du lot A-bis
- **Commit à déployer : le dernier commit de la branche de travail après cette livraison** (code = lot A `4a91257` + lot A-bis). Il sera indiqué au moment du GO.
- Fichiers de l'application modifiés depuis le lot A : 14 (liste dans `STABILISATION_PHASE_2.md` §11).
- Dépendances SQL : aucune migration nécessaire ; colonnes vérifiées en production.
- Règles d'accès : inchangées par le lot.
- Anomalie Studio : corrigée (test 24/24).
- Contrôles : TypeScript 0, `next build` 79 pages, tests unitaires 36/36 fichiers, simulateurs iPhone 13 et Pixel 7 conformes.
- Retour arrière : Vercel › promouvoir le déploiement précédent, puis `git revert -m 1`.
- **Après GO** : fusion dans `main`, contrôles automatiques, puis recette sur iPhone physique (`RECETTE_LOT_A.md`).

## 7. Dossier de la vague 2 (messagerie)
- Ordre : **0134 → 0133 → 0138**. La migration 0133 ajoute `cree_par` et `type` ; aucune colonne n'est ajoutée à part.
- **Répétition du 03/12** (exécution 47046004105) sur une copie restaurée de la sauvegarde du jour, PostgreSQL 17 :
  - toutes les migrations publiques : 25 sur 25 appliquées deux fois sans erreur ;
  - 0 ligne modifiée dans les tables existantes ;
  - 24 retours arrière réussis, avec 0 différence de lignes ;
  - réapplication 25 sur 25.
- Scénarios de permissions : 0133 38/38 dans la chaîne complète.
- Recette fonctionnelle après application :
  - conversations individuelles et professionnelles ;
  - groupe Partenaires ;
  - participants ajoutés ou retirés par l'administratrice seulement ;
  - pièces jointes privées, non-lus, notifications, historique, recherche ;
  - fils liés aux commandes et aux missions ;
  - isolation entre pôles et entreprises ;
  - iPhone et Android.
- **GO définitif requis.**

## 8. Aperçu des manuscrits
Drive privé : « aperçu d'import bibliothèque jeunesse ».
- 22 manuscrits (Ti-Colibri 1 à 16, P'tit Lion 5 à 10) rattachés à leur fiche existante.
- P'tit Lion 1 à 4 : comparaison de versions à faire (8 118 mots à la source contre 6 242 en base).
- Aucun tome n'est réputé finalisé : il manque couvertures, illustrations, audio, vidéo et relecture créole.
- Détail : `docs/editions/INVENTAIRE_DRIVE_2026-12-03.md`.

## 9. Outils et crédits (vérifiés le 03/12 ; aucun achat)
| Outil | Abonnement ou crédits constatés | API réelle depuis Bellaïa | Remarque |
|---|---|---|---|
| Claude (cette session) | abonnement de la fondatrice | **non** (l'abonnement n'inclut pas d'API) | crédits API Anthropic : décision « 0 € » |
| ChatGPT | non vérifiable par Claude | non | — |
| Canva | connecteur actif | connecteur seulement (pas d'API dans Bellaïa) | Canva Connect à créer seulement si nécessaire |
| Picsart | 5 crédits (offre gratuite), renouvelés le 10/12 | connecteur | — |
| ElevenLabs | « paiement à l'usage », 10 000 caractères par mois, 0 utilisé, renouvelés vers le 22/12 | connecteur ; clé API non configurée dans Bellaïa | gratuité du pilote audio non confirmée |
| SYZEL | 0 crédit, offre gratuite | connecteur | génération impossible sans abonnement |
| Suno, CapCut | non connectés | non | — |
| GitHub | dépôts public et privé ; Actions gratuites (environ 250 min par mois sur 2 000) | oui (sauvegardes) | — |
| Vercel | équipe « Bella'Studio's projects » | oui (déploiements) | offre non lisible |
| Supabase | offre gratuite ; 2 projets actifs sur 2 (bellaia, bellaia-test) + Ti-Panier en pause | oui | — |
| Google Drive | connecteur actif | connecteur | — |

**Sélection des moteurs** : la règle existe déjà (`src/modules/creation/moteurs.ts`) : choix sans dépense, outil gratuit d'abord. À compléter avec ces soldes, actualisés automatiquement.

## 10. Quotas de l'offre gratuite Supabase (production, 03/12)
| Ressource | Utilisé | Limite gratuite | Seuil d'alerte proposé |
|---|---|---|---|
| Base de données | 29 Mo | 500 Mo | 400 Mo |
| Stockage de fichiers | 235 Mo | 1 Go | 800 Mo |
| Connexions ouvertes | 13 | limite de l'offre (non lisible) | — |
| Journal d'audit Auth | 48 ko | — | purge au-delà de 12 mois |
| Bande passante | non lisible en SQL | 5 Go par mois | à relever dans le tableau de bord |

Prochaine étape : un relevé automatique de ces chiffres dans la tâche de sauvegarde, avec un ticket si un seuil est dépassé. Aucun fichier n'est supprimé pour gagner de la place.

## 11. Brevo et Resend
**Bloqué** : les sites officiels (resend.com, brevo.com) ne sont pas joignables depuis l'environnement de Claude (réseau restreint). Aucun chiffre n'est donné de mémoire.
- Il faut soit autoriser ces domaines dans l'environnement, soit que vous fournissiez les pages.
- Les 13 modèles d'e-mails sont prêts (`supabase/templates/emails/`). Leur essai réel se fera sur bellaia-test, une fois un fournisseur SMTP choisi.

## 12. Autres pôles
- **Bella'Food** : 112 produits visibles mais non commandables (allergènes manquants, blocage par la base et le serveur) ; 135 recettes sans allergène. La régularisation se fera à partir des recettes et des sources uniquement.
- **Vil'Dor, BSH, Éditions, Mo Ti-Péyi, Core** : pas de nouveau développement dans cette livraison. La priorité a été donnée à la sécurité, aux sauvegardes et aux dossiers de GO.

## Mise à jour du 03/12, midi (stabilisation finale)

**Sauvegarde automatique : NON CONFIRMÉE.**
- Aucune exécution « planifiée » à ce jour : ni 02:17, ni 05:43, ni 09:19 le 03/12. Toutes les exécutions sont manuelles.
- Le fichier est correct (branche `main`, flux actif).
- Hypothèse non prouvée : tous les commits du flux ont été faits par l'identité d'application « claude ». Le planificateur de GitHub s'appuie sur l'auteur de la dernière modification de la planification.
- Remède (1 min, par vous) : GitHub › bellaia-sauvegardes › Actions › « Sauvegarde Bellaïa » › « … » › Disable workflow, puis Enable workflow. Ou modifier vous-même une ligne de commentaire du fichier.
- Ce qui est prouvé, par la dernière sauvegarde manuelle, verdict COMPLET :
  - chiffrement ;
  - restauration de la base (203/203) et de l'auth (26/26, comptes, mots de passe chiffrés) ;
  - fonctions et déclencheurs (déclencheur d'inscription contrôlé) ;
  - règles du stockage 40/40 ;
  - fichiers du stockage 733/733 (sauvegarde complète du 02/12).
- Ce qui ne l'est **pas** : la configuration Auth du tableau de bord (export refusé, 403, à noter par captures), et les secrets, qui ne sont pas dans les sauvegardes. Leur récupération dépend de vous (phrase de chiffrement conservée hors ligne).

**Lot A-bis (`84559c0`) : écart exact avec la production (`0b3c20a`).**
- 171 commits ; **217 fichiers de l'application** (+18 664 / −4 467 lignes) : tout le lot A et le lot A-bis, pas seulement 6 correctifs.
- 52 fichiers de migration sont présents dans le dépôt, mais **Vercel n'applique jamais de migration**.
- Dépendances : aucune migration nécessaire (24 fichiers dépendants, tous gardés ; colonnes vérifiées).
- Erreurs serveur en production sur 7 jours : aucune (journaux Vercel).
- Retour arrière : promouvoir le déploiement précédent dans Vercel.

**TypeScript, « environ 1 400 erreurs »** : commande `npx tsc --noEmit -p .` sur le commit de production `0b3c20a`, soit **1 419 erreurs**.
- Ce sont des erreurs de **typage à la compilation** : la production est construite avec `ignoreBuildErrors: true`.
- Ce ne sont **pas** des erreurs rencontrées à l'exécution : aucune erreur serveur sur 7 jours dans Vercel. Les erreurs côté navigateur ne sont pas collectées.
- Répartition : 1 001 dans `BellaiaApp.tsx`, 178 dans `ClientEvents.tsx`, etc.
- Le candidat en compte 0, et sa compilation bloque désormais sur toute erreur de typage.

**25 migrations, 24 retours arrière** : la migration restante est **0138**. Son retour arrière est **privé** : il contient des détails de sécurité et n'est pas publié.
- Il est conservé dans le dossier privé, avec sa procédure.
- Il a été testé dans la chaîne complète locale (étape 5 bis du 02/12).
- En cas de besoin : rejouer ce fichier privé, ou restaurer depuis la sauvegarde de la veille.

**Répétition du 03/12** (exécution 47093684728) avec 0156 et 0157 : application 27/27 (deux fois), 0 ligne modifiée, retours arrière 26/26, réapplication 27/27.

**P'tit Lion 1 à 4** : les récits sont identiques à plus de 99 %. L'écart de 8 118 à 6 242 mots vient des repères de production du fichier source (voir l'inventaire).
