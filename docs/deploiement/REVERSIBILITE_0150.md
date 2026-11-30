# Réversibilité de 0150 (centre de missions) — vérifiée le 30/11/2026

Test : `supabase/tests/0150_missions/reversibilite.sh` (réplique de la structure de production, base jetable).

## Retour arrière standard (`rollback/0150_centre_missions_rollback.sql`)
Rétablit : statuts d'origine (sans_objet et archive ramenés à « fait », noté dans l'historique), contrainte de statut d'origine ; supprime le déclencheur d'historique, la politique de lecture du responsable, la contrainte « opérationnel exige une preuve », la valeur par défaut de l'identifiant ; supprime la table des rapports si elle est vide (sinon accès fermé, données conservées).

**Conserve volontairement 20 objets** (l'écart de 20 lignes de la chaîne complète), pour ne perdre aucune donnée saisie :

| Type | Objets |
|---|---|
| 13 colonnes de `bellaia_actions` | identifiant, pole, projet, responsable, origine, etape_livraison, preuves, prochaine_action, recurrence, archive_le, verifie_par, verifie_le, avancement (calculée) |
| 3 contraintes de contrôle | bellaia_actions_origine_check, bellaia_actions_etape_check, bellaia_actions_recurrence_check |
| 2 clés étrangères | bellaia_actions_responsable_fkey, bellaia_actions_verifie_par_fkey (vers auth.users, « on delete set null ») |
| 2 index | bellaia_actions_identifiant_unique, bellaia_actions_responsable_idx |

S'y ajoutent hors empreinte : la séquence `bellaia_actions_numero` et 2 commentaires de colonnes. Effet sur l'application d'origine : aucun (colonnes facultatives ou avec valeur par défaut ; les anciens écrans ne les lisent pas). Réapplication de 0150 après retour : OK.

## Retour arrière complet (facultatif) : `rollback/0150_centre_missions_rollback_complet.sql`
À lancer après le retour standard. Supprime les 20 objets, la séquence et les commentaires. **Refuse de s'exécuter** si une action porte une donnée saisie dans ces colonnes.

| Contrôle | Résultat |
|---|---|
| Schéma après retour complet comparé à l'état d'avant 0150 | **0 différence** |
| Donnée saisie (pôle) puis retour complet | **Refusé**, donnée conservée |
