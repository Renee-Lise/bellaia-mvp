# Lot de livraison v3 : partage des documents, BSH Edit, Bellaïa sans crédits IA (09/12/2026)

**Statut : prêt, NON déployé.** Le dépôt sur `main` demande une confirmation explicite de la fondatrice.

## Ordre de mise en service
1. **Paquet v2** `2ccdb17` (PWA, garde IA, SumUp, P0 conservé).
   - GO conditionnel de la fondatrice, dont toutes les conditions sont remplies le 09/12 :
     - recette iPhone du P0 validée ;
     - sauvegarde COMPLÈTE du 09/12 (exécution 48208697390) avec vérification et restauration réussies ;
     - dépendances `ia_reserver` et `ia_solder` présentes en production ;
     - tests verts ; retour arrière prêt.
   - La poussée vers `main` a été **refusée par la couche de sécurité de la session** (action de production) : elle attend une confirmation directe de la fondatrice.
2. **Lot v3** `2b4ee8c` (contient v2), à valider séparément :
   - **Partage des documents** : le vrai fichier PDF part par la feuille de partage ; le message est copié à part ; téléchargement possible ; plus aucun faux « PDF en pièce jointe » ni « devis envoyé ».
   - **BSH Edit** : accès permanent Fondatrice → Bella'Secret Home → BSH Edit (carte d'accueil et onglet), 17 rubriques. Sans la migration 0129, il affiche un message explicite.
   - **Bellaïa sans crédits IA** : moteur interne (agenda, rendez-vous, retards, actions requises, commandes, paiements, stocks, manuscrits, documents, échéances) sous les droits de la personne connectée ; quand le fournisseur d'IA est indisponible, une explication en français est affichée.
- Patchs : `docs/deploiement/paquets/paquet_cible_pwa_garde_ia_sumup_sur_661ef1f.patch` (v2) et `paquet_v3_partage_bsh_edit_sur_661ef1f.patch` (v3).
- **Aucune migration** dans ces deux lots.

## Tests du lot v3 compilé en mode production (simulateur Chromium iPhone 13, base simulée)
| Test | Résultat |
|---|---|
| Partage des documents (vrai File PDF, type, signature, annulation, ordinateur, aucun « envoyé ») | 21/21 |
| BSH Edit, navigation de production | 10/10 |
| Bellaïa sans IA (agenda interne sans appel IA ; crédit épuisé expliqué) | 8/8 |
| Erreur au partage (non-régression du P0) | 19/19 |
| Connexion de production | 4/4 |
| PWA de production | 11/13 : 2 écarts connus, entrée Diagnostic de l'espace cliente hors lot |
| Unitaires : pwa 52, garde IA 22, paiements 21, erreurs 36, partage 57, moteur interne 48 | 236/236 |
| TypeScript (sources) | 0 erreur ajoutée (1 418, identique à la production) |

**Non testé sur appareil physique** : comportement réel de WhatsApp et de Mail sur l'iPhone, à vérifier par la fondatrice après déploiement.

## Retour arrière
« Promote to Production » du déploiement `dpl_HkUnJsqTQBAewHEVvyX8MPwQW7Lp` (661ef1f), immédiat et sans perte de données.

## Recette à faire sur l'iPhone après déploiement
1. Gestion → Documents & factures → ouvrir un devis → « Partager le document (PDF) » → WhatsApp → choisir un contact de test : le PDF doit apparaître dans la conversation.
2. « Copier le message » → le coller sous le PDF.
3. Faire la même chose avec Mail : le PDF doit être joint automatiquement.
4. Vérifier que le devis reste « brouillon » jusqu'à « Marquer comme envoyé ».
5. Bella'Secret Home → carte « BSH Edit » visible ; le message sur la migration 0129 s'affiche tant qu'elle n'est pas autorisée.
6. Studio → IA → « Quels sont mes prochains événements ? » : la réponse vient de l'agenda, avec la mention « sans IA payante ».
