# Correctif v3.1 en production (10/12/2026)

**Autorisation** : GO de la fondatrice du 10/12/2026 pour le correctif v3.1, commit `0e1835f`. Le GO impose les conditions suivantes :
- sauvegarde et restauration ;
- absence de régression bloquante ;
- contrôle des permissions ;
- retour arrière documenté et testé ;
- aucune dépense.

**Statut** : déployé en production · accessible · **recette sur iPhone à faire par la fondatrice**.

## Conditions vérifiées avant le dépôt

| Condition | Résultat | Preuve |
|---|---|---|
| Sauvegarde récente avec restauration vérifiée | **OUI** | Dépôt privé `bellaia-sauvegardes`, exécution **48482819129** (05:52 → 05:56 UTC). Étapes garde, sauvegarde, vérification (restauration), conservation et rétablissement : toutes réussies. |
| Absence de régression bloquante | **OUI** | Unitaires 249/249 : PWA 52, garde IA 22, partage 57, erreurs 36, paiements 21, moteur 61. Garde de l'ordre des Hooks : 0 anomalie sur 217 fichiers. Tests simulateur déjà faits sur ce commit : Missions 13/13, orientation 9/9, aperçu 4/4, partage 21/21, BSH Edit 10/10, sans IA 8/8. |
| Permissions et RLS | **Inchangées** | Aucune migration, aucun fichier `supabase/`. 7 fichiers d'interface et de tests modifiés. |
| Avance rapide sans réécriture d'historique | **OUI** | `main` 2b4ee8c → 0e1835f (ancêtre vérifié). |
| Retour arrière | **Testé** | Le déploiement précédent `dpl_DZc2AqfwFe1zbJH789HcMC9mVhtA` est READY et répond `{"version":"2b4ee8c"}` (interrogé avant le dépôt). |
| Dépense | 0 € | – |

## Déploiement et vérifications

- **Déploiement** : `dpl_2fxbq18mroKWVqtv1vZvPqKriMZp`, READY. Alias officiel : https://bellaia-11-azure.vercel.app.
- **`/api/version`** : `{"version":"0e1835f","date":"2026-12-10T05:57:44.985Z"}`.
- **Manifeste PWA** `/manifest.json` : 200, identifiant « / », 4 icônes.
- **Erreurs d'exécution après déploiement** : aucune.

## Chemins d'accès (à vérifier sur iPhone)

1. **Missions** (erreur React #300 corrigée) : Organisation → Équipe → « ＋ Mission ». Le formulaire s'ouvre sans erreur. Fermer, puis rouvrir une mission trois fois.
2. **Orientation** : Studio → IA → « Où mettre mes fichiers et documents ? ». La liste des dépôts s'affiche, avec un bouton « Ouvrir » vers chaque rubrique présente dans l'application.
3. **Aperçu assistante** : Accueil fondatrice → bouton « Prévisualiser le profil assistante ». Le titre porte le nom de l'assistante, et il n'y a qu'un seul bouton « ← Retour fondatrice ».
4. **PDF sur WhatsApp** (lot v3) : Gestion → Documents & factures → un devis → « Partager le document (PDF) » → WhatsApp. Vérifier que le **fichier est reçu** et s'ouvre.

Paramètres → Diagnostic de Bellaïa doit indiquer la version **0e1835f**. Si un bandeau « Mise à jour disponible » apparaît, l'accepter.

## Retour arrière

Vercel → projet `bellaia-1.1.` → déploiement `dpl_DZc2AqfwFe1zbJH789HcMC9mVhtA` (2b4ee8c) → « Promote to Production ». Retour immédiat, aucune donnée en jeu.

## Constat après déploiement (corrigé sur la branche, non déployé)

Le registre des fonctionnalités présente comme disponibles trois rubriques **absentes de la production** :
- Voice Studio ;
- atelier pédagogique ;
- Bellaïa Documents (bibliothèque).

Les boutons « Ouvrir » étaient déjà masqués quand la page n'existe pas, mais le **texte** pouvait laisser croire le contraire.

Correction préparée sur la branche :
- le texte indique « pas encore dans cette version de l'application » quand la page n'existe pas dans la version installée ;
- Voice Studio passe en « préversion » ;
- tests unitaires du moteur : 66/66.

Ce correctif nécessite un nouveau GO de déploiement.
