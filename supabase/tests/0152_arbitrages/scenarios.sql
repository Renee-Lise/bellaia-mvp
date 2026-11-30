-- 0152 : arbitrages éditoriaux (comptes et textes FICTIFS). Chaque ligne doit afficher « t ».
\set F '00000000-0000-0000-0000-0000000000f1'
\set S '00000000-0000-0000-0000-00000000c152'
\set X '00000000-0000-0000-0000-00000000c153'
create or replace function pg_temp.admin(q text) returns text language plpgsql as $$ begin execute q; return 'accepté'; exception when others then return 'refusé'; end $$;
insert into auth.users (id, email) values (:'S', 'studio152@exemple.invalid'), (:'X', 'autre152@exemple.invalid') on conflict do nothing;
insert into public.bellaia_permissions (user_id, permission, univers) values (:'S', 'secret_stories.studio', 'BSH');
insert into public.ss_oeuvres (id, titre) values ('00000000-0000-0000-0000-0000000e0152', 'Œuvre fictive 0152');
select pg_temp.essai(:'F', $q$insert into ss_arbitrages (id, oeuvre_id, sujet, options) values ('00000000-0000-0000-0000-0000000a0152', '00000000-0000-0000-0000-0000000e0152', 'Ordre de deux scènes (fictif)', '[{"cle":"A","libelle":"Version A","texte":"Texte fictif A"},{"cle":"B","libelle":"Version B","texte":"Texte fictif B"}]')$q$) as creation \gset
select pg_temp.essai(:'X', $q$insert into ss_arbitrages (oeuvre_id, sujet, options) values ('00000000-0000-0000-0000-0000000e0152', 'Intrus', '[]')$q$) as intrus \gset
select set_config('request.jwt.claims', '{}', false) is not null as _r1 \gset
select pg_temp.essai(:'F', $q$update ss_arbitrages set decision = 'Z' where id = '00000000-0000-0000-0000-0000000a0152'$q$) as decision_inconnue \gset
select pg_temp.essai(:'F', $q$update ss_arbitrages set statut = 'tranche' where id = '00000000-0000-0000-0000-0000000a0152'$q$) as tranche_sans_decision \gset
select pg_temp.essai(:'F', $q$update ss_arbitrages set options = '[{"cle":"A","libelle":"Version A","texte":"Texte fictif A"}]' where id = '00000000-0000-0000-0000-0000000a0152'$q$) as suppression_option \gset
select pg_temp.essai(:'S', $q$update ss_arbitrages set options = options || '[{"cle":"C","libelle":"Version C","texte":"Texte fictif C"}]' where id = '00000000-0000-0000-0000-0000000a0152'$q$) as ajout_option \gset
select pg_temp.essai(:'F', $q$update ss_arbitrages set statut = 'tranche', decision = 'B', justification = 'Choix fictif' where id = '00000000-0000-0000-0000-0000000a0152'$q$) as tranche \gset
select set_config('request.jwt.claims', '{}', false) is not null as _r2 \gset
select jsonb_array_length(options) as nb_options, jsonb_array_length(historique) as nb_hist, (decide_le is not null) as date_decision, decision as retenue from ss_arbitrages where id = '00000000-0000-0000-0000-0000000a0152' \gset
select pg_temp.essai(:'F', $q$insert into ss_arbitrages (oeuvre_id, sujet, options, statut, decision, decide_le) values ('00000000-0000-0000-0000-0000000e0152', 'Une seule version', '[{"cle":"A"}]', 'tranche', 'A', now())$q$) as une_seule \gset
select set_config('request.jwt.claims', '{}', false) is not null as _r3 \gset
select '01 la fondatrice crée un arbitrage à deux versions', :'creation' = 'accepté'
union all select '02 compte sans permission studio : création refusée', :'intrus' = 'refusé'
union all select '03 compte sans permission studio : aucune lecture', pg_temp.compte(:'X', 'select count(*) from ss_arbitrages') = 0
union all select '04 visiteur anonyme : aucune lecture', pg_temp.compte_anon('select count(*) from ss_arbitrages') <= 0
union all select '05 personne autorisée au studio : lecture', pg_temp.compte(:'S', 'select count(*) from ss_arbitrages') = 1
union all select '06 décision vers une version inexistante : refusée', :'decision_inconnue' = 'refusé'
union all select '07 « tranché » sans décision : refusé', :'tranche_sans_decision' = 'refusé'
union all select '08 suppression d''une version concurrente : refusée', :'suppression_option' = 'refusé'
union all select '09 ajout d''une version : accepté', :'ajout_option' = 'accepté'
union all select '10 arbitrage tranché : décision B, toutes les versions conservées (3)', :'tranche' = 'accepté' and :'retenue' = 'B' and :nb_options = 3
union all select '11 décision datée et historisée', :'date_decision' = 't' and :nb_hist >= 1
union all select '12 une seule version : arbitrage tranché refusé', :'une_seule' = 'refusé';
