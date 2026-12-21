# Bellaïa One : une seule voix pour Bellaïa (16/12/2026)

**Statut** : développé et testé sur la branche, sur simulateur. **Non déployé.** Non validé sur iPhone physique. Le choix définitif de la voix revient à la fondatrice, sur son iPhone. Aucune dépense ni API vocale payante.

## 1. Audit des moteurs vocaux

| Endroit | Avant | Cause du changement de voix |
|---|---|---|
| Bellaïa Voice (conversation, `/voix`) | service central, voix choisie | voix choisie absente de l'appareil → **remplacement silencieux** |
| Brief du jour | synthèse directe, **aucune voix choisie** | voix **par défaut** de l'appareil |
| Centre des notifications (alertes) | synthèse directe, aucune voix choisie | voix par défaut |
| Accueil Bellaïa One (salutation, brief) | synthèse directe, aucune voix choisie | voix par défaut |
| Cahier GS-CP, atelier pédagogique | synthèse directe, aucune voix choisie | voix par défaut |
| Réglages, essai du brief | service central | même problème de remplacement silencieux |
| Toutes les synthèses | — | sur iPhone et Chrome, la liste des voix arrive **après coup** : la première phrase partait avec la voix par défaut |
| Raccourcis iOS (Siri) | texte renvoyé par Bellaïa, lu par **iOS** | voix réglée dans le raccourci ou dans Siri, hors de Bellaïa |

Les productions gardent leurs propres voix, et c'est voulu :
- Ti-Code Péyi (jeu) ;
- Voice Studio (lecture des manuscrits) ;
- histoires, livres audio, Moovii.

## 2. Correction : un service central unique

Le fichier `src/lib/voix/syntheseVocale.ts` a été **étendu** : ce n'est pas un nouveau module. Il centralise :
- l'identifiant exact de la voix ;
- la langue, imposée en `fr-FR` ;
- la vitesse, la hauteur, le volume ;
- l'expressivité ;
- le verrou ;
- l'autorisation d'une voix de secours.

Tous les écrans de Bellaïa parlent par `direBellaia(texte, { ton })`. Un test empêche tout autre écran de créer ou de lancer une voix lui-même (`t_voix_identite.js`, contrôle 23).

**Choix de la voix**, dans cet ordre :
1. La voix choisie par la fondatrice, reconnue par son nom exact ou son identifiant.
2. À défaut de choix, la première voix présente de la liste officielle ordonnée, jamais la première voix de l'appareil : Amélie améliorée, Audrey améliorée, Marie améliorée, Amélie, Audrey, Marie, Denise naturelle (Edge), Google français (Chrome).
3. Voix absente : **rien n'est lu avec une autre voix**. La réponse reste écrite et l'indisponibilité est signalée, sauf si la fondatrice a coché « Autoriser une voix de secours ».

**Tons : même voix, seules la vitesse et la hauteur varient**, avec un écart d'au plus 0,14 :

| Ton | Usage |
|---|---|
| Doux et chaleureux | salutations, accueil One |
| Dynamique | encouragements |
| Professionnel | brief, gestion |
| Sérieux | alertes, notifications |
| Naturel | conversation |
| Calme | explications, GS-CP, atelier |

**Attente des voix** : Bellaïa attend que la liste des voix soit chargée (1,5 s au plus) avant de parler.

**Persistance** :
- clé `bellaia_voix_reglages_v1`, la même que depuis le 15/12, donc les choix déjà faits sont gardés ;
- conservée après fermeture, reconnexion, mise à jour et changement de module ;
- protégée lors de la réinitialisation de l'application (`pwa.ts`).

## 3. Réglages : Compte → Réglages → Bellaïa Voice

- **Comparer trois voix** : les trois premières voix féminines officielles présentes sur l'iPhone, avec le **même texte de démonstration**.
  - Chaque voix a ses boutons « Écouter » et « Choisir ».
  - Un bouton les fait écouter toutes à la suite.
- Liste de toutes les voix féminines de l'appareil.
- Vitesse, expressivité, volume.
- Essai de chacun des six tons.
- « Verrouiller la voix choisie » : le choix est alors impossible ailleurs. Bellaïa Voice ne propose plus de sélecteur de voix, seulement un lien vers ces réglages.
- « Autoriser une voix de secours » : désactivé par défaut.
- « Restaurer les paramètres officiels », avec confirmation.

## 4. Compatibilité iPhone : limites réelles (à ne pas masquer)

