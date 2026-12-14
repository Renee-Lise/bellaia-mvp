# Checkpoint : Bellaïa Personal Intelligence (Identity, CRM, notifications, voix)

Dernière mise à jour : 14/12/2026. Rien de ce chantier n'est déployé.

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

## Reste à faire (dans l'ordre)

1. Écran « Bellaïa → Réglages vocaux » : associer, lister et révoquer les appareils ; choisir le mode discret.
2. Centre des notifications commun. La table `bellaia_notifications` existe (3 lignes) mais n'a ni statut de traitement, ni priorité, ni pôle : migration à préparer.
3. CRM : enrichir le Répertoire (0145) avec une fiche par personne (commandes, rendez-vous, rôles), recherche et filtres.
4. Consentements par finalité et par canal (cases décochées, preuve, version) : migration à préparer.
5. Rubriques du raccourci au-delà du brief : notifications, commandes, devis, rendez-vous, missions.
6. Tests sur iPhone physique : 8 h 30, téléphone verrouillé, haut-parleur et écouteurs, révocation.

## Blocages

- GO nécessaire pour 0169, 0170 et le déploiement.
- Aucun appareil n'est abonné aux notifications push (0).
- Canaux SMS et WhatsApp : aucune intégration, aucun abonnement. Rien à présenter comme fonctionnel.
