# Protocole officiel de validation et de mise en production (fondatrice, 15/12/2026)

Référence permanente pour toute mise en production : fonctionnalité, correction, migration, interface, automatisation, intégration, jeu ou outil métier. Ce protocole ne vaut pas GO global.

## 1. Environnements
Développement → base de test bellaia-test → préversion Vercel → production (`main`).
Aucune donnée fictive n'est conservée en production.

## 2. Fiche de lot (obligatoire)
- Identifiant et objectif.
- Fonctionnalités incluses et exclues.
- Commits, fichiers, migrations, dépendances, permissions.
- Risques, coûts, résultats des tests, retour arrière.

Un lot regroupe des développements autorisés. Jamais de GO global pour une branche qui en mêle d'autres.

## 3. Critères bloquants
- TypeScript sans erreur et compilation réussie.
- Tests unitaires, d'intégration et de non-régression réussis.
- Dépendances et compatibilité avec la production vérifiées.
- Aucun conflit Git, aucun défaut bloquant connu, aucun secret ni donnée exposés.

Un test n'est jamais affaibli pour réussir. Toute modification de test est justifiée.

## 4. Migrations sensibles

**Avant :**
- sauvegarde complète récente, intégrité vérifiée, restauration vérifiée ;
- tables concernées identifiées ;
- essai sur bellaia-test, avec retour arrière et réexécution.

**Après :**
- contrôle des données, des permissions, des fonctions et déclencheurs, des parcours ;
- sauvegarde post-déploiement.

Un retour arrière ne réintroduit jamais une faille corrigée.

## 5. Sécurité (à chaque lot)
- Permissions anonymes et connectées, RLS, privilèges hérités, droits par défaut des nouvelles tables.
- Isolation des clients, des entreprises, des partenaires et des collaborateurs.
- Données financières et personnelles.
- Séparation adultes / jeunesse.
- Secrets et jetons.

Toute faille critique nouvelle entraîne un NO GO du lot.

## 6. Validation fonctionnelle
Le parcours complet est testé : un écran qui s'affiche ne suffit pas. Le simulé est signalé comme tel.

## 7. iPhone
On distingue toujours quatre niveaux de test :
1. navigateur ;
2. simulateur iPhone ;
3. Safari sur iPhone physique ;
4. application sur l'écran d'accueil.

Une fonction qui dépend du matériel ou des permissions iOS ne peut être que « en recette » avant le test réel.

## 8. Graphisme, droit, commerce
- Chartes par marque, direction Bellaïa Signature.
- Print Studio : validation technique du fichier ≠ validation graphique ≠ validation après impression.
- BSH World : qualité de référence Hollywood Merge et maquette BSH World transmise, avec une identité et des ressources graphiques originales.
- RGPD, mineurs, fiscalité, paiements, informations alimentaires, conformité des produits, droits et licences.
- Ce qui n'est pas validé juridiquement reste désactivé pour l'usage commercial concerné.

## 9. Autorisations
**Sans nouvel accord** (dans le cadre des travaux approuvés) : développements gratuits, bellaia-test, tests, brouillons, préparation des migrations, des sauvegardes et des déploiements, documentation.

**Accord explicite obligatoire** :
- mise en production non autorisée ;
- migration en production ;
- dépense ou abonnement ;
- permissions sensibles ;
- suppression irréversible ;
- encaissement réel ;
- publication commerciale.

## 10. Décisions par lot
- **GO PRODUCTION** : tous les critères bloquants sont satisfaits.
- **GO RECETTE LIMITÉE** : accès réservé à la fondatrice ou à des comptes de test, fonctions sensibles désactivées.
- **GO PARTIEL** : seule une partie du lot est autorisée.
- **NO GO** : défaut bloquant.

## 11. Après déploiement
- Version réellement servie, Vercel, Supabase, routes, erreurs, permissions, données.
- Nouvelles fonctions, non-régression, automatisations.

Rien n'est annoncé « déployé » avant que la version attendue soit servie. En cas d'anomalie bloquante : suspension ou rétablissement.

## 12. Preuves
À enregistrer dans Guardian, le Centre des actions, le registre et le dossier des déploiements.

Les dates distinctes à tenir : autorisation, exécution, tests, déploiement, vérification, recette utilisateur, validation opérationnelle. Une autorisation n'est jamais une preuve d'exécution.

## 13. Statuts des fonctionnalités
Non commencé · En conception · En développement · Développé · Testé techniquement · Testé sur bellaia-test · Testé sur simulateur · Prêt pour production · Autorisé · Déployé · Accessible · En recette réelle · Opérationnel et validé · Suspendu · Bloqué.

Chaque statut est daté, avec sa preuve quand c'est pertinent.


*Reconfirmé par la fondatrice le 14/12/2026 (soir) comme référence permanente ; intégré aux règles de contrôle de Guardian (checklist de lot) et au dossier des déploiements.*
