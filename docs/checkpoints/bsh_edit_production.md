# Checkpoint : BSH Edit en production

**Dernière mise à jour** : 10/12/2026, vers 02 h 40 UTC.

## État
- **0129** : appliquée en production le 10/12/2026.
- **Ouvrage** : importé de façon privée, empreintes identiques. Fiche : `docs/deploiement/MISE_EN_PRODUCTION_BSH_EDIT_0129_2026-12-10.md`.
- **Dépôt privé `bellaia-sauvegardes`** :
  - `scripts/bsh_copie_ouvrage.sh` et `bsh_edit_production.yml` (bc3c55d) ;
  - répétition locale : `scratchpad/repetition_copie_bsh.sh`, 6 scénarios sur 6 conformes.

## Fichiers modifiés
- **Ce dépôt** :
  - `docs/deploiement/MISE_EN_PRODUCTION_BSH_EDIT_0129_2026-12-10.md` ;
  - `docs/REGISTRE_PRODUCTION.md` ;
  - `docs/deploiement/PLAN_MIGRATIONS_CONSOLIDE.md`.
- **Dépôt privé** : 764cad9, bc3c55d.

## Points ouverts
- **Recette iPhone de la fondatrice** : 6 étapes, § 5 de la fiche.
- **Date de naissance absente** du profil fondatrice : `ss_est_adulte()` vaut faux, donc la vue cliente est invisible depuis son compte. Ce renseignement relève de son choix ; rien n'a été modifié.
- **Secret `SUPABASE_DB_URL`** du dépôt privé : n'est plus valide. Il n'est plus utilisé par le workflow BSH. Seul `diagnostic.yml` l'utilise encore : à aligner sur la connexion de la sauvegarde quotidienne lors de sa prochaine utilisation.

## Prochaine action
- Finalisation éditoriale de l'ouvrage : relecture et cohérence, à partir de la continuité existante.
- Parité BSH Edit / Éditions : mutualiser les moteurs (versions, corrections, exports, Voice Studio), avec permissions et bibliothèques distinctes.
