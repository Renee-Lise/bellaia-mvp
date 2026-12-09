-- Retour arrière de 0159 (atelier pédagogique). À n'exécuter qu'après export des idées et des colonnes ajoutées
-- si elles contiennent des données utiles (la table editions_idees et les colonnes ajoutées sont supprimées).
-- Le compartiment editions-pedago n'est supprimé que s'il est vide (les fichiers ne sont jamais effacés ici).
drop policy if exists pedago_deposer on storage.objects;
drop policy if exists pedago_lire on storage.objects;
drop policy if exists pedago_supprimer on storage.objects;
do $$ begin
  if not exists (select 1 from storage.objects where bucket_id = 'editions-pedago') then delete from storage.buckets where id = 'editions-pedago'; end if;
end $$;
drop policy if exists ressources_assistante_lire on public.editions_ressources;
drop policy if exists ressources_assistante_deposer on public.editions_ressources;
drop policy if exists ressources_assistante_modifier on public.editions_ressources;
drop trigger if exists editions_ressources_garde_circuit on public.editions_ressources;
drop function if exists public.editions_ressources_garde_circuit();
drop index if exists public.editions_ressources_sha_idx;
drop index if exists public.editions_ressources_classement_idx;
alter table public.editions_ressources drop constraint if exists editions_ressources_statut_production_check;
alter table public.editions_ressources drop column if exists titre, drop column if exists matiere, drop column if exists competence,
  drop column if exists cycle, drop column if exists thematique, drop column if exists type_support, drop column if exists statut_production,
  drop column if exists apercu_chemin, drop column if exists original_id, drop column if exists page, drop column if exists source_url,
  drop column if exists classement, drop column if exists depose_par;
drop table if exists public.editions_idees;
drop function if exists public.editions_idees_garde();
drop function if exists public.atelier_transition_permise(text, text, boolean);