| Environnement | Moteur | Même voix que Bellaïa ? |
|---|---|---|
| Safari | synthèse WebKit de l'iPhone | **Oui**, si la voix est installée sur l'iPhone |
| Application installée (écran d'accueil) | même moteur WebKit | **Oui**, mêmes voix que Safari |
| Brief lu dans Bellaïa | service central | **Oui** |
| Raccourcis iOS et brief automatique par raccourci | lecture par **iOS**, action « Énoncer le texte » | **Pas garanti** : Bellaïa ne peut pas imposer sa voix à iOS. Pour harmoniser, choisir la **même voix** dans l'action du raccourci, ou dans Réglages → Siri |
| Mode clair et sombre | — | aucun effet sur la voix |

Autres limites :
- **Voix améliorées d'iOS** (Amélie et Audrey « améliorées ») : il faut les télécharger dans Réglages → Accessibilité → Contenu énoncé → Voix → Français. Selon la version d'iOS, Safari ne les propose pas toujours aux sites web. Leur présence est à vérifier sur l'iPhone de la fondatrice ; elle n'est pas supposée.
- **Un appareil = ses voix.** Un autre iPhone, un ordinateur ou Android aura d'autres voix. La voix choisie est enregistrée **sur l'appareil**. Sur un appareil qui ne l'a pas, Bellaïa l'indique au lieu d'en prendre une autre.
- **Ce qui ne peut pas être promis** : un timbre identique entre le brief par Siri et la conversation dans Bellaïa, tant que les deux moteurs restent différents.

## 5. Échantillons et validation

- Les trois échantillons sont dans Réglages → Bellaïa Voice → « Comparer trois voix » :
  - même texte : « Bonjour, je suis Bellaïa. Aujourd'hui, trois rendez-vous vous attendent, et une commande est prête. Je reste à vos côtés. » ;
  - ce sont les voix **réelles de l'iPhone**, les seules que Bellaïa utilisera.
- Il n'est pas possible d'en produire des enregistrements fidèles hors de l'appareil sans service payant.
- Après le choix :
  1. Verrouiller la voix.
  2. Recette sur l'iPhone : conversation, salutation de l'accueil, brief, notifications, alertes, GS-CP, puis raccourci, réglé sur la même voix.

## 6. Preuves

| Test | Résultat |
|---|---|
| `tests/unit/t_voix_identite.js` | **24/24** |
| `tests/iphone/t_voix_identite.js` (simulateur iPhone 13, voix iOS simulées et chargées après coup) | **13/13**, deux passes |
| Non-régression : réglages voix, Bellaïa Voice, conversation, brief, notifications, Bellaïa One (simulateur), mémoire, raccourcis | 15/15, 21/21, 11/11, 14/14, 15/15, 76/76, 14/14, 29/29 |
| TypeScript | 0 erreur |

Ce que les tests sur simulateur vérifient :
- aucune voix par défaut ;
- aucune voix masculine ;
- aucun remplacement silencieux ;
- trois échantillons, même texte, trois voix ;
- choix et verrou conservés après réouverture ;
- ton sérieux avec la même voix ;
- brief lu avec la voix choisie ;
- voix absente signalée ;
- secours seulement après autorisation ;
- restauration des paramètres officiels.

**Le timbre réel ne peut être jugé que sur l'iPhone.**

## 7. Mise en production et suite (21/12/2026)

- **Lot O2 déployé** : `main` = `9cb3b9b`, `/api/version` = `9cb3b9b`, 0 erreur d'exécution.
  - Simulateur 13/13 sur le build du lot, deux passes.
  - Le test a été durci : il attend les événements au lieu de délais fixes, après un premier passage à froid à 10/13 qui venait de ces délais.
- **Lot O3, sur la branche, non déployé** :
  - **Lecture naturelle**, dans Bellaïa et dans le texte des raccourcis Siri :
    - marques : Bella Studio, Bella Odyssée, Vil d'Or, Mo Ti Péyi, Ti Colibri, B S H ;
    - montants : « 1250 euros 50 », « 50 centimes » ;
    - dates : « 16 décembre 2026 », « 1er décembre » ;
    - heures : « 14 heures 30 ».
    - Le lexique (`PRONONCIATIONS`) se valide **à l'oreille sur l'iPhone**. Bellaïa et Bella Secret Home sont laissés tels quels, en attente de cette écoute.
  - **Synchronisation sécurisée avec le compte**, sans migration :
    - un enregistrement « préférence » dans `bellaia_memoire` (0162, en production), réservé à sa propriétaire par ses règles d'accès ;
    - la version la plus récente l'emporte ;
    - sans réseau, l'écran indique « Voix enregistrée sur cet appareil uniquement » ;
    - cette préférence est filtrée de la mémoire et de la conversation.
- **Expérience conversationnelle : ce qui est réellement disponible**

| Besoin | État |
|---|---|
| Ne pas se déclencher sur sa propre voix | **Oui** : le micro est coupé pendant qu'elle parle |
| Attendre la fin de votre phrase | **Oui** : fin d'écoute sur silence, comportement du moteur iOS |
| Reprendre une conversation, « continue », « détaille », plusieurs demandes à la suite | **Oui**, dans la limite du fil de 10 minutes (conversation 42/42) |
| Interruption | **Au toucher seulement** (sphère ou bouton). À la voix pendant qu'elle parle : **non**, car il faudrait laisser le micro ouvert pendant sa propre voix, ce qui risque l'auto-déclenchement sur iPhone |
| Longueur adaptée | mode résumé ou complet du brief ; « détaille » pour la suite |
