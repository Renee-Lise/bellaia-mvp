-- Scénarios de droits de 0159 sur base jetable (mêmes contrôles que sur bellaia-test). Toute écriture est annulée.
create temp table resultats (n serial, test text, attendu text, obtenu text);
grant all on resultats to authenticated; grant usage, select on sequence resultats_n_seq to authenticated;
create or replace function pg_temp.essai(sql text) returns text language plpgsql as $$
begin begin execute sql; raise exception 'annule'; exception when others then if sqlerrm = 'annule' then return 'autorisé'; end if; return 'refusé'; end; end $$;
do $$ declare fo uuid := 'f0000000-0000-0000-0000-000000000001'; ae uuid := 'e0000000-0000-0000-0000-000000000001'; s uuid := 'e0000000-0000-0000-0000-000000000002'; cl uuid := 'a0000000-0000-0000-0000-000000000001';
  r text[] := '{}'; k int; v text; i uuid; x uuid;
begin
  begin
    perform set_config('request.jwt.claims', json_build_object('sub', ae)::text, true); execute 'set local role authenticated';
    insert into public.editions_idees (titre, source) values ('idée dictée', 'dictee') returning id into i;
    r := r || array['assistante : déposer une idée dictée|autorisé|autorisé'];
    r := r || array['assistante : idée créée « Validé »|refusé|' || pg_temp.essai($q$insert into public.editions_idees (titre, statut) values ('x', 'valide')$q$)];
    update public.editions_idees set statut = 'a_etudier' where id = i; r := r || array['assistante : Idée → À étudier|autorisé|autorisé'];
    r := r || array['assistante : À étudier → À produire|refusé|' || pg_temp.essai(format('update public.editions_idees set statut = %L where id = %L', 'a_produire', i))];
    insert into public.editions_ressources (collection, identifiant, type, statut_production, publication, sha256) values ('lot-essai', 'F-01', 'fiche_pedagogique', 'en_cours', 'publie', 'e1') returning id into x;
    select publication into v from public.editions_ressources where id = x; r := r || array['assistante : dépôt demandé « publié »|brouillon|' || v];
    update public.editions_ressources set statut_production = 'a_valider' where id = x; r := r || array['assistante : En cours → À valider|autorisé|autorisé'];
    r := r || array['assistante : À valider → Validé|refusé|' || pg_temp.essai(format('update public.editions_ressources set statut_production = %L where id = %L', 'valide', x))];
    r := r || array['assistante : publier|refusé|' || pg_temp.essai(format('update public.editions_ressources set publication = %L where id = %L', 'publie', x))];
    r := r || array['assistante : déposer en collection BSH|refusé|' || pg_temp.essai($q$insert into public.editions_ressources (collection, identifiant, type) values ('bsh-edit', 'Y', 'manuscrit')$q$)];
    select count(*) into k from public.editions_ressources where collection ~* 'bsh'; r := r || array['assistante : ressources BSH visibles|0|' || k];
    r := r || array['assistante : fichier dans son dossier|autorisé|' || pg_temp.essai(format('insert into storage.objects (bucket_id, name) values (%L, %L)', 'editions-pedago', ae::text || '/lot/f.pdf'))];
    r := r || array['assistante : fichier dans le dossier d''une autre|refusé|' || pg_temp.essai(format('insert into storage.objects (bucket_id, name) values (%L, %L)', 'editions-pedago', fo::text || '/lot/f.pdf'))];
    execute 'reset role';
    perform set_config('request.jwt.claims', json_build_object('sub', fo)::text, true); execute 'set local role authenticated';
    select count(*) into k from public.editions_idees where id = i; r := r || array['fondatrice : voit l''idée de l''assistante|1|' || k];
    update public.editions_idees set statut = 'a_produire' where id = i;
    update public.editions_ressources set statut_production = 'valide' where id = x; update public.editions_ressources set statut_production = 'pret_publier' where id = x;
    update public.editions_ressources set statut_production = 'publie', publication = 'publie' where id = x; r := r || array['fondatrice : circuit jusqu''à Publié|autorisé|autorisé'];
    r := r || array['fondatrice : saut hors circuit|refusé|' || pg_temp.essai(format('update public.editions_idees set statut = %L where id = %L', 'publie', i))];
    select jsonb_array_length(historique) into k from public.editions_idees where id = i; r := r || array['historique de l''idée|2|' || k];
    insert into public.bellaia_missions (pole, type, titre, assigne_a) values ('STUDIO', 'creation', 'Éditions : essai', ae) returning id into x;
    update public.editions_idees set mission_id = x where id = i; r := r || array['fondatrice : idée reliée à une mission|autorisé|autorisé'];
    execute 'reset role';
    foreach x in array array[s, cl] loop
      perform set_config('request.jwt.claims', json_build_object('sub', x)::text, true); execute 'set local role authenticated';
      select count(*) into k from public.editions_idees; r := r || array[(case when x = s then 'sans permission' else 'cliente' end) || ' : idées visibles|0|' || k];
      r := r || array[(case when x = s then 'sans permission' else 'cliente' end) || ' : créer une idée|refusé|' || pg_temp.essai($q$insert into public.editions_idees (titre) values ('z')$q$)];
      select count(*) into k from public.editions_ressources; r := r || array[(case when x = s then 'sans permission' else 'cliente' end) || ' : ressources visibles|0|' || k];
      execute 'reset role';
    end loop;
    raise exception 'annule';
  exception when others then if sqlerrm <> 'annule' then r := r || array['erreur inattendue|—|' || sqlerrm]; end if; end;
  for k in 1 .. coalesce(array_length(r, 1), 0) loop insert into resultats (test, attendu, obtenu) values (split_part(r[k], '|', 1), split_part(r[k], '|', 2), split_part(r[k], '|', 3)); end loop;
end $$;
select (case when attendu = obtenu then 'OK  ' else 'ÉCHEC' end) || ' ' || test || ' : ' || obtenu from resultats order by n;
select 'BILAN ' || count(*) filter (where attendu = obtenu) || '/' || count(*) from resultats;
