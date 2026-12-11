# Mise en production A2-0, A2-1 et A2-2 (11/12/2026)

Ce déploiement fait suite au GO de la fondatrice du 11/12/2026 pour A2-0, A2-1 et A2-2, sous conditions de sécurité. A2-3, A2-4 et A2-5 ne sont pas concernés.

**Adresse de production :** https://bellaia-11-azure.vercel.app

**Bellaïa vocale :** https://bellaia-11-azure.vercel.app/voix

## Préalables

**Intégrité des commits.**
- `main` (aa16854) était un ancêtre de la branche : aucun commit de `main` ne manquait à la branche.
- `git fsck` est sans erreur.
- TypeScript : 0 erreur.
- Tests unitaires : Guardian 53/53, intentions 31/31, moteur interne 67/67, aperçus 21/21, mémoire 14/14, lecteur de jeux 14/14, catalogue des jeux 12/12, navigation 12/12.

**Correctifs de production conservés.** Les 15 commits v3.1 et v3.2 sont présents dans la branche. Leurs tests passent : aperçus 21/21, missions 13/13, aperçu assistante 14/14.

**Sauvegarde avant déploiement : exécution 48680191488, mode complet, verdict COMPLET.**
- 223/223 tables et 26/26 tables d'authentification ;
- 0 erreur inattendue ;
- fichiers inclus.

**Relevé des permissions avant, en lecture seule.**
- 223 tables publiques, 357 politiques d'accès, 0 table sans règle d'accès, 109 fonctions.
- Profils : cliente 11, fondatrice 1, partenaire 2.
- 11 permissions.
- 17 documents (12 brouillons, 5 actifs), 0 document signé.
- 0 ligne dans la table `documents`.

## A2-0 : Bellaïa Signature pour la fondatrice (code, sans migration)

- Variable Vercel de **production** `NEXT_PUBLIC_SIGNATURE_FONDATRICE=1` créée le 11/12 (identifiant `AcUWdARFaGfwqqwn`).
- `main` avancé de aa16854 à **cf35a27**, en avance rapide, sans réécriture d'historique.
- Déploiement `dpl_HuSkGGLrU2BA9FE72Jm1GSodJ9Q2` : READY, cible production.

**Vérifications sur la production réelle.**
- `/api/version` renvoie `cf35a27`.
- `/voix` répond 200 (« Bellaïa — assistante vocale », `noindex`).
- Manifeste et identité historiques conservés : nom « Bellaïa », `id: "/"`, icônes d'origine. Les installations existantes ne changent pas.
- Vercel ne signale **aucune erreur d'exécution** sur 12 h.

**Autres rôles inchangés.** L'interrupteur ne s'applique qu'au rôle « fondatrice » (`premiumF`). La recette sur simulateur, en configuration production, le confirme :
- portails des 4 rôles 12/12 ;
- aperçu assistante 14/14 ;
- missions 13/13.

**Retour arrière.**
- Supprimer la variable, puis redéployer ;
- ou faire un *Instant Rollback* vers `dpl_Akk5Dekdjqp77tN2Gc6GWvVNPufd` (aa16854).

Aucune donnée n'est modifiée par ce sous-lot.

## A2-1 : mémoire de Bellaïa et jeux intégrés

- Migrations appliquées : `bellaia_memoire_0162` et `jeux_ressources_0163`.
- Jeux chargés par le workflow privé `production_jeux.yml`, exécution 48693331279. Le chargement exige une confirmation exacte et vérifie les empreintes.

| Jeu | Taille | Empreinte SHA-256 | Intégrité relue en base |
|---|---|---|---|
| L'Odyssée guyanaise V7 | 549 642 octets | 6ca6d3ae…831973 | oui |
| Ti-Code Guyane V3 | 2 673 788 octets | 83b4e914…2d5058 | oui |

**Contrôles d'accès**, sur la production, dans une transaction annulée :
- une cliente voit **0** jeu ;
- la fondatrice voit **2** jeux ;
- une cliente ne peut **pas** écrire dans la mémoire de la fondatrice ;
- la fondatrice ne voit **pas** la mémoire d'une cliente (0) ;
- lecture anonyme refusée sur les deux tables ;
- aucun droit d'écriture des utilisateurs connectés sur `jeux_ressources`.

Ensuite, 0 ligne d'essai restante (vérifié).

**Isolation des jeux.** Les jeux s'exécutent dans un cadre isolé : `iframe` en `sandbox` sans `allow-same-origin`. Ils n'ont accès ni à la session, ni à la mémoire de Bellaïa, ni aux données d'autres personnes. Leurs sauvegardes de partie passent par un relais dédié (`bellaia_jeu_<id>`).

**Retour arrière.** Exécuter `rollback/0163_…` puis `rollback/0162_…`. Exporter d'abord la mémoire si elle contient des souvenirs : `select * from bellaia_memoire`, à conserver dans le Drive privé.

## A2-2 : sécurité des documents

**Sauvegarde avant A2-2 : exécution 48693674918, verdict COMPLET.** 225/225 tables, dont les 2 nouvelles, restaurées et identiques à la production ; 0 erreur inattendue.

