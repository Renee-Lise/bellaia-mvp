# Library ↔ Writing Studio ↔ Secret Stories — synchronisation (30/11/2026)

**État : développé et testé (unitaires, simulateurs iPhone 13 et Pixel 7) ; non déployé ; aucune migration nouvelle.**
Règles : `src/modules/bibliotheque/synchro.ts` (pures). Écrans : `BellaiaLibrary.tsx`, `secretStories/AtelierSuivi.tsx`, `StudioSecretStories.tsx`, `ArbitragesStudio.tsx`.

## Ce qui est en place

| Besoin | Réalisation | Données utilisées |
|---|---|---|
| Fiche unique par œuvre | `rapprocher()` : lien explicite (`ss_oeuvres.parametres.tome_identifiant`) > identifiant source > titre normalisé + collection. Doublons et origines non vérifiées **signalés**, jamais supprimés. Un lien d'une œuvre adulte vers un volume jeunesse est **refusé**. | `histoires_tomes` (production), `ss_oeuvres` (0129) |
| Séparation adultes / jeunesse | Section « After Dark · studio (18+) » distincte, chargée seulement si `ss_studio()` **et** majorité vérifiée (`ss_est_adulte()` ou indication explicite). Sinon `ss_oeuvres` n'est même pas lue. Les œuvres adultes ne sont jamais mises en cache sur l'appareil. | fonctions de 0129 |
| Lien vers l'atelier | Fiche Library → Writing Studio (`?oeuvre=<id>&onglet=…`), y compris directement sur les arbitrages. | — |
| Versions | Éditeur de chapitre : historique (actuelle + anciennes), comparaison mot à mot, **restauration = nouvelle version** (la base archive l'actuelle, déclencheur de 0129). | `ss_chapitres_versions` |
| Continuité | Onglet « Continuité » : nom propre répété sans fiche, chronologie inversée par rapport aux chapitres, personnage supprimé référencé, lieu absent de la mémoire, événement daté avant la naissance (« né(e) en AAAA »). Chaque alerte ouvre un arbitrage à deux versions. | `ss_chapitres`, `ss_personnages`, `ss_chronologie`, `ss_oeuvres.memoire.lieux` |
| Avancement réel | 7 étapes pondérées (écriture 35 %, relecture 15 %, corrections, mise en page, illustration, narration, publication 10 % chacune), chacune avec sa **preuve** ; sans preuve : 0 %, jamais supposé. Affiché dans le studio et dans la fiche Library (jeunesse : statuts des scènes). | chapitres/scènes, `ss_fichiers` validés, couverture, audio, statut |
| Arbitrages privés | Nombre et liste des arbitrages ouverts par œuvre dans Library (section studio), lien direct. En simulation ou sans 0152 : arbitrages gardés sur l'appareil pendant la session, signalé. | `ss_arbitrages` (0152) |

## Migration 0154
**Non créée** : aucune donnée nouvelle n'est indispensable. Le lien explicite tome ↔ œuvre utilise `ss_oeuvres.parametres` (jsonb existant de 0129).

## Limites
- Tout ce qui touche au studio adulte dépend de 0129 (et 0152 pour les arbitrages en base), non appliquées : sans elles, mode simulation signalé.
- Jeunesse : la comparaison et la restauration des versions de scènes dépendent de 0130 (`histoires_scenes_versions`, non appliquée) ; la fiche Library renvoie vers l'écran Histoires.
- Détection des personnages : heuristique déterministe (noms propres répétés au moins deux fois hors début de phrase) ; elle propose, elle ne corrige jamais.
- L'application principale ouvre la Library sans lien vers le studio (lien par défaut vers la page d'aperçu) : à brancher sur la navigation de l'espace fondatrice lors de l'intégration.

## Tests
`tests/unit/t_synchro_library.js` 24/24 · `tests/iphone/t_library_synchro.js` 40/40 · non-régression : Library unitaire 23/23 et simulateurs 30/30, Secret Stories 12/12, arbitrages 12/12 et 24/24 · TypeScript 0.
