# Séparation production / préversions sur Vercel (03/12/2026, soir)

Autorisation de la fondatrice : retirer la cible Preview des variables de production partagées, sans toucher aux valeurs ni au fonctionnement de la production.

**Aucune valeur n'est affichée** dans ce document, ni nulle part ailleurs.

## 1. Inventaire avant modification

| Catégorie | Variables | Cibles avant |
|---|---|---|
| Base de production | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | production + preview |
| Paiements SumUp | `SUMUP_CLIENT_ID`, `SUMUP_CLIENT_SECRET`, `SUMUP_MERCHANT_CODE`, `SUMUP_REDIRECT_URI`, `SUMUP_ENV`, `SUMUP_API_URL`, `NEXT_PUBLIC_SUMUP_ENABLED` | production + preview |
| Paiements PayPal (option inactive) | `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, `PAYPAL_ENV`, `PAYPAL_WEBHOOK_ID`, `NEXT_PUBLIC_PAYPAL_ENABLED` | production + preview |
| IA | `ANTHROPIC_API_KEY` | production + preview |
| IA | `OPENAI_API_KEY` | trois enregistrements distincts : production, preview, development |
| Notifications | `VAPID_PRIVATE_KEY`, `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | production + preview + development |
| Affichage, non secret | `NEXT_PUBLIC_` LANGUE, TIMEZONE, DEVISE, NOM_ENT, PAYS, VILLE, ADRESSE, TEL_DISPLAY, EMAIL, APP_URL, WA_NUMBER, SQUARE_BOOKING_URL | production + preview (**inchangé**) |
| Production seule | `SUMUP_ACCESS_TOKEN`, `BSH_LOUNGE_WA_LINK`, `BSH_MEMBERS_WA_LINK`, `CONCORDE_PRO_CATALOG_URL`, `OPENAI_API_KEY` (production) | production (**inchangé**) |
| Protection des préversions (Vercel Authentication) | — | **désactivée** : toutes les préversions étaient publiques |

## 2. Modifications effectuées

1. **Mécanisme vérifié sur une variable publique** (`NEXT_PUBLIC_VAPID_PUBLIC_KEY`) : le retrait de la cible preview ne modifie pas la valeur. L'empreinte est identique avant et après, et le bloc chiffré aussi.
2. **Retrait de la cible preview (et development)** sur les **18 variables sensibles** : base, SumUp, PayPal, Anthropic, VAPID privée et publique. La cible production et les valeurs sont **inchangées**.
3. **Valeurs par défaut de toutes les préversions** (cible preview, toutes branches) :
   - base **bellaia-test** (URL et clé publique) ;
   - clé de service **neutralisée** (valeur factice) ;
   - SumUp et PayPal désactivés ;
   - boutique et vente réelle fermées ;
   - Stripe inactif.
   - En l'absence des clés d'IA, de paiement et de notification, ces fonctions échouent sans rien appeler.
4. **Branche de session `claude/session-sdcuy0`** : 21 variables propres à la branche, en place depuis le 03/12 après-midi.
5. **Vercel Authentication activée pour les préversions** (`deploymentType: preview`). Toutes les préversions, **anciennes comprises**, exigent désormais une connexion Vercel d'un membre de l'équipe. Les domaines de production ne sont pas concernés.

## 3. Vérification réelle (runner GitHub, sans authentification, lecture seule)

| Adresse | Code HTTP | Lecture |
|---|---|---|
| `bellaia-11-azure.vercel.app/` (production) | 200 | production accessible |
| `bellaia-11-git-main-…` (production) | 200 | production accessible |
| Anciennes préversions `b43olqgdf`, `2hjvuwbwu` (identifiants de production intégrés) | 302 | redirigées vers la connexion Vercel |
| Préversions récentes `qhvailz6j`, `git-claude-session-sdcuy0` | 302 | redirigées vers la connexion Vercel |

`/api/version` répond 404 en production : cette route n'existe pas dans le commit en production (0b3c20a). L'écart est antérieur et sans lien avec ces modifications.

## 4. Ce qui reste et pourquoi

| Point | État | Décision nécessaire |
|---|---|---|
| `OPENAI_API_KEY` (copie **preview**) | Toujours présente. Vercel refuse de la rattacher à une branche inexistante ou à `main`. Les préversions étant désormais protégées, elle n'est accessible qu'à l'équipe | Autoriser le remplacement de **cette copie** par une valeur neutre. L'enregistrement de production, distinct, n'est pas touché |
| `OPENAI_API_KEY` (copie **development**) | Sert seulement sur le poste local de la fondatrice (`vercel env pull`) | Garder ou neutraliser, à votre choix |
| Anciennes préversions | Conservées, aucune suppression. Leur environnement d'exécution contient toujours les clés de l'époque, mais il n'est plus joignable sans connexion | Rotation : plan ci-dessous, **à valider séparément** |
| Lien de partage temporaire | L'outil de vérification Vercel crée un lien de partage valable 23 h sur la préversion consultée (`qhvailz6j`, base de test). Il n'est pas publié et expire seul | — |

## 5. Plan de rotation des clés de production (préparé, NON exécuté, à valider)

Constat : jusqu'au 03/12 au soir, les préversions étaient **publiques**. Leurs adresses apparaissent dans les statuts de déploiement du dépôt public. Les clés serveur n'y étaient **pas affichées** : elles servaient uniquement côté serveur, et les clés `NEXT_PUBLIC_` sont publiques par nature. Aucun indice de fuite n'est connu. La rotation est donc une **précaution**, pas une urgence.

| Ordre | Clé | Procédure | Risque et interruption |
|---|---|---|---|
| 1 | `SUMUP_CLIENT_SECRET` | Nouveau secret dans le tableau de bord SumUp, puis mise à jour de la variable de production, puis redéploiement de production (GO requis) | Paiements à tester juste après ; fenêtre de quelques minutes |
| 2 | `ANTHROPIC_API_KEY`, `OPENAI_API_KEY` | Nouvelle clé dans la console, puis mise à jour, puis redéploiement, puis révocation de l'ancienne | Aucune interruption si l'ordre est respecté |
| 3 | `VAPID_PRIVATE_KEY` et publique | Changer la paire **désabonne** tous les appareils des notifications | À éviter sauf indice de fuite |
| 4 | `SUPABASE_SERVICE_ROLE_KEY` | Passer aux nouvelles clés Supabase (`sb_secret_…`, révocables une à une), plutôt que de faire tourner le secret JWT. Faire tourner le secret JWT invaliderait aussi la clé publique et toutes les sessions | À répéter d'abord sur bellaia-test, puis redéploiement de production (GO requis) |
| 5 | `PAYPAL_CLIENT_SECRET` | Option inactive : régénérer au moment d'une éventuelle réactivation | Aucun |

Chaque étape passe par une sauvegarde COMPLET, se fait hors des heures d'activité, et est suivie d'un contrôle de l'écran concerné, puis de la révocation de l'ancienne clé.
