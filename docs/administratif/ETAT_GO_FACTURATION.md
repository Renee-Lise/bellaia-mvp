# État du « GO facturation et finalisation administrative » — 15/12/2026

Aucune donnée personnelle (dépôt public). Statuts selon le protocole : déployé, testé sur simulateur, en développement, à venir.

| # | Exigence | État | Preuve |
|---|---|---|---|
| 1 | **Mise en production, code seul** | F1 déployé (80df616), F2 déployé (8e03b68). F3 prêt : tous les contrôles sont verts, dépôt en attente. | Registre de production |
| 1 | **Contrôles côté serveur**, pas seulement un bouton | Route `/api/admin/pieces/valider` (F1) et contrôles dans la base (0173 appliquée). L'appel direct à la numérotation est refusé. | `MIGRATION_0173_COMPTE_RENDU.md` |
| 1 | **Pas d'émission des deux factures** | Respecté : 0 numéro attribué | Contrôle en production |
| 2 | **Informations légales** | Corrigées en production : Renée-Lise Vilosa — EI, Bella’Studio, adresse, SIRET ; nom et logo conservés par pôle | Ligne GENERAL de `bellaia_emetteurs` |
| 3 | **Brouillons d'Audélise conservés** | 70 € et 20 €, lien de paiement prévu, non réglés. Adresse, date de vente et échéance modifiables à l'écran. Aucune fusion compte/hôte (fiche CRM de liaison, droits inchangés). | Checkpoint factures |
| 4 | **Facture Bella'Food BF00004** | Original introuvable (base, dépôt, Drive). Brouillon de reprise bloqué (85 €, espèces prévues). BF00001 à BF00003 non créés. | Brouillon de reprise BF00004 |
| 5 | **Registre des séries et étude FAC-AAAA-NNNN** | Fait : `NUMEROTATION_FACTURES.md`. Série commune retenue comme proposition de travail. Activation définitive après vérification des factures BF. | — |
| 5 | **Garanties de numérotation** | En production : numéro côté serveur à l'émission, aucun doublon, chronologie, verrou par série (validations simultanées), facture émise verrouillée, avoir, import d'archives avec numéro d'origine, registre par année et par entreprise. | 0173 + F1 |
| 6 | **Modèles par entreprise** | Logo, couleur et coordonnées par pôle (GENERAL, BSH, Odyssée, Food, Events, Éditions, Vilo, Structure, Invest). Modèle d'origine reproduit pour Odyssée et BSH. Vil'Dor : identité, SIRET et numérotation propres, dans son espace, hors du module de l'EI (séparation validée). | `bellaia_emetteurs` |
| 7 | **Sanitaire BSH** | En production : ventes et distributions bloquées même offertes (route et base). Parcours « opération passée » sans réactivation ni modification des lignes. Référence et lot à saisir. Fiche des démarches sanitaires. | `REGULARISATION_SANITAIRE_BSH.md` |
| 8 | **Import intelligent** | PDF : en production. Word et Excel : F3, en attente de dépôt. Photos et captures (reconnaissance de texte) : à venir. Données vérifiables et modifiables avant validation, original conservé, rien d'inventé. | Tests F3 |
| 9 | **Liens entre modules et voix** | En production (F2) : questions de facturation (facturé, encaissé confirmé, reste à recevoir). F3 : « Prépare une facture pour … ». À venir : caisse, paiements, fidélité ; brouillon depuis une fiche CRM (« cette cliente »). | — |
| 10 | **Conditions** | Aucune dépense, aucun paiement déclenché, aucune émission. Version servie vérifiée après chaque dépôt. | Registre de production |
