# Bellaïa One : mode maintenance et gestion de la disponibilité

> **Mise à jour du 16/12/2026 (nuit).** 0176 et 0177 appliquées en production (GO conditionnels, conditions remplies) ; code déployé (`main` 3ccfad5, lot B1) ; panneau dans Compte → Administration → Disponibilité et maintenance ; **maintenance inactive** (`/api/disponibilite/etat` = actif false). Message validé : « Bellaïa est temporairement en maintenance… ». Partenaires et comptes à plusieurs rôles reconnus par la base ; la décision la plus ouverte s'applique à un compte à plusieurs profils, sauf fermeture générale. Session transmise au serveur dès la connexion. Le reste de cette fiche décrit l'état d'avant le GO et reste valable pour les garanties.


**État au 16/12/2026 : développé et testé (unitaires, simulateur iPhone, base `bellaia-test` avec retour arrière). Rien n'est déployé ni activé.**

- La migration 0177 est préparée, **non appliquée**.
- Le contrôle serveur est **inactif** tant que la variable `BELLAIA_DISPONIBILITE_ACTIVE` n'est pas posée.
- Aucune activation réelle de la maintenance n'aura lieu sans l'autorisation de la fondatrice.

Cette fonctionnalité fait partie du cahier des charges de Bellaïa One.

## 1. Ce que voit le public

Quand un service est fermé, la personne ne voit jamais une page blanche, une erreur technique, une fonction inachevée ni une information interne.

Elle reçoit une page de maintenance soignée :
- couleurs bleu nuit, doré champagne, ivoire et rose poudré ;
- mode clair et mode sombre ;
- adaptée à l'iPhone (zones sûres, texte lisible) ;
- sceau animé, immobile si l'appareil demande moins d'animations.

Texte officiel de la maintenance générale (repris mot pour mot) :
> Nous préparons quelque chose de meilleur.
> Bellaïa est actuellement en maintenance afin de vous offrir une expérience encore plus fluide, élégante et sécurisée.
> Nos services seront de nouveau accessibles dès la fin des interventions.
> Merci pour votre patience et votre confiance.
> Bella'Studio — L'excellence se construit.

D'autres messages existent pour : maintenance technique, pôle en préparation, fonctionnalité indisponible, incident.

**Aucune heure de réouverture n'est affichée si la fondatrice n'en a pas fixé une.**

## 2. Modes disponibles

