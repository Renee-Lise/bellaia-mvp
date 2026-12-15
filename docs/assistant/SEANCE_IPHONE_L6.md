# Séance unique de configuration sur iPhone (L6, recette limitée à la fondatrice)

Durée estimée : 20 à 30 minutes. Version servie le 14/12/2026 : `a655a2d`. Guide détaillé : `docs/assistant/RACCOURCIS_IOS.md`.

## Avant de commencer
- iPhone sous iOS 16.4 ou plus récent.
- Bellaïa installée sur l'écran d'accueil (Safari → Partager → « Sur l'écran d'accueil ») et ouverte depuis l'icône.
- Connexion faite avec votre compte fondatrice.

## Étapes (cochez chaque résultat)
| # | Action | Résultat attendu | OK ? |
|---|---|---|---|
| 1 | Compte → Réglages → Bellaïa Voice | L'écran s'ouvre ; voix, brief, notifications, appareils, raccourcis | |
| 2 | « Tester le briefing » | Le brief du jour est lu ; un brief absent est dit comme tel | |
| 3 | « Activer les notifications », puis accepter | État « activées » | |
| 4 | Appareils → associer « iPhone de Renée-Lise » | Un jeton s'affiche **une seule fois** : le copier tout de suite | |
| 5 | Créer le raccourci « Bellaïa — Brief du matin » (adresse affichée, en-tête `Authorization: Bearer` + jeton) | Siri lit un brief **discret** : nombres et pôles, aucun nom ni montant | |
| 6 | Dupliquer pour : Toutes mes notifications, Nouvelles commandes, Mes priorités, Bilan du soir (changer seulement l'adresse) | Chaque raccourci répond, toujours en mode discret | |
| 7 | « Bellaïa — Conversation » | Ouvre Bellaïa sur /voix | |
| 8 | Dire « Bonjour » à Bellaïa | Réponse : « Bonjour Renée-Lise ! … » | |
| 9 | Réglages → Accessibilité → Raccourcis vocaux : phrase « Dis Bellaïa » → raccourci Conversation | La phrase est reconnue par l'iPhone (Bellaïa n'écoute pas en permanence) | |
| 10 | Raccourcis → Automatisation → Heure : 8 h 30, tous les jours → « Bellaïa — Brief du matin », sans demander | À 8 h 30, la lecture démarre (limites d'iOS : l'écran doit pouvoir s'allumer) | |
| 11 | Lancer 31 fois un raccourci en moins de 10 min (facultatif) | Au-delà de 30 : « Trop de demandes » | |
| 12 | Appareils → **Révoquer**, puis relancer un raccourci | « Accès de cet appareil révoqué » ; ensuite réassocier (étape 4) | |

## Ce qui est volontairement impossible
- Lire un nom, un montant ou un message par raccourci : il faut ouvrir Bellaïa et être connectée.
- Exécuter une action (paiement, envoi, suppression) par la voix.

Notez tout écart avec une capture : il sera corrigé avant la validation définitive.
