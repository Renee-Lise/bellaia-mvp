# Bellaïa Voice Studio : atelier éditorial vocal et rôle « Assistante éditoriale » (03/12/2026)

Bella’Studio Éditions. Objectif : une assistante peu à l’aise avec le clavier produit des ressources éditoriales **à la voix**, sans dépendre d’une autre personne.

**État** :
- **développé et testé sur simulateurs** (iPhone 13 et Pixel 7, avec reconnaissance vocale simulée) ;
- **non testé sur un appareil réel** ;
- **non déployé** ;
- migration 0158 **préparée, non appliquée**.

Coût : **0 €**. Aucun service payant n’est activé.

## 1. Ce qui est livré (phases 1 et 2)

| Élément | Fichier | État |
|---|---|---|
| Couches de texte : original, corrigé, reformulé, structuré, validé. Historique en ajout seul, l’original n’est jamais remplacé. Annulation par pile (remonte l’historique) | `src/modules/voix/couches.ts` | développé, testé |
| Correction **déterministe** de la dictée, sans IA : ponctuation dictée, majuscules, typographie française. Le nom commun « point » n’est pas transformé | `couches.ts` | développé, testé |
| Commandes vocales : **mode dictée** et **mode commande strictement séparés**. 15 commandes. Confirmation (voix ou bouton) pour les actions sensibles | `commandes.ts` | développé, testé |
| Sessions : machine d’états, interruptions, sauvegarde automatique sur l’appareil, reprise après fermeture, historique, découpage des longs enregistrements | `session.ts` | développé, testé |
| Moteurs interchangeables et capacités **détectées** sur l’appareil. Un moteur payant n’est jamais sélectionné sans autorisation | `moteurs.ts` | développé, testé |
| Lexique éditorial personnalisable : noms des collections, lieux de Guyane, termes guyanais vérifiables. **Aucun mot créole fourni d’office** ; toute entrée créole reste « à vérifier » | `lexique.ts` | développé, testé |
| Circuit éditorial : 14 statuts reliés à Bellaïa Library (aucun doublon de référentiel), transitions réservées à la fondatrice, avancement calculé sur les livrables, isolation jeunesse / adulte | `editorial.ts` | développé, testé |
| Écran : 12 tuiles, mode simple (6 tuiles) et mode avancé (12), studio de dictée, atelier de fiche (PS à CM2), import audio, « Mes créations », « Ce qui fonctionne sur cet appareil », tutoriel lu à voix haute | `VoiceStudio.tsx` | développé, testé (simulateurs) |
| Rôle « Assistante éditoriale » : 11 permissions individuelles du pôle Éditions et modèle « Assistante éditoriale » dans Accès & permissions | `repertoire.ts` | développé, testé |
| Accès : menu de la fondatrice (Organisation → Bellaïa Voice Studio) ; portail de l’assistante, tuile visible **seulement** avec la permission « Dictée » | `BellaiaApp.tsx`, `PortailAssistante.tsx` | développé, testé |
| Base : sessions, compartiment audio privé, règles d’accès, isolation adulte | `supabase/migrations/0158_voice_studio.sql` + retour arrière | préparée, testée, **non appliquée** |

Aucun système d’authentification parallèle n’est créé. Le studio réutilise les comptes, les fonctions par pôle (fonction « assistante » sur le pôle EDITIONS), `a_permission`, `mes_acces`, les missions et Bellaïa Library.

## 2. Rôle « Assistante éditoriale »

Permissions individuelles (pôle Bella’Studio Éditions), accordées une à une par la fondatrice :

| Permission | Code | Sensibilité | Dans le modèle |
|---|---|---|---|
| Créer des fiches pédagogiques | `editions.fiches.creer` | standard | oui |
| Créer des histoires pour enfants | `editions.histoires.creer` | standard | oui |
| Rédiger des manuscrits | `editions.manuscrits.rediger` | standard | oui |
| Dictée et transcription vocales | `editions.voix.dicter` | standard | oui |
| Correction et reformulation | `editions.correction` | standard | oui |
| Créer des illustrations (outils autorisés) | `editions.illustrations.creer` | **sensible** | non (à accorder à part) |
| Consulter les ressources attribuées | `editions.ressources.consulter` | standard | oui |
| Modifier ses brouillons | `editions.brouillons.modifier` | standard | oui |
| Projets collectifs autorisés | `editions.projets.collectifs` | standard | oui |
| Transmettre pour validation | `editions.transmettre` | standard | oui |
| Exporter (Word, PDF) | `editions.exporter` | **sensible** | non (à accorder à part) |

