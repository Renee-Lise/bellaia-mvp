# Bellaïa — Rapport GO / NO GO pour le lancement du 8 décembre 2026

Établi le 08/12/2026. Ce rapport ne contient aucune donnée personnelle, aucun secret ni aucun texte d'ouvrage.

**Production actuelle :** commit `0b3c20a` (déploiement ax0qte76t), base de production PostgreSQL 17. **Aucune modification de production n'a été faite depuis le 04/12.** Tout ce qui suit est sur la branche `claude/session-sdcuy0`, la base de test isolée `bellaia-test` ou le simulateur, sauf mention contraire.

## Verdict

| Périmètre | Verdict | Condition |
|---|---|---|
| Lancement de l'application **telle qu'elle est en production** (vitrine, boutique, réservations, événements, espaces clientes) | **GO conditionnel** | Déployer d'abord le **correctif P0 « Script error. »** (paquet indépendant, testé), sinon le partage depuis Safari affiche un écran d'erreur. |
| Installation sur l'écran d'accueil de l'iPhone | **GO après le correctif P0** | Réinstaller une fois depuis https://bellaia-11-azure.vercel.app (l'ancienne icône ouvrait la préversion de test). Recette sur l'iPhone réel ensuite. |
| Nouveaux modules (BSH Edit, Secret World et Mansion, voix multijoueur, BSH Legal, Core proactif, Moovii, jeux refondus, bibliothèque Mo Ti-Péyi) | **NO GO public** | Ils restent **privés** (fondatrice, préversion, base de test), sans être abandonnés. |
| Paiements, abonnements, IA payante | **NO GO** | Rien n'est activé sans votre autorisation. |
| Migrations de production (0129 et suivantes) | **NO GO aujourd'hui** | Elles demandent votre autorisation, avec une sauvegarde complète restaurée (verdict COMPLET disponible : voir ci-dessous). |

## Sécurité, sauvegardes, restauration (vérifiés ce jour)

- **Sauvegardes automatiques** (dépôt privé, chiffrées AES-256) : sauvegarde, vérification, conservation et **restauration d'essai** réussies les **06/12, 07/12 et 08/12** (exécution de 13 h 13 UTC aujourd'hui). La surveillance continue.
- **Confinement des préversions** : 501 adresses contrôlées le 04/12 ; seul le domaine officiel est public.
- **Clé IA** : aucun appel réussi journalisé. La garde IA (plafond, fermeture par défaut) est développée et testée (22/22), mais pas déployée.
- **Base de test isolée** : 0 compte réel. Migration 0129 appliquée **sur la base de test uniquement** le 04/12.

## Classement des modules

