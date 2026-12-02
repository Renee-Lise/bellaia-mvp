# Checkpoint — Sauvegarde COMPLET (02/12/2026)

## Résultat
**COMPLET** : exécution 46804303025 du dépôt privé `Renee-Lise/bellaia-sauvegardes` (03:40 → 04:06 UTC), commit de la tâche `d28f1e7`, scripts figés `32e0c86`.

| Contrôle | Résultat |
|---|---|
| Intégrité (SHA-256 des fichiers de la sauvegarde) | conformes |
| Tables du schéma public (production = export = restauré, base PostgreSQL 17 jetable) | **203 / 203 identiques** |
| Comptes (auth.users, export comparé à la production) | 14 = 14 |
| Stockage events-medias | 726 fichiers, 235 739 038 octets, empreinte identique |
| Stockage stocks-images | 7 fichiers, 10 165 401 octets, empreinte identique |
| Archive chiffrée (AES-256, phrase de la fondatrice) | 253 318 982 octets, empreinte sha256:e3394f52…148141f, conservée jusqu'au 09/12/2026 |
| Secrets dans les journaux (5 exécutions) | aucun (adresses et jetons : 0 occurrence non masquée) |

Erreurs résiduelles de restauration, sans effet sur les 203 tables : rôles 1, structure 4 (3 publications, 1 extension propres à Supabase), données 36 (33 relations et 3 colonnes absentes de l'environnement jetable minimal). Les comptes sont vérifiés dans l'export, pas rechargés (schéma auth géré par Supabase).

## Corrections apportées en cours d'exécution (5 exécutions)
1. Adresse de connexion : le secret `SUPABASE_DB_URL` contenait un autre mot de passe (diagnostic OUI/NON). L'adresse Session pooler est désormais construite à partir de `SUPABASE_DB_PASSWORD` (encodée, masquée).
2. Comptage : exports `--use-copy` (une ligne par enregistrement).
3. Restauration : schéma public vidé après l'environnement minimal ; données chargées sans contrôle de dépendance (méthode standard données seules).
4. Fichiers : `storage cp` expérimental remplacé par un téléchargement fichier par fichier (adresses publiques ; clé de service refusée au jeton, 403). Compartiment privé non vide sans clé : écart signalé.
5. Durcissement : actions et CLI figées par empreinte, secrets limités aux étapes, PostgreSQL 17.

## Fichiers
`supabase/sauvegarde/sauvegarde_complete.sh`, `supabase/sauvegarde/telecharger_stockage.py`, `supabase/tests/restauration/verifier_restauration.sh`, `docs/deploiement/sauvegarde-iphone/sauvegarde.yml` (copie de la tâche du dépôt privé).

## Prochaine action
Étape 5 bis (0142, 0134a, retour arrière privé 0138 dans la chaîne complète), puis accord de la fondatrice pour les vagues de migrations. Aucune migration lancée.

## Reprise du 02/12/2026 (soir) — sauvegarde pérennisée
- Tâche quotidienne (02:17 UTC), complète le dimanche ; archive publiée, retéléchargée, déchiffrée et restaurée à chaque exécution ; conservation 14/4/6 ; alertes par ticket (vérifiées : créé puis refermé automatiquement).
- Preuves : 46992490400 (complète, COMPLET), 46993809825 (quotidienne, COMPLET).
- Limite : configuration Auth non exportable avec le jeton actuel (403).
- Documentation : `docs/sauvegarde/POLITIQUE_SAUVEGARDE.md`.
- Prochaine action : aucune (surveillance par tickets).