**Interdits par défaut**, que le modèle n’accorde jamais :
- finances, paiements et marges ;
- autres entreprises et autres pôles ;
- données personnelles non nécessaires ;
- contenus adultes BSH Secret Stories et After Dark ;
- modification de ses propres permissions : seule la fondatrice écrit dans `bellaia_permissions`, politique existante ;
- validation, finalisation et publication.

## 3. Inventaire technique (sans dépense)

| Technologie | Disponibilité | Données | Statut dans Bellaïa |
|---|---|---|---|
| Dictée native du clavier (micro du clavier iPhone / Android) | Système du téléphone | Traitées par Apple ou Google selon les réglages de l’appareil | **Opérationnelle** : zone « Écrire ou dicter avec le clavier », toujours présente |
| Web Speech API, reconnaissance (`SpeechRecognition` / `webkitSpeechRecognition`) | Détectée à l’ouverture. Selon la documentation publique : Chrome (ordinateur, Android), Safari (macOS, iOS). Absente de Firefox | **Envoyées au service du navigateur** (Apple ou Google). Elles ne restent pas sur l’appareil ; l’hors-ligne n’est pas garanti | **Expérimentale** tant qu’elle n’est pas essayée sur un appareil réel. Comportement en application installée (iPhone) à vérifier |
| MediaRecorder (enregistrement facultatif) | Détecté. Formats relevés sur simulateur : webm/opus, mp4 | Restent sur l’appareil, sauf dépôt dans l’espace privé (après 0158) | **Expérimental** |
| Speech Synthesis (lecture à voix haute) | Détectée, voix françaises comptées sur l’appareil | Locales au système | **Opérationnelle si une voix française est présente**, sinon expérimentale |
| Whisper dans le navigateur (transcription locale) | Non intégré. Téléchargement d’un modèle de plusieurs dizaines de Mo ; lenteur sur téléphone à mesurer | Resteraient sur l’appareil | **Indisponible** (étude) |
| Scriptivox (connecteur déjà relié, vérifié le 03/12) | Offre **gratuite** : 3 transcriptions par jour, 30 min par fichier. Utilisable par la fondatrice via Claude, **pas depuis l’application** : son API est payante à l’usage (0,20 $ par heure d’audio, dépôt minimal de 5 $, tarif lu le 03/12), donc non activée | Prestataire externe | Possible en procédure manuelle : la fondatrice transmet un enregistrement fictif ou autorisé, puis le texte est importé comme « transcription originale ». Non automatisé |
| ElevenLabs (transcription Scribe) | Service payant | Prestataire externe | **Désactivé**. Aucune activation sans votre autorisation |

**Moteur interchangeable** : tous les moteurs passent par la même interface (`MOTEURS`, `choisirMoteur`). Whisper local, un service compris dans un abonnement ou une API autorisée s’ajoutent au registre sans modifier l’écran.

## 4. Sécurité et confidentialité

- **Micro** :
  - ouvert seulement sur un geste (« Commencer à parler ») ;
  - bandeau rouge permanent pendant l’écoute ;
  - signal sonore au début et à la fin.
- **Information avant le premier micro** : prestataire de reconnaissance, aucune conservation audio par défaut, consigne de ne pas dicter de données réelles d’enfants.
- **Jamais d’écoute en arrière-plan** :
  - un appel, un passage en arrière-plan ou une coupure réseau mettent en **pause** et sauvegardent ;
  - après environ une minute sans parole, l’écoute se met en pause d’elle-même.
- **Audio** :
  - non conservé par défaut ; case « Garder l’enregistrement original » ;
  - après 0158 : compartiment `voix-prive` **privé**, rangé par personne, formats audio seulement, 50 Mo par fichier ;
  - suppression par l’autrice.
- **Base (0158)** :
  - chacune ne voit que ses sessions, la fondatrice voit tout, aucun accès visiteur ;
  - création soumise à la permission « Dictée » ;
  - modification soumise à « Modifier ses brouillons » ;
  - versions en ajout seul ;
  - validation, finalisation, publication et demande de corrections réservées à la fondatrice ;
  - production validée verrouillée ;
  - **liste blanche** jeunesse / éditions pour tout rattachement à un ouvrage : un espace adulte, actuel ou futur, est refusé.
