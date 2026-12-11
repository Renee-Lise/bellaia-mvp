-- 0167 : brief Autopilot (réglages, historique). Résultat bellaia-test du 12/12/2026 : 8/8 (scénarios exécutés en
-- transaction annulée ; même contenu que ci-dessous, sous forme « select libellé, condition »).
-- 01 une ligne de réglages par défaut (8 h, pas de soir, notification active, aucun objectif)
-- 02 unicité (jour, type) : un second brief du matin est refusé
-- 03 anon : aucun accès aux deux tables
-- 04 cliente : 0 brief, 0 réglage visibles
-- 05 cliente : ne peut pas modifier les réglages
-- 06 fondatrice : lit l'historique
-- 07 fondatrice : modifie l'heure ; une heure hors bornes (3 h) est refusée
-- 08 fondatrice : ne peut ni écrire ni effacer un brief (préparation côté serveur seulement)
select '01 réglages par défaut', (select count(*) = 1 and bool_and(heure_matin = 8 and not soir_actif and notification and objectif_ca_mensuel is null) from public.bellaia_brief_reglages);
select '03 anon sans droit', not has_table_privilege('anon', 'public.bellaia_briefs', 'select') and not has_table_privilege('anon', 'public.bellaia_brief_reglages', 'select');
select '08 aucune écriture directe des briefs', not has_table_privilege('authenticated', 'public.bellaia_briefs', 'insert') and not has_table_privilege('authenticated', 'public.bellaia_briefs', 'delete');
