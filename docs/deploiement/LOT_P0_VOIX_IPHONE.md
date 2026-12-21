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
