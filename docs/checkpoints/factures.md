# Checkpoint — import de deux factures PDF (14/12/2026)

Aucune donnée personnelle dans ce fichier (dépôt public). Détails nominatifs : Drive privé uniquement.

## Fait
- Moteur existant réutilisé : `bellaia_pieces` + `bellaia_numeroter_piece()` (migration 0108), écran Administratif → Documents.
- Production (lecture) : 0 compteur, 0 facture numérotée, 0 ligne `bellaia_factures` ; aucune série « BF… » trouvée en base, dans le dépôt ou sur le Drive connecté.
- Production (écriture de données, pas de migration) : 2 brouillons `facture`, sans numéro, idempotents (`source_table='import_pdf'`, `source_id`=SHA-256 du PDF) :
  - Odyssée : `7e8284dc-063a-48d0-a456-c312f0127de4` (70,00 €)
  - BSH : `811d7f67-edbb-4ff1-8610-11a8d61790aa` (20,00 €, avant remise 24,00 €, remise 4,00 €) — **blocage sanitaire** (Guardian), ne pas valider sans décision.
- Contrôles après import : 2 imports, 0 numéroté, 0 compteur consommé.

## En cours (branche)
- Gabarit « modèle d'origine » : facture définitive produite à partir du PDF d'origine (champs remplis, mention BROUILLON retirée, date réelle), contrôle d'empreinte.
- Import de factures PDF anciennes (extraction texte déterministe, sans IA).
- Guardian : « Pussycat » + miel/chocolat détecté sans « Pink ».

## Blocages / décisions fondatrice
- Série « BF » (BF00004 cité) : origine inconnue → décider avant toute validation.
- Adresse, commune, date de vente, échéance : non confirmées dans les données autorisées.
- BSH : vente déjà réalisée ou non ? références et lots exacts.
- Référentiel émetteur GENERAL : coquilles d'adresse ; raison sociale à aligner sur « Renée-Lise Vilosa - EI ».

## Prochaine action
Terminer gabarit + import PDF, tests, commit, demande de GO de déploiement.
