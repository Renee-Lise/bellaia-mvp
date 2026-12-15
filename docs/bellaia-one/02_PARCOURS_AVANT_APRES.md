# 2. Simplifications et parcours avant / après

## 2.1 Simplifications retenues pour l'aperçu

1. **Quatre entrées au lieu de onze choix.** Créer, Gérer, Organiser, Développer. Chaque écran existant est rangé dans une seule entrée : 60 écrans sont couverts, aucun n'est oublié (test 03).
2. **Trois modes d'affichage.**
   - Essentiel : 3 à 4 raccourcis par entrée.
   - Professionnel : 7 à 9 raccourcis.
   - Expert : tous les raccourcis, de 10 à 17.
   - Le mode est une **préférence d'affichage** enregistrée sur l'appareil, jamais un rôle. Un écran interdit ne s'affiche dans aucun mode (test 08). Les droits restent contrôlés par la base (RLS) et `mes_acces`.
3. **Un seul champ pour chercher et demander.**
   - Pendant la frappe, il cherche dans les fonctions (libellés, détails, mots courants comme « facture », « rdv » ou « inventaire »).
   - À l'envoi, il passe par le moteur de règles de Bellaïa Voice.
   - Il **propose** d'ouvrir un écran. Rien n'est exécuté sans confirmation.
4. **« Reprendre »** : le dernier écran ouvert (moins de 12 h) est proposé en haut de l'accueil.
5. **Briefing en tête** : un résumé de la journée et le bouton « Écouter mon briefing ». En cas d'erreur réseau, Bellaïa affiche la dernière donnée connue avec sa date, jamais « 0 ».
6. **Micro flottant** placé au-dessus de la zone sûre. 112 px sont réservés en bas de page pour qu'il ne masque aucune commande (vérifié sur simulateur).

## 2.2 Parcours comparés

« Touchers » compte les appuis depuis l'accueil, sans compter la saisie. Le gain principal porte surtout sur le nombre de choix à lire à chaque étape, pas toujours sur le nombre d'appuis.

| Intention | Avant (Signature) | Après (Bellaïa One) |
|---|---|---|
| Préparer un devis | Pilotage → Documents & factures : **2 appuis, 11 puis 16 choix** | Écrire « prépare un devis pour X » → Ouvrir : **1 appui**, brouillon prérempli, rien n'est émis. Ou Gérer → Documents & factures : **2 appuis, 4 puis 4 choix** |
| Voir un rendez-vous | Organisation → Calendrier : 2 appuis | Organiser → Calendrier : 2 appuis, ou « rdv » dans le champ : 1 appui |
| Revenir à Mo Ti-Péyi | Création → Mo Ti-Péyi : 2 appuis | **Reprendre : 1 appui** |
| Trouver les notifications | 3 endroits possibles | 1 seul endroit : Organiser |
| Savoir où en est la journée | Pilotage → Brief du jour : 2 appuis | **Visible dès l'accueil, 0 appui** ; écoute en 1 appui |
| Retrouver une fonction rare (réductions) | Chercher dans les hubs | Mode Expert → Gérer, ou « réduc » dans le champ |
| Parler à Bellaïa | Onglet Bellaïa | Micro flottant, présent sur tout l'accueil |

## 2.3 Ce qui ne change pas

- Les identifiants d'écrans, les modules, les permissions, la barre de navigation actuelle et l'accueil en production.
- Bellaïa One s'ouvre **à côté** de l'existant, en aperçu. Le remplacement de l'accueil de production demande une validation explicite (voir 05).
