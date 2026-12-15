# Checkpoint : Bellaïa Personal Intelligence (Identity, CRM, notifications, voix)

Dernière mise à jour : 15/12/2026. Consigne du 15/12 interrompue à « La civilité » : suite à demander. Rien de ce chantier n'est déployé.

## Fait (branche `claude/session-sdcuy0`)

**Phase 1 : identité**
- `src/lib/identite.ts` et `tests/unit/t_identite.js` (31/31).
- Route d'inscription corrigée.
- `src/components/CompletionProfil.tsx`, monté dans `BellaiaApp` quand la base indique un prénom ou un nom vide.
- `tests/iphone/t_completion_profil.js` : 10/10 sur simulateur. Le mock se lance avec `MOCK_PROFIL_VIDE=1`.
- Migration 0169 et son retour arrière, testés sur bellaia-test.

**Phase 2 : brief et raccourci**
- `src/lib/raccourcis.ts` et `tests/unit/t_raccourcis.js` (18/18).
- Routes `api/assistant/appareils` et `api/assistant/raccourci`.
- Migration 0170 et son retour arrière, testés sur bellaia-test.
- Mode d'emploi : `docs/assistant/RACCOURCIS_IOS.md`.
- Réglage `heure_matin` passé à 7 en production.

## Fait le 15/12/2026
- Écran Compte → Réglages → Bellaïa Voice (`src/modules/assistant/ReglagesBellaiaVoix.tsx`) : voix, brief, notifications, appareils, 6 raccourcis. Simulateur 15/15.
- Brief : rubrique « Nouveautés à traiter » (notifications, nouveaux comptes, demandes de devis, candidatures, paiements). Brief 30/30, simulateur 14/14.
- Route du raccourci : brief, soir, notifications, commandes, priorités, détail d'une rubrique (`rubrique=`). Règles 24/24.
- Correction de la documentation Apple : « Dis Bellaïa » est possible avec les Raccourcis vocaux d'accessibilité.
- Dossier des lots : `docs/deploiement/LOTS_15-12-2026.md` (6 lots, 0 erreur TypeScript après chacun).

## Vérification du brief à 7 h (14/12, lecture seule en production)
- Brief du 14/12 préparé à 07 h 35, heure de Cayenne, donc avant 8 h 30. 0 table illisible ; 32 décisions (correctif L2 déployé).
- `notifie_le` vide : aucun appareil abonné aux notifications.

## Reste à faire (dans l'ordre)

2. Centre des notifications commun. La table `bellaia_notifications` existe (3 lignes) mais n'a ni statut de traitement, ni priorité, ni pôle : migration à préparer.
3. CRM : enrichir le Répertoire (0145) avec une fiche par personne (commandes, rendez-vous, rôles), recherche et filtres.
4. Consentements par finalité et par canal (cases décochées, preuve, version) : migration à préparer.
5. Rubriques du raccourci au-delà du brief : notifications, commandes, devis, rendez-vous, missions.
6. Tests sur iPhone physique : 8 h 30, téléphone verrouillé, haut-parleur et écouteurs, révocation.

## Blocages

- GO nécessaire pour 0169, 0170 et le déploiement.
- Aucun appareil n'est abonné aux notifications push (0).
- Canaux SMS et WhatsApp : aucune intégration, aucun abonnement. Rien à présenter comme fonctionnel.

## Point d'arrêt du 14/12 (fin d'après-midi)
- Sauvegarde COMPLÈTE lancée par Claude : exécution 49291540604, verdict COMPLET (232/232 tables, auth 26/26, 733 fichiers, 373 règles, 0 orphelin, 0 alerte ouverte), étiquette sauvegarde-2026-12-14-1305-complete.
- 0171 v2 : 46/46 sur bellaia-test + retour arrière vérifié (commit 1fee16f). Autorisation spécifique requise pour la production.
- L6 : lecture toujours discrète par raccourci (ab4f0f2), tests ajustés avec justification. Paquet lot-l6 (copie de main + 9 commits) : TS 0, unitaires OK, simulateur 15/15, 15/15, 12/12, 14/14, 13/13.
- 0170 v3 : portée « detail » retirée de la contrainte. Re-test sur bellaia-test INTERROMPU (l'outil Supabase a demandé une confirmation restée sans réponse). À refaire avant production.
- L5 : en production, le verrou des rôles est l'ancienne version (0134 non appliquée) ; « attribution sécurisée des rôles » exige l'autorisation de 0134 (elle modifie aussi les droits du personnel sur les profils, Elsa comprise). Restent : statuts de profil, comptes fictifs des tests.
- NEXT : re-test 0170 sur bellaia-test → appliquer 0170 en production → pousser lot-l6 sur main → vérifier la version servie ; audit bellaia-mvp (lecture seule) ; contrôle du brief.
