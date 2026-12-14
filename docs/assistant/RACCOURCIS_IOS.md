# Bellaïa sur iPhone sans ouvrir l'application : Raccourcis et Siri

Date : 14/12/2026. Statut : **développé et testé (règles unitaires 18/18, migration 0170 testée sur bellaia-test). Non déployé.** La migration 0170 n'est pas appliquée en production, donc les raccourcis ne fonctionneront qu'après votre GO et le déploiement.

## Ce qui est possible, et ce qui ne l'est pas

| Souhait | Avec l'application web actuelle | Ce qu'il faudrait de plus |
|---|---|---|
| « Dis Siri, Bellaïa » | **Oui.** C'est un raccourci nommé « Bellaïa ». | — |
| « Dis Bellaïa » seul, comme mot d'éveil | **Non.** iOS réserve le mot d'éveil à Siri. | Impossible, même avec une application native. |
| Écoute permanente en arrière-plan | **Non.** iOS ne le permet pas à une page web. | Non prévu par Apple, même en natif. |
| Brief lu automatiquement à 8 h 30 | **Oui**, par une automatisation personnelle « Heure de la journée ». | — |
| Lecture téléphone verrouillé ou avec écouteurs | **Oui**, Siri lit le texte du raccourci. | — |
| Conversation continue | **Oui, au premier plan**, dans Bellaïa Voice (/voix). | Une application native pour aller plus loin. |
| Annonces spontanées dans la journée | **Partiellement** : notification push quand l'appareil est abonné. Aucun appareil n'est abonné aujourd'hui (0). | Activer les notifications dans Bellaïa sur l'iPhone. |

## Sécurité

- Le raccourci contient un **jeton d'appareil**, jamais une clé Supabase, une clé de service ou CRON_SECRET.
- Ce jeton est créé dans Bellaïa par la fondatrice et affiché **une seule fois**. Seule son empreinte SHA-256 est conservée.
- Le jeton est limité :
  - en **lecture seule** : brief pour l'instant, d'autres rubriques plus tard ;
  - à **90 jours au plus** ;
  - **révocable** à tout moment, avec effet immédiat.
- Le **mode discret** (`discret=1`) annonce seulement le nombre d'éléments et le pôle concerné. Aucun nom, montant ni message n'est lu. C'est le mode à utiliser sur haut-parleur ou en public.
- Aucune action n'est exécutée depuis un raccourci : pas de paiement, d'envoi, de suppression ni de publication.

## Associer l'iPhone (après le déploiement)

1. Dans Bellaïa (connectée en fondatrice), l'appel `POST /api/assistant/appareils` avec `{"libelle":"iPhone","portees":["brief"],"jours":90}` renvoie le jeton. L'écran *Bellaïa → Réglages vocaux* qui fera cet appel est l'étape suivante.
2. Copiez le jeton. Il ne sera plus jamais réaffiché.

## Créer le raccourci « Bellaïa » (app Raccourcis)

1. Ouvrez Raccourcis, touchez « + » et nommez le raccourci **Bellaïa**.
2. Ajoutez l'action **Obtenir le contenu de l'URL** :
   - URL : `https://<adresse de Bellaïa>/api/assistant/raccourci?q=brief&mode=resume`
   - Méthode : GET
   - En-tête : `Authorization` = `Bearer ` suivi du jeton
3. Ajoutez **Obtenir la valeur du dictionnaire**, avec la clé `texte`.
4. Ajoutez **Énoncer le texte** pour faire lire la valeur.
5. Variantes :
   - `mode=complet` lit tout le brief ;
   - `&discret=1` active le mode discret.

Pour l'utiliser, dites « Dis Siri, Bellaïa ».

## Brief lu à 8 h 30, chaque jour

1. Dans Raccourcis, ouvrez Automatisation, puis « + », puis **Heure de la journée** : 8 h 30, Quotidien.
2. Choisissez « Exécuter immédiatement », pour qu'aucune confirmation ne soit demandée.
3. Action : **Exécuter le raccourci** « Bellaïa ».

Le serveur prépare le brief vers **7 h**. Le réglage a été passé de 8 à 7 le 14/12, parce que les tâches planifiées Vercel Hobby partent n'importe quand dans l'heure. S'il manque malgré tout à 8 h 30, la route le prépare à la demande. Si c'est impossible, elle lit le dernier brief disponible et l'annonce comme tel. Elle n'invente jamais rien.

## Tests restant à faire sur un iPhone physique

- Déclenchement à 8 h 30.
- Téléphone verrouillé.
- Lecture sur haut-parleur et avec écouteurs.
- Perte de connexion : le raccourci affiche une erreur iOS ; rien n'est inventé.
- Révocation : après DELETE, réponse « Accès de cet appareil révoqué ».

Tant que ces tests ne sont pas faits, rien n'est « validé sur appareil réel ».
