# Chantier : réduction de la consommation « cached egress » (alerte Supabase, fin de grâce 14/01/2027)

## Constat (31/12/2026, lecture seule, aucune donnée modifiée)
- Bellaïa : 835 fichiers, 492 Mo. `events-medias` (public) : 726 images, 225 Mo (462 PNG ≈ 350 Ko, 169 JPEG ≈ 267 Ko, 75 PNG ≈ 260 Ko), toutes `cacheControl: no-cache`. `stocks-images` (public) : 7 PNG, ≈ 10 Mo. `equipe-prive` (privé) : 102 PDF, 258 Mo.
- Ti-Panier : aucun fichier stocké, base 12 Mo. bellaia-test : en pause, non lu.
- Cause probable (hypothèse, à confirmer par la page Usage) : la médiathèque (`EventsMediatheque.tsx`) et la papeterie affichaient les originaux, sans cache durable.

## Fait sur la branche `claude/optimisation-egress-medias` (NON fusionnée, NON déployée)
- `miniatures.ts` : règles pures (chemin déduit `_min/<chemin>.webp`, aucune migration, aucune colonne).
- Galerie : 20 visuels à la fois (au lieu de 120), chargement progressif au défilement, miniatures WebP 320 px, repli automatique sur l'original, HD seulement au clic.
- Téléversements : en-tête `cache-control: max-age=31536000` (chemins uniques), miniature créée à l'envoi.
- Bouton « Optimiser 20 visuels » (à la demande, jamais automatique) pour les 719 visuels existants. Les originaux ne sont jamais modifiés ni supprimés.
- Papeterie : vignettes 44/48 px sur miniatures.
- `stocks-images` : en-tête de cache sur les 4 envois.

## Tests
- `node tests/unit/t_miniatures.js` : 18/18 (règles pures).
- Chromium réel (navigateur de test, pas un iPhone) : PNG synthétique 822 Ko → WebP 320×224 de 34 Ko ; fichier invalide → `null` (repli sur l'original).
- Syntaxe TypeScript des 5 fichiers modifiés : 0 erreur. `tsc --noEmit` complet et test Playwright de l'écran : NON exécutés (node_modules absents, installation interdite sur cet environnement).

## Reste à faire (rien n'est en production)
1. Exécuter `npx tsc --noEmit -p .` et les tests d'écran avec les dépendances installées.
2. Sauvegarde complète « COMPLET » (voir `supabase/sauvegarde`), puis GO PRODUCTION explicite de la fondatrice (protocole du 15/12/2026).
3. Après déploiement : cliquer « Optimiser 20 visuels » ≈ 36 fois (≈ 6 Mo téléchargés par groupe, ≈ 221 Mo au total, une seule fois).
4. Mesurer avant/après dans Supabase → Organization → Usage.