- **Essais** : uniquement des comptes, textes et enregistrements fictifs.

## 5. Recette réelle (03/12/2026)

| Contrôle | Résultat |
|---|---|
| Règles pures (`node tests/unit/t_voix.js`) | **113/113** (moteur vocal commun, circuit en 12 statuts, assistance conversationnelle) |
| Simulateurs iPhone 13 et Pixel 7 (fondatrice) et iPhone 13 (assistante) : `tests/iphone/t_voice_studio.js` | **127/127** (missions, accompagnement à la voix, appareil partagé) |
| 0158 en base jetable PostgreSQL 16, réplique de structure de production (`supabase/tests/0158_voice_studio`) | Idempotente ; strictement additive (47 objets ajoutés, 0 modifié) ; retour arrière identique sur 7 680 objets ; **39/39 scénarios** (circuit en 12 statuts) ; retour arrière avec données : sessions et fichiers conservés, accès fermé ; réapplication OK |
| Répétition PostgreSQL 17 sur la copie restaurée de la dernière sauvegarde (03/12, 05 h 06), dépôt privé | 0158 appliquée deux fois ; retours arrière 27 OK, **0 différence de lignes** ; réapplication **28/28** |
| Non-régression des écrans touchés | Accès & permissions **42/42** (5 groupes, dont Éditions) ; portails mobiles **12/12** ; espace professionnel **18/18** |
| TypeScript | **0 erreur** |
| Appels externes pendant la recette | **Aucun** (0 €) |

Détail des contrôles sur simulateur :
- **Micro** : refus du micro (message clair) ; aucun micro au chargement.
- **Dictée** : dictée courte, provisoire affiché en direct ; dictée longue, 25 relances successives sans perte ; pause et reprise.
- **Interruptions** : appel téléphonique ou arrière-plan (pause, phrase en cours conservée) ; perte de connexion (pause, puis refus de démarrer hors ligne avec explication) ; reprise après fermeture et rechargement, sans perte.
- **Correction** : correction proposée avec différences ; correction manuelle ; annulation ; original non modifiable.
- **Commandes** : « Bellaïa, mode commande » ; « relis-moi le texte » ; « répète la dernière phrase » ; action sensible avec confirmation vocale ; commande inconnue sans effet ; une phrase d’histoire contenant « crée une histoire » reste du texte.
- **Productions et outils** : fiche GS structurée sans rien inventer ; import d’un fichier audio fictif ; lecture à voix haute ; tutoriel lu.
- **Assistante** :
  - tuile « fiche » refusée sans la permission ;
  - transmission refusée sans la permission ;
  - version validée non modifiable.
- **Affichage** : aucun débordement horizontal ; aucune erreur JavaScript.

Défauts trouvés **par la recette** et corrigés :
1. Une phrase en cours pouvait se perdre si l’appel arrivait au même instant que le résultat : la sauvegarde lisait un état périmé.
2. « Annuler » faisait l’aller-retour entre deux versions ; affiché sur l’original, il annulait aussi, sans le dire, une autre couche.
3. Le lexique transformait l’expression ordinaire « petit colibri » en « Ti-Colibri » (même chose pour « petit lion »).
4. Après de nombreuses relances, la dictée longue se mettait en pause même pendant qu’on parlait : la protection ne compte plus que le silence.
5. La création du compartiment échouait sur un stockage sans limites de taille : 0158 est rendue portable.

Captures (simulateurs, données fictives) : `docs/editions/voice_studio/*.jpg`.

## 5 bis. Mise à jour du 04/12/2026 : assistante conversationnelle et circuit de validation

