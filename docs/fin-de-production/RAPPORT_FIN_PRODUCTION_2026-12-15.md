# Bellaïa Signature : rapport de fin du cycle initial (15/12/2026)

- **Production servie** : `cb55fd0`, vérifiée le 14/12 à 10 h 25 UTC (`/api/version`) sur bellaia-11-azure.vercel.app.
- **Branche de travail** : `claude/session-sdcuy0`. Elle contient toute la production, plus les lots L5 et L6, 0171 et les chantiers en cours.

Règle de lecture :
- « Opérationnel » = déployé, version servie, parcours utilisable, preuve en conditions réelles.
- « Simulateur » ne veut jamais dire « iPhone réel ».
- Aucune fonction n'a encore été validée sur votre iPhone physique depuis la recette du 09/12 (connexion PWA, correctif v3.1).

---

## A. Terminé et opérationnel (vérifié)

| Fonction | Chemin | Preuve |
|---|---|---|
| **Brief du matin préparé côté serveur** | Accueil → Pilotage → Brief du jour | Brief du 14/12 généré à **07 h 35 (Cayenne)** sans l'application ouverte ; 0 table illisible ; 32 décisions réelles |
| Comptage des décisions corrigé (L2) | Brief → « Décisions qui vous attendent » | 32 au lieu de 81 dans le brief réel du 14/12 |
| Sauvegardes quotidiennes et alertes | GitHub Actions (dépôt privé) + Guardian | A2-11 : 232/232 tables, 26/26 comptes, 44/44 fichiers (exécution 48907248105) |
| Food : catalogue, recettes, commandes, import de recettes, allergènes | Pôles → Bella'Food | Données réelles en base (306 recettes) |
| BSH : commandes, stocks, Secret Games | Pôles → BSH | En production depuis novembre |
| Éditions : histoires, tomes Ti-Colibri / P'tit Lion | Pôles → Éditions | Données en base |
| Documents commerciaux (17 modèles opérationnels), signature, verrou, partage | Fichiers → Documents | A2-2 (11/12) |
| Sécurité : droits dangereux retirés (A2-11), moindre privilège du catalogue (0166) | — | Migrations 0166 et 0168 en production |

## B. Déployé, en attente de votre recette sur iPhone

| Fonction | Chemin | Ce qu'il faut tester |
|---|---|---|
| **Print Studio** (atelier privé, 140 supports, planches A4, SVG/PDF/PNG) | Accueil → Création → Print Studio | Personnaliser un support, télécharger, imprimer une planche à 100 % (mire de 100 mm). **Aucun support n'est validé graphiquement** : 133 sur 140 ont du texte sous 7 pt |
| Preuves de clôture des actions (L1) | Accueil → Pilotage → Actions requises → Terminées et vérifiées | Lecture des traces de clôture |
| Guardian : conformité des produits (L4, **GO partiel**) | Automatisations → Guardian | Blocage applicatif seulement. Le blocage dans la base exige 0171 (préparée) |
| BSH Edit (ouvrages privés 18+) | BSH → BSH Edit | Nouvelle « Je lui ai rendu sa clé » : brouillon privé, **chapitre 10 manquant** |
| Bellaïa Voice (conversation au premier plan, commandes prédéfinies) | Bellaïa → Voix | Ce n'est **pas** une intelligence conversationnelle avancée : la reconnaissance se fait par expressions |
| Library, atelier pédagogique, Ti-Code Guyane V3, L'Odyssée guyanaise V7 | Éditions, Univers interactifs | Recette d'usage |

## C. Prêt mais non déployé (autorisation ou condition manquante)

