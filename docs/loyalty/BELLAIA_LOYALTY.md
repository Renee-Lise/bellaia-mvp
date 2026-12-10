# Bellaïa Loyalty — « Le privilège d'être fidèle »

Cadrage, inventaire et état au 10/12/2026.

**Source d'inspiration** : le contenu Orion Loyalty (Instagram) **n'a pas été consulté**, car il demande une connexion. Le module est conçu à partir de la consigne de la fondatrice uniquement. Rien n'est repris de leur code, de leur identité visuelle ni de leurs créations.

## 1. Inventaire de l'existant (code et base de production, en lecture seule)

| Fonction | Existant | Décision |
|---|---|---|
| Codes promotionnels, réductions | `bellaia_reductions` et `bellaia_reductions_usages` (0 ligne) ; écran `ReductionsF` | **Réutilisés** pour les coupons Loyalty |
| Avantages par niveau | `member_benefits` (0 ligne) | **Réutilisé** pour les avantages des niveaux |
| Animations encadrées | `bsh_rewards_campagnes` et `bsh_rewards_participants`, avec validations fondatrice, juridique et plateforme | **Modèle réutilisé** : aucune animation n'est activée sans les trois validations |
| BSH Members | `bsh_members_demandes` (1 demande), contrôle 18+ | Le programme « Members » s'y rattache (adulte vérifié) |
| Notifications | `bellaia_notifications` | Réutilisées ; texte neutre pour BSH |
| Consentements | Types du CRM (`crmTypes.ts`), candidatures | Complétés par canal et par entreprise (`fidelite_consentements`) |
| Abonnements | `ss_abonnements` (Secret Stories) | Le type « abonnement » s'y raccordera |
| Encaissement | Moteur POS (`src/lib/pos/caisse.ts`), SumUp par entreprise (0149, non appliquée) | La référence de paiement sert de clé de fidélité |
| Cartes, points, tampons, journal, QR, parrainage, liste d'attente | **Absents** | Créés (0161 et moteur) |

## 2. Ce qui est construit

- **Moteur commun** `src/lib/loyalty/fidelite.ts` : règles pures, sans IA. **43 tests unitaires sur 43**.
  - **Programmes** : 10 modèles, dont 3 cartes distinctes pour Bella'Odyssée (onglerie, extensions de cils, soins). Tous naissent en **brouillon**.
  - **Gains** : uniquement sur le montant **réellement encaissé** et éligible :
    - acomptes et soldes comptés séparément ;
    - catégories éligibles par carte ;
    - minimum d'achat ;
    - isolation par entreprise, Vil'Dor compris.
  - **Journal** : ajout seul ; les ajustements exigent un droit et une justification.
  - **Idempotence** : une même référence de paiement confirmée par le webhook **et** par la caisse ne donne qu'un seul gain.
  - **Remboursements** : annulation au prorata, jamais au-delà du gain. Si les points ont déjà été utilisés, le solde devient négatif et bloque les récompenses ; rien n'est effacé.
  - **Niveaux et tampons**.
  - **QR codes** :
    - QR public : identifiant du programme ;
    - QR individuel : jeton aléatoire opaque, sans aucune donnée personnelle ; seule son empreinte est conservée en base.
  - **Scan** : il ouvre une fenêtre de 5 minutes et doit être rattaché à **une** transaction confirmée. Un scan seul ne crédite jamais rien.
  - **Animations** (ticket à gratter, roue des privilèges) :
    - tirage côté serveur ;
    - stocks : un lot épuisé n'est jamais remplacé ;
    - probabilités plafonnées à 100 % ;
    - aucun lot monétaire retirable ;
    - fréquence et plafond de participation.
  - **Automatisations** : règle suspendable par la fondatrice, consentement par canal, désabonnement, horaires, jours de fermeture, plafond hebdomadaire, délai minimal entre deux envois.
  - **Confidentialité BSH** : notification neutre, rien de lisible sur un écran verrouillé.
  - **Séparation adulte et jeunesse** : le programme BSH n'est visible qu'en espace adulte, âge vérifié ; le Cercle des lecteurs n'est jamais proposé dans l'espace adulte.
- **Migration 0161** : préparée, **non appliquée**. Testée sur base jetable : **24/24**, appliquée deux fois sans effet, retour arrière identique, réapplication identique. Elle crée :
  - `fidelite_programmes` : activation par la fondatrice seule ;
  - `fidelite_cartes` : une carte active par cliente et par programme, empreinte du jeton ;
  - `fidelite_mouvements` : ajout seul, unicité (programme, type, référence), déclencheur qui refuse toute modification ou suppression, même par un rôle qui contourne les règles d'accès ;
  - `fidelite_scans` : historique anti-fraude ;
  - `fidelite_consentements` ;
  - la fonction de scanner `fidelite_carte_par_jeton`, réservée à la gestion du pôle.

  **Droits** : fondatrice ou permission `fidelite.gerer` sur le pôle ; ajustements avec `fidelite.ajuster`. Une cliente ne voit que ses propres cartes et mouvements ; aucun accès anonyme.

## 3. Apple Wallet et Google Wallet (étude, aucune souscription)

| | Condition | Coût | État |
|---|---|---|---|
| Apple Wallet (PassKit) | Certificat « Pass Type ID », lié au **Apple Developer Program** | **99 USD par an** (page d'inscription Apple) | **Dépense : votre accord est requis** |
| Google Wallet (Loyalty) | Compte d'émetteur dans la console Google Pay & Wallet, puis validation | Gratuit selon une source secondaire, **à vérifier** dans la documentation Google | Non engagé |

La **carte web** reste utilisable sans ces intégrations : page mobile, QR individuel, sans installation de Bellaïa.

## 4. Ce qui reste à faire et réalisme d'ici le 15/12

| Fonction | État | Possible d'ici le 15/12 ? |
|---|---|---|
| Moteur commun, migration 0161 | Développés, testés (unitaires et base jetable) | Oui : bellaia-test, puis votre GO |
| Loyalty Manager : créer et personnaliser les cartes, scanner, soldes, historique | Non commencé | **Préversion possible** (création, carte web, scan, crédit après paiement) |
| Carte cliente web et inscription par QR ou lien | Non commencée | Préversion possible |
| Raccordement POS et webhooks (SumUp, Stripe) | Le moteur est prêt (référence de paiement) | Caisse : oui, en préversion. Webhooks : après la vague paiements (0149) |
| Animations, parrainage, anniversaires, cashback en crédit commercial | Règles prêtes | Après la validation juridique de chaque animation : **non activées le 15/12** |
| Relances, liste d'attente, créneaux libérés | Règles d'envoi prêtes | Liste d'attente : à développer, après le 15/12 |
| Statistiques (fidélisation, panier, valeur client, rentabilité) et brief Core | Non commencées | Après le 15/12 (calculs sans IA) |
| Apple et Google Wallet | Étude faite | Non : dépense et comptes requis |
| Commercialisation à d'autres professionnels | Architecture multi-entreprises par conception | Non ouverte, comme demandé |

**Avant toute production** : sauvegarde restaurée, 0161 testée sur bellaia-test, puis GO dans le dossier unique (ajouté en A10).
