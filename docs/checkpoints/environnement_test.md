# Checkpoint : environnement de test bellaia-test

- Dépôt privé (workflow « Environnement de test ») : 348b9b1, 6a79b3e, diagnostic de format, 3fa637b (mode session 5432).
- Exécutions :
  - 47170842060 : garde-fou OK (cible bellaia-test), connexion refusée (authentification).
  - Diagnostic sans connexion : mot de passe entouré de crochets dans TEST_DB_URL.
- Vercel : 21 variables preview limitées à `claude/session-sdcuy0` (base de test, clé de service neutralisée, paiements, IA et notifications neutralisés). Aucun enregistrement de production modifié.
- Blocage : correction du secret TEST_DB_URL par la fondatrice.
- Prochaine action : relancer `etape=structure`, puis `controle`, puis `vague2` (commit de la branche), puis les tests par rôle sur la préversion.
- Décision en attente : retrait de la cible « preview » des enregistrements partagés avec la production (autres branches).