| Mode | Effet |
|---|---|
| Ouverte | Fonctionnement normal |
| Maintenance générale | Tout est fermé sauf la fondatrice et les processus essentiels |
| Par profil | Visiteur, cliente, prestataire, partenaire, hôte, assistante, collaborateur, fournisseur |
| Par pôle | BSH, Odyssée, Food, Éditions, Events, Vilo, BellaInvest, Bella'Structure, MTP, Vil'Dor |
| Par fonctionnalité | Commandes, réservations, paiements, espaces communautaires, jeux, livres et ebooks, publications, espaces partenaires, messagerie, inscriptions |
| Lecture seule | Consultation possible, aucune écriture (les API d'écriture répondent 503) |
| Accès réservé | Seuls les comptes autorisés passent (liste tenue côté base, jamais envoyée au public) |
| Programmée | Fermeture et réouverture (facultative) à une date donnée |

**Profils.** La liste reprend uniquement les profils qui existent réellement dans la base :
- rôles de `bellaia_roles` ;
- profils `cliente` et `partenaire` ;
- hôtes BSH.

Le profil « ambassadeur » n'existe pas dans la base. Il n'a donc **pas été inventé**. Il sera ajouté quand il existera.

Les rôles `qualite`, `autre` et `fondatrice_pole` sont traités comme « collaborateur », jamais comme « cliente ».

**Limite connue.** Le profil « partenaire » est rangé dans `profiles.role`, information que `mes_acces` ne renvoie pas. Le contrôle serveur traite donc une partenaire comme une cliente.
- Fermer le profil « cliente » ferme aussi les partenaires.
- Fermer seulement « partenaire » ne les bloque pas encore côté serveur.

Correctif proposé : ajouter ce profil à la réponse de 0177, avec un GO migration.

**Ordre de décision** (règle pure, `src/lib/disponibiliteService.ts`) :
1. fondatrice, ou processus essentiel : toujours autorisé ;
2. puis général ;
3. puis profil ;
4. puis pôle ;
5. puis fonctionnalité.

## 3. Garanties

- **La fondatrice garde toujours l'accès.** Le serveur la reconnaît par `mes_acces` avec son jeton, jamais par un indicateur côté navigateur. La base refuse toute configuration qui la fermerait (déclencheur de 0177).
- **Les rôles et permissions enregistrés ne sont jamais modifiés.** La maintenance ne fait que filtrer les requêtes.
- **Les URL directes sont bloquées côté serveur.** Pages : 503 HTML. API : 503 JSON. En-tête `X-Bellaia-Disponibilite`.
- **Les processus essentiels ne sont jamais coupés :**
  - confirmations de paiement légitimes (webhooks SumUp, Stripe, boutique, vérification de statut) ;
  - tâches planifiées (`/api/cron/`, sauvegardes) ;
  - Guardian ;
  - version servie ;
  - connexion et déconnexion ;
  - fichiers statiques ;
  - page de secours.
- **Les commandes, paiements et rendez-vous existants ne sont pas touchés.** Aucune donnée n'est modifiée, seules les nouvelles requêtes sont filtrées.
- **Aucune information interne sur la page :** pas de diagnostic, de secret, de nom de service ni de donnée personnelle (contrôle S03).
- **Un jeton forgé est traité comme un visiteur** (contrôle S10).
- **Si la configuration est illisible (panne réseau), on reste ouvert.** Le serveur garde la dernière configuration connue. Une erreur réseau ne ferme jamais l'application.

## 4. Panneau de la fondatrice

Emplacement prévu : **Compte → Administration → Disponibilité et maintenance**. Pour l'instant, seul l'aperçu privé `/apercu/disponibilite` existe. Il sera branché dans la navigation après validation.

- État courant, et bouton **« Rouvrir tout »** (réouverture rapide ; la liste des comptes autorisés est conservée).
- Maintenance générale : mode, message personnalisé, fermeture programmée, réouverture facultative.
- Interrupteurs par profil, par pôle et par fonctionnalité. Chaque changement demande une confirmation.
- **Aperçu par profil et par pôle** : la page exacte que verrait la personne est affichée dans le panneau.
- **Préparation vocale** (« désactive les paiements », etc.) : le changement est **préparé**, puis appliqué **seulement après confirmation**.
- Historique (journal) de chaque changement.
- Récupération : voir la section 6.

## 5. Bellaïa Guardian

- Guardian peut **proposer**, jamais fermer seul. Chaque proposition attend la confirmation de la fondatrice.
- Panne : au moins 3 signaux d'indisponibilité de la base en 15 minutes → proposition « incident ».
- Fonctionnalité en échec : au moins 3 échecs → proposition de fermer cette fonctionnalité.
- **Une erreur isolée ne déclenche rien.**
- La page de secours statique `public/maintenance.html` ne dépend pas de la base : elle reste servie même si Supabase est indisponible.

## 6. Activation, réouverture d'urgence, récupération

L'activation suppose **trois GO distincts** de la fondatrice. Rien de cela n'est fait.

1. **GO migration 0177.** Application une à une, comme le prévoit le plan des migrations. Retour arrière prêt dans `rollback/`. Répétition sur `bellaia-test` : 10/10, annulée, sans résidu.
2. **GO déploiement** du lot (middleware + panneau). Fiche de lot selon le protocole du 15/12.
3. **GO activation.** Poser `BELLAIA_DISPONIBILITE_ACTIVE=1` dans Vercel (production).
   - Sans cette variable, le middleware laisse tout passer.
   - Une fois posée, la configuration enregistrée est « ouverte » par défaut. **Rien ne ferme** tant que la fondatrice n'a pas agi dans le panneau.

**Réouverture d'urgence**, même si l'application ou la base est inaccessible : poser `BELLAIA_FORCE_OUVERTURE=1` dans Vercel, puis redéployer. Le middleware laisse alors tout passer, quelle que soit la configuration.

Autres possibilités :
- retirer `BELLAIA_DISPONIBILITE_ACTIVE` ;
- exécuter le retour arrière de 0177 (le middleware reste alors ouvert, car il ne trouve plus de configuration).

**Accès de la fondatrice pendant une maintenance.** Le lien « Espace fondatrice » de la page de maintenance transmet sa session au serveur. Le serveur la vérifie par `mes_acces`, puis la laisse passer.

**Session absente ou expirée.** Le lien mène à la **connexion de secours** `/maintenance/connexion`.
- Elle est toujours ouverte, comme tout chemin `/maintenance`.
- Elle réutilise la route officielle `/api/auth/login` et l'anti-robot Turnstile existant. Aucun nouveau mécanisme d'authentification n'est créé.
- Les messages sont fixes et en français, sans détail technique. Le mot de passe est effacé après chaque essai.
- Seule la fondatrice, reconnue ensuite par le serveur, franchit la maintenance. Un autre compte connecté reste sur la page de maintenance.

**Coût.** Le middleware s'exécute à chaque requête. Pour limiter les appels :
- la configuration est gardée en mémoire 30 s (`BELLAIA_DISPONIBILITE_CACHE_MS`) ;
- l'identité est gardée en mémoire par jeton.

Ces exécutions comptent dans les quotas de l'offre gratuite de Vercel. **Aucune dépense n'est engagée.**

À vérifier dans le tableau des quotas Vercel après l'activation. Si un quota approchait, le retrait de `BELLAIA_DISPONIBILITE_ACTIVE` arrête immédiatement ces exécutions.

## 7. Fichiers

| Fichier | Rôle |
|---|---|
| `src/lib/disponibiliteService.ts` | Règles pures : profils, pôles, fonctions, décision, aperçu, préparation vocale, journal, propositions Guardian |
| `src/lib/disponibiliteRoutes.ts` | Classement des chemins (essentiel, pôle, fonctionnalité) et page de maintenance HTML autonome |
| `src/middleware.ts` | Contrôle serveur ; **inactif** sans `BELLAIA_DISPONIBILITE_ACTIVE=1` |
| `scripts/generer_page_maintenance.js` → `public/maintenance.html` | Page de secours statique |
| `src/modules/disponibilite/PanneauDisponibilite.tsx`, `src/app/apercu/disponibilite/page.tsx` | Panneau (aperçu privé) |
| `src/app/maintenance/connexion/page.tsx` | Connexion de secours de la fondatrice |
| `supabase/migrations/0177_disponibilite_maintenance.sql` (+ `rollback/`, `supabase/tests/0177_essai_bellaia_test.sql`) | Configuration unique, réservée à la fondatrice ; journal en ajout seul ; fonctions `disponibilite_publique()` et `disponibilite_compte_autorise()` |
| `tests/unit/t_disponibilite_service.js` | 35 tests |
| `tests/iphone/t_maintenance.js` | 20 contrôles serveur et 23 écrans (iPhone 13, clair et sombre) |

`src/lib/disponibilite.ts` est un **autre** module : la disponibilité des produits en stock. Il n'a pas été modifié.

## 8. Preuves

- Unitaires : 35/35. Non-régression du module stock : 15/15.
- `bellaia-test` : 0177 répétée 10/10, annulée, sans résidu.
- Simulateur : **43/43**. Les points couverts sont ceux de la liste de la fondatrice :
  - accès de la fondatrice ;
  - profils bloqués et profils non concernés ;
  - URL directe ;
  - opérations serveur (503 JSON) ;
  - pôle et fonctionnalité ;
  - programmation ;
  - réouverture ;
  - webhooks de paiement jamais coupés ;
  - indisponibilité technique ;
  - jeton forgé ;
  - page de secours ;
  - connexion de secours (session expirée, identifiants refusés) ;
  - absence de débordement sur iPhone.
- Contrôle inactif par défaut vérifié : configuration fermée, mais application servie en 200 sans la variable.
- TypeScript : 0 erreur.
- Captures : `captures/maintenance/`.

**Défauts trouvés et corrigés pendant la recette** (avant tout déploiement) :
1. Le serveur aurait traité tout le personnel comme « cliente ». Cause : il lisait mal le format des rôles renvoyés par `mes_acces`.
2. La mémoire des identités utilisait une partie seulement du jeton. Deux comptes pouvaient donc être confondus.
3. Les champs date et heure du panneau débordaient sur iPhone, et la page était dézoomée.
4. Une session expirée pendant une maintenance générale empêchait la fondatrice de se reconnecter. La connexion de secours a été ajoutée.

**Pas encore fait :**
- test sur iPhone physique (Safari, puis application sur l'écran d'accueil) ;
- test sur appareil réel après déploiement.
