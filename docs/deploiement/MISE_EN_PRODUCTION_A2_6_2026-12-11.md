# Mise en production A2-6 : sécurité des catalogues (11/12/2026)

> **Autorisation.** GO de la fondatrice du 11/12/2026 : « GO A2-6 sous les conditions indiquées ».
>
> **Périmètre.** La migration 0164 et le code des statuts commerciaux. La caisse (A2-7) n'est **pas** déployée : elle reste sur la branche de travail, en développement et en tests uniquement.

## 1. Décision stocks appliquée

**Ce que voient les visiteurs et les clientes.** Uniquement un statut commercial : **Disponible**, **Épuisé**, **Sur commande** ou **Précommande**.

**Règles des statuts.**
- **Sur commande** et **Précommande** viennent uniquement d'un réglage manuel : la nouvelle colonne `stocks.mode_commercial`, choisie dans la fiche produit BSH de la fondatrice, champ « Statut affiché au public ».
- Ces deux statuts ne sont **jamais** attribués automatiquement. Une contrainte de la base refuse toute autre valeur.
- Sans réglage manuel : quantité > 0 donne **Disponible**, sinon **Épuisé**.
- Un article épuisé ne peut pas être ajouté au panier. Il affiche « Épuisé pour le moment ».

**Ce qui reste privé.** Quantités, seuils, prix d'achat, fournisseurs, coûts, marges et notes internes restent dans les tables sources. Seule la fondatrice peut les lire (règles d'accès inchangées).

## 2. Contrôles avant la mise en production

| Contrôle | Résultat |
|---|---|
| **Liste explicite des colonnes autorisées** | `v_catalogue_public` contient exactement : `id, nom, nom_produit, categorie, univers, statut, image_url, tailles, composition, usage_conseils, entretien, notes, prix_vente, statut_commercial, created_at` |
| **Scénarios bellaia-test, installation par-dessus la version 1** | **35/35** |
| **Scénarios bellaia-test, installation neuve** (après retour arrière) | **35/35** |
| **Création** d'un produit | Il devient public s'il est actif et appartient à BSH ou à Odyssée |
| **Modification** | Prix et statut commercial propagés. Une note interne n'est jamais publiée |
| **Suppression** | Le produit disparaît du catalogue public |
| **Dépublication** (inactif, univers non public, Food masqué) | Le produit et ses variantes disparaissent |
| **Brouillon ou produit privé** | Jamais public (stocks inactifs ou brouillons, Food brouillon et ses variantes) |
| **Séparation adulte et jeunesse** | Un article Odyssée n'apparaît jamais dans le filtre BSH. Un univers non public (ex. adulte privé) n'est jamais publié |
| **Accès anonyme** | Lit le catalogue. 0 ligne lisible dans `stocks`, `catalogue_produits` et `catalogue_variantes` |
| **Cliente connectée** | Même catalogue que le public. 0 ligne de stock |
| **Écriture sur les projections** | Impossible pour anon et authenticated. La fonction de rafraîchissement n'est pas appelable par l'API |
| **Écritures simultanées** | Verrou transactionnel sur le rafraîchissement : pas de doublon possible |
| **Retour arrière sûr testé** | Les vues restent « invoker » ; aucune colonne sensible ; le catalogue devient vide pour le public (0 produit) : **désactivation temporaire, aucune exposition** |
| **Sauvegarde complète avant production** | Run 48803836424 : **COMPLET**, 227/227 tables, 26/26 tables d'authentification, restauration vérifiée |
| **TypeScript sur l'arbre déployé** | 0 erreur |
| **Simulateur iPhone 13 en configuration production** | boutique 26/26, signature 23/23, Food 17/17, voix 21/21, Guardian 13/13, statuts unitaires 13/13 |
| **Badges sur simulateur** | Disponible, Épuisé et Précommande visibles ; épuisé non commandable ; aucune quantité affichée. Capture : `captures/a2_6_boutique_statuts.png` (catalogue fictif) |

## 3. Mise en production

**Migration.** `catalogue_public_invoker_0164` appliquée sur `juewoennvtumkgbrbhme`.

