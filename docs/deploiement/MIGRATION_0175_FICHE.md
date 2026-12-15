# Migration 0175 : Notifications V2 et registre des consentements (préparée, NON appliquée)

Préparée le 15/12/2026. Statut : **testée sur bellaia-test (transaction annulée) ; autorisation spécifique requise** avant la production.

## Contenu (ajouts uniquement)

1. **Cycle de vie des notifications**, avec un horodatage pour chaque étape. Une étape ne recule jamais :

   | État | Sens |
   |---|---|
   | `creee` | Créée |
   | `envoyee` | Envoyée |
   | `recue` | Reçue |
   | `lue` | Lue |
   | `traitee` | Traitée : date et auteur enregistrés |
   | `echec` | Échec de l'envoi |

   - Nouveaux champs : priorité, pôle, canal (interne, push, e-mail, SMS, WhatsApp, voix), rappel, lien vers la source.
   - Compatibilité : la colonne `lu` reste juste. L'application actuelle, qui écrit `lu = true`, fait passer la notification à « lue ».
   - Données existantes : 3 notifications, toutes lues. Elles passent à l'état « lue » ; leur date de lecture reste **vide**, car elle est inconnue et ne doit pas être inventée.
2. **Préférences individuelles** :
   - canaux actifs ; par défaut, seul le canal interne est ouvert, le push et les autres canaux sont fermés ;
   - pôles coupés, plage de silence, lecture vocale ;
   - chacun ne voit que ses propres préférences, la fondatrice comprise.
3. **Registre des consentements** :
   - un consentement par finalité **et** par canal ;
   - version du texte présenté (obligatoire) et source ;
   - **journal en ajout seul** : un retrait crée une nouvelle ligne ; aucune modification ni suppression depuis l'application ;
   - sans ligne enregistrée, pas de consentement : les cases sont décochées par défaut ;
   - chacun lit son propre journal ; la fondatrice peut tout lire ; les visiteurs non connectés n'ont aucun accès ;
   - fonction `bellaia_consentement_actif(personne, finalité, canal)` : renvoie le dernier choix, ou « non » par défaut ; elle refuse le contrôle des consentements d'autrui.

## Tests sur bellaia-test : 23/23, transaction annulée

1. Reprise des notifications existantes (lues et non lues), sans date inventée.
2. Passage `lu = true` → « lue », avec horodatage.
3. Recul refusé.
4. « Traitée » : date et auteur enregistrés.
5. État inventé refusé.
6. Notification créée pour autrui refusée.
7. Préférences d'autrui refusées.
8. Push désactivé par défaut.
9. Accord puis retrait : c'est le retrait qui compte.
10. SMS sans ligne : « non ».
11. Réécriture et suppression du journal refusées.
12. Consentement enregistré pour autrui refusé.
13. Consentement sans version du texte refusé.
14. Contrôle des consentements d'autrui refusé.
15. La fondatrice lit le journal mais pas les préférences privées.
16. Visiteur anonyme bloqué.
17. Retour arrière : colonnes et tables retirées, `lu` conservé.
18. Réapplication après retour arrière.
19. Double application sans erreur.

Complément : l'horodatage `clock_timestamp()` garantit l'ordre « accord puis retrait » même dans une seule transaction (vérifié sur 20 essais sur 20).

## Conditions proposées pour la production

- Sauvegarde COMPLÈTE avant et après.
- Contrôle en production dans une transaction annulée.
- Empreinte des notifications identique avant et après, hors nouvelles colonnes.

## Retour arrière

- Script : `rollback/0175_notifications_v2_consentements_rollback.sql`.
- **Exporter d'abord le registre des consentements** : c'est une preuve à conserver.
- Les notifications sont conservées.

## Code qui suivra (après le GO)

- Centre des notifications : bouton « Marquer traitée », historique des états, rappels.
- Réglages → Notifications : préférences, et consentements avec cases décochées et texte versionné.
- Brief vocal : lecture des seules notifications autorisées par les préférences.
