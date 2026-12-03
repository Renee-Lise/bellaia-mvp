# Checkpoint : Bellaïa Voice Studio

- **Fichiers** :
  - `src/modules/voix/` : couches, commandes, session, moteurs, lexique, editorial, VoiceStudio ;
  - `src/app/apercu/voix` ;
  - `repertoire.ts` : 11 permissions et le modèle ;
  - `PortailAssistante.tsx` et `BellaiaApp.tsx` : menu fondatrice et vue de l'assistante ;
  - 0158 et son retour arrière ;
  - `supabase/tests/0158_voice_studio` ;
  - chaîne complète ;
  - `tests/unit/t_voix.js`, `tests/iphone/t_voice_studio.js` ;
  - `tests/iphone/t_acces_permissions.js` (5 groupes de permissions).
- **Tests** :
  - unitaires 81/81 ;
  - simulateurs 97/97 ;
  - 0158 en base jetable : 37/37, retour arrière identique ;
  - répétition PostgreSQL 17 : 28/28 (run 47210125731) ;
  - non-régression : accès 42/42, portails 12/12, espace pro 18/18 ;
  - TypeScript : 0 erreur.
- **Progression** : phases 1 et 2 développées ; phases 3 à 6 en partie (gabarits ; tuiles « bientôt »).
- **Blocages** :
  - 0158 non appliquée ; bellaia-test bloqué par le secret TEST_DB_URL ;
  - essais sur appareils réels à faire ;
  - transcription de fichiers et reformulation : pas de moteur gratuit installé.
- **Prochaine action** :
  1. Après correction de TEST_DB_URL : appliquer 0158 sur bellaia-test, relier la sauvegarde serveur et l'envoi à la fondatrice (missions et fil de commentaires).
  2. Essai sur iPhone et Android réels.
  3. Étude Whisper local.

## Mise à jour du 03/12 (nuit)
- Moteur vocal commun Core (`src/lib/voix/moteurVocal.ts`) branché ; « Mes missions » en lecture seule (bellaia_missions, pôle EDITIONS, données connues datées en cas de coupure).
- Tests : unitaires 88/88 ; simulateurs 103/103 ; TypeScript 0.
- Prochaine action : commentaires vocaux de la fondatrice et livrables (après 0158 sur bellaia-test) ; grammaires de commandes par pôle (Food recette, BSH agenda, Core navigation).

## Mise à jour du 04/12
- Circuit en 12 statuts et étape distincte (editorial.ts, 0158 mise à jour : base jetable 39/39) ; transmission locale annoncée « NON envoyée ».
- Assistance conversationnelle (commandes.ts) et accompagnement pas à pas (assistantGuide.ts) ; appareil partagé ; correctif du bandeau d'écoute masqué.
- Tests : unitaires 113/113, simulateurs 127/127, TypeScript 0.
- Blocage : mot de passe de bellaia-test (réinitialisation nécessaire). Prochaine action : charger bellaia-test, puis 0158, sauvegarde serveur, transmission réelle via missions et fil de commentaires, recette sur téléphone.
