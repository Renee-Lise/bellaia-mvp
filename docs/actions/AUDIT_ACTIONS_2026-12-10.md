# Audit des actions requises et centre en cinq catégories (10/12/2026)

## 1. Relevé de production (lecture seule, 10/12, avant intervention)

Table `bellaia_actions` : **76 lignes**, réparties ainsi :

| Statut | Nombre |
|---|---|
| À faire | 50 |
| En cours | 7 |
| Reportée | 1 |
| Faites | 18 |

Les chiffres de l'interface s'expliquent :

| Chiffre affiché | Calcul |
|---|---|
| 58 « en attente » | 50 + 7 + 1 |
| 11 « urgentes » | 8 à faire + 2 en cours + 1 reportée, toutes de priorité 1 |
| 46 « requises » | Ancien calcul encore en production ; le classement par responsable du 03/12 n'existe que sur la branche de travail |

## 2. Actions clôturées en production, avec preuve (historique conservé)

| Action | Preuve |
|---|---|
| Décider de l'application de la migration 0129 | Appliquée le 10/12 sur votre GO, après la sauvegarde restaurée 48453915726. `docs/deploiement/MISE_EN_PRODUCTION_BSH_EDIT_0129_2026-12-10.md` |
| Contradiction : le rôle « assistante » ouvre l'espace fondatrice | Corrigé depuis le déploiement 0b3c20a ; toujours vrai en production 0e1835f |
| Programme premium, phase 1 | Votre message du 10/12 : « La nouvelle direction graphique est validée ». L'intégration est confiée à Claude |
| Connexion Canva | Décision technique déléguée, gratuite et réversible : pas de Canva Connect pour l'instant, aucun identifiant demandé |

Chaque clôture ajoute une entrée datée à l'historique (`par: Claude`, ancien statut, note, preuve). **Rien n'est supprimé.**

## 3. Nouveau centre des actions, en cinq catégories

- **Code** : `src/lib/actionsRequises.ts`, qui réutilise le classement du 03/12 (pas de système parallèle).
- **Écran** : Actions requises, avec les onglets Mes décisions · Bellaïa s'en occupe · Claude s'en occupe · En attente d'un tiers · Terminées et vérifiées.
- **Règle du compteur principal** : il ne compte que les interventions **personnelles et immédiatement réalisables** (décision, validation, information à fournir) qui n'attendent aucune dépendance. Deux validations d'un même groupe comptent pour une seule intervention.

**Mesure sur les 76 lignes de production** :

| Catégorie | Actions |
|---|---|
| Mes décisions | 29, dont **20 comptées** |
| Claude s'en occupe | 18 |
| En attente d'un tiers | 11 |
| Terminées et vérifiées | 18 |

Les 9 décisions non comptées attendent une dépendance : migrations 0130 à 0132, prix BSH définitifs, SumUp, prix des ebooks, etc. Elles restent visibles.

Ces chiffres sont mesurés avant les 4 clôtures ci-dessus. Celles-ci ne touchent aucune action comptée : le compteur reste à 20.

**Réattributions du 10/12** (délégation de la fondatrice) :
- les 4 aperçus de novembre sont remplacés par l'intégration Signature : Claude présentera **une seule** recette groupée ;
- visuels premium : Claude intègre, puis le GO passe par le dossier unique ;
- lot d'essai Massena : Claude le lance d'abord sur bellaia-test ;
- régime fiscal : dossier de sources officielles préparé (`docs/administratif/FISCALITE_GUYANE.md`) ; il reste la confirmation du comptable ;
- notification CNIL (incident du 18/11) : la décision du 03/12 est prise, mais la **transmission** est une déclaration officielle. Elle reste comptée chez vous, avec un délai dépassé.

**Statut** :
- développé ;
- testé : centre 16/16, ancien centre 25/25 (attentes révisées le 10/12 et notées dans le test), compteur 8/8 ;
- **pas en production** : il faudra l'inclure dans un prochain lot autorisé.

## 4. Vos 20 interventions personnelles (regroupées)

1. **Transmission CNIL** (incident du 18/11) : dossier v4 sur le Drive privé. Prioritaire, délai dépassé.
2. **Notifications sur iPhone** : Safari → « Sur l'écran d'accueil » → Activer (1 min).
3. **Validations** :
   - fiches émetteurs par pôle ;
   - 7 packs administratifs ;
   - 8 recettes importées ;
   - accès Bella'Food de l'assistante (permission sensible) ;
   - envoi de la demande à Concorde Pro.
4. **Décisions** :
   - cadre des missions ;
   - relectrice ou relecteur créole ;
   - 3 questions sur les ebooks ;
   - date anniversaire BSH ;
   - arbitrages Ti-Colibri ;
   - barquette (portion, prix).
5. **Fichiers ou informations à fournir** :
   - quantités de 4 recettes ;
   - médias du P'tit Lion ;
   - 9 pièces du registre Ti-Colibri ;
   - mesures des produits de papeterie ;
   - e-mails des 2 hôtes ;
   - justificatif des droits Massena ;
   - documents éditoriaux introuvables au Drive.

## 5. Bellaïa Autopilot : réutilisation, pas de système parallèle

| Fonction demandée | Moteur existant réutilisé | État |
|---|---|---|
| Détecter anomalies et retards | `src/lib/moteurInterne.ts` (consultations sans IA : retards, échéances, stocks) | Développé et testé, en production pour les consultations |
| Attribuer les responsabilités | Classement de `actionsRequises.ts` (5 catégories) | Développé et testé, pas en production |
| Doublons et dépendances | Champ `depend_de` existant ; doublons détectés par la revue (1 trouvé et fusionné le 30/11) | Partiel : détection automatique à développer |
| Rapport quotidien sans IA | Brief interne (moteur niveau 1) | À développer, sans migration |
| Champs responsable, origine, récurrence, archivage, preuve | Migration 0150, préparée | **Migration à autoriser** (dossier unique) |

Une tâche n'est marquée exécutée qu'avec une preuve : le statut `fait` est accompagné d'une entrée d'historique portant la preuve.
