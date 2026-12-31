# Plan de continuité egress — période critique du 14 au 28 janvier 2027

Principe : Supabase renvoie des erreurs HTTP 402 sur les projets de l'organisation si le dépassement persiste après la fin de la grâce (14/01). Les données ne sont pas supprimées. Une seule grâce par organisation.

## Avant le 14/01
1. Relever la page Usage (période de facturation, Egress et Cached Egress, par projet).
2. Valider la branche `claude/optimisation-egress-medias` (tests, sauvegarde « COMPLET », GO).
3. Déployer, puis optimiser les visuels par groupes de 20 (aucun téléchargement massif).
4. Relever Usage 48 h plus tard : comparaison avant/après.

## Du 14 au 28/01 (surveillance)
- Relevé de la page Usage chaque matin. Seuils : 70 % (alerte), 90 % (mesures d'urgence).
- Mesures d'urgence sans suppression ni pause : désactiver temporairement l'affichage de la galerie (afficher les noms seulement), ne rien téléverser en masse, ne pas lancer d'export ni de sauvegarde de stockage pendant la période.
- Aucun nouvel import massif de visuels avant la fin de la période.
- Si le 402 survient : les données restent intactes. Le déblocage passe par la baisse de l'usage au prochain cycle ou, seulement avec l'accord écrit de la fondatrice, par un forfait payant d'un mois (Pro, 25 $ ; plafond de dépense activé) puis retour au gratuit.

## Période de facturation (confirmée par la fondatrice le 31/12)
Cycle du 28/12/2026 au 28/01/2027 ; fin de la grâce le 14/01/2027. Le quota se remet à zéro le 28/01.
POINT CRITIQUE : si le cached egress du cycle en cours dépasse déjà 5 Go, baisser la consommation ne ramène pas le total sous le quota avant le 28/01 ; le risque de 402 entre le 14 et le 28/01 reste alors entier malgré les optimisations. À trancher à partir de la page Usage (valeur actuelle du cycle).

## Sauvegardes : trafic évité (constat du 31/12)
- Sauvegarde quotidienne : base seule, ≈ 3,3 Mo, aucun fichier téléchargé. Verdict du 31/12 09:25 UTC : COMPLET.
- Sauvegarde complète (le dimanche, ou lancée à la main) : télécharge les fichiers du stockage — 733 fichiers publics ≈ 235 Mo (comptés en cached egress) et, avec la clé de service, 102 PDF privés ≈ 258 Mo. Archive : ≈ 456 Mo.
- Le 27/12 (dimanche), la complète a été lancée 3 fois (échecs répétés sur les fichiers privés) : ≈ 3 × 235 Mo de trafic public. Le 25/12 : 2 lancements manuels.
- Prochaine complète automatique : dimanche 03/01/2027, puis 10, 17 et 24/01 (jusqu'à 3 tentatives par dimanche en cas d'échec). Estimation si rien ne change : 4 à 12 × 235 Mo = 0,9 à 2,8 Go de cached egress dans la période critique.
- Recommandation : suspendre la complète du dimanche jusqu'au 28/01 (la base reste sauvegardée chaque jour ; aucun fichier existant n'est modifié par les optimisations), puis passer à une complète mensuelle ou incrémentale (ne télécharger que les fichiers nouveaux, comparés au manifeste).

## Étude Cloudflare R2 (aucune migration)
- Gratuit : 10 Go de stockage, 1 million d'opérations d'écriture et 10 millions de lectures par mois, sortie de données gratuite.
- Au-delà : 0,015 $/Go/mois ; écritures 4,50 $/million ; lectures 0,36 $/million.
- Stock concerné : 225 Mo d'originaux + miniatures ≈ 20 à 30 Mo : très loin des 10 Go.
- Intérêt : la galerie ne consomme plus du tout le quota Supabase.
- Coûts de migration : changer les URL dans `events_medias.url` (719 lignes, migration réversible), adapter `uploadStorage`, domaine public R2 ou Worker, copie des fichiers (Super Slurper gratuit, hors opérations).
- Contraintes : compte Cloudflare avec moyen de paiement enregistré à la création du bucket R2 (à vérifier), nouvelle dépendance, droits d'accès à reproduire pour tout contenu privé (les PDF privés ne doivent PAS y aller sans URL signées).
- Recommandation : ne migrer que si l'optimisation Supabase ne suffit pas ; décision et abonnement à la charge de la fondatrice.
