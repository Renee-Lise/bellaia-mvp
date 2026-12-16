# Lot B1 — Bibliothèque d'illustrations et mode maintenance (maintenance INACTIVE)

**Décision : GO PRODUCTION** (GO conditionnels de la fondatrice du 16/12/2026 : migrations 0176 et 0177 séparément, puis code). Le mode maintenance reste **désactivé** jusqu'à une autorisation spécifique.

## Contenu
- Bibliothèque d'illustrations commune : Fichiers, Création (Studio), Print Studio et pôle Éditions ouvrent le **même écran** (aucune copie de ressource).
- Compte → Administration → **Disponibilité et maintenance** : général, profils, pôles, fonctionnalités, fermetures programmées, réouvertures, messages, aperçus ; boutons rapides (fermer les accès publics, réserver à la fondatrice, rouvrir, programmer, prévisualiser), chacun avec confirmation.
- Contrôle serveur (`src/middleware.ts`) **inactif sans `BELLAIA_DISPONIBILITE_ACTIVE=1`** (variable absente de Vercel, vérifié). Page de secours `/maintenance.html`, connexion de secours `/maintenance/connexion`, route `/api/disponibilite/etat` (deux booléens).
- Session transmise au contrôle serveur (cookie `bellaia_acces`, SameSite=Strict, Secure) à la connexion, au renouvellement et au démarrage ; effacée à la déconnexion. Le serveur revérifie toujours le jeton auprès de la base.

## Migrations (appliquées avant le code, conditions remplies)
| Migration | Sauvegarde avant | Sauvegarde après | Contrôles production |
|---|---|---|---|
| 0176 bibliothèque | `sauvegarde-2026-12-16-0146-complete` COMPLET | `sauvegarde-2026-12-16-0200-complete` COMPLET | comptes, rôles, permissions, 733 fichiers : empreintes identiques ; +4 tables, +12 politiques ; compartiment `illustrations` privé ; anonyme bloqué ; test fonctionnel annulé 4/4 |
| 0177 disponibilité | `…-0200-complete` | `sauvegarde-2026-12-16-0256-complete` COMPLET | empreintes identiques ; +2 tables, +3 politiques ; configuration ouverte (version 0) ; 14/14 comptes identifiés, 0 incohérence (partenaires et rôles multiples) |

Répétitions préalables : `bellaia-test` 40/40 (annulé, sans résidu) ; copie restaurée de la production (PostgreSQL 17) : application double 2/2, 0 ligne changée, retours arrière 2/2, structure identique, réapplication 2/2.

## Tests du lot (construit sur `main` 5b8f037)
tsc 0 ; unitaires 50/50 (disponibilité), 34/34 (bibliothèque), 15/15 (stock), 12/12 (navigation) ; simulateur maintenance + bibliothèque **64/64** ; non-régression : notifications 20/20, centre 15/15, CRM 27/27, voix 21/21, cartes 22/22.

## Risques et parades
- Middleware exécuté à chaque requête (quotas gratuits Vercel) : il sort immédiatement tant que la variable d'activation est absente.
- Opérations directes sur la base depuis un onglet déjà ouvert pendant une future maintenance : limitées au panier du client et aux tables du personnel sous RLS ; commandes, paiements et réservations passent par des routes serveur filtrées. Un verrou au niveau de la base demanderait une migration dédiée (GO).
- La réouverture d'urgence (`BELLAIA_FORCE_OUVERTURE=1`) ne désactive que ce filtre : RLS, restrictions d'âge et blocages sanitaires restent appliqués.

## Retour arrière
1. Code : redéployer le déploiement précédent (5b8f037) depuis Vercel ou revenir sur `main`.
2. Base (si nécessaire, après export des journaux) : `rollback/0177_…`, puis `rollback/0176_…` (le compartiment n'est supprimé que vide). Testés sur la copie réelle.