**Code.**
- Commit `af855ba` sur `main`, en avance simple depuis `0a9db19`. Il ne contient que A2-6, sans la caisse.
- Déploiement Vercel `dpl_F9phRDJzyahn7gwwvXeAUHiBmEsb` : READY.
- `/api/version` renvoie `af855ba`.

### Vérifications en production après déploiement

| Contrôle | Avant | Après |
|---|---|---|
| Articles publics BSH et Odyssée | 268 (264 + 4) | **268 (264 + 4)**, lus en anonyme |
| Produits Food publics (dont commandables) | 116 (4) | **116 (4)** |
| Variantes Food publiques | 21 | **21** |
| Vues en « security_invoker » | 0 | **3** |
| Lignes de `stocks` ou `catalogue_produits` lisibles en anonyme | 0 | **0** |
| Colonnes sensibles dans les projections et les vues | 3 vues avec `quantite` | **0** |
| Statuts publiés | (quantités publiées) | **245 Disponible, 23 Épuisé**, 0 réglage manuel |
| Notes internes publiées | filtrées à la lecture | **0** (nettoyées à l'écriture) |
| Page `/bsh/boutique` | quantités absentes de l'écran | 200 cartes (limite de la page) : 183 Disponible, 17 Épuisé non commandables. Aucune occurrence de `quantite` ni de `prix_achat` dans la page |
| Erreurs d'exécution Vercel (1 h) | — | **0** |

**Alertes de sécurité Supabase.** Les **3 alertes ERROR `security_definer_view` ont disparu**. Il ne reste aucune alerte de niveau ERROR. Aucune alerte ne concerne les projections ni la fonction de rafraîchissement.

Les alertes WARN et INFO restantes existaient déjà, en nombre égal ou inférieur :
- fonctions « definer » exécutables (dont `histoires_catalogue` et `ss_catalogue`, sans lien avec A2-6) ;
- `search_path` mutable ;
- protection contre les mots de passe compromis ;
- tables sans règle d'accès.

**Sauvegarde après déploiement.** Run 48806821981 : **COMPLET**, 230/230 tables (dont les 3 projections), 26/26 tables d'authentification.

## 4. Procédure de rétablissement sécurisée

1. **Revenir au code précédent.** Promouvoir `dpl_4uoRgt1BpbDH5dQfP4ZASm7raFZJ` (`0a9db19`). Ce code ne lit pas `statut_commercial` et fonctionne avec ou sans 0164.
2. **Revenir sur la base, seulement si nécessaire.** Exécuter `supabase/migrations/rollback/0164_catalogue_public_invoker_rollback.sql`.
   - Il ne recrée **jamais** les anciennes vues « definer » ni les quantités.
   - Le catalogue public devient **vide** (désactivation temporaire) jusqu'à correction.
   - La colonne `mode_commercial` est conservée si elle contient des réglages.
3. **Ne pas faire.** Ne jamais restaurer les définitions d'origine : elles publiaient les quantités et contournaient les règles d'accès.

## 5. Observations hors périmètre (non corrigées, à traiter séparément)

- **Panier BSH.** `PanierClient` lit les articles par une jointure `panier_items → stocks`. Pour une cliente, les règles de `stocks` renvoient « null » (état antérieur à A2-6, inchangé). À vérifier sur appareil réel ; une correction lira `catalogue_public_stocks`.
- **Droits de lecture d'anon.** Le rôle anonyme garde un droit de lecture **au niveau de la table** sur `stocks`, `catalogue_produits` et `catalogue_variantes`. Les règles d'accès renvoient 0 ligne. Retirer ce droit renforcerait la défense en profondeur. Avant cela, il faut vérifier que plusieurs écrans qui lisent ces tables ne sont jamais utilisés sans connexion : ils recevraient alors une erreur au lieu d'une liste vide.

## 6. Recette sur iPhone réel (fondatrice)

1. Ouvrir la boutique BSH : les badges Disponible et Épuisé s'affichent ; un article épuisé ne s'ajoute pas au panier.
2. Fiche produit BSH (Stocks) : régler « Statut affiché au public » sur Précommande, enregistrer, puis vérifier le badge dans la boutique publique.
3. Remettre le réglage sur « Automatique ».
