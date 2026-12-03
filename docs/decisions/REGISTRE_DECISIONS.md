# Registre des décisions de la fondatrice

Toute décision enregistrée ici n'est plus présentée comme « à prendre ».
- Son exécution est suivie dans les actions de Bellaïa, avec un historique automatique.
- Les autorisations spécifiques restent toujours nécessaires : déploiement, migration de production, dépense, paiement, publication externe, communication juridique, suppression définitive, permissions sensibles, transfert de données confidentielles.

## Ordre de mission du 3 décembre 2026

| N° | Décision | Traduction opérationnelle | Action ou statut en base |
|---|---|---|---|
| 1 | Incident RGPD : préparer la notification CNIL | Dossier prêt à examiner (Drive privé) ; aucun envoi automatique | `rgpd_incident_1811` : exécution en cours |
| 2 | Supabase : rester sur l'offre gratuite | Pas d'offre Pro ; optimisation et suivi des quotas | `auth_mots_de_passe` : fait (décision) |
| 3 | Environnement de test gratuit autorisé | Projet `bellaia-test` créé (offre gratuite) ; chargement de la structure prêt | — |
| 4 | Lot A-bis : préparation du déploiement validée | Dossier de déploiement ; GO définitif encore requis | — |
| 5 | Vague 2 (messagerie) : préparation complète | Répétition sur copie de sauvegarde réussie ; GO définitif encore requis | — |
| 6 | Actions et Core : décisions enregistrées, statuts réels | Décision prise ≠ exécutée ; planifiée ≠ faite ; masquée ≠ réglée | 9 actions mises à jour, 4 clôtures contestées corrigées |
| 7 | Budget IA : 0 € supplémentaire | Inventaire des outils existants | `ia_credits` : fait (décision) |
| 8 | Food : import payant reporté, méthodes gratuites | Régularisation des allergènes à partir des sources uniquement | `test_import_reel` : reporté ; `allergenes_recettes` : en cours |
| 9 | Canva maintenu ; Bella'Structure poursuivi | Vérifier d'abord les connexions existantes | `canva_connexion` : en cours |
| 10 | PayPal : option inactive conservée | Aucune suppression, aucune réactivation | `paypal_vars` : fait (décision) |
| 11 | Secret Stories : ligne éditoriale validée | Adulte ; romance, dark romance, suspense, mystère ; sensualité non graphique ; avertissements par œuvre ; aucune génération payante ; aucune publication sans validation | `secret_stories_ligne_editoriale` : fait |
| 12 | Ti-Colibri et P'tit Lion : import privé en préparation | Aperçu avant écriture ; aucun tome n'est réputé finalisé | `ticolibri_manuscrits` : en cours |

**Autonomie (point 15)** : pas de nouvelle demande pour les modifications mineures de code, les tests locaux, le classement de documents ou les brouillons. Les autorisations spécifiques listées plus haut restent obligatoires.

## Clôtures corrigées le 03/12

Le principe retenu est le suivant : masquer n'est pas régler, une migration planifiée n'est pas exécutée, un compte transféré n'est pas une tâche terminée.

| Action | Avant | Maintenant |
|---|---|---|
| Prix BSH provisoires | « réglée » (0 produit visible) | **bloquée** : produits masqués, prix toujours à fixer |
| Comptes partenaires | « réglée » (comptes existants) | **validation technique** : vérifier que la bonne personne a les bons accès (2 comptes, 11 permissions) |
| Migrations 0130 à 0132 | « remplacée par les vagues » | **bloquée** : non appliquées, en attente du GO de vague |
| Plan TypeScript | « atteint » | **validation technique** : 0 erreur sur la branche, environ 1 400 en production jusqu'au déploiement du lot A-bis |
| Rôle assistante (espace fondatrice) | « corrigée » | **terminée avec preuve** : correction en production (`0b3c20a`), à confirmer par vous |
