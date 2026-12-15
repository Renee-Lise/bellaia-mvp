# Fiche de décision : migration 0159, atelier pédagogique (et 0172, cahiers GS-CP, qui en dépend)

**Statut** : préparée et testée, **non appliquée en production**. Elle demande votre autorisation spécifique.

## Ce que fait 0159 (ajouts uniquement)
- Nouvelle table `editions_idees` : boîte à idées.
- 13 colonnes facultatives (vides par défaut) ajoutées à `editions_ressources` : classement pédagogique, statut de production et aperçu.
- Circuit de production en 10 statuts, contrôlé en base :
  - certaines étapes sont réservées à la fondatrice : à produire, à corriger, validé, prêt à publier, publié, archivé ;
  - un dépôt de l'assistante éditoriale reste toujours en brouillon ;
  - la publication est réservée à la fondatrice.
- Règles d'accès ajoutées pour l'assistante éditoriale, seulement avec les permissions du pôle ÉDITIONS que vous lui accordez. Les collections BSH, Secret, adultes et After Dark lui restent **invisibles**.
- Compartiment de fichiers **privé** `editions-pedago`.

## Ce qu'elle ne fait pas
- Aucune donnée existante n'est modifiée.
- Aucune règle existante n'est retirée : la règle « fondatrice : tout » est conservée.
- Aucun rôle ni permission n'est changé.

## Vérifications du 15/12/2026 (lecture seule en production)
| Point | Résultat |
|---|---|
| Dépendances (`editions_ressources`, `bellaia_missions`, `a_permission`, `is_fondatrice`) | présentes |
| Colonnes utilisées par 0159 (`collection`, `niveau`, `sha256`, `publication`…) | présentes |
| Ressources existantes | 94 : aucune sans collection, aucune collection adulte |
| Objets de 0159 déjà présents | aucun (pas de table `editions_idees`, pas de compartiment) |
| Déclencheurs et règles existants sur `editions_ressources` | 0 déclencheur, 1 règle |
| bellaia-test | 0159 et 0172 appliquées. Les essais et le retour arrière ont été faits sur base jetable (voir le registre) |

## Effet sur les 94 ressources
- Les nouvelles colonnes restent vides.
- La garde du circuit ne s'applique qu'à une ressource déjà dotée d'un statut de production. Les 94 existantes n'en ont pas, donc elles ne sont pas bloquées.

## Risque résiduel
- bellaia-test n'a aucune ressource. Le comportement sur des données réelles est donc établi par analyse, pas par essai.
- **Proposition** : après la sauvegarde COMPLET, appliquer 0159, puis contrôler immédiatement en production :
  - 94 lignes, empreinte identique ;
  - une mise à jour d'essai par la fondatrice, annulée ;
  - accès de l'assistante et compartiment privé.

## Protocole proposé
1. Sauvegarde complète restaurée, verdict COMPLET.
2. Application de 0159.
3. Contrôles en production : empreinte des 94 ressources, accès anonyme, assistante sans permission, compartiment privé.
4. Sauvegarde COMPLET après migration.
5. 0172 (cahiers GS-CP) seulement ensuite, sur GO distinct : c'est elle qui permet l'import des 117 fiches en brouillon invisible.

## Retour arrière
`rollback/0159_atelier_pedagogique_rollback.sql` retire les ajouts sans toucher aux données d'origine.

## Décision demandée
GO 0159 (oui / non) ; puis, séparément, GO 0172.
