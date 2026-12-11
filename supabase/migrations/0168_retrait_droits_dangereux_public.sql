-- ═══════════════════════════════════════════════════════════
-- 0168 — Sous-lot A2-11 : retrait des droits dangereux sur tout le schéma public (PRÉPARÉE, bellaia-test seulement ;
-- production uniquement sur GO distinct de la fondatrice).
-- Constat : audit lecture seule du 11/12/2026 (détails dans le dossier privé de la fondatrice, jamais dans ce dépôt).
-- Correctif : retrait de TRUNCATE, TRIGGER et REFERENCES pour anon et authenticated sur toutes les tables, vues et
-- vues matérialisées du schéma public, et dans les privilèges par défaut de postgres. Ces droits ne servent qu'à
-- vider une table ou à créer déclencheurs et clés étrangères (opérations d'administration, jamais faites par
-- l'application avec ces rôles). SELECT/INSERT/UPDATE/DELETE restent inchangés (sous-lot ultérieur, table par table).
-- Aucune donnée modifiée. Idempotente. Retour arrière sûr : rollback/0168_… (ne réintroduit aucun de ces droits).
-- ═══════════════════════════════════════════════════════════
do $$
declare t record;
begin
  for t in
    select format('%I.%I', n.nspname, c.relname) as nom
    from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind in ('r','p','v','m','f')
  loop
    execute format('revoke truncate, trigger, references on %s from anon, authenticated', t.nom);
  end loop;
end $$;

alter default privileges for role postgres in schema public revoke truncate, trigger, references on tables from anon, authenticated;
