# Lot N2 : Notifications V2 et Mo Ti-Péyi série 2 (code seul)

- **GO** : fondatrice, 15/12/2026 (« GO PRODUCTION — Code uniquement »).
- **Base** : `main` 5ba4ceb. Candidat au retour arrière : le déploiement servi pour 5ba4ceb.
- **Migration** : 0175 est déjà appliquée en production (sauvegardes COMPLET avant et après) ; ce lot n'en ajoute aucune. Le fichier SQL de 0175 est versionné pour la traçabilité.
- **Dépenses** : aucune.

## Contenu
- **Notifications V2**
  - Centre :
    - vues non lues, lues, traitées, historique ;
    - filtre service ou offres ;
    - « Traitée » ;
    - rappels ;
    - lecture vocale (titres seulement).
  - Préférences : canaux, pôles, silence, lecture vocale.
  - Consentements : par canal et finalité, accord ou retrait confirmé, historique en ajout seul.
- **Mo Ti-Péyi série 2**
  - Nouvelles mécaniques : reculer, demi-tour, si fruit, « jusqu'au carbet ».
  - 4 cartes et 3 défis CP.
  - Compteur à 6 étapes.
  - Les cartes restent dans l'onglet réservé à la fondatrice (**aperçu privé**), absentes du compte Famille.

## Garanties
- Aucun envoi automatique.
- Une communication commerciale est refusée par la base sans consentement en vigueur, à la création comme à l'envoi.
- Aucune carte n'est validée ni publiée.

## Tests du paquet
- TypeScript : 0 erreur.
- Unitaires : 12 suites vertes, dont préférences 19/19, centre 22/22, moteur 31/31, cartes 18/18.
- Simulateur iPhone 13 : t_notifications_v2 20/20, t_centre_notifications 15/15, t_crm_360 27/27, t_voix_fiche 14/14, t_jeu_cartes 22/22, t_voix 21/21.

## Retour arrière
Promouvoir de nouveau le déploiement de 5ba4ceb. Aucune garde de sécurité n'est touchée ; la garde commerciale est en base et le reste.
