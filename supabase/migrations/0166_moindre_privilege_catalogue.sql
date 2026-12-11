-- ═══════════════════════════════════════════════════════════
-- 0166 — Moindre privilège sur les tables sources du catalogue (12/12/2026). PRÉPARÉE : bellaia-test seulement ;
-- production sur GO de la fondatrice.
-- Constat (lecture seule, production, 12/12) : les rôles `anon` et `authenticated` détenaient TOUS les droits
-- (SELECT, INSERT, UPDATE, DELETE, TRUNCATE, TRIGGER, REFERENCES) sur stocks, catalogue_produits et
-- catalogue_variantes. Seules les règles de lignes (« false » pour le public) protégeaient les données ;
-- TRUNCATE n'est d'ailleurs PAS soumis aux règles de lignes.
-- Correctif :
--   • anon : plus aucun droit sur ces trois tables (le public lit les projections publiques de 0164) ;
--   • authenticated : retrait de TRUNCATE, TRIGGER, REFERENCES ; SELECT/INSERT/UPDATE/DELETE conservés
--     (la fondatrice gère stocks et catalogue sous ses règles de lignes ; les clientes n'y voient toujours rien).
-- Dépendances vérifiées : aucune vue ni fonction « invoker » lue par le public ne lit ces tables ; la mise à jour
-- des projections, food_produit_commandable et les contrôles de clés étrangères (panier_items → stocks)
-- s'exécutent avec les droits du propriétaire. Effet visible : la boutique numérique /boutique, qui lisait
-- catalogue_produits sans connexion et recevait déjà 0 produit, affiche « fermée » au lieu d'une liste vide.
-- Aucune donnée modifiée. Idempotente. Retour arrière : rollback/0166_moindre_privilege_catalogue_rollback.sql.
-- ═══════════════════════════════════════════════════════════
revoke all on public.stocks, public.catalogue_produits, public.catalogue_variantes from anon;
revoke truncate, trigger, references on public.stocks, public.catalogue_produits, public.catalogue_variantes from authenticated;
