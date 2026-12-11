# Lot A2 : mise en production progressive par sous-lots (11/12/2026)

**Statut.** Les sous-lots sont préparés et testés. **Aucun n'est appliqué en production.** Chaque sous-lot demande un GO séparé.

**Préalable G1 :** le dispositif de sauvegarde et de restauration a été validé par la fondatrice le 10/12. La preuve est l'exécution 48622913279 : COMPLET, 0 erreur inattendue.

## Base commune

- **Code.** Branche `claude/session-sdcuy0`, au commit `a60287c` ou plus récent.
  - `main` (aa16854, production actuelle) est désormais **ancêtre** de la branche : fusion 44b8f1c, sans changer le contenu de la branche.
  - La mise en production du code est donc une simple **avance de `main`**, sans réécriture et sans conflit.
- **Production lue le 10/12, en lecture seule :**
  - migrations 0129 et 0134a seules ;
  - aucune table A2.
- **bellaia-test, au 11/12 :**
  - 0130, 0131, 0132, 0150, 0152, 0155, 0157, 0158, 0159, 0161, 0162 et 0163 sont **toutes appliquées** ;
  - chacune a été rejouée deux fois sans erreur (exécutions 48672141754, 48674321484 et 48674575379).

### Procédure commune pour chaque GO

1. Lancer une sauvegarde manuelle. Le verdict doit être COMPLET avec 0 erreur inattendue ; Guardian l'affiche.
2. Relever les permissions avant, en lecture seule.
3. Appliquer les migrations du sous-lot avec l'outil de migration. **Jamais `supabase db push`.**
4. Contrôler : tables, règles d'accès, accès anonyme refusé.
5. Déployer le code.
6. Faire les contrôles depuis l'iPhone.
7. Lancer une nouvelle sauvegarde et vérifier le verdict COMPLET.

### Retour arrière commun

- **Code :** *Instant Rollback* Vercel vers le déploiement précédent. Le déploiement de secours actuel est `dpl_2fxbq18mroKWVqtv1vZvPqKriMZp`.
- **Base :** exécuter `supabase/migrations/rollback/<n°>_*_rollback.sql` dans l'ordre inverse.
- **Restauration complète** en dernier recours : `docs/guardian/BELLAIA_GUARDIAN.md` §4.

**Coût de chaque sous-lot : 0 €.** Ils restent dans les offres gratuites de Supabase, GitHub et Vercel ; aucune IA payante n'est utilisée.

---

## A2-0 : Bellaïa Signature pour la fondatrice (code seul, sans migration)

**Déployable immédiatement et indépendamment des autres sous-lots.**

