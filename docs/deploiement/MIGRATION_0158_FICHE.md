# Fiche de décision — migration 0158 « Voice Studio » (23/12/2026)

**Statut : PRÉPARÉE, RÉPÉTÉE, NON APPLIQUÉE. Application uniquement sur GO explicite de la fondatrice.**

## Objet
Enregistrement côté serveur des sessions de dictée éditoriale (Bella'Studio Éditions) et de leur audio, dans un espace privé.
Aujourd'hui, l'écran Voice Studio (en production) dicte et relit sur l'appareil seulement : rien n'est conservé côté serveur.

## Contenu (strictement additif, aucune table existante modifiée)
| Objet | Rôle |
|---|---|
| Table `editorial_sessions_voix` | Sessions : titre, type, niveau, espace (jeunesse, éditions, motipy), 12 statuts, étapes, versions en **ajout seul**, segments, chemin audio |
| Fonction `editorial_voix_garde` | Déclencheur : original jamais remplacé, versions jamais supprimées, statuts réservés à la fondatrice, autrice immuable, aucun ouvrage adulte rattaché |
| 4 règles RLS sur la table | Chacune ne voit que ses sessions ; la fondatrice voit tout ; création exige la permission `editions.voix.dicter` |
| Compartiment `voix-prive` | **Privé**, audio seulement, 50 Mo par fichier, rangé par personne ; 3 règles (déposer, écouter, supprimer) |
| Droits | `authenticated` seulement ; **aucun droit pour anon** |

## Prérequis vérifiés en production (lecture seule, 23/12)
- Fonctions `a_permission` et `is_fondatrice` présentes ; table `histoires_tomes` présente.
- Table `editorial_sessions_voix` et compartiment `voix-prive` **absents** (pas de conflit).
- Coût : aucun (offre gratuite ; stockage privé dans le quota inclus).

## Tests
| Test | Résultat |
|---|---|
| Base jetable PG16 (session d'origine) : application ×2, retour arrière vide et avec données, réapplication, 36 scénarios | concluant (voir `supabase/tests/0158_voice_studio/`) |
| Copie restaurée de production `sauvegarde-2026-12-23-1256-complete` (verdict COMPLET), exécution 51341065816 | application ×2 OK ; 0 ligne modifiée dans les tables existantes ; retour arrière OK, 0 différence ; structure identique ; réapplication 1/1 |
| Scénarios de sécurité sur la copie restaurée (transaction annulée), exécution 51346347352 | **39 conformes, 0 échec, 0 erreur** (isolation par personne, jeunesse/adulte, versions en ajout seul, compartiment privé audio 50 Mo, aucun accès anonyme) |

## Risques et parades
- Fuite d'audio : compartiment privé, dossier par personne, aucune lecture anonyme (scénarios 29 à 34).
- Mélange jeunesse / adulte : contrainte d'espace et déclencheur (scénarios 20, 20b, 22).
- Perte de texte original : versions en ajout seul (scénarios 9 à 12).

## Procédure sur GO
1. Sauvegarde complète avec verdict COMPLET (avant).
2. Application de `0158_voice_studio.sql` (une fois).
3. Contrôles en production dans une transaction annulée : anon refusé, RLS forcée, compartiment privé.
4. Sauvegarde complète COMPLET (après) ; registre et plan des migrations mis à jour.

## Retour arrière
`supabase/migrations/rollback/0158_voice_studio_rollback.sql` : ferme l'accès et conserve les données (répété : 0 différence sur les tables d'origine).
