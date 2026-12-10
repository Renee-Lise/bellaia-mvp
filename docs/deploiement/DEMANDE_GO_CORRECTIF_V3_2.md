# Demande de GO : correctif v3.2 (aperçus et orientation)

**Candidat** : commit local `aa16854` (branche `paquet-v3-2-apercus`), posé directement sur la production `0e1835f`.

- **Correctif** : `docs/deploiement/paquets/correctif_v3_2_sur_0e1835f.patch` (9 fichiers, +182 / −14).
- **Base de données** : aucune migration, aucun fichier `supabase/`.
- **Coût** : 0 €.

## Ce qui est corrigé

### 1. Aperçus « voir comme » (point 8 de votre demande)

**Constat en production** : les aperçus client, hôte et partenaire affichaient leurs écrans avec **votre session**. La base répondait donc selon **vos** droits. Exemples :
- l'aperçu client recevait la table complète des **stocks** au lieu du catalogue public ;
- les événements y apparaissaient tels que vous les voyez, brouillons compris ;
- l'aperçu assistante chargeait **toutes** les missions, puis les filtrait sur le téléphone.

Les écritures étaient déjà bloquées ; les lectures ne l'étaient pas.

**Correction** : pendant un aperçu, toute lecture part avec la **clé publique**, c'est-à-dire les droits d'un visiteur contrôlés par la base. Un aperçu peut donc montrer **moins** que la personne réelle, **jamais plus**. Il n'y a que deux exceptions, limitées et testées :
- la liste de l'équipe, qui sert à **choisir** la personne vue (interface fondatrice) ;
- les missions attribuées **exactement** à la personne vue, filtrées **par la base** et non sur le téléphone.

Le reste de la correction :
- l'aperçu client lit le catalogue public ;
- les données chargées avant l'aperçu ne restent jamais affichées pendant la nouvelle lecture ;
- un défaut de synchronisation a été corrigé : à l'ouverture d'un aperçu, l'interception était retirée un court instant, ce que le nouveau test a révélé.

### 2. Orientation

Trois rubriques n'existent pas encore en production :
- Voice Studio ;
- atelier pédagogique ;
- Bellaïa Documents.

Bellaïa les présentait pourtant comme disponibles. Désormais :
- une rubrique absente de la version installée porte la mention « pas encore dans cette version de l'application », sans bouton ;
- Voice Studio passe en « préversion ».

## Tests sur le build de production du candidat

Simulateur iPhone 13, base simulée : ce ne sont pas des tests sur un iPhone réel.

| Test | Résultat |
|---|---|
| Aperçus : aucune lecture avec vos droits hors exceptions (client, assistante, hôte BSH) | **9/9, trois fois** |
| Missions (React #300, ouverture et fermeture ×3, « ＋ Mission ») | 13/13 |
| Orientation | 9/9 |
| BSH Edit (production) | 10/10 |
| Partage des documents PDF | 21/21 |
| Sans IA | 8/8 |
| Unitaires : règles d'aperçu, moteur, PWA, garde IA, partage, erreurs, paiements | 21 + 66 + 52 + 22 + 57 + 36 + 21 = **275/275** |
| TypeScript | 1 418 erreurs, identique à la production : **0 ajoutée** |

**Écarts constatés, identiques sur la production actuelle `0e1835f`** (même build de référence, même base simulée) : ce ne sont donc pas des régressions.
- `t_erreurs_partage` : 18/19. L'envoi au diagnostic n'est pas reçu en local.
- `t_pwa_diagnostic` : délai dépassé, dû à l'environnement local.

## Conditions avant dépôt (comme pour v3.1)

1. Nouvelle sauvegarde avec restauration vérifiée.
2. Avance rapide de `main` 0e1835f → candidat, sans réécriture d'historique.
3. Vérifications après déploiement :
   - `/api/version` ;
   - manifeste ;
   - erreurs d'exécution.
4. **Retour arrière** : « Promote to Production » du déploiement `dpl_2fxbq18mroKWVqtv1vZvPqKriMZp` (0e1835f), qui est READY.

## Recette sur iPhone après déploiement

1. Accueil fondatrice → « 👁 Client ». Le catalogue affiché est le catalogue public : aucun produit masqué ni en brouillon.
2. « Assistante » → choisir l'assistante. Seules **ses** missions s'affichent, et le titre porte son nom.
3. Studio → IA → « Où est le Voice Studio ? ». La réponse indique « pas encore dans cette version », sans bouton.
