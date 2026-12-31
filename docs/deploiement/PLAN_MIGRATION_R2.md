# Plan de migration Cloudflare R2 (PRÉPARATION SEULEMENT — aucun compte, abonnement ni transfert)

Statut : étude du 31/12/2026. Rien n'est exécuté. Décision, compte et moyen de paiement : fondatrice.

## 1. Pourquoi / pourquoi pas
- Gratuit chaque mois chez Cloudflare : 10 Go de stockage, 1 million d'écritures, 10 millions de lectures, sortie de données gratuite. Au-delà : 0,015 $/Go/mois, 4,50 $/million d'écritures, 0,36 $/million de lectures.
- À ne déplacer que les images publiques de la médiathèque (`events-medias`, 225 Mo + miniatures ≈ 20 à 30 Mo) et éventuellement `stocks-images` (10 Mo). Les documents privés (`equipe-prive`, 258 Mo) RESTENT sur Supabase.
- À ne faire que si, après déploiement des miniatures et changement du rythme des sauvegardes, la page Usage de Supabase montre encore un dépassement.

## 2. Chiffrage (estimation)
| Poste | Volume | Coût R2 |
|---|---|---|
| Stockage originaux + miniatures | ≈ 0,26 Go | 0 $ (sous 10 Go) |
| Écritures de la copie initiale | ≈ 1 450 objets | 0 $ (sous 1 million) |
| Lectures (galerie, 20 miniatures par ouverture) | quelques milliers par mois | 0 $ (sous 10 millions) |
| Sortie de données | quelconque | 0 $ |
| **Total mensuel attendu** | | **0 $** (à confirmer par la fondatrice avant création du compte : un moyen de paiement peut être demandé à l'ouverture de R2) |

## 3. Architecture cible
- Un bucket R2 public `bellaia-medias`, domaine `medias.<domaine de la fondatrice>` (ou adresse `r2.dev` en essai seulement), cache navigateur d'un an sur les chemins uniques.
- `events_medias.url` continue d'exister : seule sa racine change (`…supabase.co/storage/v1/object/public/events-medias/` → `https://medias…/`). Les chemins `chemin_storage` et `_min/…` restent identiques.
- Écritures : jamais depuis le navigateur avec une clé R2. Un petit endpoint serveur de l'application (route API, droit « fondatrice » vérifié) signe une URL d'envoi à durée courte. La clé R2 n'existe que dans les variables serveur Vercel.

## 4. Étapes (chacune réversible)
1. Décision écrite de la fondatrice + création du compte par elle (aucun secret transmis à Claude).
2. Création du bucket et du domaine public ; test avec 5 fichiers factices.
3. Copie des fichiers (Super Slurper de Cloudflare, gratuit, ou script en lecture seule depuis Supabase) par lots de 50, avec empreinte SHA-256 comparée à la sauvegarde. **Supabase n'est pas modifié**, les originaux y restent.
   - Trafic Supabase de la copie : ≈ 0,23 Go (une fois). À programmer APRÈS la remise à zéro du 28/01/2027, ou en s'appuyant sur la dernière sauvegarde complète du 25/12 (copie depuis l'archive chiffrée, 0 octet Supabase).
4. Vérification : 100 % des fichiers présents, tailles et empreintes identiques ; ouverture de la galerie sur une préversion.
5. Bascule en deux temps : (a) code lisant les deux sources (R2 d'abord, repli Supabase) ; (b) migration SQL réversible `UPDATE events_medias SET url = replace(url, ancienne_racine, nouvelle_racine)` précédée d'une copie de la colonne (`url_supabase`). Migration soumise au protocole du 15/12 (sauvegarde COMPLET, GO).
6. Observation 14 jours. Puis seulement, et sur décision de la fondatrice, suppression éventuelle des originaux côté Supabase (jamais avant).

## 5. Retour arrière
- Avant l'étape 6 : `UPDATE events_medias SET url = url_supabase` (une instruction, quelques secondes) ; le code garde le repli. Aucune donnée perdue : les fichiers sont toujours sur Supabase.
- Si R2 devient payant sans accord : retirer la clé serveur, repasser l'URL. Plafond de dépense à activer dans Cloudflare dès l'ouverture.

## 6. Risques
| Risque | Parade |
|---|---|
| Carte bancaire demandée à l'ouverture de R2 | Décision de la fondatrice ; plafond de dépense ; alertes de facturation |
| Fuite d'une clé d'écriture | Clé serveur uniquement, droits limités au bucket, rotation possible |
| Lien cassé après bascule | Double lecture + repli Supabase + test des 719 liens avant la migration SQL |
| Contenu privé exposé | Les buckets privés ne migrent pas ; aucun PDF de `equipe-prive` sur R2 |
