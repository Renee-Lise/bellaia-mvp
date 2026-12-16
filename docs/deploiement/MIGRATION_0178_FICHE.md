# Fiche de décision : migration 0178 (verrou des écritures pendant une maintenance)

**Statut au 16/12/2026 : PRÉPARÉE et TESTÉE. NON APPLIQUÉE en production.** L'application exige un GO spécifique de la fondatrice. Même appliquée, elle ne ferme rien : l'interrupteur `verrou_actif` est désactivé, et son activation exige une seconde autorisation, celle d'activer la maintenance.

## 1. Objet

Demande du 16/12 : une maintenance doit être une vraie fermeture technique, pas seulement une restriction de navigation. 0177 (en production) filtre les pages et les routes serveur. 0178 ajoute le même contrôle dans la base. Une écriture faite directement depuis un navigateur, par l'interface de programmation Supabase, une fonction de la base ou un onglet resté ouvert, est refusée si la fonctionnalité concernée est fermée.

## 2. Contenu

| Élément | Rôle |
|---|---|
| Colonne `bellaia_disponibilite.verrou_actif` (défaut **faux**) | Interrupteur. Tant qu'il est faux, rien n'est bloqué en base, même si des fermetures sont enregistrées dans le panneau. Seule la fondatrice peut le modifier (politique de 0177). |
| Table `bellaia_disponibilite_tables` | Associe chaque table à son pôle et à sa fonctionnalité d'après son nom (111 tables associées sur la base de test). Lecture et écriture réservées à la fondatrice. |
| Fonction `disponibilite_regle_active` | Une règle est active si son début est passé et sa fin future ou absente. |
| Fonction `disponibilite_ecriture_refusee(pôle, fonction)` | Applique les contrôles dans cet ordre : fermeture générale (et comptes autorisés), pôle, fonctionnalité, profil. |
| Déclencheur `bellaia_verrou_maintenance` | Placé avant chaque insertion, modification ou suppression, une fois par instruction, sur chaque table publique sauf les 3 tables de disponibilité. Il n'agit que sur les requêtes portant un jeton `anon` ou `authenticated`. |

## 3. Ce qui n'est jamais bloqué

- **La fondatrice.**
- **Les traitements serveur à clé de service** : confirmations de paiement SumUp et Stripe, vérification d'un paiement en cours, tâches planifiées, Guardian.
  - Ces traitements portent le rôle `service_role`.
  - Le déclencheur ne contrôle que `anon` et `authenticated`.
- **Les opérations techniques sans jeton** : sauvegardes, restaurations, migrations.
- **Les lectures** : en lecture seule, les lectures restent permises et seules les écritures sont refusées.
- **Les cas où la configuration est ouverte, absente ou illisible** : une panne ne ferme jamais Bellaïa.
- **Les rôles et permissions existants** : aucun rôle, aucune permission et aucune donnée n'est modifié.

## 4. Comptes à plusieurs rôles

- Une fermeture **générale, de pôle ou de fonctionnalité** s'applique à **tous** les rôles d'un compte. Exemple : une cliente qui est aussi prestataire ne peut pas écrire dans une fonctionnalité fermée en passant par son autre rôle (essai B6).
- Une fermeture **de profil** ne bloque le compte que si **tous** ses profils sont fermés (essais D1 et D2). C'est la même règle que le contrôle des pages de 0177.

## 5. Preuves

| Essai | Lieu | Résultat |
|---|---|---|
| Essai fonctionnel complet, annulé à la fin | bellaia-test (`supabase/tests/0178_essai_bellaia_test.sql`) | **24/24**, aucun résidu |
| Répétition sur copie réelle (run 49773007611, sauvegarde `sauvegarde-2026-12-16-0256-complete`, 243 tables) | PostgreSQL 17, copie restaurée | Appliquée deux fois sans erreur ; 0 table dont le nombre de lignes a changé ; retour arrière OK, 0 différence de lignes ; structure après retour **identique** à l'origine ; réapplication 1/1 |
| Contrôles de structure | `supabase/tests/0178_controles.sql` | prêts pour l'après-application |

Les 24 essais couvrent :
- **A2** : fermeture enregistrée mais interrupteur coupé, rien n'est bloqué. **A3** : une cliente ne peut pas activer l'interrupteur.
- **B1 à B3** : insertion, modification et suppression refusées. **B4** : une table non concernée reste ouverte. **B5** : une écriture passant par une fonction de la base est refusée.
- **B6** : un compte à plusieurs rôles est bloqué. **B7** : la fondatrice passe. **B8** : la clé de service passe. **B9** : une opération sans jeton passe.
- **C1 à C3** : le partenaire et le visiteur sont bloqués sur un pôle fermé, un autre pôle reste ouvert.
- **D1 à D3** : fermeture de profil.
- **E1 et E2** : lecture seule.
- **F1 et F2** : accès réservé.
- **G** : une maintenance programmée ne bloque pas avant son début. **H** : la réouverture fonctionne.

## 6. Risques et limites

1. **Tables créées après 0178.** Le déclencheur est posé sur les tables présentes au moment de l'application. Toute migration qui crée une table devra lui ajouter le déclencheur (une ligne). Contrôle prévu dans `0178_controles.sql`.
2. **Coût.** Une lecture de la configuration par instruction d'écriture, pas par ligne. Quand l'interrupteur est coupé, la fonction s'arrête à la première lecture.
3. **Association par le nom.** Une table mal associée ne serait fermée que par une fermeture générale ou de profil. La fondatrice peut corriger l'association dans `bellaia_disponibilite_tables`.
4. **Pas encore d'interrupteur dans le panneau.** Le bouton « Verrouiller aussi la base » de Compte → Administration → Disponibilité et maintenance fait partie d'un lot de code distinct. Tant qu'il n'existe pas, l'interrupteur ne peut être changé que par une requête de la fondatrice, et ne le sera qu'avec son autorisation.

## 7. Retour arrière

Le fichier `supabase/migrations/rollback/0178_verrou_ecritures_maintenance_rollback.sql` retire, en une transaction :
- les déclencheurs sur toutes les tables ;
- les 3 fonctions ;
- la table d'association ;
- la colonne `verrou_actif`.

Il a été testé sur la copie réelle : structure identique à l'origine.

## 8. Conditions avant application

1. Sauvegarde complète du jour avec le verdict **COMPLET**, faite juste avant.
2. Application par `apply_migration` (jamais `supabase db push`), puis `0178_controles.sql`.
3. Vérifications à faire juste après :
   - interrupteur à faux ;
   - écriture d'une cliente fictive acceptée sur bellaia-test ;
   - confirmations de paiement non concernées (rôle de service) ;
   - empreintes des rôles et permissions identiques avant et après.
4. Sauvegarde complète **après**, avec le verdict COMPLET.
5. Inscription au registre et au plan des migrations.

## 9. Décision demandée

**GO / NO GO pour appliquer 0178 en production, interrupteur désactivé.** L'activation du verrou reste une décision séparée, prise au moment d'une maintenance réelle.
