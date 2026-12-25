# Bellaïa : référentiel permanent pour Claude

Ce fichier est la **source unique des règles de travail**. Les détails restent dans les référentiels listés plus bas : il ne faut pas les recopier ici. Langue de travail et des livrables : **français**.

## Protocole permanent d'optimisation (fondatrice, 30/11/2026)
1. Reprendre au dernier point de progression vérifié, sans refaire les analyses ou audits déjà enregistrés (voir le registre).
2. Lire seulement les fichiers et sections utiles. Travailler par modifications différentielles et réutiliser l'existant avant de créer.
3. Préférer les traitements déterministes (scripts, règles pures testées) quand l'IA n'est pas nécessaire. Paralléliser les travaux indépendants.
4. Lancer les tests ciblés et la non-régression utile. **Ne jamais réduire la couverture de sécurité, la qualité ni le périmètre pour économiser.**
5. Corriger d'office les anomalies non sensibles du périmètre autorisé. Regrouper les demandes d'autorisation.
6. Tenir à jour le registre, les tâches, les statuts et les preuves. Archiver ce qui est terminé sans effacer l'historique.
7. Rapport compact obligatoire : **FAIT / TESTS / COMMITS / PROD / BLOCAGES / ACTION FONDATRICE / NEXT**.
8. Checkpoint persistant par chantier dans `docs/checkpoints/<chantier>.md` : fichiers modifiés, tests, progression, blocages, prochaine action.
9. Avant toute interruption prévisible (limite d'utilisation, fin de session), enregistrer l'état et committer les travaux partiels.
10. Après reprise, partir du checkpoint sans recommencer les analyses.
11. Limiter les agents parallèles selon le quota disponible et leur coût réel.
12. Éviter les lectures et tests redondants, en gardant les non-régressions indispensables.
13. Prioriser les livrables opérationnels et la résolution des blocages de production.

## Interdits et autorisations (non négociables)
- **Aucune migration ni aucun déploiement en production sans autorisation explicite de la fondatrice.**
  - Les migrations générales attendent une sauvegarde complète restaurée avec le verdict « COMPLET ».
  - Le correctif 0134a a sa propre fiche de décision.
- Ne jamais demander de mot de passe, de code de double authentification ni de clé secrète. Ne jamais placer de secret ou de contenu privé dans ce dépôt public : manuscrits, textes 18+, détails de failles non corrigées.
- Ne jamais engager de dépense (abonnement, crédits) sans accord.
- Paiements de test sur données isolées uniquement. Aucun encaissement réel.
- Ne jamais inventer de donnée juridique ou d'entreprise : mention de TVA, SIRET, autorisation, source, prix fournisseur.
- Contenus 18+ jamais accessibles aux mineurs, et toujours séparés de la jeunesse.
- Elsa (Vil'Dor) : ne pas modifier ses droits, son compte ni son mot de passe sans autorisation. Aucun accès à Core, aucun droit financier ou global.
- Ne pas réécrire l'historique Git. Ne pas écraser de composant sans vérifier ses dépendances.
- Exclure porc, alcool, canard et foie gras des produits commercialisés. Les tarifs non validés restent des propositions.
- Bien distinguer **développé, testé (simulateur ou base isolée), validé, déployé, opérationnel**. Un test sur simulateur n'est jamais un test sur appareil réel.
- La production est la branche `main` (déployée). Le travail se fait sur la branche de session et **n'est pas en production** tant qu'il n'est pas fusionné et déployé.

## Mise en production (protocole officiel du 15/12/2026)
- Référence : `docs/deploiement/PROTOCOLE_MISE_EN_PRODUCTION.md`.
- Un lot = une fiche (commits, migrations, dépendances, risques, tests, retour arrière). Décisions : GO PRODUCTION / GO RECETTE LIMITÉE / GO PARTIEL / NO GO.
- Rien n'est « déployé » tant que la version attendue n'est pas servie. Une autorisation n'est jamais une preuve d'exécution.
- Quatre niveaux de test iPhone : navigateur, simulateur, Safari sur iPhone physique, application sur l'écran d'accueil.

## Architecture (repères)
- Next.js 15, React 19 et TypeScript (`strict: false`). 0 erreur TypeScript sur la branche de travail **et en production** depuis le déploiement a75185c du 12/12/2026.
- Supabase : production en PostgreSQL 17, organisation sur l'offre **gratuite**. Les migrations sont numérotées dans `supabase/migrations`, avec leur retour arrière dans `rollback/`.
  - **Ne jamais lancer `supabase db push`.**
- Application : `src/components/BellaiaApp.tsx`. Les modules sont chargés à la demande par `ModuleEquipe` (nom → import).
- Modules récents :
  - `documents/` : moteur, catalogue fusionné, générateur ;
  - `bibliotheque/` : Bellaïa Library ;
  - `paiements/` et `lib/paiementsOrganisation/` : SumUp par entreprise ;
  - `creation/moteurs.ts` : choix des outils sans dépense ;
  - `lib/actionsRequises.ts` : compteur, vues et badge hors ligne.
  - `lib/voix/` : voix unique (O2), lecture naturelle et synchronisation avec le compte (O3, en production 884e7fb) ;
  - `editions/gscp/` : cahier GS-CP, 0172 et écrans E1 en production (fiches en brouillon privé) ;
  - `academy/` : Bellaïa Academy, espace confidentiel de la fondatrice, 0179 en production ; vague 2 (quiz corrigés côté serveur `/api/academy/quiz`, nouvelle tentative, seuils 21/27 et 15/20 personnalisables, compétences, livrables) : A2-ACAD en production (6de01fc) ; 0180 appliquée le 22/12 + import privé (9 contenus, 9 exercices, corrigés serveur, grille 20 pts ; archive Drive privé « Bellaïa Academy — imports privés ») ; A3-ACAD (cours, exercice, grille) en production (72d093f, parcours contrôlé) ; V-ACAD (voix dans les formations via `direBellaia`) en production (827aef1) ; I-ACAD (questions orales, révision ciblée non comptée, suivi des acquis, tuteur) en production (fc10f60) ; **IA du tuteur désactivée par défaut**, activation manuelle seulement après accord de la fondatrice sur la consommation ; budget existant `ia_limites` / `ia_consommation` / `ia_reserver` (blocage strict), aucun nouvel abonnement ; sources de cours jamais dans le dépôt ; planning : sabbat du samedi verrouillé, aucun ajout sans accord ;
  - `one/` : Bellaïa One phase 2, en production (3d43d23), accueil actuel conservé pendant l'essai.
  - `editions/atelier/` V4 (gabarits originaux, contrôle qualité en 10 points, jamais « validé » automatiquement) et `food/lotsRecettes.ts` (lots de recettes en brouillon privé, exclusions, doublons, calculs avec inconnues) : en production 5b75a38 (25/12) ; 18 fiches V4 et sources des recettes dans le dépôt privé ; import réel des recettes = geste de la fondatrice ; lots 02/06 + espace « Idées et veille » (`food/ideesVeille.ts`, fiche technique depuis une idée, prix concurrents séparés des tarifs) : lot F-IDEES ; 0183 (tables privées idées/veille) appliquée le 25/12 (sauvegardes COMPLET avant/après, contrôles prod 14/14) ; lot F-BIBLIO (en production 15872d8, 25/12) : `food/bibliothequeCulinaire.ts` (import global en un fichier, rattachement sans écrasement, variante → idée, adaptations originales sans toucher aux sources), `food/filtresAtelier.ts` (filtres de la bibliothèque), assistance fiche technique ; lot F-PRESTA (en production 7d924d6, 25/12) : `food/prestations.ts` + `Prestations.tsx` (Food › Prestations : menus, buffets, coffrets pour les 3 univers, fiches référencées dans food_menus, quantités, rentabilité, courses consolidées, planning, cartes BROUILLON, devis brouillon lié) et `food/inspirationServeur.ts` (synchronisation idées/veille avec 0183, copie de l'appareil jamais effacée) ;
  - `life/` : Bellaïa Life (famille, budget personnel séparé du professionnel, courses, routines avec samedi libre, démarches), en production (866660a, voix 62e2305) ; 0182 appliquée le 23/12 (compte, isolation vérifiée) ; la voix ajoute courses et démarches seulement après « oui » ;
  - `assistant/domainesIntentions.ts` : intelligence centrale en lecture seule sur Academy, Finance, Business, Projets, Fichiers et Automatisations (droits de la personne connectée ; panne = « indisponible », jamais « 0 ») ; en production 1f30e67 avec Mo Ti-Péyi série 3 ;
  - budget IA : réservations sur majorant réel (866660a) ; 0181 appliquée le 23/12 (fonctions réservées au serveur) ; **IA payante suspendue côté serveur** (`ia_limites.suspendu`), réactivation seulement sur décision de la fondatrice ;
- Pages d'aperçu `/apercu/*`, réservées à la fondatrice et désactivées en production.
- Règle réseau : une erreur réseau n'est **jamais** « 0 ». Afficher les dernières données connues, datées.

## Tests
- Unitaires : `node tests/unit/<fichier>.js` (chargeur TypeScript : `tests/unit/charger_ts.js`).
- Écrans : Playwright, simulateurs iPhone 13 et Pixel 7 ; `next dev -p 3160` avec `NEXT_PUBLIC_SUPABASE_URL=http://localhost:54337` ; réseau simulé par `page.route`. `tests/iphone/mockapp.js` simule l'application complète.
- Migrations : réplique de la structure de production + `supabase/tests/chaine_complete/executer.sh` (base jetable, retours arrière comparés). La réplique est conservée hors du dépôt.
- Vérification TypeScript : `npx tsc --noEmit -p .` doit donner 0 erreur.

## Référentiels (détails, état, preuves)
- Registre central : `docs/REGISTRE_PRODUCTION.md`.
- Migrations : `docs/deploiement/PLAN_MIGRATIONS_CONSOLIDE.md`.
- Paiements SumUp : `docs/paiements/SUMUP_PAR_ENTREPRISE.md`.
- Documents : `docs/documents/BELLAIA_DOCUMENTS.md`.
- Actions et compteur : `docs/actions/RAPPROCHEMENT_COMPTEUR_60.md`.
- Livre de coloriage : `docs/editions/livre-coloriage/DOSSIER_PRODUCTION.md`.
- Contenus privés (manuscrits, série 18+, fichiers de sécurité) : **Drive privé uniquement**.
