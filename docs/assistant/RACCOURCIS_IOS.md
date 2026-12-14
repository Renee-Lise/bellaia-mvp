# Bellaïa sur iPhone sans ouvrir l'application : Raccourcis et Siri

Date : 14/12/2026, mise à jour le 15/12. Statut : **développé et testé (règles 24/24 ; écran de réglages 15/15 sur simulateur ; migration 0170 testée sur bellaia-test). Non déployé.** La migration 0170 n'est pas appliquée en production, donc les raccourcis ne fonctionneront qu'après votre GO et le déploiement.

## Ce qui est possible, et ce qui ne l'est pas (corrigé le 15/12/2026)

**Correction.** Le 14/12, j'ai écrit à tort que « Dis Bellaïa » seul était impossible. La fonction d'accessibilité **Raccourcis vocaux** (iOS 18 ; documentation Apple : support.apple.com/fr-fr/guide/iphone/iph7f242ea2c/ios) permet de déclencher un raccourci en prononçant une expression personnalisée, sans « Dis Siri ». C'est **l'iPhone** qui reconnaît cette expression enregistrée, localement. **Bellaïa n'écoute jamais le micro en permanence.**

| Souhait | Comment | Limites |
|---|---|---|
| « Dis Bellaïa » | Réglages → Accessibilité → **Raccourcis vocaux** → configurer, ajouter une action, choisir le raccourci « Bellaïa — Brief du matin » (ou un autre), puis prononcer l'expression trois fois. | Fonction de l'iPhone, en français si la langue est prise en charge. Elle doit rester activée, et sa sensibilité peut varier avec le bruit ambiant. Pas encore essayé sur votre iPhone. |
| « Dis Siri, Bellaïa brief du matin » | Siri lance le raccourci qui porte ce nom. | Il faut prononcer le nom du raccourci. |
| Lecture automatique à 8 h 30 | Raccourcis → Automatisation → Heure de la journée, 8:30, « Exécuter immédiatement ». | Le téléphone doit avoir du réseau. Une notification « automatisation exécutée » peut s'afficher. |
| Téléphone verrouillé | Siri et les automatisations lisent le texte sans déverrouiller, si Siri est autorisé quand l'écran est verrouillé. | Utiliser le **mode discret** pour cette lecture. |
| Interrompre ou approfondir | « Dis Siri, stop » interrompt la lecture. Pour une rubrique, lancer le raccourci avec `rubrique=commandes` (par exemple), ou ouvrir « Bellaïa — Conversation ». | Une fois lancée, la lecture d'un raccourci n'est pas interactive. La conversation interactive se fait dans Bellaïa Voice, au premier plan. |
| Écoute permanente par Bellaïa | **Non.** Ni l'application web ni une application native ne peuvent écouter en continu en arrière-plan. | Les Raccourcis vocaux couvrent ce besoin sans écoute par Bellaïa. |

## Les 6 raccourcis (Compte → Réglages → Bellaïa Voice affiche les adresses à copier)

| Nom | Adresse (`…/api/assistant/raccourci?…`) |
|---|---|
| Bellaïa — Conversation | ouvre `/voix` (action « Ouvrir les URL ») |
| Bellaïa — Brief du matin | `q=brief&mode=resume&discret=1` |
| Bellaïa — Toutes mes notifications | `q=notifications&discret=1` |
| Bellaïa — Nouvelles commandes | `q=commandes&discret=1` |
| Bellaïa — Mes priorités | `q=priorites&discret=1` |
| Bellaïa — Bilan du soir | `q=soir&mode=resume&discret=1` |

Détail d'une rubrique : ajouter `&rubrique=nouveautes`, `commandes`, `rendez_vous`, `decisions`, `claude`, etc.

**Raccourcis installables directement : pas possible depuis ici.** Depuis iOS 15, un fichier `.shortcut` doit être signé par l'app Raccourcis sur un appareil Apple. Je ne peux pas produire un fichier signé : le guide ci-dessous remplace l'installation directe. Une fois le premier raccourci créé sur votre iPhone, vous pouvez le dupliquer pour les cinq autres en ne changeant que l'adresse.

## Sécurité (précisée le 15/12/2026)

- **Où vit le jeton.** Un raccourci qui lit Bellaïa seul, par exemple à 8 h 30, doit s'authentifier.
  - Le jeton d'appareil est donc **enregistré dans le raccourci, sur votre iPhone** (champ d'en-tête de l'action « Obtenir le contenu de l'URL »). Il est protégé comme le reste de l'iPhone (code, Face ID) et synchronisé par iCloud si la synchronisation des raccourcis est active.
  - **L'application Bellaïa ne le conserve pas.** Le serveur ne garde que son empreinte SHA-256.
- **Conséquence : mode discret toujours imposé par raccourci (renforcé le 14/12).** Le jeton prouve seulement que la demande vient de votre iPhone, pas que c'est vous qui la faites. Toutes les réponses par raccourci se limitent donc à des nombres, des pôles et des rubriques : aucun nom, montant, message ni contenu BSH, même si on le demande. **Les détails confidentiels exigent la connexion** : ouvrez Bellaïa (identifiant et mot de passe, ou session déjà ouverte sur l'iPhone). Aucune portée « détail » ne peut être accordée à un appareil.
- **Si l'iPhone est perdu** : révoquez l'appareil depuis un autre appareil connecté (Compte → Réglages → Bellaïa Voice) ; le raccourci cesse aussitôt de répondre.
- **Limites** :
  - lecture seule ;
  - jeton propre à chaque appareil ;
  - 90 jours au plus ;
  - révocation immédiate et renouvellement depuis Compte → Réglages → Bellaïa Voice ;
  - **30 lectures au plus par tranche de 10 minutes** (réponse « Trop de demandes » au-delà).
- **Transmission** : HTTPS uniquement. Le jeton passe dans un en-tête, **jamais dans l'adresse**. La route ne le journalise pas.
- Aucune clé Supabase, clé de service ni CRON_SECRET dans un raccourci. Aucune action exécutée depuis un raccourci.

## Associer l'iPhone (après le déploiement)

1. Dans Bellaïa : **Compte → Réglages → Bellaïa Voice → Associer mon iPhone**. Le jeton (« Bearer bla_… ») s'affiche une seule fois.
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
