# Retour arrière — optimisation du trafic des médias (branche `claude/optimisation-egress-medias`)

Nature du changement : additif. Aucune migration, aucun original modifié ou supprimé. Les miniatures sont de NOUVEAUX fichiers `_min/…` dans `events-medias`.

## Avant le déploiement (à vérifier, GO PRODUCTION requis)
1. Dernière sauvegarde quotidienne : verdict COMPLET (base) ; registre des fichiers : 733 sauvegardés, ticket des fichiers non sauvegardés lu.
2. Noter l'identifiant du déploiement de production actuel (projet `bellaia-1.1.`, dpl_7xJvvYmbjUtzdh4YbxepAn4Mb5ip, main 8d7681b).

## Retour arrière du code (2 minutes, sans perte)
- Vercel → projet `bellaia-1.1.` → Deployments → déploiement précédent → « Promote to Production » (ou « Instant Rollback »).
- Ou GitHub : annuler le commit de fusion sur `main` (`git revert -m 1 <fusion>`), sans réécrire l'historique.
Effet : la galerie recharge les originaux comme avant. Les miniatures déjà créées restent dans le stockage, inoffensives.

## Retour arrière des miniatures (seulement si demandé)
Les miniatures sont toutes sous le préfixe `_min/` du compartiment `events-medias`. Leur suppression n'est PAS nécessaire au retour arrière et ne se fait qu'avec l'accord écrit de la fondatrice. Les originaux ne sont jamais touchés.

## Traitement par lots « Optimiser 20 visuels »
Non lancé. À l'arrêt, il laisse un état cohérent : chaque visuel est soit sans miniature (affiche l'original), soit avec miniature complète. Pause possible à tout moment ; le suivi des visuels faits est local au navigateur.

## Sauvegardes
Retour à l'ancien comportement : voir README du dépôt `bellaia-sauvegardes` (commit d9b5194). Aucune archive n'est supprimée dans les deux sens.
