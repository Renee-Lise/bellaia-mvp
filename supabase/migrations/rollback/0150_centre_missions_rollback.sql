-- Retour arrière de 0150 — Centre de missions.
-- Les colonnes ajoutées sont CONSERVÉES (données saisies entre-temps : preuves, responsables, identifiants) ;
-- les statuts ajoutés reviennent aux statuts d'origine (sans_objet → fait, archive → fait) en le notant dans l'historique,
-- puis la contrainte d'origine est rétablie. La table des rapports n'est supprimée que si elle est vide.
drop trigger if exists trg_bellaia_actions_historiser on public.bellaia_actions;
drop function if exists public.bellaia_actions_historiser();
drop policy if exists actions_responsable_lecture on public.bellaia_actions;
update public.bellaia_actions
   set historique = coalesce(historique, '[]'::jsonb) || jsonb_build_array(jsonb_build_object('le', now(), 'note', 'retour arrière 0150 : statut ' || statut || ' ramené à fait')),
       statut = 'fait'
 where statut in ('sans_objet', 'archive');
alter table public.bellaia_actions drop constraint if exists bellaia_actions_statut_check;
alter table public.bellaia_actions add constraint bellaia_actions_statut_check check (statut = any (array['a_faire','en_cours','fait','reporte']));
alter table public.bellaia_actions drop constraint if exists bellaia_actions_operationnel_preuve;
alter table public.bellaia_actions alter column identifiant drop default;
do $$ begin
  if to_regclass('public.bellaia_rapports') is not null then
    if exists (select 1 from public.bellaia_rapports) then
      raise notice 'bellaia_rapports conservée (données présentes), accès fermé';
      execute 'drop policy if exists rapports_fondatrice on public.bellaia_rapports';
      execute 'revoke all on public.bellaia_rapports from anon, authenticated';
    else
      drop table public.bellaia_rapports;
    end if;
  end if;
end $$;
