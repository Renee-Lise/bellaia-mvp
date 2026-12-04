# Application installée (PWA) : connexion refusée sur l'icône iPhone (04/12/2026)

## 1. Constat et cause (vérifiés)

| Vérification | Résultat |
|---|---|
| Compte fondatrice en production | Actif, e-mail confirmé, non banni, non supprimé, 1 identité, dernière connexion le 04/12. **Rien n'a été modifié** (ni mot de passe, ni droits, ni compte). |
| Journaux d'authentification de la production | Aucun refus d'identifiants sur la période. |
| Journaux de la base de test isolée | 10 refus « Invalid login credentials » entre 02 h 28 et 04 h 19 UTC le 04/12. |
| Message « Adresse e-mail ou mot de passe incorrect. » | N'existe que dans le code de la **branche de travail** (la production renvoie le message brut en anglais). |

**Cause :** l'icône de l'écran d'accueil avait été ajoutée depuis une **préversion** de la branche de travail. Cette préversion est reliée à la base de test isolée, qui ne contient que des comptes fictifs, d'où le refus des identifiants réels. Une application installée garde l'adresse depuis laquelle elle a été ajoutée : elle ne bascule jamais d'elle-même vers la production. Ce n'est ni un problème de mot de passe, ni un problème de compte.

## 2. Correctifs durables

| Point demandé | Constat | Correctif |
|---|---|---|
| Manifeste (`start_url`, `scope`, `id`) | Production : `id` et `start_url` « / », portée implicite. Les préversions servaient **le même manifeste et le même nom** « Bellaïa ». | Production : identité **inchangée** (`id` « / » conservé pour les installations existantes), `scope` « / » rendu explicite. Préversions : `manifest-test.json` (nom « Bellaïa TEST », `id` « /?app=test »), titre iPhone « Bellaïa TEST », icônes marquées **TEST**. |
| Service worker et cache | `sw.js` ne gère que les notifications et ne met rien en cache. | Toujours aucun cache ni interception (chaque ouverture charge la version en ligne). Activation immédiate d'une nouvelle version (`skipWaiting`, `clients.claim`). Suppression des caches éventuellement laissés par une ancienne version. Le service worker n'est **jamais désinscrit** : il porte les notifications. |
| Anciennes configurations Supabase | Une session enregistrée pour une autre base était renvoyée telle quelle. | Au démarrage, une session dont le jeton provient d'une **autre base** est écartée, et l'incident est journalisé sans le jeton. Si l'origine est indéterminable, rien n'est touché. Les clés `sb-<projet>-auth-token` d'un autre projet sont supprimées à la réinitialisation. |
| Séparation production / préversion | Domaines distincts, donc stockages distincts (navigateur). Le risque venait de l'**identité** commune. | Identité, nom et icône distincts. Avertissement permanent sur l'écran de connexion de la préversion. En cas de refus, le message donne l'adresse officielle. |
| Session en mode autonome iOS | Session dans `localStorage`, qui survit à la fermeture (contrairement à `sessionStorage`). | Inchangé et vérifié : la session de la base servie n'est jamais écartée par la purge (test « session de la base servie conservée »). |
| Mise à jour automatique | `/api/version` est comparé au retour dans l'application, puis une mise à jour est proposée (branche ; **absent de la production actuelle**). | Le diagnostic permet aussi de rechercher une mise à jour et d'actualiser. Le service worker est mis à jour quand une nouvelle version est détectée. Aucune réinstallation n'est nécessaire. |
| Anciennes installations | — | L'`id` de production est conservé : l'icône officielle existante continue de fonctionner. Seule l'icône ajoutée depuis la préversion doit être remplacée, **une seule fois**. |
| Brouillons locaux | — | La réinitialisation ne supprime **que** les caches reconnus. Sont conservés : brouillons (`bellaia-voix:*`, tout nom contenant « brouillon » ou « draft »), session, panier, parties et lectures en cours, préférences, compteur de sécurité, vérification d'âge, journal, ainsi que toute clé inconnue. |