| Module | Catégorie | Accès | Disponible | Manquant | Tests | Coût | Condition de mise en production |
|---|---|---|---|---|---|---|---|
| Correctif P0 « Script error. » au partage | **Testé** | Partout (invisible) | Plus d'écran plein. Erreurs classées, anonymisées, notées. Bandeau discret pour les seules erreurs de Bellaïa. | Recette sur iPhone réel | Unitaires 36/36 ; simulateur 19/19 (branche), 18/18 (paquet compilé) ; anomalie reproduite sur l'ancien code | 0 € | Votre GO |
| Correctif PWA (identité TEST, session d'une autre base, « Diagnostic de Bellaïa ») | **Testé** | Accueil → Paramètres · Diagnostic ; connexion → Diagnostic | Voir `PWA_APPLICATION_INSTALLEE.md` | Recette sur iPhone | 52/52 ; base de test 38/38 ; production simulée 13/13 | 0 € | Votre GO (paquet à reconstruire sur le P0) |
| Garde IA + correctif SumUp | **Testé** | — | Plafond IA ; vérification de paiement authentifiée | — | 22/22 ; 21/21 + 7 scénarios de propriété | 0 € | Votre GO (paquet ciblé) |
| **BSH Edit** (17 rubriques) | **Testé** (simulateur + base de test) | Fondatrice → Bella'Secret Home → « ✒ BSH Edit » (carte d'accueil et onglet) | Tableau de bord, Mes ouvrages (lire, écrire, versions), Writing Studio, Personnages, Scénarios (chronologie), Corrections (tableau éditorial), Publication (export **DOCX réel**), Audio (file d'attente), Ventes (formules inactives), Droits, Paramètres | Voice Studio BSH, Cinema, couvertures, mise en page, PDF, EPUB, KDP, vue Missions filtrée | Simulateur 10/10 ; TypeScript 0 | 0 € | Migration 0129 en production + votre GO |
| « Entre deux hommes et un secret » | **En développement** | BSH Edit → Mes ouvrages (base de test) | S1 (11 épisodes, 3 276 mots), S2 (11 épisodes, 6 360 mots), manuscrits originaux intégraux (29 segments, 9 369/9 369 lignes), 6 personnages, 22 étapes de chronologie, tableau éditorial, historique | Vos décisions D1 à D8 | Contrôle en base : 51 chapitres, 51 versions d'origine | 0 € | D1–D8 + migration 0129 |
| Bella'Studio Éditions / moteur commun | **En développement** | Éditions, Éditorial, Bibliothèque | Moteur de parité (19/19), Voice Studio (règles 29/29, simulateurs 137/137), Library | Exports PDF/EPUB, ateliers audio et vidéo | Voir registre | 0 € | Par lot |
| Bibliothèque pédagogique Mo Ti-Péyi (lots 01–09) | **Bloqué** | — | — | Le PDF de 140 pages n'est pas accessible (absent du Drive consulté) | Aucun | 0 € | Transmission du PDF |
| BSH Secret World / Founder's Mansion / Secret City | **En développement** (phase 1) | BSH → Jeux / Monde | Maquette en vue isométrique (phase 1), migration 0144 testée sur base jetable | Multijoueur temps réel, Mansion, éditeur de décoration, chambres, abonnements | Pas de test multijoueur réel | À évaluer (temps réel) | Architecture temps réel validée par vous |
| BSH Secret Voice / Founder Voice | **Non commencé** | — | — | Tout (WebRTC, traitement local de la voix, serveur relais TURN) | — | Un relais TURN peut devenir payant : à évaluer avant de choisir | Étude et choix d'hébergement |
| BSH Virtual Events, BSH Legal, Core proactif et registre des automatisations | **Non commencé** (au-delà de l'existant : actions requises, Secret Agenda, Bellaïa Documents) | — | Bases réutilisables : centre de missions, Secret Agenda, Bellaïa Documents | Moteur d'automatisation côté serveur, modèles juridiques vérifiés | — | 0 € (tâches planifiées gratuites) ; validation juridique professionnelle | Cahiers des charges détaillés validés |
| Jeux (Odyssée, Ti-Code, Secret Games, Duo, Moovii…) | **En développement** ou **non commencé** selon le jeu | Voir l'audit des jeux à venir | — | Audit complet demandé (21 questions par jeu) | — | — | Audit puis priorisation |
| Visuels commerciaux BSH | **Opérationnel** (fichiers livrés) | — | Catalogue et 7 affiches finales | 2 prix à confirmer | Contrôle visuel de chaque affiche par rapport à sa photo d'origine | 0 € (outils locaux gratuits) | Vos 2 prix |

## Paquets prêts (aucun déployé)

1. `paquets/correctif_p0_erreurs_partage_sur_0b3c20a.patch` : **P0**, indépendant. À déployer en premier.
2. `paquets/paquet_cible_pwa_garde_ia_sumup_sur_0b3c20a.patch` : PWA, garde IA et SumUp. **À reconstruire par-dessus le P0** (les deux modifient `ClientWrapper.tsx`).

**Retour arrière** : republier le déploiement ax0qte76t (commit 0b3c20a) depuis Vercel (« Promote to Production »). Aucune migration n'est liée à ces paquets ; le retour est donc immédiat et sans perte de données.

**Erreurs TypeScript de la production** : 1 418 erreurs (1 583 lignes de rapport).
- Réparties sur 13 fichiers, dont 1 001 dans `BellaiaApp.tsx` et 370 dans les modules Événements.
- Types d'erreurs :
  - propriétés non déclarées sur des états initialisés à `null` (TS2339 : 625) ;
  - noms introuvables (TS2304 : 351) ;
  - propriétés manquantes (TS2739 : 207).
- Ce sont des erreurs de **typage à la compilation**, ignorées par la configuration de production (`ignoreBuildErrors`). Elles ne changent pas le comportement actuel.
- Les deux paquets n'en ajoutent **aucune**.
- Elles sont corrigées sur la branche (0 erreur). Elles disparaîtront avec la fusion complète de la branche.
