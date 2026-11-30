-- Retour arrière de 0151 — Atelier d'une entreprise.
-- Aucune donnée détruite : une table contenant des lignes est CONSERVÉE, accès fermé (politiques retirées, droits
-- révoqués) ; une table vide est supprimée. Les fonctions, déclencheurs, vue et politiques ajoutés sont retirés.
-- Les lignes « atelier.* » de bellaia_permissions (données) sont conservées et deviennent sans effet.
drop trigger if exists trg_atelier_permissions_garde on public.bellaia_permissions;
drop function if exists public.atelier_permissions_garde();
drop function if exists public.atelier_accorder(uuid, uuid, text, timestamptz);
drop function if exists public.atelier_retirer(uuid, uuid, text);
drop view if exists public.atelier_stocks;
do $$
declare t text; p record;
begin
  -- ordre : tables dépendantes d'abord
  foreach t in array array['atelier_preparations','atelier_mouvements','atelier_clients','atelier_achats','atelier_recettes','atelier_ingredients','atelier_fournisseurs'] loop
    if to_regclass('public.' || t) is not null then
      for p in select policyname from pg_policies where schemaname = 'public' and tablename = t loop
        execute format('drop policy if exists %I on public.%I', p.policyname, t);
      end loop;
    end if;
  end loop;
end $$;
do $$
declare t text; vide boolean;
begin
  foreach t in array array['atelier_preparations','atelier_mouvements','atelier_clients','atelier_achats','atelier_recettes','atelier_ingredients','atelier_fournisseurs'] loop
    if to_regclass('public.' || t) is not null then
      execute format('select not exists (select 1 from public.%I)', t) into vide;
      if vide then
        execute format('drop table public.%I cascade', t);
      else
        raise notice '% conservée (données présentes), accès fermé', t;
        execute format('revoke all on public.%I from anon, authenticated', t);
      end if;
    end if;
  end loop;
end $$;
drop function if exists public.atelier_controle_exclusions() cascade;
drop function if exists public.atelier_controle_mouvement() cascade;
drop function if exists public.atelier_meme_entreprise() cascade;
drop function if exists public.atelier_exclusion(text);
drop function if exists public.atelier_peut(uuid, text);
