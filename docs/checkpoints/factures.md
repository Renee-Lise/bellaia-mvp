# Checkpoint — import de deux factures PDF (14/12/2026)

Aucune donnée personnelle dans ce fichier (dépôt public). Détails nominatifs : Drive privé uniquement.

## Fait
- Moteur existant réutilisé : `bellaia_pieces` + `bellaia_numeroter_piece()` (migration 0108), écran Administratif → Documents.
- Production (lecture) : 0 compteur, 0 facture numérotée, 0 ligne `bellaia_factures` ; aucune série « BF… » trouvée en base, dans le dépôt ou sur le Drive connecté.
- Production (écriture de données, pas de migration) : 2 brouillons `facture`, sans numéro, idempotents (`source_table='import_pdf'`, `source_id`=SHA-256 du PDF) :
  - Odyssée : `7e8284dc-063a-48d0-a456-c312f0127de4` (70,00 €)
  - BSH : `811d7f67-edbb-4ff1-8610-11a8d61790aa` (20,00 €, avant remise 24,00 €, remise 4,00 €) — **blocage sanitaire** (Guardian), ne pas valider sans décision.
- Contrôles après import : 2 imports, 0 numéroté, 0 compteur consommé.

- Brouillons complétés : `champs.import.lignes_source` / `total_source` (le modèle d'origine n'est utilisable que si les lignes n'ont pas changé).
- Originaux intacts sur le Drive privé (« Bellaïa — Factures importées (privé) », tailles identiques).

## Branche (développé + testé, NON déployé)
- `src/modules/admin/factureModele.ts` : contrôles avant validation ; facture définitive au modèle d'origine (numéro serveur, mention BROUILLON réellement retirée du flux de la page, date réelle d'émission, empreinte SHA-256 vérifiée, refus si lignes modifiées ou blocage sanitaire).
- `src/modules/admin/importFacturesPdf.ts` + `ImportFacturesPdf.tsx` : import d'anciennes factures PDF sans ressaisie (archive avec n° d'origine ou brouillon ; doublons refusés ; aucun paiement, caisse ni stock).
- `AdministratifF.tsx` : panneau « Avant validation », bouton « Valider » désactivé tant qu'un point bloque, levée du blocage sanitaire tracée, bouton « Facture définitive au modèle d'origine ».
- Guardian (code) : « Pussycat » + miel/chocolat détecté même sans « Pink ». Équivalent SQL (0171) : non modifié, migration non autorisée.

## Tests
- `t_facture_modele` 21/21 (+2 sur vrais PDF hors dépôt) ; `t_import_factures_pdf` 17/17 (+10 sur vrais PDF) ; `t_conformite_produits` 35/35 ; tsc 0.
- Simulateur iPhone 13 : `t_factures_import` 15/15 ; non-régression `t_partage_documents` 21/21, `t_documents` 54/54, `t_erreurs_partage` 18/19 (écart connu et antérieur : diagnostic non reçu en local).

## Blocages / décisions fondatrice
- Série « BF » (BF00004 cité) : origine inconnue → décider avant toute validation.
- Adresse, commune, date de vente, échéance : non confirmées dans les données autorisées.
- BSH : vente déjà réalisée ou non ? références et lots exacts.
- Référentiel émetteur GENERAL : coquilles d'adresse ; raison sociale à aligner sur « Renée-Lise Vilosa - EI ».

## Prochaine action
GO de déploiement du lot « factures » (code seul, sans migration) ; réponses de la fondatrice sur la série BF, l'adresse, les dates et la décision sanitaire BSH.

