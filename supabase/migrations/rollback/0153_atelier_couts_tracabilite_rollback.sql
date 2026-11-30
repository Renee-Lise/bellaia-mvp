-- Retour arrière de 0153 (coûts, traçabilité, lignes de commandes directes).
-- Tables vides : supprimées. Tables avec données : CONSERVÉES, accès fermé (politiques retirées, droits révoqués).
-- Colonnes ajoutées aux recettes : supprimées seulement si elles ne portent aucune donnée ; sinon conservées.
drop trigger if exists trg_atelier_achats_reception on public.atelier_achats;
drop trigger if exists trg_atelier_recettes_prix on public.atelier_recettes;
drop function if exists public.atelier_reception_achat();
drop function if exists public.atelier_controle_prix();
drop function if exists public.atelier_rappel_lot(uuid, uuid);
drop index if exists public.atelier_mouvements_entree_achat_unique;
do $$ declare t text; plein boolean; dep boolean; p record; begin
  -- enfants d'abord : une table vide encore référencée par une table conservée est conservée elle aussi
  foreach t in array array['atelier_commande_lignes','atelier_lots_composition','atelier_temperatures','atelier_lots_production','atelier_lots','atelier_parametres'] loop
    if to_regclass('public.' || t) is null then continue; end if;
    execute format('select exists (select 1 from public.%I)', t) into plein;
    select exists (select 1 from pg_constraint c where c.contype = 'f' and c.confrelid = ('public.' || t)::regclass and c.conrelid <> c.confrelid) into dep;
    if not plein and not dep then
      execute format('drop table public.%I', t);
    else
      raise notice '% conservée (données présentes ou référencée), accès fermé', t;
      for p in select policyname from pg_policies where schemaname = 'public' and tablename = t loop execute format('drop policy %I on public.%I', p.policyname, t); end loop;
      execute format('revoke all on public.%I from anon, authenticated', t);
    end if;
  end loop;
end $$;
do $$ declare c text; plein boolean; begin
  foreach c in array array['temps_minutes','emballage_centimes_par_unite','energie_centimes_par_fournee','prix_vente_centimes','prix_vente_valide_le','prix_vente_valide_par'] loop
    if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'atelier_recettes' and column_name = c) then
      execute format('select exists (select 1 from public.atelier_recettes where %I is not null)', c) into plein;
      if not plein then execute format('alter table public.atelier_recettes drop column %I', c); else raise notice 'colonne % conservée (données présentes)', c; end if;
    end if;
  end loop;
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'atelier_recettes' and column_name = 'prix_vente_valide')
     and not exists (select 1 from public.atelier_recettes where prix_vente_valide) then
    alter table public.atelier_recettes drop column prix_vente_valide;
  end if;
end $$;
do $$ begin alter table public.atelier_preparations drop constraint if exists atelier_preparations_id_org_unique; exception when dependent_objects_still_exist then raise notice 'contrainte conservée (lots de production conservés)'; end $$;
drop function if exists public.atelier_est_dirigeante(uuid);
