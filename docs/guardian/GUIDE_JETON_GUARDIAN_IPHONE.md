# Guide iPhone : connecter Bellaïa Guardian à GitHub en lecture seule (G2)

Durée : environ 5 minutes. Coût : 0 €.

Cette étape n'est **pas bloquante** :
- la sauvegarde, les alertes, les notifications de rétablissement et la tâche planifiée quotidienne fonctionnent déjà sans elle ;
- elle sert seulement à afficher l'état **en direct** dans l'écran Guardian et dans les réponses vocales.

**Règles :**
- le jeton ne doit jamais être collé ailleurs que dans Vercel (étape 2) ;
- il ne doit être envoyé ni dans une conversation, ni par e-mail, ni en capture d'écran ;
- Bellaïa ne l'affiche jamais : seule la date d'expiration est lue.

## Étape 1 : créer le jeton (Safari)

1. Ouvrir **https://github.com/settings/personal-access-tokens/new**.
   - Si GitHub affiche la version mobile, toucher **aA** dans la barre d'adresse, puis **Demander le site pour ordinateur**.
2. **Token name** : `bellaia-guardian-lecture`
3. **Description** : `Bellaïa Guardian : lecture de etat/guardian.json`
4. **Resource owner** : `Renee-Lise`
5. **Expiration** : **90 days**.
   - Guardian prévient 14 jours avant l'expiration (statut « Intervention requise »).
   - Ne pas choisir « No expiration ».
6. **Repository access** : **Only select repositories**, puis cocher **`Renee-Lise/bellaia-sauvegardes`** et **lui seul**.
7. **Permissions › Repository permissions** :
   - **Contents** : **Read-only** ;
   - toutes les autres permissions restent sur **No access**.
   - « Metadata : Read-only » s'ajoute automatiquement, et c'est normal.
   - **Aucune** permission de compte (Account permissions).
8. Toucher **Generate token**, puis **copier** le jeton. GitHub ne l'affiche qu'une fois.

## Étape 2 : l'enregistrer dans Vercel (Safari)

1. Ouvrir directement **https://vercel.com/bella-studio-s-projects/bellaia-1.1./settings/environment-variables**.
2. Sinon : https://vercel.com/bella-studio-s-projects, projet **bellaia-1.1.** (domaine `bellaia-11-azure.vercel.app`), puis **Settings** › **Environment Variables**.
3. Remplir :
   - **Key** : `GUARDIAN_GITHUB_TOKEN` ;
   - **Value** : coller le jeton ;
   - cocher **Sensitive** (la valeur ne pourra plus être relue, même par vous) ;
   - **Environments** : cocher **Preview**. Cocher **Production** uniquement si le sous-lot A2-0 est mis en service.
4. Toucher **Save**.
5. **Effacer le presse-papiers** : copier un mot quelconque à la place du jeton.

## Étape 3 : vérifier

Dans Bellaïa (préversion), ouvrir **Accueil › Automatisations › Bellaïa Guardian**, puis toucher **Actualiser**. La ligne « Permissions du contrôle » doit indiquer :
> « Lecture seule du dépôt privé : accès accordé ; jeton valable jusqu'au … »

## Révocation

Vous pouvez révoquer le jeton à tout moment :
1. Ouvrir **https://github.com/settings/personal-access-tokens**.
2. Choisir `bellaia-guardian-lecture`, puis **Delete**.

L'écran Guardian affichera alors « Contrôle impossible », jamais « 0 sauvegarde ».

## Éviter un jeton personnel permanent : étude

| Option | Principe | Avantages | Limites | Recommandation |
|---|---|---|---|---|
| **A. Jeton à granularité fine, 90 jours** (ci-dessus) | Jeton limité à 1 dépôt, droit « Contents » en lecture | Aucun code de plus ; révocable ; expiration surveillée par Guardian | Rattaché à votre compte ; à renouveler tous les 90 jours (2 minutes) | **Maintenant** : ce n'est pas un jeton permanent |
| **B. Application GitHub « Bellaïa Guardian »** | Application installée sur le seul dépôt privé, droit « Contents » en lecture. Bellaïa obtient des jetons valables **1 heure**, générés à la demande | Aucun jeton personnel ; jetons très courts ; désinstallation en un geste ; indépendante de votre compte | Une clé privée de l'application est conservée dans Vercel (clé de l'application seule, pas de votre compte) ; environ 10 minutes de création | **Cible** : je prépare le code ; vous créez l'application quand vous le décidez |
| C. Envoi par le workflow | Le workflow privé dépose l'état dans la base de Bellaïa | Aucune lecture de GitHub par Bellaïa | Écriture en production depuis la sauvegarde (aujourd'hui en lecture seule) et nouvelle table (migration) | **Non retenue** : elle affaiblirait le principe « sauvegarde = lecture seule » |