| Lot | État | Condition qui manque |
|---|---|---|
| **L5 Identity + 0169** (complétion du profil, plus de comptes anonymes, 8 dates de naissance récupérées et tracées) | Tests 31/31, simulateur 10/10, 0169 testée sur bellaia-test avec retour arrière | **Sauvegarde complète du jour avec restauration vérifiée** (je ne peux pas la lancer : GitHub n'est pas authentifié dans la session) |
| **L6 Raccourcis iOS + Réglages Bellaïa Voice + rubrique « Nouveautés » du brief + 0170** | Règles 29/29, écran 15/15 sur simulateur, 0170 révisée et testée 5/5 avec retour arrière. Débit limité à 30 lectures / 10 min ; mode discret imposé par défaut | Même sauvegarde. Ensuite **recette limitée à la fondatrice**, puis votre test physique |
| **0171** Guardian : blocage dans la base | Testée 4/4 avec retour arrière sur bellaia-test | Votre GO (migration en production) |
| A2-3 (Voice Studio serveur, arbitrages, éditions pédagogiques) | 0130, 0152, 0158 et 0159 sur bellaia-test | Le scénario 0152 doit passer sur la structure réelle |
| A2-4 (centre des actions complet, agenda, documents des hôtes) | 0131, 0132 et 0150 sur bellaia-test ; 16/19 | 3 cas demandent des comptes fictifs du banc |
| A2-5 (Loyalty) | 0161 sur bellaia-test | Scénarios à adapter ; non certifié |
| A2-7 (caisse tactile) | 19/19 + simulateur 13/13 | **NO GO commercial** tant que l'avis écrit du SIE ou de l'expert-comptable n'est pas reçu |

## D. En développement (avec le critère de fin)

| Chantier | Critère de fin |
|---|---|
| Centre universel des notifications (statuts créée, envoyée, reçue, lue, traitée) | Migration de la table commune + branchement des pôles + lecture vocale |
| CRM complet (Pilotage → CRM → Clients et contacts, fiche 360°) | Fiche reliée aux commandes, devis, factures, rendez-vous et fidélité ; cloisonnement BSH |
| Candidatures pro (table `bellaia_candidatures` **absente de la production** : migration 0135) | Fait partie des migrations générales en attente |
| Consentements par finalité et par canal | Migration + écran + mise à jour de la politique de confidentialité |
| Print Studio V3 Luxe | 6 modèles pilotes BSH, puis un pilote par marque, puis les déclinaisons |
| Pay et Loyalty réels | Prestataire confirmé (SumUp : application OAuth à enregistrer) ; aucun avantage tiré d'une transaction d'entraînement |
| Import Studio : OCR, transcription, analyse | Extraction réelle vérifiée ; aujourd'hui, l'enregistrement d'un fichier n'est **pas** une analyse |
| BSH World, Secret World, Moovii | Prototypes / maquettes ; pas encore de jeu jouable |
| Mode clair complet, refonte des écrans restants | Maquettes navigables existantes ; intégration partielle |

## E. Bloqué

| Point | Motif | Solution |
|---|---|---|
| L5, L6 | Sauvegarde du jour non vérifiable depuis la session | La lancer depuis GitHub (workflow de sauvegarde), puis transmettre le numéro d'exécution |
| Notifications push | **Aucun appareil abonné** (0) : aucune notification n'est jamais partie | Activer les notifications depuis l'iPhone (Bellaïa installée sur l'écran d'accueil, iOS 16.4+) |
| Paiement en ligne BSH | Éligibilité du prestataire non confirmée | Demande écrite à SumUp ; carte désactivée en attendant |
| Caisse réelle | Avis fiscal | Courrier SIE prêt (Pilotage → Finances → Courrier fiscal) |
| Second projet Vercel « bellaia-mvp » | En échec sur chaque déploiement depuis le 11/12 (sans effet sur la production) | Le conserver ou le désactiver : votre décision |

## F. Ce que Bellaïa fait seule aujourd'hui (réellement)
- Préparer le brief du matin vers 7 h et du soir (si activé), sans application ouverte.
- Sauvegardes quotidiennes et alertes d'échec.
- Contrôles automatiques Print Studio : lisibilité, mentions obligatoires, QR, références sous alerte.
- Classement des actions dans les 5 catégories du Centre des actions.

**Ce n'est pas encore autonome** : réponses aux clients, devis et missions restent des **préparations** soumises à validation.

## G. Ce que Claude peut prendre en charge (gratuit, réversible, déjà autorisé)
- Scénarios A2-3/4/5 sur bellaia-test.
- Modèles pilotes Print Studio V3.
- Migrations du centre de notifications, du CRM et des consentements (préparation et tests).
- Guide illustré iPhone avec captures réelles après le déploiement de L6.
- Inventaire Drive et Canva.
- Mise à jour de Guardian (statuts de fonctionnalités, protocole).

## H. Ce qui demande réellement votre intervention
1. **Lancer la sauvegarde complète du jour**, avec vérification de la restauration, et me donner son numéro → débloque L5 et L6.
2. **GO 0171** (blocage dans la base des produits sous alerte), après cette sauvegarde.
3. **Une séance unique sur iPhone** après L6 : associer l'appareil, « Dis Bellaïa », « Dis Siri », 8 h 30, notifications, mode discret, révocation (guide : `docs/assistant/RACCOURCIS_IOS.md`).
4. Envoyer le **chapitre 10** de « Je lui ai rendu sa clé ».
5. Décider du projet Vercel « bellaia-mvp ».
6. Démarches externes : demande à SumUp, courrier SIE, notification CNIL. **Aucune n'est attestée comme envoyée** : il faut une preuve d'envoi.

## I. Feuille de route (par priorité)
1. **P0** :
   - sauvegarde + L5 + L6 (recette limitée) ;
   - 0171 ;
   - avertissements de sécurité restants : 72 fonctions privilégiées appelables sans connexion et 16 fonctions sans chemin de recherche fixe, à traiter dans les lots A2 suivants ; 10 tables protégées sans règle (accès refusé, à vérifier).
2. **P1** :
   - centre de notifications ;
   - CRM 360° ;
   - abonnement push de l'iPhone ;
   - brief vocal à 8 h 30 sur l'iPhone ;
   - commandes, devis et réservations d'Odyssée (vérification réelle).
3. **P2** : Print Studio V3, Loyalty et Pay (après le prestataire), Import Studio (OCR), A2-3/4/5.
4. **P3** : BSH World, Secret World, Moovii, conversation avancée.

---

## Index des 20 livrables

**Dossier privé unique (Drive)** : « Bellaïa — Archives privées » → « Bellaïa — Dossier de fin de production (15-12-2026) » (déposé le 14/12, 7 documents : rapport, coûts, guide technique, guide iPhone, protocole, fiches des lots, raccourcis iOS). Les autres livrables restent dans le dépôt aux emplacements ci-dessous.

| # | Livrable | Emplacement |
|---|---|---|
| 1 | Rapport général | ce document |
| 2 | Inventaire des fonctionnalités | sections A à E ci-dessus + `docs/deploiement/INVENTAIRE_4_POLES_15_DECEMBRE.md` (état au 11/12, mis à jour ici) |
| 3 | Rapport par entreprise | même inventaire (4 pôles). **Autres marques** (Events, Vilo, Vil'Dor, Sweet Food, Invest, Structure) : tableaux de bord et papeterie ; aucune n'est opérationnelle commercialement |
| 4 | Sécurité | section I + `docs/deploiement/PLAN_P0_SECURITE.md` + audit Supabase du 14/12 (0 erreur, avertissements listés) |
| 5 | Sauvegardes et restaurations | registre (A2-11 : 48907248105) ; procédure `restore-bellaia.yml` |
| 6 | Migrations | `docs/deploiement/PLAN_MIGRATIONS_CONSOLIDE.md`. Production : jusqu'à **0168**. Préparées non appliquées : **0169, 0170, 0171** + vagues A2 |
| 7 | Déploiements | `docs/REGISTRE_PRODUCTION.md` + `docs/deploiement/MISE_EN_PRODUCTION_*.md` + `LOTS_15-12-2026.md` |
| 8 | Autorisations | `docs/deploiement/DOSSIER_AUTORISATIONS_UNIQUE.md` + protocole du 15/12 |
| 9 | Tests | registre (résultats par lot) ; `tests/unit`, `tests/iphone` |
| 10 | Anomalies restantes | section E + avertissements de sécurité (section I) + tests anciens `t_exig` et `t_boutons` obsolètes |
| 11 | Guide fondatrice iPhone | `docs/fin-de-production/GUIDE_FONDATRICE_IPHONE.md` (chemins réels ; captures à ajouter après L6) |
| 12 | Guide technique de reprise | `docs/fin-de-production/GUIDE_TECHNIQUE_REPRISE.md` |
| 13 | Ressources graphiques | Drive privé : « Bellaïa Print Studio — BSH V2 », « Pôles », « v2.1 contrôle » ; `public/print-studio`, `public/branding` |
| 14 | Productions éditoriales | BSH Edit (4 œuvres en base, dont la nouvelle) ; Library (35 ouvrages) ; manuscrits : Drive privé uniquement |
| 15 | Jeux | Ti-Code Guyane V3, L'Odyssée guyanaise V7, Secret Games (8 jeux) : déployés. Ti-Code Péyi : simulateur. BSH World, Secret World, Moovii : prototypes |
| 16 | Automatisations | Section F + `vercel.json` (tâches planifiées du brief) + sauvegardes GitHub |
| 17 | Coûts | `docs/fin-de-production/BILAN_COUTS.md` |
| 18 | Décisions fondatrice | section H |
| 19 | Missions déléguables | section G |
| 20 | Feuille de route | section I |