## 14/12 soir — GO facturation (lot F1)
- **Déployé** : lot F1 sur `main` (80df616). Version servie : 80df616. Route `/api/admin/pieces/valider` présente (405 en GET). Aucune erreur d'exécution sur 1 h. Fiche : `docs/deploiement/LOT_FACTURATION_F1.md`.
- **Données de production** :
  - « Mes informations légales » corrigées : Renée-Lise Vilosa — EI, Bella’Studio, adresse, Guyane, SIRET inchangé ;
  - pôle « Bella’Studio Éditions » ajouté (logo Bella’Studio) ;
  - brouillon Bella'Food `f3560940-8f59-438c-9937-d232d2394a74` (85 €, BF00004 prévu, validation bloquée).
- **Proposée** : 0173 (contrôles dans la base + Guardian « Pussycat »), 12/12 sur base jetable, retour arrière identique. GO nécessaire.
- **Registre des séries et proposition** : `docs/administratif/NUMEROTATION_FACTURES.md`.
- **Reste (lot F2)** :
  - Import Studio : Word, Excel, photos ; OCR progressif ;
  - commandes vocales facturation ;
  - liens CRM, POS, Pay, Loyalty, pilotage ;
  - modèles d'origine pour les autres pôles.

## 14/12 (nuit) — Compléments de la fondatrice
- Brouillons Odyssée / BSH : commune Cayenne, date de vente 14/12/2026, règlement prévu par lien de paiement (non encaissé), échéance à déterminer. L'adresse postale complète est laissée vide : c'est à la fondatrice de la saisir.
- BSH : remise des produits confirmée → parcours « opération passée ». Lignes et montant inchangés. La validation reste bloquée jusqu'à la saisie de la date de remise et de la référence et du lot exacts.
- CRM : fiche commune `bellaia_clients` 8eb688d5-4b61-47ba-a430-4bc8903e7393, avec liens de référence vers le compte cliente et la fiche hôte.
  - `bsh_hotes.profile_id` est volontairement laissé vide : le renseigner rendrait `est_hote_bsh()` vrai pour le compte cliente, ce qui modifierait ses permissions.
- Démarches sanitaires et modèle de message : `docs/administratif/REGULARISATION_SANITAIRE_BSH.md`.

## 15/12 — 0173 clôturée, F2 en cours
- 0173 : compte rendu `docs/deploiement/MIGRATION_0173_COMPTE_RENDU.md`. Sauvegarde après migration COMPLET, confirmée par une vérification indépendante (233/233, auth 26/26, 0 écart, 0 alerte). Contrôles finaux : 0 erreur d'exécution, garde active, droit anonyme retiré, données intactes.
- F2 (branche, non déployé) :
  - originaux conservés en privé (`equipe-prive/administratif/originaux/<sha256>.pdf`) ;
  - réponses vocales de facturation ;
  - libellé « remise du jour même ».

  Fiche : `docs/deploiement/LOT_FACTURATION_F2.md`.
- Prochaine étape F2 :
  - import Word, Excel et images (originaux conservés, reconnaissance de texte progressive gratuite) ;
  - brouillon de facture prérempli par la voix ;
  - liens CRM et registre.

## 21/12 — Vérification de l'état réel et conservation des originaux
- **Production, lecture seule** : 2 brouillons, aucun numéro consommé.
  - Odyssée : `7e8284dc`, 70 €, 1 ligne.
  - BSH : `811d7f67`, 20 €, 3 lignes.
  - Tous deux liés par empreinte SHA-256 aux deux PDF fournis.
- **Écart** : les PDF originaux ne sont **pas** dans le stockage privé. Ces brouillons datent du 14/12, avant le lot F2.
- **Correctif (branche)** : bouton « Conserver l'original (aucun nouveau brouillon) ».
  - Proposé seulement quand le seul blocage est « déjà importé ».
  - Dépôt sans remplacement possible.
  - Tests : unitaires 20/20, simulateur 22/22.
- **Reste pour la fondatrice** :
  - adresse postale de la cliente ;
  - échéance ;
  - pour BSH : date de remise, références et lots exacts (blocage sanitaire maintenu) ;
  - puis validation par le workflow serveur (numéro attribué à la validation seulement).
