# Lot D1 : liaison Identity, CRM et Documents & factures (code) + migration 0174 (validation distincte)

Préparé le 15/12/2026, à la demande de la fondatrice (recette iPhone). Statut : **développé et testé (unitaires, base jetable, bellaia-test, simulateur)**. Non déployé.

## Décisions demandées (séparées)

1. **D1 : code seul.** Décision demandée : GO PRODUCTION. Aucune dépendance nouvelle, aucun changement de droits.
2. **0174 : garde de statut dans la base.** Validation distincte requise, après une sauvegarde COMPLÈTE.

## Inclus (D1)

- **Préremplissage depuis le dossier de la cliente**, pour tous les pôles et tous les documents : factures, devis, acomptes, avoirs, reçus, bons de commande, bons de livraison.
  - Sources : fiche CRM (identifiant unique), adresses CRM (type « facturation » d'abord), compte client lié (`preferences.liens.profil_cliente`).
  - Champs : nom et prénom, téléphone, e-mail, adresse de facturation, code postal, commune, société et SIRET (si professionnel et renseigné, 14 chiffres).
  - **Seuls les champs vides sont complétés.** Une valeur différente est signalée et n'est remplacée que sur demande (« Utiliser les coordonnées de la fiche »).
  - Un champ absent partout reste « à compléter ». Rien n'est inventé : pas de code postal déduit de la commune.
  - La fiche hôte BSH n'est jamais une source. Aucune fusion de rôles, aucun changement de permission.
  - L'origine de chaque champ est tracée dans `champs.coordonnees_client`.
- **Route serveur `/api/admin/clients`**, réservée à la fondatrice : recherche et coordonnées.
  - Lectures avec son jeton, donc avec les droits existants.
  - L'e-mail du compte client est lu côté serveur pour ce seul compte. Il n'apparaît jamais dans la recherche.
  - Rien n'est journalisé.
- **Recherche avec autocomplétion** à la création ou modification d'un document : fiches CRM et comptes clients sans fiche, sans doublon. Recherche possible par nom, société, e-mail ou téléphone.
- **Créer depuis la fiche cliente** (CRM) : facture, devis, reçu, bon de livraison. Le brouillon est lié à l'identifiant et prérempli. Rien n'est enregistré automatiquement.
- **Coordonnées figées après émission.** Sur une facture numérotée ou un document sorti du brouillon : champs non modifiables et aucune relecture de la fiche. La base verrouille déjà le destinataire d'une facture numérotée (déclencheur 0108, vérifié sur bellaia-test).
- **Statuts cohérents** :
  - une facture non numérotée ne propose que « Brouillon » ou « Annulé » ;
  - « Validé » s'obtient uniquement par « Valider et numéroter » (route serveur, 0173) ;
  - un statut incohérent déjà enregistré est affiché « Brouillon (non numérotée) », signalé, puis corrigé à l'enregistrement.
- **Écran iPhone** :
  - Date et Échéance sur deux colonnes, sans chevauchement ;
  - marge basse pour que le micro flottant ne masque plus le dernier champ ;
  - champs lisibles en mode sombre : fond plein, bordure visible, texte blanc 16 px (sans zoom iOS), icônes de date claires, champs verrouillés lisibles, focus doré.
- **PDF** : SIRET du client imprimé s'il est renseigné.

## 0174 : garde de statut (préparée, non appliquée)

- Une facture, un acompte ou un avoir **sans numéro** ne peut avoir que le statut brouillon ou annulé, y compris par un enregistrement direct.
- Un document numéroté ne peut pas revenir en brouillon.
- Le moteur de numérotation (0173) pose le numéro et le statut « validé » dans la même écriture : il n'est pas concerné.
- Tests :
  - base jetable 11/11 (refus, acceptations, retour arrière, réapplication) ;
  - bellaia-test 7/7 avec le vrai moteur. Transaction annulée, 0 résidu.
- Données de production : 0 ligne en infraction.
- Retour arrière : `rollback/0174_pieces_statut_coherent_rollback.sql`.

## Données de production déjà corrigées (sur ordre explicite de la fondatrice)

- Les deux brouillons d'Audélise FRÉDÉRIC (Odyssée et BSH) ont été complétés depuis son compte client lié :
  - téléphone et e-mail, copiés par la base elle-même, sans passer par ce dépôt ni par la conversation ;
  - lien `profil_client` ajouté, trace et historique.
- Restent à compléter : **adresse de facturation et code postal**, absents de la fiche et du compte.
- Vérifications :
  - le compte reste « cliente » ;
  - la fiche hôte n'est pas reliée ;
  - la fiche CRM n'est pas modifiée ;
  - 0 document numéroté, les 4 documents restent des brouillons.

## Tests

- tsc 0.
- Unitaires :
  - coordonnées 30/30 ;
  - non-régression : facture modèle, import, registre, facturation vocale, demande de facture.
- Simulateur iPhone 13 (pas un iPhone réel) :
  - Documents ↔ clients 17/17 ;
  - CRM 360° + facture depuis la fiche 14/14 ;
  - import de factures 21/21 ;
  - facture vocale 6/6 ;
  - import Word 4/4 ;
  - notifications 15/15.
- Tests adaptés, avec justification : `t_factures_import` et `t_facture_vocale` repèrent désormais le champ par un identifiant stable. Le libellé « Ville » est devenu « Commune » à la demande de la fondatrice.
- Captures :
  - `docs/administratif/captures/docs_00_dates_destinataire.png`, `docs_01_brouillon_prerempli.png`, `docs_02_autocompletion.png` ;
  - `docs/crm/captures/crm360_03_facture_depuis_fiche.png`.

## Retour arrière

- **Code** : déploiement précédent sur Vercel.
- **Données Audélise** : l'historique de chaque brouillon indique les champs ajoutés. Ils peuvent être vidés sans autre effet.
