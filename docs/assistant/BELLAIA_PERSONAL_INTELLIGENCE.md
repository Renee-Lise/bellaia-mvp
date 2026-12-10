# Bellaïa Personal Intelligence : assistante vocale (10/12/2026)

**Statut**
- **Développé.**
- **Testé** : unitaire, base jetable, simulateur iPhone 13 21/21.
- **Préversion** : branche de travail reliée à bellaia-test.
- **Migrations** : 0162 et 0163 appliquées **sur bellaia-test uniquement**.
- **Non déployé en production** : lot A2.
- **Coût : 0 €.**

## 1. Ce qui est réutilisé (aucun troisième moteur)
| Brique | Fichier | Rôle |
|---|---|---|
| Moteur vocal commun (reconnaissance) | `src/lib/voix/moteurVocal.ts` | Écoute, transcription en direct, fin de phrase. Déjà utilisé par Voice Studio. |
| Moteur vocal commun (synthèse) | `src/lib/voix/syntheseVocale.ts` | Voix de Bellaïa : féminine, française, la plus naturelle de l'appareil ; vitesse, tonalité, volume. Volet synthèse du même moteur, sans nouveau moteur de reconnaissance. |
| Moteur interne (niveau 1) | `src/lib/moteurInterne.ts` | Consultations (retards, actions, rendez-vous, échéances, commandes, paiements, stocks, manuscrits) avec les droits de la session, et orientation. |
| Import Studio | `src/modules/core/importStudio/*` | Analyse des fichiers joints pendant la conversation. |
| Formulaires existants | missions (`EspaceEquipe`), BSH Edit, etc. | Les brouillons s'ouvrent dans l'écran existant ; rien n'est enregistré sans validation. |

## 2. Accès
- **Bouton micro doré permanent** (en bas à droite) sur tous les écrans de l'espace fondatrice.
- **Onglet « Bellaïa »** de la barre principale.
- **Route dédiée `/voix`** : ouvre directement l'assistante vocale, pour le raccourci iOS.

## 3. Fonctions
- **Interface Bellaïa Voice Signature plein écran** :
  - sphère dorée, anneaux, ondes ;
  - les **animations suivent l'état réel** : en attente, à l'écoute, transcription, analyse (seulement pendant un traitement réel), préparation d'une action, réponse, erreur, confirmation requise ;
  - les ondes sont pilotées par **le niveau réel du micro** (Web Audio), ou à défaut par la transcription en direct.
