# Lot A2 : dossier de mise en production par sous-lots (10/12/2026)

**Statut : préparé et non appliqué en production.** Aucune migration du lot A2 ne sera appliquée sans le GO explicite de la fondatrice, sous-lot par sous-lot.

## Préalable

Le dispositif de sauvegarde et de restauration est **validé techniquement** le 10/12. L'exécution 48622913279 donne :
- verdict COMPLET ;
- 0 erreur inattendue ;
- 223/223 tables et 26/26 tables d'authentification ;
- 109 fonctions, 48 déclencheurs et 357 politiques identiques à la production ;
- 9/9 compartiments et 733/733 fichiers ;
- 44/44 règles du stockage.

Le détail est dans `docs/guardian/BELLAIA_GUARDIAN.md`. **Il reste votre validation de ce dispositif**, préalable que vous avez fixé.

## État réel, lu le 10/12/2026

| | Production (`juewoennvtumkgbrbhme`) | bellaia-test (`ypxqpecnrxxpqqmnngkz`) |
|---|---|---|
| Migrations appliquées parmi 0129–0163 | 0129 et 0134a seulement | 0158, 0159, 0162, 0163 |
| Tables 0130, 0131, 0150, 0152, 0155, 0161 | absentes | absentes |

## Migrations du lot (liste exacte)

Chaque migration a son fichier de retour arrière dans `supabase/migrations/rollback/`.

| N° | Objet | Dépend de | Commit | Test | Écrans concernés |
|---|---|---|---|---|---|
| 0130 | Éditions pédagogiques (fiches, versions de scènes) | socle production | df05fd3 | `supabase/tests/0130_editions_pedagogiques` | Éditions, éditeur Ti-Colibri |
| 0131 | Agenda : disponibilités et indisponibilités | socle | df45ca9 | `0131_agenda_disponibilites` | Créneaux disponibles |
| 0132 | Documents des hôtes (fonction de dépôt) | socle | bab1e7f | `0132_hotes_documents` | BSH, espace hôte |
| 0150 | Centre de missions complet, rapports analysés par Core | socle | c41e0ec | `0150_missions` (réversibilité incluse) | Centre des actions |
| 0152 | Arbitrages éditoriaux, univers adulte (studio seul) | **0129** (en production) | 11adbc1 | `0152_arbitrages` | Writing Studio (18+, jamais jeunesse) |
| 0155 | Documents : verrou après signature, journal, partage limité | socle | 4836f66 | `0155_documents` | Bellaïa Documents |
| 0157 | Documents financiers : retrait de l'accès de l'assistante sans « finances.voir » | socle | 4ca4c25 | chaîne complète | Documents (sécurité) |
| 0158 | Voice Studio : sessions vocales, audio privé | socle | 28f7606 | `0158_voice_studio` ; appliquée sur bellaia-test | Voice Studio |
| 0159 | Atelier pédagogique : idées, circuit en 10 statuts | socle | be742dc | `0159_atelier` ; appliquée sur bellaia-test | Atelier pédagogique |
| 0161 | Bellaïa Loyalty : programmes, cartes, consentements | socle | e473b2a | `0161_loyalty` (24/24) | Loyalty (non certifié, sans contrat) |
| 0162 | Mémoire de Bellaïa Personal Intelligence (propriétaire seule) | socle | d34e342 | `0162_0163` (14/14) ; appliquée sur bellaia-test | Assistante vocale, mémoire |
| 0163 | Jeux intégrés, hébergés en privé (lecture fondatrice) | socle | d34e342 | `0162_0163` ; appliquée et chargée sur bellaia-test | Bellaïa Play (Ti-Code V3, Odyssée V7) |

**Hors lot A2 :** les fonctionnalités suivantes n'ont aucune migration et ne demandent qu'un déploiement du code :
- Signature (navigation) ;
- Import Studio (écran) ;
- Bellaïa Play (catalogue) ;
- Bellaïa Guardian.

## Sous-lots indépendants proposés

Les migrations sont **additives**. Aucune ne dépend d'une autre migration du lot, et 0152 ne dépend que de 0129, déjà en production. On peut donc les déployer séparément, dans cet ordre conseillé : du risque le plus faible au plus sensible.

| Sous-lot | Contenu | Risque | Effet si non déployé |
|---|---|---|---|
| **A2-0, code seul** | Signature, Import Studio, Bellaïa Play (sans les jeux intégrés), Guardian | Faible : aucune donnée modifiée | Ces écrans restent invisibles |
| **A2-1, assistante** | 0162 et 0163 | Faible : 2 tables nouvelles, propriétaire seule ou lecture fondatrice | Mémoire conservée sur l'appareil seulement ; jeux intégrés indisponibles |
| **A2-2, sécurité documents** | 0157 et 0155 | Moyen : 0157 **retire** un accès à l'assistante | Les documents financiers restent lisibles par l'assistante |
| **A2-3, édition** | 0130, 0158, 0159, 0152 | Moyen : 0152 concerne l'univers adulte, isolé | Atelier et Voice Studio sans enregistrement serveur |
| **A2-4, organisation** | 0150, 0131, 0132 | Moyen : 0150 modifie `bellaia_actions` (colonnes nullables, retour arrière testé) | Centre des actions simplifié ; pas de créneaux |
| **A2-5, Loyalty** | 0161 | Moyen : recette bellaia-test non faite | Pas de cartes de fidélité |

## Procédure pour chaque sous-lot (après GO)

1. Lancer une sauvegarde manuelle. Le verdict doit être **COMPLET avec 0 erreur inattendue** ; Guardian l'affiche.
2. Relever les permissions avant, en lecture seule.
3. Appliquer les migrations du sous-lot (outil de migration, **jamais `supabase db push`**).
4. Vérifier les tables, les règles d'accès (RLS) et les accès anonymes refusés.
5. Déployer le code du sous-lot.
6. Faire le contrôle fonctionnel.
7. Lancer une nouvelle sauvegarde et vérifier le verdict COMPLET.

**Retour arrière :** exécuter `rollback/<n°>_*_rollback.sql` dans l'ordre inverse. Pour le code, faire un *Instant Rollback* Vercel vers le déploiement précédent.

## Anomalies résiduelles

- **TypeScript.** Environ 1 400 erreurs dans `main` (production), 0 sur la branche. L'écart doit être résorbé par le déploiement de la branche.
- **Configuration Auth** non exportable (403). À reporter à la main en cas de reconstruction.
- **Écran Guardian** : lecture en direct inactive tant que le jeton de lecture n'est pas configuré. C'est votre seule action, gratuite ; voir `docs/guardian/BELLAIA_GUARDIAN.md` §8.
- **Recette sur téléphone réel** : non faite pour les écrans A2. Seuls des tests sur simulateur ont été faits.

## Coûts

**0 €.** Le lot reste dans l'offre gratuite de Supabase, de GitHub Actions (environ 250 minutes sur les 2 000 du mois) et de Vercel. Aucun service payant n'est ajouté, aucune IA payante n'est utilisée.
