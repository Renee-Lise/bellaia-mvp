# Étude : transcription et reformulation gratuites pour l'espace vocal (04/12/2026)

Objectif : permettre à l'assistante éditoriale de travailler presque entièrement à la voix, **sans activer de service payant**. Rien n'est activé par cette étude. Les caractéristiques techniques citées (taille des modèles, prise en charge par les navigateurs) sont à **revérifier au moment de l'intégration** : elles évoluent vite.

## 1. Transcription (voix → texte)

| Solution | Coût | Où passe la voix | Qualité en français | Sur téléphone | Usage conseillé |
|---|---|---|---|---|---|
| **Reconnaissance vocale du navigateur** (Web Speech, déjà utilisée) | 0 € | Chrome (Android) : serveurs de Google. Safari (iPhone) : service d'Apple, la dictée devant être activée | Bonne pour la parole courante ; noms guyanais corrigés par le lexique de Bellaïa | Oui (Chrome, Safari) ; non sous Firefox | **Dictée en direct** : déjà en place |
| **Dictée du clavier du téléphone** (touche micro) | 0 € | Service du système (Apple ou Google) | Bonne | Oui, partout | **Solution de secours immédiate** : un champ texte + la touche micro, aucune intégration à faire |
| **Whisper dans le navigateur** (modèle libre, exécuté sur l'appareil) | 0 € | **Reste sur l'appareil** | Très bonne avec les modèles « base » ou « small » | Possible mais lent ; téléchargement du modèle (dizaines à centaines de Mo) | **Fichiers audio importés** (« Importer un enregistrement »), en option, avec avertissement de téléchargement |
| **Vosk** (libre, hors ligne) | 0 € | Reste sur l'appareil | Correcte, inférieure à Whisper | Oui, modèle français léger | Plan B hors ligne |
| Whisper hébergé sur un serveur | Serveur à payer | Serveur | Très bonne | — | **Exclu** (dépense) |

## 2. Reformulation, simplification, correction

| Solution | Coût | Confidentialité | Qualité | Décision |
|---|---|---|---|---|
| **Règles déterministes de Bellaïa** (ponctuation dictée, lexique, majuscules : déjà en place) | 0 € | Tout reste sur l'appareil | Fiable mais limitée | **En place**. Extensions possibles : découpage des phrases trop longues, liste de mots simples pour la jeunesse |
| Petit modèle de langue exécuté dans le navigateur (WebLLM, transformers.js) | 0 € | Reste sur l'appareil | Inégale en français pour les petits modèles ; lent sur téléphone ; téléchargement lourd | **Expérimental**, à tester sur ordinateur seulement |
| Offres gratuites limitées de fournisseurs d'IA | 0 € dans la limite du quota | Les textes partent chez le fournisseur ; conditions d'utilisation des données à vérifier | Bonne | **Non activée**. Elle demande un compte, des conditions à valider et votre accord ; jamais pour des textes d'enfants réels |
| Clé Anthropic déjà souscrite par Bellaïa | Consommation facturée | Fournisseur | Très bonne | **Non activée** pour le Voice Studio. Si vous l'autorisez plus tard, elle passera par la garde commune (plafond réservé avant l'appel, quota du jour, budget du mois) |

Le Voice Studio le dit honnêtement à l'assistante : « La reformulation automatique n'est pas encore disponible ». Aucune fonction simulée n'est présentée comme opérationnelle.

## 3. Recommandation

1. Garder Web Speech pour la dictée en direct, et ajouter dans le tutoriel la **dictée du clavier** comme solution de secours.
2. Prototyper **Whisper dans le navigateur** pour les fichiers importés uniquement : option désactivée par défaut, avec le téléchargement du modèle annoncé et le traitement sur l'appareil.
3. Étendre les **règles déterministes** (phrases longues, vocabulaire jeunesse) avant tout recours à un modèle d'IA.
4. Une reformulation par IA ne s'envisage qu'après votre accord explicite : choix du fournisseur, conditions d'utilisation des données, plafond.

## 4. Ce qui est fait dans l'espace vocal (04/12)

| Fonction | État |
|---|---|
| Dictée de fiches et d'histoires, correction, lecture à voix haute, enregistrement et reprise | Développé ; testé en simulation |
| Titre (« le titre est … »), chapitres titrés (« nouveau chapitre intitulé … ») | Développé ; testé (règles 29/29, simulateurs) |
| Missions : ouvrir la dernière, suivante, précédente, lire la liste | Développé ; testé (règles, simulateurs) ; lecture de la table des missions existante |
| « Où j'en suis » : titre, mots, chapitre, avancement réel | Développé ; testé |
| Tutoriel vocal interactif (« lance le tutoriel », « suivant », « précédent ») | Développé ; testé en simulation |
| Transmission à la fondatrice | Honnête : « en attente, NON envoyée » tant que l'espace privé n'est pas actif (0158 testée sur base isolée, non appliquée en production) |
| Réception des corrections | Message honnête « aucune correction reçue » ; dépend de 0158 en production |
| Grands boutons, parcours simple | En place (mode simple, boutons d'au moins 48 px) |
| Test sur téléphone physique | **Non réalisé**. Fiche : `RECETTE_TELEPHONE_VOICE_STUDIO.md` (bellaia-test est maintenant chargée) |
