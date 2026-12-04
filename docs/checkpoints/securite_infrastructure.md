# Checkpoint : sécurité et infrastructure (04/12/2026)

## Fait
- Audit de sécurité du 04/12 : terminé. Compte rendu et suites dans le dépôt privé (`securite/`).
- Copies OpenAI preview et development neutralisées (autorisé) ; la production est intacte.
- Alerte sauvegarde > 26 h : tâche planifiée quotidienne, en lecture seule.
- Diagnostic `TEST_DB_URL` enrichi (catégorie d'erreur sans affichage) : mot de passe refusé.

## Bloqué (action fondatrice)
- bellaia-test : réinitialiser le mot de passe de la base, puis mettre le secret à jour.
- Décisions de sécurité listées dans le dépôt privé.
- Sauvegardes : désactiver puis réactiver le workflow « Sauvegarde Bellaïa ».

## Prochaine action
1. Après la correction du secret : environnement de test, étapes 1 à 10.
2. Après la réactivation : vérifier le premier déclenchement `schedule` réel, l'intégrité, le chiffrement, la restauration, les quotas et la conservation.