- **Trois modes** :
  1. appuyer pour parler ;
  2. conversation continue au premier plan (l'écoute reprend après chaque réponse) ;
  3. « Dis Bellaïa » par les raccourcis iOS (§ 6).
- **Contrôle de la parole** :
  - interrompre Bellaïa (bouton, ou toucher la sphère) ;
  - couper le micro immédiatement ;
  - mode silencieux (réponses écrites).
- **Autres fonctions** :
  - réponses écrites et vocales ;
  - historique des conversations (30, sur l'appareil) ;
  - fichiers joints pendant la conversation ;
  - réglages de vitesse, tonalité, volume et choix de la voix ;
  - liste des commandes.
- **Mémoire structurée** (§ 5).

## 4. Commandes disponibles
Chaque commande est reliée à une fonction réelle. Liste complète dans l'application : Réglages, puis « Liste des commandes ».

| Exemple | Ce que fait Bellaïa | État |
|---|---|---|
| « Ouvre BSH Edit », « Ouvre Bella'Food », « Montre-moi Bellaïa Play » | Ouvre l'écran, et BSH Edit directement | Disponible |
| « Montre-moi les missions en retard » | Lit les retards dans vos données | Disponible |
| « Retrouve mon dernier manuscrit » | État des manuscrits, puis ouvre Éditions | Disponible |
| « Prépare mon planning de la semaine » | Rendez-vous et échéances de la semaine | Disponible |
| « Analyse mes ventes » | Commandes et paiements du mois | Disponible |
| « Fais-moi le point », « Fais-moi un compte rendu » | Brief : actions, retards, rendez-vous du jour, échéances, stocks, plus vos objectifs et consignes retenus | Disponible (à la demande) |
| « Prépare une mission pour mon assistante : … » | Confirmation, puis brouillon ouvert dans le formulaire de mission | Disponible |
| « Ajoute cette idée à Mo Ti-Péyi : … » | Idée déposée et orientée dans Import Studio | Disponible |
| « Classe cette recette dans Bella'Food », plus fichier joint | Analyse Import Studio, puis atelier proposé | En partie (originaux : 0160) |
| « Retiens que… », « Qu'as-tu retenu ? », « Oublie que… » | Mémoire structurée | Disponible |
| « Stop », « Mode silencieux », « Parle plus lentement » | Contrôle | Disponible |
| « Prépare un devis / une facture », « Montre-moi les créneaux disponibles », « Prépare mes publications » | Dit que ce n'est pas encore possible par la voix et ouvre l'écran | À venir |
| « Recherche les anomalies de Bellaïa » | Ouvre le diagnostic | En partie |

**Jamais exécuté à la voix** : paiement, remboursement, dépense, publication, envoi externe, permissions, suppression, signature, déclaration, mise en production. Bellaïa le dit et propose l'écran, où la confirmation habituelle s'applique.

La reconnaissance de la voix **n'est pas** une authentification : seuls les droits de la session connectée comptent.

## 5. Mémoire structurée (migration 0162)
- **Natures** : fait, préférence, consigne permanente, décision validée, proposition (non validée), hypothèse (à vérifier), objectif, projet.
- Une proposition n'est **jamais** présentée comme une décision.
- **Consulter, corriger (texte et nature), supprimer** : bouton « Mémoire ».
- **Confidentialité** : table `bellaia_memoire`. Chaque personne ne voit que sa propre mémoire, la fondatrice comprise.
- **Repli** : si la table est absente (production aujourd'hui), la mémoire reste sur l'appareil et l'écran le signale.
- **Tests** : base jetable 14/14 ; appliquée deux fois sur bellaia-test sans erreur.

## 6. Raccourci iPhone « Dis Bellaïa »
1. Ouvrir l'app **Raccourcis**, puis **+**, puis **Ajouter une action**, puis **Ouvrir des URL**.
2. URL : `https://bellaia-11-azure.vercel.app/voix` (après la mise en production). En attendant, utiliser le lien de préversion.
3. Nommer le raccourci **Bellaïa**. Avec Siri : « **Dis Siri, Bellaïa** ».
4. **Sans Siri**, avec la phrase « Dis Bellaïa » (iOS 18 ou plus récent) :
   - aller dans Réglages, puis Accessibilité, puis **Raccourcis vocaux** ;
   - choisir **Configurer** puis **Raccourci : Bellaïa** ;
   - prononcer trois fois « Dis Bellaïa ».
   L'iPhone doit être déverrouillé ou se déverrouiller.
5. **Autre geste** : Réglages, puis Accessibilité, puis Toucher, puis **Toucher le dos** (double tape) : choisir le raccourci « Bellaïa ».

**Limites iOS (à connaître)**
- Le raccourci ouvre l'adresse dans **Safari**, pas dans l'application installée sur l'écran d'accueil. Il faut donc se connecter une première fois dans Safari.
- C'est **l'iPhone** qui écoute « Dis Bellaïa » (Siri ou Raccourcis vocaux), pas Bellaïa.
- Bellaïa n'écoute **jamais en arrière-plan**, ni application fermée : iOS ne le permet pas à une application web.
- Le micro ne s'ouvre qu'au premier plan, après un geste.
- **À vérifier sur un iPhone réel** : écoute simultanée micro et reconnaissance. Si elles se gênent, désactiver « Ondes réagissant au micro » dans les réglages ; les ondes suivront alors la transcription.

## 7. Niveaux d'intelligence et coûts
| Niveau | Contenu | Coût | État |
|---|---|---|---|
| 1. Moteurs internes | Consultations, navigation, commandes, mémoire, règles, brief à la demande | 0 € | **Livré** |
| 2. Voix de l'appareil | Reconnaissance et synthèse du navigateur | 0 € | **Livré** |
| 3. Modèles libres ou locaux | Étude : WebLLM ou Transformers.js sur l'appareil. Lourd sur iPhone, hors délai du 15/12 | 0 € | **À étudier** |
| 4. IA externe avancée | Conversation libre | Payant | **Sur autorisation budgétaire uniquement** |

Si un crédit d'IA est épuisé, les niveaux 1 et 2 continuent de fonctionner.

## 8. Tests
| Test | Résultat |
|---|---|
| `tests/unit/t_assistant_intentions.js` : commandes, refus des actions sensibles, réponses sans réseau | 31/31 |
| `tests/unit/t_assistant_memoire.js` : natures, doublons, correction, oubli, choix de la voix | 14/14 |
| `supabase/tests/0162_0163` (base jetable) : isolement de la mémoire par personne, jeux réservés à la fondatrice, refus anonyme, retour arrière identique | 14/14 |
| bellaia-test : 0162 et 0163 appliquées deux fois, 0 table sans RLS, 0 compte réel | OK |
| `tests/iphone/t_voix.js` : simulateur iPhone 13, faux micro Chromium, reconnaissance et synthèse doublées | 21/21 |

**Pas encore testé sur un iPhone réel.**

## 9. Phases suivantes
- **Phase 3** :
  - brief quotidien **planifié côté serveur** : tâche planifiée gratuite (GitHub Actions ou Vercel Cron) qui prépare le brief et envoie une notification push existante ;
  - rappels, ruptures, retards, surveillance des sauvegardes.
- **Phase 4** :
  - application native (Siri App Intents, écoute plus intégrée) : demande un compte Apple Developer, 99 USD par an, donc une **décision de dépense** ;
  - voix personnalisée : service payant, donc une **décision**.
