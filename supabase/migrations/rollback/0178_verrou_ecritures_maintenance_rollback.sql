-- Retour arrière de 0178 : retire le déclencheur de verrou de toutes les tables, puis les fonctions et la table de
-- correspondance. Aucune donnée métier n'est touchée. Après ce script, seules les règles de navigation (middleware) restent.
begin;
do $$ declare t record; begin
  for t in select event_object_table as nom from information_schema.triggers
           where trigger_schema = 'public' and trigger_name = 'bellaia_verrou_maintenance' group by event_object_table loop
    execute format('drop trigger if exists bellaia_verrou_maintenance on public.%I', t.nom);
  end loop;
end $$;
drop function if exists public.bellaia_verrou_maintenance();
drop function if exists public.disponibilite_ecriture_refusee(text, text);
drop function if exists public.disponibilite_regle_active(jsonb);
drop table if exists public.bellaia_disponibilite_tables;
alter table public.bellaia_disponibilite drop column if exists verrou_actif;
commit;