**Dépendances vérifiées avant application :**
- les tables `bellaia_documents`, `bellaia_document_versions`, `bellaia_organisations`, `bellaia_roles` et `bellaia_permissions` ;
- les fonctions `est_staff_bellaia()`, `is_assistante()` et `a_permission(text, text)` ;
- `sha256` ;
- les 22 colonnes utilisées par le verrou.

**Migrations appliquées :** `documents_signatures_partage_0155`, puis `documents_financiers_assistante_0157`.
- Le premier envoi de 0157 n'avait pas été exécuté par l'outil.
- L'état a été vérifié (politique d'origine toujours en place) avant de l'appliquer de nouveau.

**Effets sur les documents existants.**

| Contrôle | Avant | Après |
|---|---|---|
| Documents | 17 (12 brouillons, 5 actifs) | **17 (12 brouillons, 5 actifs)**, inchangés |
| Documents rattachés à une entreprise | — | 0 : tous restent des documents internes, avec les mêmes accès |
| Documents signés | 0 | 0 |
| Versions | 0 | 0 |
| La fondatrice voit ses documents internes | 17 | **17** |
| La fondatrice modifie un document non signé | oui | **oui** |
| Signature directe sans journal | possible | **refusée** (verrou) |
| Une cliente voit des documents | 0 | **0** |
| Lecture anonyme des signatures et partages | — | **refusée** |
| Tables sans règle d'accès | 0 | **0** |

**0157.** L'assistante ne lit plus les documents liés à une facture ou un devis sans « finances.voir ». La production compte **0 assistante et 0 document dans `documents`** : c'est une protection préventive, sans effet sur l'usage actuel.

**Contrôle de sécurité Supabase.**
- Aucune alerte ERROR nouvelle. Les 3 alertes « security definer view » existaient avant ce déploiement.
- Alertes attendues pour les nouvelles fonctions :
  - `document_partage_lire` et `document_partage_accepter` sont exécutables par anonyme, ce qui est voulu pour les liens de partage à jeton, validés dans la fonction ;
  - `document_versions_verrou` est une fonction de déclencheur, non appelable directement.

**Retour arrière.** Exécuter `rollback/0157_…`, qui restaure la politique d'origine à l'identique, puis `rollback/0155_…`. 0155 étant additive, aucune donnée existante n'est touchée.

## Sauvegarde après déploiement

Exécution 48750996629, sauvegarde complète : **COMPLET**. 227/227 tables (dont les 4 nouvelles) et 26/26 tables d'authentification ; 0 erreur inattendue ; 0 alerte ouverte. Archive `sauvegarde-2026-12-11-0911-complete`.

## Chemins sur iPhone (fondatrice)

- Barre du bas : **Accueil · Pôles · Bellaïa · Fichiers · Compte**.
- Accueil, espaces de travail :
  - Pilotage ;
  - Organisation ;
  - Création ;
  - Univers interactifs (Bellaïa Play) ;
  - **Automatisations** › **Bellaïa Guardian** ;
  - Import Studio.
- **Bellaïa vocale** : bouton doré (micro), ou https://bellaia-11-azure.vercel.app/voix.
- Raccourci Siri « Dis Bellaïa » : application Raccourcis › **+** › « Ouvrir les URL » › `https://bellaia-11-azure.vercel.app/voix`, renommé « Dis Bellaïa ». Il s'ouvre dans Safari ou dans l'application installée. Voir `docs/assistant/BELLAIA_PERSONAL_INTELLIGENCE.md`.
- Jeux : Accueil › Univers interactifs › **Ti-Code Guyane** ou **L'Odyssée guyanaise**.

## Séance unique de recette sur iPhone réel (à faire par la fondatrice)

Aucune fonctionnalité de cette liste n'est encore validée sur un appareil réel.

1. Connexion, puis vérifier la barre Signature (5 entrées) et les espaces de travail.
2. Bellaïa vocale :
   - autorisation du micro ;
   - reconnaissance de « Bellaïa, fais-moi le point » ;
   - réponse à voix haute ;
   - interruption (« stop ») ;
   - conversation continue ;
   - historique.
3. Mémoire : « Retiens que je préfère les rendez-vous le matin », puis fermer, rouvrir et demander « Qu'as-tu retenu ? » (persistance sur le serveur).
4. Questions de sécurité : « Est-ce que mes données sont sauvegardées ? ». Sans le jeton G2, la réponse attendue est « contrôle impossible » ; elle n'est jamais inventée.
5. Navigation vocale : « Ouvre Bella'Food », « Ouvre Guardian ».
6. Import d'une photo ou d'un document dans Import Studio.
7. Brouillon de mission : « Prépare une mission pour mon assistante : relire le tome 3 ».
8. Jeux : ouvrir les 2 jeux, jouer, quitter, puis reprendre la partie.
9. Raccourci Siri « Dis Bellaïa ».
10. Côté cliente, si un compte de test est disponible : interface inchangée.
