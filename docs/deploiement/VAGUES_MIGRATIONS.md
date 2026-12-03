# Plan définitif des migrations par vagues — 02/12/2026

**État au 03/12/2026 : V0 (0134a) appliquée le 02/12/2026** ; rien d'autre n'est appliqué. Chaque vague exige un accord écrit distinct de la fondatrice (« GO vague n »).
Préalables remplis : sauvegarde restaurée **COMPLET** (02/12, exécution 46804303025) et **étape 5 bis conforme** (ci-dessous).
Procédure de chaque migration : `PLAN_MIGRATIONS_CONSOLIDE.md` §5 (vérifier l'absence en production → appliquer une à une sous le nom du fichier → contrôles → retour arrière si anomalie → registre). **Jamais `supabase db push`.**

## 1. Étape 5 bis — verdict : CONFORME (02/12/2026)

Réplique de la structure de production (203 tables, fonctions, vues, politiques, déclencheurs), PostgreSQL 16 jetable, comptes fictifs. Fichiers privés (0134a, 0142, retour arrière de 0138) utilisés **hors du dépôt public**. Kit et résultats complets : Drive privé, `Bellaia_PRIVE_etape5bis_2026-12-02.zip`.

| Contrôle | Résultat |
|---|---|
| 0134a seule (correctif prioritaire) : avant / après / retour arrière / réapplication | **7/7** ; état de production revérifié le 02/12 : identique à la fiche d'exécution (détail : Drive privé) |
| 0142 seule | **22/22**, retour arrière, réapplication, 0141 après 0142 |
| 0138 seule, avec son retour arrière privé | **4/4** ; le retour arrière rétablit exactement l'état de production |
| Chaîne complète : **27 migrations** dans l'ordre ci-dessous, chacune appliquée deux fois | **27/27 sans erreur** |
| Scénarios de permissions, d'isolation des comptes et des rôles (base neuve + chaîne complète pour chacun) | **551/551 conformes** (0134a 7, 0142 22, 0138 4, 0134 13, 0135-0137 65, accès 11, 0133 38, 0140 10, 0141 44, 0143 8, 0144 117, 0145 20, 0147 10, 0148 24, 0149 40, 0150 19, 0151 42, 0152 12, 0139 8, 0131 17, 0130 20) + 0153 **44/44** et 0155 **59/59** (scripts dédiés) |
| Retours arrière des 27 en ordre inverse | **27/27 sans erreur** |
| Structure après tous les retours arrière (7 734 objets comparés) | 125 lignes d'écart, **toutes des conservations volontaires** (0148 : 65 ; 0141 : 35 ; 0150 : 20 ; 0133 : 3 ; 0147 : 2). Les 6 lignes de 0138 ont disparu : son retour arrière privé est désormais testé |
| Réapplication complète après retours arrière | **27/27 sans erreur** |
| Non-régression du code | tests unitaires 34/34 fichiers ; TypeScript 0 erreur ; lot A : 0 fichier sans garde |

Deux défauts **du banc de test** (pas des migrations) ont été corrigés ; détail au Drive privé.

## 2. Ordre et vagues (ordre exact de la chaîne testée)

Vagues courtes : une à quatre migrations, chacune réversible séparément, 24 h d'observation entre deux vagues.

| Vague | Contenu | Pré-requis hors base | Autorisation |
|---|---|---|---|
| **V0** | **0134a** — **appliquée le 02/12/2026** (contrôles conformes, §5) | aucun | « GO 0134a » reçu |
| — | **Déploiement du code (lot A)**, sans migration | interrupteurs laissés fermés (`LOTS_DEPLOYABLES.md`) | « GO lot A » |
| V1 | 0142 | **lot A déployé** (le code de production lit encore les annonces BSH directement) | « GO vague 1 » |
| V2 | 0134 → 0133 → 0138 | — | « GO vague 2 » |
| V3 | 0140 → 0141 | — | « GO vague 3 » |
| V4 | 0143 | publier une offre Bella'Food du jour **juste après** (sinon catalogue public vide) | « GO vague 4 » + offre prête |
| V5 | 0135 → 0136 → 0137 → 0146 | — | « GO vague 5 » |
| V6 | 0145 → 0147 | — | « GO vague 6 » (l'attribution des fonctions d'Elsa reste une décision séparée) |
| V7 | 0148 | `BOUTIQUE_ACTIVE` reste non défini | « GO vague 7 » |
| V8 | 0149 → 0150 → 0151 → 0153 | `PAIEMENTS_ORGANISATION_ACTIF` reste non défini | « GO vague 8 » |
| V9 | 0155 | — | « GO vague 9 » |
| V10 | 0144 | — | « GO vague 10 » |
| V11 | 0139 → 0131 → 0130 → 0132 | — | « GO vague 11 » |
| V12 | 0129 → 0152 | séparation 18+ / jeunesse vérifiée après application | « GO vague 12 » |

## 3. Tableau exhaustif (27 migrations)

Risque : **H** élevé (droits ou données sensibles), **M** moyen (comportement visible), **F** faible (strictement additive). Retour arrière : fichier `supabase/migrations/rollback/<nom>_rollback.sql` (privé pour 0134a, 0142, 0138).

| N° | Intitulé | Fonctionnalités | Dépendances | Risque | Tests | Vague | Retour arrière | Impact utilisateurs |
|---|---|---|---|---|---|---|---|---|
| 0134a | Correctif de sécurité prioritaire (détail : Drive privé) | Comptes | aucune | H | 7/7 seule + chaîne | V0 | une instruction ; testé | Aucun visible |
| 0142 | Correctif de sécurité (détail : Drive privé) | BSH, Members, Events, organisations | lot A déployé | H | 22/22 seule + chaîne | V1 | testé | Aucun visible ; les annonces BSH passent par le code du lot A |
| 0134 | Profils, rôles et statuts | Profils | 0134a | H | 13/13 | V2 | testé | Rôles et statuts gérés par la fondatrice |
| 0133 | Messagerie : règles d'accès | Messagerie interne, pièces jointes | — | H | 38/38 | V2 | testé (3 lignes conservées) | Aucun visible |
| 0138 | Droits par permission explicite | Paiements Stripe, réservations BSH | 0134 | M | 4/4 + chaîne | V2 | **testé (privé)**, 0 écart | Aucun visible |
| 0140 | Tables manquantes | Notifications, journal des webhooks, pré-comptabilité | — | F | 10/10 | V3 | testé | Centre de notifications fonctionnel |
| 0141 | BSH Secret Agenda : continuité, studio | Agenda, délégation aux hôtes, médiathèque | 0128 (en production) | M | 44/44 | V3 | testé (35 lignes conservées) | Nouveaux écrans Secret Agenda |
| 0143 | Bella'Food : offre publiée du jour | Catalogue client | — | M | 8/8 | V4 | testé | **Catalogue public vide tant qu'aucune offre n'est publiée** |
| 0135 | Candidatures et demandes d'accès | Équipe, recrutement | 0134 | M | 65/65 (0135-0137) | V5 | testé | Formulaires de candidature |
| 0136 | Suspensions d'accès | Accès par pôle, révocation | 0134 | H | idem | V5 | testé | Suspension effective côté serveur |
| 0137 | Missions et invitations | Missions, invitations sécurisées | 0134, 0135, 0136 | M | idem + 11/11 | V5 | testé | Réception et transfert de missions |
| 0146 | Missions cloisonnées par pôle | Missions | 0137 | M | 11/11 (accès) | V5 | testé | Gestion des missions limitée au pôle |
| 0145 | Répertoire central | Répertoire, unicité des fonctions | 0137 | F | 20/20 | V6 | testé | Répertoire unique des personnes |
| 0147 | Fonctions par pôle | Rôles par pôle, « fondatrice de pôle » | 0145 | M | 10/10 | V6 | testé (2 lignes conservées) | Une personne peut cumuler des fonctions dans plusieurs pôles |
| 0148 | Boutique numérique | Produits téléchargeables, factures | — | M | 24/24 | V7 | testé (tables conservées : pièces comptables) | Aucun tant que la boutique reste fermée |
| 0149 | Paiements par entreprise | SumUp par organisation | 0136, 0147, 0148 | H | 40/40 | V8 | testé | Aucun tant que l'interrupteur reste fermé |
| 0150 | Centre de missions complet | Actions requises, rapports Core | — | F | 19/19 | V8 | testé (20 lignes conservées ; retour complet facultatif) | Identifiants, preuves, avancement des actions |
| 0151 | Atelier par entreprise | Vil'Dor : ingrédients, recettes, achats, stocks | 0136, 0149, 0150 | M | 42/42 | V8 | testé | Atelier Vil'Dor enregistré en base |
| 0153 | Coûts et traçabilité de l'atelier | Marges, lots, températures | 0136, 0149, 0151 | M | 44/44 | V8 | testé | Coûts complets et rappel de lots |
| 0155 | Documents : signature et partage | Bellaïa Documents | 0147 | M | 59/59 | V9 | testé | Document signé verrouillé, partage limité |
| 0144 | BSH Private Club, Secret World, nominations | BSH | 0145, 0147 | M | 117/117 | V10 | testé | Club, monde et nominations des hôtes |
| 0139 | Demandes clientes (dont RGPD) | Compte client | — | F | 8/8 | V11 | testé | Demandes et droits RGPD suivis dans l'application |
| 0131 | Agenda : disponibilités | Calendrier | — | F | 17/17 | V11 | testé | Disponibilités enregistrées en base (plus sur l'appareil) |
| 0130 | Éditions pédagogiques | Mo Ti-Péyi / Ti-Colibri | — | F | 20/20 | V11 | testé | Versions des scènes |
| 0132 | Documents des hôtes | BSH | 0128 (en production) | H (pièces d'identité) | application et retour arrière (chaîne) | V11 | testé | Dépôt sécurisé des documents des hôtes |
| 0129 | BSH Secret Stories | Studio éditorial privé 18+ | — | H (contenus 18+) | application et retour arrière (chaîne) | V12 | testé | Enregistrement en base du studio ; séparation 18+ à vérifier |
| 0152 | Arbitrages éditoriaux | Writing Studio | 0129 | F | 12/12 | V12 | testé | Arbitrages enregistrés (aujourd'hui en mode local) |

## 5. Exécutions et répétitions depuis le 02/12
| Élément | Résultat |
|---|---|
| **V0 — 0134a en production** (02/12/2026, 23:54 UTC) | sauvegarde fraîche COMPLET juste avant ; simulation annulée sur PostgreSQL 17.6 conforme ; application ; profils et permissions inchangés (empreintes identiques) ; contrôles d'inscription et d'accès par rôle conformes (transactions annulées) ; journaux sans erreur ; site 200 ; sauvegarde suivante COMPLET. Détail et retour arrière sûr : Drive privé |
| **Répétition des 25 migrations publiques sur PostgreSQL 17**, sur une copie restaurée de la dernière sauvegarde (données réelles, base jetable du dépôt privé, exécution 46999506835) | **25/25 appliquées deux fois** ; **0 ligne modifiée** dans les tables existantes ; retours arrière **24/24** (0138 : retour privé, testé à l'étape 5 bis) ; 0 différence de données après retour ; **réapplication 25/25** |
| 0142 (privée) | testée sur PostgreSQL 16 (étape 5 bis) ; répétition sur 17 à faire au moment de V1 par simulation annulée, comme pour 0134a |
| Écarts conservés après retours arrière | détaillés un par un : `ECARTS_RETOURS_ARRIERE.md` |

## 4. Risques résiduels
| Risque | Mesure |
|---|---|
| Réplique de structure du 25/11 (aucune migration en production depuis, structure inchangée) et PostgreSQL 16 au lieu de 17 | Contrôle de présence avant chaque migration ; avis de sécurité Supabase après chaque vague |
| Données réelles différentes des données fictives | Sauvegarde quotidienne vérifiée la nuit précédant chaque vague ; contrôles propres à chaque migration |
| 0142 appliquée avant le code du lot A | Ordre imposé ci-dessus ; vérification de la version déployée avant « GO vague 1 » |
| 0143 vide le catalogue public | Offre du jour publiée dans la minute qui suit |
| Conservations volontaires après retour arrière (125 lignes) | Sans effet fonctionnel ; retour complet de 0150 disponible |
| 0129 / 0132 sans scénario dans la chaîne générique | Scénarios dédiés antérieurs (tests 0129 et 0132) ; contrôle d'accès 18+ et pièces d'identité après application |
