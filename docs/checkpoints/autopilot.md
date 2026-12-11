# Checkpoint : Bellaïa Autopilot, brief du jour (11/12/2026)

## Fichiers
- `src/modules/autopilot/brief.ts` : règles pures. Lectures, 10 rubriques, texte, ouverture du matin.
- `src/modules/autopilot/BriefDuJour.tsx` : écran (Pilotage › Décisions › Brief du jour ; Automatisations › Surveillance).
- `src/modules/assistant/cerveau.ts` : la voix (« Fais-moi le point ») utilise le même moteur.
- `src/components/BellaiaApp.tsx` : ouverture automatique entre 5 h et 12 h à Cayenne, une fois par jour.

## Tests
- Règles : `tests/unit/t_brief.js`, 22/22.
- Simulateur iPhone 13 en configuration production : `tests/iphone/t_brief.js`, 14/14.
- Les autres tests simulateur marquent le brief « déjà vu », pour rester stables à toute heure.

## État
Développé et testé. **Non déployé** : il fera partie d'un prochain lot, sur GO.

## Fait le 12/12
- Brief côté serveur (A2-10) : route `/api/cron/brief`, migration 0167, réglages et historique, tests 20/20, 11/11 ×2 et 8/8.

## Reste à faire
- Notification ou e-mail du brief : un canal à choisir, sans dépense.
- Rubrique Guardian (sauvegardes) dans les anomalies.
- Actions préparées en un geste : brouillon de relance, mission de réassort.

## Prochaine action
Loyalty et Pay reliés aux transactions confirmées ; finalisation des scénarios A2-3, A2-4 et A2-5.