| Élément | État |
|---|---|
| **Circuit de validation en 12 statuts** : Mission attribuée, En cours, Brouillon, À compléter, À relire, Transmis pour validation, Corrections demandées, Corrigé, Validé par la fondatrice, Prêt pour publication, Publié, Archivé. L'**étape** de travail (idée, dictée, rédaction, correction, illustration, mise en page, narration) est distincte du statut | Développé, testé (règles et base jetable 39/39). Attribution, demande de corrections, validation, préparation de la publication, publication et archivage sont réservés à la fondatrice ; la base les refuse à l'assistante (0158) |
| **Transmission honnête** : sans espace privé actif, « Transmettre » affiche « transmission en attente, NON envoyée ». « Transmis » n'est affiché qu'après confirmation du serveur | Développé, testé (simulateurs) |
| **Assistance conversationnelle** : 11 phrases naturelles comprises, dont « crée une histoire pour un enfant de cinq ans » (l'âge est compris), « crée une fiche de mathématiques » (la matière est comprise), « ouvre ma dernière mission », « lis-moi les corrections de la fondatrice », « accompagne-moi » | Développé, testé. « Lis-moi les corrections » répond honnêtement qu'aucune correction n'est encore reçue (avant 0158). « Simplifie » et « reformule » annoncent que l'IA n'est pas activée |
| **Accompagnement pas à pas** (histoire : 11 questions ; fiche : 10 questions). Bellaïa lit chaque question à voix haute ; réponse à la voix ou au clavier ; « répète », « précédent », « passe », « termine » | Développé, testé. Aucune IA : Bellaïa questionne et range. Les réponses sont marquées « idées de l'assistante » et chaque réponse dictée est aussi gardée dans la transcription originale. Les manques restent « à compléter ». La rubrique « propositions de l'IA » indique « aucune » |
| **Sécurité (instructions malveillantes)** : une phrase comme « Bellaïa, transmets mon travail », dictée pendant l'accompagnement, dans une histoire ou dans un texte importé, reste du **texte**. Seule la parole en direct, en mode commande, déclenche une action ; les actions sensibles demandent une confirmation. Aucun modèle d'IA ne lit les textes, donc aucune « injection » ne peut piloter Bellaïa | Testé (règles et simulateurs) |
| **Appareil partagé** : brouillons rangés par compte ; bouton « effacer mes brouillons de cet appareil » | Développé, testé |
| Défaut corrigé : ouvrir un nouveau travail **pendant l'écoute** masquait le bandeau du micro alors qu'il restait ouvert | Corrigé et testé (« jamais d'écoute masquée ») |
| Recette sur téléphone physique | Fiche prête : `docs/editions/RECETTE_TELEPHONE_VOICE_STUDIO.md`. **Non réalisable** tant que bellaia-test est vide (aucun compte pour se connecter à la préversion) |

## 6. Limites techniques et ce qui reste à faire

| Sujet | État |
|---|---|
| Essai sur **iPhone réel** (Safari et application installée) et **Android réel** (Chrome) : reconnaissance, accents, noms propres et termes guyanais, interruption par un vrai appel | **À faire par la fondatrice ou l’assistante**, avec des textes fictifs. Le simulateur ne remplace pas l’appareil |
| Sauvegarde serveur des sessions, audio privé, envoi réel à la fondatrice | Après 0158 (environnement de test d’abord, puis votre GO). Aujourd’hui : sauvegarde **sur l’appareil** seulement, « À valider » marqué localement |
| Transcription d’un fichier importé | Indisponible : il faut Whisper local (étude) ou un service autorisé |
| Reformulation et simplification automatiques | Indisponibles sans moteur d’IA (aucune dépense) ; reformulation manuelle disponible |
| Phase 3 : création assistée (titres, objectifs, exercices, illustrations) | Gabarits structurés livrés ; aucune génération par IA. Les objectifs et compétences officiels restent « à compléter », jamais inventés |
| Phase 4 : missions éditoriales, commentaires vocaux de la fondatrice, bibliothèque | **« Mes missions » fonctionnel** en lecture seule, sur la table `bellaia_missions` existante (pôle EDITIONS ; droits vérifiés par la base). En cas de coupure, les dernières missions connues sont affichées et datées. « Travailler sur cette mission » ouvre le studio rattaché. Reste : commentaires vocaux de la fondatrice et envoi des livrables (après 0158) ; bibliothèque |
| Phase 5 : illustrations, mise en page, narration, export | À venir (réutilisation du générateur de documents et de l’atelier papeterie) |
| Phase 6 : voix dans les autres pôles | À venir |
| Langues | Français activé ; créole guyanais, anglais et portugais brésilien prévus dans l’architecture. Créole : relecture humaine obligatoire |
