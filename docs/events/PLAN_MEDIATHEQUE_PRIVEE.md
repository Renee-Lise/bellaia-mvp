# Médiathèque privée Bella'Events / Bella'Structure — plan de transfert (03/12/2026)

**Plan à valider. Rien n'est déplacé, copié ni supprimé.** Décisions de la fondatrice (03/12) : conserver les 10 images contrôlées ; préparer le transfert des ressources dont les droits commerciaux ne sont pas confirmés vers une médiathèque privée ; classer par thème ; distinguer inspirations et créations commercialisables ; ne casser aucun affichage ; sauvegarder avant tout transfert.

## 1. Inventaire (lecture seule, 03/12)
| Compartiment | Fichiers | Fiches médiathèque | Particularités |
|---|---|---|---|
| `events-medias` (public) | 726 (235 Mo) | 719 | 7 fichiers sans fiche : 5 fonds, 1 modèle de papeterie, **1 logo d'émetteur de factures** |
| `stocks-images` (public) | 7 (10 Mo) | — | images de décoration utilisées par 7 visuels Events et 1 programme |

Classement actuel : **aucune des 719 fiches n'a de thème, d'occasion ni de nature** (champs vides). Le code (déjà en production) contient un classement automatique d'après le nom du fichier (Médiathèque › analyse) ; il n'a pas été utilisé (champs vides).

## 2. Classement proposé par thème (d'après les noms de fichiers)
| Thème | Fichiers | Nature proposée |
|---|---|---|
| Marques tierces (confiseries, boissons, céréales) | 228 | **Inspiration** : jamais commercialisable sans licence de la marque |
| Modèles de boîtes et de papeterie (packs de modèles) | 188 | **À qualifier** : commercialisable seulement si la licence d'achat du pack l'autorise (justificatif à fournir) |
| Glaçages et textures | 72 | À qualifier (origine) |
| Fonds (holographique, uni, marbre) | 145 | À qualifier (origine) |
| Occasions (diplôme, Pâques, fêtes) | 9 | À qualifier |
| Créations et photos (dont les 10 images contrôlées) | 24 | À qualifier ; une image reprend des répliques semblant issues d'un personnage connu : **inspiration** |
| Divers | 53 | À qualifier |

Règle : **commercialisable** = création originale de Bella'Studio, ou ressource dont la licence commerciale est prouvée (document conservé dans la fiche) ; sinon **inspiration**, réservée à l'équipe.

## 3. Références à ne pas casser
| Référence | Nombre | Effet d'un déplacement non préparé |
|---|---|---|
| Fiches de la médiathèque Events (`events_medias.url`) | 719 | vignettes vides dans la Médiathèque et dans le Secret Agenda (médiathèque commune) |
| Papeteries (`events_papeterie.contenu`) | 24 (toutes en brouillon) | fonds absents à l'écran et à l'impression |
| Logo d'émetteur (`bellaia_emetteurs.logo_url`) | 1 | **logo absent des devis et factures PDF** |
| Visuels de décoration (`stocks-images`) | 7 + 1 | images absentes des fiches Events |
| Code | médiathèque Events, atelier papeterie, Secret Agenda, administratif (PDF), stocks | adresses publiques construites ou enregistrées telles quelles |

## 4. Architecture cible
- Nouveau compartiment **privé** `mediatheque-privee` : lecture et écriture réservées à la fondatrice et aux personnes autorisées des pôles Events et Structure ; aucune lecture publique.
- **Liens sécurisés** : adresses signées valables 1 heure, générées à l'affichage à partir du chemin du fichier (jamais enregistrées) ; l'atelier papeterie résout le chemin au moment du rendu et de l'impression.
- Fiche médiathèque complétée : `theme`, `nature` (inspiration / commercialisable / à qualifier), `licence` (justificatif), `prive` (oui / non).
- Le **logo d'émetteur** reste public (il doit figurer sur les PDF envoyés aux clientes) ; transfert proposé vers le compartiment `bellaia-branding`, prévu pour l'identité visuelle.
- Les créations commercialisables destinées à la vente restent publiques (aperçus boutique).

## 5. Étapes (chacune sur accord)
| N° | Étape | Production touchée ? | Retour arrière |
|---|---|---|---|
| 1 | Classement automatique des 719 fiches (thème, nature proposée), sans déplacement ; vous validez la nature fiche par fiche ou par thème | données de fiches seulement | valeurs vides rétablies (copie gardée) |
| 2 | Sauvegarde complète vérifiée **couvrant le compartiment privé** : créer la clé secrète dédiée et l'ajouter au dépôt privé (`SUPABASE_SERVICE_KEY`), puis une sauvegarde complète COMPLET | non | — |
| 3 | Migration : compartiment privé, règles d'accès, colonnes de la fiche (préparée, testée sur base jetable et sur copie de sauvegarde) | oui (structure) | fichier de retour arrière |
| 4 | Code : affichage par liens signés avec **repli sur l'adresse publique** tant qu'un fichier n'est pas transféré (Médiathèque, papeterie, Secret Agenda) ; lot de code séparé du lot A, testé sur simulateurs | oui (code) | promotion du déploiement précédent |
| 5 | **Copie** (pas de déplacement) des ressources « inspiration » vers le compartiment privé ; mise à jour des fiches et des 24 papeteries ; anciennes valeurs conservées dans une table de sauvegarde | oui (données) | anciennes adresses rétablies depuis la table de sauvegarde ; originaux toujours présents |
| 6 | Contrôles : vignettes de la médiathèque, rendu et impression des 24 papeteries, PDF avec logo, Secret Agenda ; sauvegarde COMPLET | lecture | — |
| 7 | Suppression des copies publiques : **décision séparée**, après 7 jours sans anomalie (les 10 images contrôlées sont conservées, conformément à votre décision) | oui | restauration depuis la sauvegarde |

## 6. Sauvegardes
- Aujourd'hui : les 733 fichiers publics sont sauvegardés chaque dimanche (empreintes vérifiées).
- Avant l'étape 5 : la clé dédiée permet de sauvegarder aussi les fichiers privés ; sans elle, un fichier privé non sauvegardé déclenche un écart et un ticket (aucun oubli silencieux).

## 7. Calendrier et coût
Après le lot A et sa recette : étapes 1 à 3 en une semaine, étape 4 avec le lot de code suivant, étape 5 la semaine d'après. Coût : 0 € (volume dans l'offre gratuite Supabase : 1 Go de fichiers, environ 250 Mo utilisés).