## 3. Rubrique « Diagnostic de Bellaïa »

Accès : Paramètres (fondatrice : Accueil → « ⚙️ Paramètres · Diagnostic ») ; « Mon compte → Diagnostic de Bellaïa » (clientes, branche) ; bouton de l'espace assistante (branche) ; lien « Diagnostic » de l'écran de connexion, qui reste utilisable même sans pouvoir se connecter.

Contenu : version installée et date de publication, dernière mise à jour sur l'appareil, environnement (production ou test) et base, mode d'ouverture (application installée ou navigateur), réseau, session, état des mises à jour (« inconnu » hors ligne, jamais « à jour » par défaut). Actions : rechercher une mise à jour, actualiser ou installer la mise à jour, réinitialiser le cache (confirmation qui annonce ce qui sera effacé et le nombre de brouillons conservés), copier le diagnostic. Aucun nom, courriel ni contenu n'est affiché ou transmis.

Fichiers : `src/lib/pwa.ts` (règles pures), `src/lib/pwaClient.ts` (actions sur l'appareil), `src/components/DiagnosticBellaia.tsx`, `public/manifest-test.json`, `public/test/*`, `public/sw.js`, `src/app/layout.tsx`.

## 4. Tests

| Test | Où | Résultat |
|---|---|---|
| `tests/unit/t_pwa.js` (règles, manifestes, service worker) | Unitaire | 52/52 |
| `tests/iphone/t_pwa_diagnostic.js` : préversion reliée à la **base de test isolée** ; vrai refus de connexion d'un compte inexistant `@bellaia-test.invalid` | Simulateur iPhone 13 | 38/38 |
| `tests/iphone/t_pwa_production.js` : mode production, base simulée | Simulateur iPhone 13, branche | 13/13 |
| Même test sur le **paquet de production** compilé | Simulateur iPhone 13 | 11/13 : les 2 écarts portent sur « Mon compte » des clientes, absent de la production actuelle (prévu) |
| Non-régression : connexion sans anti-robot, environnement, captcha, garde IA, voix, moteur éditorial | Unitaire et simulateur | 3/3, 7/7, 9/9, 22/22, 113/113, 29/29, 19/19 |
| TypeScript, branche | — | 0 erreur |
| TypeScript, paquet de production | — | Aucune erreur nouvelle (listes identiques avant et après) |

Le simulateur n'est pas un iPhone réel : Safari d'iOS et l'ajout à l'écran d'accueil ne sont pas émulés (le mode autonome est simulé). La validation sur le téléphone reste à faire après déploiement (§ 6).

## 5. Déploiement

- **Préversions** : le correctif part avec la branche. Dès sa prochaine préversion, celle-ci s'installe sous le nom « Bellaïa TEST » avec l'icône TEST. **Aucun déploiement en production n'est nécessaire pour cette partie.**
- **Production** : paquet ciblé construit sur la production actuelle (0b3c20a), **sans migration** : `docs/deploiement/paquets/paquet_cible_pwa_garde_ia_sumup_sur_0b3c20a.patch` (3 commits : garde IA, correctif SumUp, PWA adaptée). Il ajoute à la production le mécanisme de mise à jour (`/api/version`, alerte), le diagnostic (page Paramètres de la fondatrice et écran de connexion), l'écart des sessions d'une autre base et le message de connexion en français. Compilation réussie. Point de retour : 0b3c20a (déploiement ax0qte76t). **En attente de l'autorisation de la fondatrice.**

## 6. Action de la fondatrice (une seule fois)

1. Supprimer l'icône Bellaïa actuelle de l'écran d'accueil (appui long → « Supprimer l'app »). Elle ouvre la préversion de test.
2. Dans Safari, ouvrir **https://bellaia-11-azure.vercel.app**.
3. « Partager » → « Sur l'écran d'accueil ».
4. Les mises à jour suivantes arriveront sans réinstallation.