| Rubrique | Contenu |
|---|---|
| Fonctionnalités | **Fondatrice seule** : navigation Signature (Accueil, Pôles, Bellaïa, Fichiers, Compte), écrans d'espaces de travail, Bellaïa vocale plein écran (`/voix`, 3 modes, commandes reliées aux écrans), **Guardian** (tableau de sécurité et 14 questions vocales), Import Studio (dépôt et classement sur l'appareil), catalogue Bellaïa Play, Voice Studio et Atelier pédagogique (écrans), centre des actions, Documents, Library, bouton Diagnostic. **Clientes, assistante, hôtes et collaborateurs : interface actuelle inchangée.** |
| Commits | Branche jusqu'à `a60287c` : 237 commits au-dessus de la production. Repères : Signature 784ad7a, 29fe158 ; Import Studio et jeux d34e342, 0f4594c ; Bellaïa vocale 29fe158 ; Guardian f18d5db, e0d50b9, e16b976 ; fusion de `main` 44b8f1c |
| Migrations | Aucune |
| Activation | Variable Vercel **Production** `NEXT_PUBLIC_SIGNATURE_FONDATRICE=1`, puis avance de `main` (redéploiement). Sans la variable, la production reste visuellement identique à aujourd'hui |
| Dépendances | Aucune. Facultatif : jeton G2 pour Guardian en direct |
| Risques | **Moyen.** 237 commits de code et passage de TypeScript strict à 0 erreur (contre ~1 400 erreurs ignorées en production). Les modules dont la table manque l'indiquent clairement, jamais « 0 ». Les autres rôles reçoivent le code récent, mais avec leur interface actuelle |
| Tests | Unitaires : Guardian 53/53, intentions 31/31, moteur interne 67/67, aperçus 21/21, atelier 47/47. TypeScript 0. Simulateur iPhone 13 en configuration **production** : **avec** l'interrupteur, Signature 23/23, voix 21/21, Guardian 13/13 ; **sans**, BSH Edit production 10/10. Aperçu assistante 14/14, missions 13/13, portails mobiles 4 rôles 12/12. Écart connu, identique à la production actuelle : une cliente connectée n'a pas de lien « Diagnostic » dans son portail |
| Sauvegarde et restauration | Procédure commune ; aucune donnée modifiée |
| Retour arrière | Supprimer la variable, ou *Instant Rollback* Vercel : 1 minute, sans perte |
| Chemins | iPhone, fondatrice : barre du bas (Accueil, Pôles, Bellaïa, Fichiers, Compte) ; Accueil › Automatisations › Bellaïa Guardian ; bouton micro, puis Bellaïa vocale ; Fichiers › Import Studio ; Accueil › Bellaïa Play |
| Reste indisponible | Mémoire de Bellaïa sur le serveur (conservée sur l'iPhone seulement), jeux intégrés (« migration 0163 non installée »), boîte à idées de l'atelier, enregistrement des sessions vocales, cartes de fidélité, créneaux d'agenda : sous-lots suivants |

## A2-1 : Assistante (mémoire et jeux intégrés)

**Déployable avec ou après A2-0, indépendamment des autres sous-lots.**

| Rubrique | Contenu |
|---|---|
| Fonctionnalités | Mémoire de Bellaïa sur le serveur : propriétaire seule, natures distinctes, consultable, corrigible, supprimable. **Ti-Code Guyane V3** et **L'Odyssée guyanaise V7** jouables dans Bellaïa, avec empreinte vérifiée et sauvegarde des parties |
| Commits | d34e342 (migrations, lecteur, tests) |
| Migrations | **0162** `bellaia_memoire` ; **0163** `jeux_ressources` (lecture fondatrice seule ; anonyme refusé) |
| Dépendances | Code A2-0. Chargement des 2 jeux depuis le dépôt privé (job `jeux`, rôle de service, empreintes vérifiées) |
| Risques | **Faible** : 2 tables nouvelles, aucune table existante modifiée |
| Tests | Base jetable 14/14. bellaia-test : appliquées, jeux chargés avec empreintes identiques, lecture anonyme refusée, 0 table sans règle d'accès. Simulateur : voix 21/21, dont les 2 jeux ouverts dans Bellaïa |
| Retour arrière | `0163_…_rollback.sql`, puis `0162_…_rollback.sql` (la mémoire serveur est alors perdue ; la copie sur l'iPhone reste) |
| Chemins | Bellaïa vocale › Mémoire ; Accueil › Bellaïa Play › Ti-Code Guyane ou L'Odyssée guyanaise |
| Reste indisponible | Rien pour ce périmètre |

## A2-2 : Sécurité des documents

**Déployable indépendamment.**

| Rubrique | Contenu |
|---|---|
| Fonctionnalités | Document verrouillé après signature, journal de signature, partage limité, isolation par entreprise (0155). L'assistante ne lit plus les documents financiers sans la permission « finances.voir » (0157) |
| Commits | 4836f66 (0155), 4ca4c25 (0157), 1973130 et 6ea5bda (écrans Documents) |
| Migrations | **0155**, **0157** |
| Dépendances | Socle de production. Code A2-0 recommandé pour les écrans de signature |
| Risques | **Moyen** : 0157 **retire** un accès (voulu) ; 0155 ajoute des règles d'isolation |
| Tests | 0155 : **59/59 sur bellaia-test (structure réelle)**. Le 10/12, 3 écarts venaient du jeu de test (profil créé « cliente » par le déclencheur d'inscription), corrigé dans a60287c. 0157 : chaîne complète de la base jetable |
| Retour arrière | Rollbacks 0157 puis 0155 |
| Chemins | Accueil › Documents |
| Reste indisponible | Signature électronique qualifiée : non certifiée, présentée comme telle |

## A2-3 : Édition (Voice Studio, atelier, éditions pédagogiques, arbitrages)

| Rubrique | Contenu |
|---|---|
| Fonctionnalités | Enregistrement des sessions vocales éditoriales (audio **privé**) ; boîte à idées et circuit de production de l'atelier ; versions des scènes Ti-Colibri ; arbitrages éditoriaux de l'univers adulte (**studio seul, jamais la jeunesse**) |
| Commits | 28f7606 et b6fd21c (0158) ; be742dc, 6480b95 et 4de77f9 (0159) ; df05fd3 (0130) ; 11adbc1 (0152) |
| Migrations | **0158**, **0159**, **0130**, **0152** |
| Dépendances | 0152 dépend de 0129 (en production). Code A2-0 |
| Risques | **Moyen** : 0152 concerne les contenus 18+, isolés et réservés au studio |
| Tests | 0158 et 0159 : appliquées sur bellaia-test depuis le 10/12. 0130 et 0152 : appliquées sur bellaia-test le 11/12. Scénarios validés sur base jetable (chaîne complète). Le scénario 0152 ne s'exécute pas encore sur bellaia-test : il demande l'environnement du banc, à adapter |
| Retour arrière | Rollbacks 0152, 0130, 0159, 0158 |
| Chemins | Pôles › Bella'Studio Éditions › Voice Studio ou Atelier pédagogique |
| Reste indisponible | Commentaires vocaux de la fondatrice dans Voice Studio (phase 4) |

## A2-4 : Organisation (centre des actions complet, agenda, documents des hôtes)

| Rubrique | Contenu |
|---|---|
| Fonctionnalités | Centre des actions complet : identifiant, pôle, projet, responsable, étape de livraison, preuves, récurrence, archivage ; rapports analysés par Core. Créneaux de disponibilité. Dépôt de documents par les hôtes BSH |
| Commits | c41e0ec et f3d1a65 (0150) ; df45ca9 (0131) ; bab1e7f (0132) |
| Migrations | **0150** (colonnes ajoutées à `bellaia_actions`, nullables), **0131**, **0132** |
| Dépendances | Socle de production |
| Risques | **Moyen** : 0150 modifie une table existante en production ; la réversibilité a été testée |
| Tests | Appliquées sur bellaia-test le 11/12. Scénarios 0150 sur bellaia-test : **16/19**. Le jeu de test a été corrigé (champ `decision` obligatoire en production) ; les 3 restants demandent les profils fictifs du banc, et ne relèvent pas de la migration. Réversibilité testée sur base jetable |
| Retour arrière | Rollbacks 0132, 0131, 0150 |
| Chemins | Accueil › Actions requises ; Accueil › Agenda ; BSH › Espace hôte |
| Reste indisponible | — |

## A2-5 : Bellaïa Loyalty

| Rubrique | Contenu |
|---|---|
| Fonctionnalités | Programmes, cartes et mouvements de fidélité, consentements. **Non certifié, sans contrat.** |
| Commits | e473b2a |
| Migrations | **0161** |
| Dépendances | Socle de production |
| Risques | **Moyen** : données de clientes (consentement exigé) |
| Tests | Base jetable 24/24. Appliquée sur bellaia-test le 11/12. Scénarios à adapter à la structure réelle (comptes fictifs) avant recette |
| Retour arrière | Rollback 0161 |
| Chemins | Pôles › Bella'Food › Fidélité |
| Reste indisponible | **Recette sur bellaia-test non faite** : ce sous-lot n'est pas soumis maintenant |

---

## A2-6 : correction des 3 alertes ERROR Supabase (catalogue public)

| Rubrique | Contenu |
|---|---|
| Analyse | `v_catalogue_public`, `v_catalogue_food_public` et `v_variantes_food_public` sont des vues « security definer » : elles contournent les règles d'accès. Elles servent le catalogue public sans connexion (boutique BSH, Odyssée, Bella'Food) |
| Risques réels | (1) La seule barrière était la définition des vues. (2) `v_catalogue_public` publie les **niveaux de stock** (`quantite`, `quantite_min`). (3) Les notes internes n'étaient filtrées que par une **liste de mots**, si bien qu'une note sans ces mots aurait été publiée. (4) **Piège latent** : le rôle anonyme a le droit de lecture sur toutes les colonnes de `stocks`, `catalogue_produits` et `catalogue_variantes` (prix d'achat, coût de revient, marge), neutralisé par une règle « false ». Passer simplement les vues en « invoker » aurait ouvert ces colonnes |
| Correctif | **0164** : 3 tables de **projection publique** (colonnes publiques des lignes publiques), tenues à jour par déclencheurs. Les notes sont nettoyées à l'écriture. Les vues gardent le même nom et les mêmes colonnes en mode « invoker » : **aucun changement de code** |
| Tests | bellaia-test : **12/12** (même nombre de lignes publiques qu'avant ; aucune colonne de coût, marge ni prix d'achat dans les projections ; produit désactivé retiré ; note interne jamais publiée ; mise à jour non appelable par l'API). Retour arrière exécuté sur bellaia-test : vues d'origine rétablies à l'identique, projections supprimées ; puis 0164 réappliquée (12/12) |
| Décision à prendre | Publier ou non les **niveaux de stock** (`quantite`) : aujourd'hui publiés, et utilisés par la boutique pour afficher la disponibilité. Recommandation : n'afficher que « disponible / épuisé » (petite modification de code et de 0164) |
| Retour arrière | `rollback/0164_catalogue_public_invoker_rollback.sql`, testé |
| Coût | 0 € |

## A2-7 : Bellaïa Caisse (caisse tactile, espèces)

| Rubrique | Contenu |
|---|---|
| Fonctionnalités | Accueil › Pilotage › **Caisse** (fondatrice) : <br>• articles Food, BSH et Odyssée du catalogue, sans jamais inventer de prix ; <br>• panier tactile ; <br>• espèces avec rendu de monnaie et coupures ; <br>• carte sur le terminal externe (SumUp non relié), chèque, virement, paiements mixtes ; <br>• ticket à partager ou imprimer ; <br>• journal, annulation par vente inverse ; <br>• ouverture avec fond de caisse, clôture avec comptage et écart |
| Migration | **0165** : sessions de caisse ; journal des ventes **inaltérable** (ajout seul, chaînage SHA-256) ; clôture calculée par la base ; accès réservé à la fondatrice ou à la permission « caisse.utiliser » **pour le pôle** |
| Tests | Règles : **30/30**. bellaia-test : **19/19** scénarios. Le premier passage a révélé un vrai défaut : une permission accordée pour un pôle n'était pas reconnue ; il est corrigé. Simulateur iPhone 13 en configuration production : **15/15**, mode entraînement (table absente) et mode réel (vente, annulation, clôture juste) |
| Sans 0165 en production | La caisse s'ouvre en **mode entraînement** clairement signalé : aucune vente n'est enregistrée |
| Conformité | **Logiciel non certifié** (pas d'attestation NF525) : la mention figure sur l'écran et sur chaque ticket, qui « ne vaut pas facture ». Avis de l'expert-comptable requis avant usage fiscal réel |
| Retour arrière | `rollback/0165_bellaia_caisse_rollback.sql`. Il supprime le journal : l'exporter d'abord |
| Coût | 0 € (aucun matériel ni abonnement) |

## État de préparation au 11/12 (après-midi)

| Sous-lot | Migrations sur bellaia-test | Scénarios sur la structure réelle | Prêt pour GO |
|---|---|---|---|
| A2-3 | 0130, 0152, 0158, 0159 appliquées | 0158 et 0159 validés auparavant ; le scénario 0152 demande l'environnement du banc (à adapter) | **Non** (scénario 0152 à faire passer) |
| A2-4 | 0131, 0132, 0150 appliquées | 0150 : 16/19 (3 cas demandent les comptes fictifs du banc) | **Non** (à compléter) |
| A2-5 | 0161 appliquée | scénarios à adapter (comptes fictifs, format) | **Non** |
| A2-6 | **En production (11/12)** | **35/35** ×2 + retour arrière sûr testé | **Déployé** : `af855ba`, alertes ERROR résolues (voir `MISE_EN_PRODUCTION_A2_6_2026-12-11.md`) |
| A2-7 | 0165 appliquée sur bellaia-test | **19/19** + simulateur 13/13 (production : entraînement forcé, 0 écriture) | **Non** : développement et tests uniquement (décision du 11/12) ; avis écrit SIE / expert-comptable attendu (`docs/caisse/`) |

## Sous-lots soumis maintenant

**A2-0** et **A2-1**. Les deux sont prêts, indépendants des autres et réversibles en quelques minutes.

**A2-2** est prêt techniquement (0155 : 59/59 sur bellaia-test). Il peut être joint si vous le souhaitez.

**A2-3, A2-4 et A2-5** sont en recette sur bellaia-test et seront soumis dès que leurs scénarios passeront sur la structure réelle.
