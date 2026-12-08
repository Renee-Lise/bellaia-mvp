# Base de test bellaia-test : renouvellement des accès fictifs et retrait de la fonction d'import

**Préparé le 08/12/2026. Coût : 0 €.**
Workflow privé « Environnement de test » (dépôt privé `bellaia-sauvegardes`, commits `4807be6` et `1bbcea1`).
**Ne jamais relancer `etape=structure`** : cette étape recharge toute la structure et effacerait l'ouvrage importé.

## 1. Vérifier, sans rien modifier (`etape=verifier_comptes`)
Testé le 08/12 (exécution 48172591015, réussie) :
- 8 comptes fictifs ;
- 0 compte réel ;
- 0 session active, 0 jeton actif ;
- 224 tables, toutes sous RLS ;
- ouvrage BSH Edit présent : 3 œuvres, 51 chapitres et 51 versions, 22 repères chronologiques, 6 personnages.

## 2. Renouveler (`etape=renouveler_comptes`)
- **Portée** : seulement les comptes `test.*@bellaia-test.invalid`. Pour chacun, dans une seule transaction :
  - un nouveau mot de passe aléatoire ;
  - la suppression de ses sessions et de ses jetons (déconnexion partout).
- **Aucune** table de contenu n'est modifiée, et les rôles ne changent pas.
- **Garde-fous** :
  - refus si l'adresse est celle de la production ;
  - arrêt avant toute modification si l'ouvrage est introuvable ;
  - inventaire des 64 tables de contenu avant et après : l'exécution échoue s'il diffère ;
  - contrôle que les rôles sont inchangés ;
  - contrôle qu'il reste 0 session.
- **Transmission sécurisée** :
  - les nouveaux accès sont placés dans l'artefact privé `comptes-bellaia-test-renouveles`, conservé **1 jour** ;
  - ils n'apparaissent jamais dans les journaux ;
  - la fondatrice le télécharge elle-même depuis GitHub (dépôt privé → Actions → exécution → Artifacts) ;
  - Claude ne télécharge pas cet artefact.
- **Ancien artefact** `comptes-bellaia-test` (structure du 04/12) : il a expiré (3 jours), et ses mots de passe deviennent de toute façon invalides après le renouvellement.
- **Lancement** : GitHub → `bellaia-sauvegardes` → Actions → « Environnement de test » → Run workflow → `etape` = `renouveler_comptes`. Claude peut aussi le lancer sur demande de la fondatrice.

## 3. Vérifier les droits après renouvellement
Relancer `etape=verifier_comptes`, puis se connecter avec chaque rôle sur la préversion (icône « Bellaïa TEST »). Vérifier :
- **fondatrice** : BSH Edit visible, ouvrage présent ;
- **assistante** : accès éditorial limité ;
- **cliente** : aucun accès à BSH Edit ni aux contenus 18+ non autorisés ;
- **partenaire et hôte** : leurs seuls espaces.

## 4. Fonction d'import temporaire (`import-temporaire-bsh-edit`)
- **Constat du 08/12/2026, environ 22 h 10 UTC** : la liste des fonctions de bellaia-test est **vide**. La fonction n'existe plus (elle était neutralisée, en réponse 410, depuis l'import).
- **Reste à contrôler par la fondatrice** : Supabase → bellaia-test → Edge Functions → Secrets. Supprimer le secret de jeton propre à l'import s'il est encore présent ; ne pas toucher aux autres. La liste des secrets n'est pas lisible ici.
