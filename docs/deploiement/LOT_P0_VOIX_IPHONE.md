# Lot P0-VOIX : Bellaïa ne répond pas quand on lui parle sur l'iPhone (21/12/2026)

| Élément | Valeur |
|---|---|
| Base | production 884e7fb (lot O3) |
| Commit du lot | a5f6fd7 (branche locale `lot-p0-voix`) ; branche de travail 0d40419 |
| Fichiers | `src/modules/assistant/BellaiaVoix.tsx`, `src/lib/voix/syntheseVocale.ts`, `src/modules/assistant/cerveau.ts` (libellés), tests `t_voix_ios.js` (nouveau), `t_voix.js` |
| Migrations | aucune |
| Coût | aucun |

## Cause

Elle est reproduite sur 884e7fb par `tests/iphone/t_voix_ios.js` : 0 phrase transmise.

1. Safari iOS ne renvoie que des résultats de reconnaissance **provisoires**. Or la phrase n'était transmise que si un résultat « définitif » arrivait. Elle était donc perdue au silence, sans message.
2. La synthèse iOS refuse de parler hors d'un geste (« not-allowed »), et cet échec était silencieux.
3. La capture du micro par les ondes (getUserMedia), en même temps que la reconnaissance, la coupe sur iPhone.

## Correctif

- La dernière transcription provisoire est retenue.
- La synthèse est débloquée au toucher (micro, sphère, envoi). L'identité vocale ne change pas.
- Sur iPhone, les ondes suivent la transcription au lieu de capter le micro.
- Les erreurs de lecture s'affichent.
- États visibles : À l'écoute, Compréhension, Réflexion, Réponse, Erreur.

## Tests (simulateur iPhone 13, pas un iPhone réel)

- t_voix_ios : 12/12 (phrases successives, interruption puis reprise, micro refusé, saisie écrite).
- Non-régression : t_voix 21/21, conversation 11/11, identité 13/13, réglages 15/15, brief 14/14, fiche 14/14, Voice Studio 137/137.
- Unitaires : 36/36, 113/113, 42/42, 46/46, 29/29.
- tsc 0, build OK.

## Retour arrière

Redéployer 884e7fb (Vercel « Instant Rollback ») ou revenir sur le commit. Aucune donnée n'est touchée.

## Recette sur l'iPhone physique (après déploiement)

Faire les essais dans Safari, puis dans l'application installée sur l'écran d'accueil :
1. Toucher le micro, dire « Bonjour Bellaïa ». Attendu : le texte apparaît, puis la réponse écrite, puis la voix.
2. Enchaîner une deuxième demande.
3. Toucher la sphère pendant que Bellaïa parle : elle se tait.
4. Refaire une demande : elle répond.

En cas d'échec, noter le message rose affiché : il indique l'étape fautive.

## Recette du 21/12 sur iPhone physique : 4/8
- **Validé** : écoute de la voix, réponse orale, identité vocale conservée, application installée.
- **À vérifier ou corriger** : transcription exacte, relances contextuelles, interruption et reprise, Safari.

## Lot P0-VOIX-2 (préparé, testé, NON déployé : GO requis)
Base : production a5f6fd7. Commit du lot : branche locale `lot-p0-voix2`. Aucune migration, aucun coût, voix sélectionnée inchangée.

**Corrections**
1. **Transcription** : Safari iOS laisse TOUS les segments provisoires. Le moteur ne gardait que le dernier, donc le début de la phrase était perdu. Désormais, tous les segments sont assemblés, et le délai de silence passe à 2 s sur iPhone.
2. **Contexte** :
   - « Tu peux répéter s'il te plaît ? », « Redis-moi ça », « Encore une fois », « Reprends » répètent la dernière réponse ;
   - « Et demain ? », « Et la semaine prochaine ? » complètent la demande précédente ;
   - les questions libres (« Quels sont mes rendez-vous demain ? », « Mon programme aujourd'hui », « Qu'est-ce que j'ai demain ») vont au moteur interne : avant, elles donnaient « pas compris ».
3. **Interruption** : la fin de la parole interrompue ne relance plus une deuxième écoute.
4. **Safari** : une ligne « Diagnostic » dans les réglages de l'écran vocal indique le mode (navigateur ou application), la reconnaissance, le nombre de voix françaises et la dernière erreur de voix.

**Tests**
- Simulateur : t_voix_ios 17/17, t_voix 21/21, conversation 11/11, identité 13/13, réglages 15/15, brief 14/14, fiche 14/14.
- Unitaires : t_voix_ios_regles 20/20, intentions 46/46, conversation 42/42, voix 113/113, moteur interne 73/73.
- tsc 0, build OK.
