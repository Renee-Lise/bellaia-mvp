# 3. Références graphiques

| Élément | Mode sombre | Mode clair |
|---|---|---|
| Fond | Bleu nuit `#0e1229`, dégradé radial `#151a36` | Ivoire `#f8f3ea`, dégradé radial `#f2e9dc` |
| Cartes | `rgba(29,36,70,.72)`, flou d'arrière-plan | `rgba(255,253,248,.92)` |
| Accent | Doré champagne `#dec796` | Doré profond `#8a6d34` (contraste suffisant sur ivoire) |
| Second accent | Rose poudré `#e9c6cb` | Rose `#b9727d` |
| Texte | Ivoire `#f8f3ea` | Bleu nuit `#0e1229` |

- **Typographie.** Titres en serif élégante (Cormorant Garamond ; à défaut Playfair Display, puis Georgia). Textes en police système (SF Pro sur iPhone). Capitales espacées pour les surtitres (« BELLAÏA ONE », « VOTRE JOURNÉE »).
- **Icônes.** Uniquement `IconeSignature`, vectorielles en 24 × 24 avec un trait de 1,5 px. **Aucun émoji** : le test vérifie l'absence de pictogrammes Unicode.
- **Ergonomie iPhone.**
  - Zones sûres respectées (`env(safe-area-inset-*)`).
  - Cibles tactiles d'au moins 44 px (vérifié).
  - Aucun débordement horizontal à 320 px (vérifié).
  - Le micro flottant de 62 px ne masque aucune commande en bas de page (vérifié).
- **Thème.** Il suit le réglage de l'appareil ; un bouton soleil/lune permet de le changer, et ce choix est mémorisé sur l'appareil.

Captures : `docs/bellaia-one/captures/` (voir 06).

Les polices Cormorant et Playfair ne sont pas encore chargées par l'application : c'est Georgia qui s'affiche. Charger Cormorant Garamond (police libre, sans coût) est prévu en phase 2, après vérification de la taille ajoutée.
