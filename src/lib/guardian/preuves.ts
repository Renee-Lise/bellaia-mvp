// Bellaïa Guardian : preuves des interventions de sécurité (liens vers les journaux privés, aucune donnée sensible).
// Une preuve documente un travail exécuté ET contrôlé ; une autorisation seule n'en est pas une.
export type PreuveSecurite = { cle: string; titre: string; date: string; autorisation: string; execution: string; controle: string; liens: { libelle: string; url: string }[] };
const RUNS = "https://github.com/Renee-Lise/bellaia-sauvegardes/actions/runs/";
export const PREUVES_SECURITE: PreuveSecurite[] = [
  { cle: "a2_11", titre: "A2-11 : retrait des droits dangereux (migration 0168)", date: "2026-12-12",
    autorisation: "GO de la fondatrice du 12/12/2026, sous conditions (sauvegarde vérifiée avant et après, aucun test destructif).",
    execution: "TRUNCATE, TRIGGER et REFERENCES retirés à anon et authenticated sur tout le schéma public (0 restant) ; droits par défaut des futures tables sécurisés (rôle postgres).",
    controle: "Droits de lecture et d'écriture inchangés ; accès cliente, partenaire et fondatrice conformes ; aucune nouvelle alerte Supabase. Sauvegardes avant et après COMPLET (232/232 tables, 26/26 tables d'authentification, 44/44 règles de stockage), journaux vérifiés indépendamment par la fondatrice.",
    liens: [{ libelle: "Sauvegarde avant (COMPLET)", url: RUNS + "48905891698" }, { libelle: "Sauvegarde après (COMPLET)", url: RUNS + "48907248105" }] },
];
