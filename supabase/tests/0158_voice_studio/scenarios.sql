-- 0158 : Bellaïa Voice Studio (comptes et ouvrages FICTIFS). Chaque ligne doit afficher « t ».
-- F = fondatrice ; A = assistante éditoriale (dictée + brouillons) ; B = assistante (dictée seule) ; X = compte sans permission.
\set F '00000000-0000-0000-0000-0000000000f1'
\set A '00000000-0000-0000-0000-00000000e001'
\set B '00000000-0000-0000-0000-00000000e002'
\set X '00000000-0000-0000-0000-00000000d001'
\set TJ '00000000-0000-0000-0000-0000000007a1'
\set TA '00000000-0000-0000-0000-0000000007a2'
\set SA '00000000-0000-0000-0000-00000000aa01'
\set SB '00000000-0000-0000-0000-00000000bb01'
\set SV '00000000-0000-0000-0000-00000000aa02'
create or replace function pg_temp.admin(q text) returns text language plpgsql as $$
begin execute q; return 'accepté'; exception when others then return 'refusé'; end $$;
create or replace function pg_temp.maj(sub text, q text) returns int language plpgsql as $$
declare n int; begin perform set_config('request.jwt.claims', json_build_object('sub', sub)::text, true); execute 'set local role authenticated'; execute 'with u as (' || q || ' returning 1) select count(*) from u' into n; execute 'reset role'; return n;
exception when others then execute 'reset role'; return -1; end $$;

insert into auth.users (id, email) values (:'F', 'fondatrice@exemple.invalid'), (:'A', 'assistante.a@exemple.invalid'), (:'B', 'assistante.b@exemple.invalid'), (:'X', 'sansdroit@exemple.invalid') on conflict do nothing;
insert into public.profiles (id, prenom, role, statut) values (:'F', 'Fondatrice', 'fondatrice', 'actif'), (:'A', 'Assistante A', 'assistante', 'actif'), (:'B', 'Assistante B', 'assistante', 'actif'), (:'X', 'Sans droit', 'cliente', 'actif') on conflict do nothing;
-- Sur la structure complète, un déclencheur crée le profil (rôle « cliente ») et un verrou empêche de changer le rôle :
-- dans cette transaction de TEST (annulée à la fin), le verrou est suspendu pour donner leur rôle aux comptes fictifs.
do $$ begin if exists (select 1 from pg_trigger where tgname = 'verrouiller_champs_sensibles_profiles') then execute 'alter table public.profiles disable trigger verrouiller_champs_sensibles_profiles'; end if; end $$;
update public.profiles set role = v.role, statut = 'actif' from (values (:'F'::uuid, 'fondatrice'), (:'A'::uuid, 'assistante'), (:'B'::uuid, 'assistante'), (:'X'::uuid, 'cliente')) v(id, role) where profiles.id = v.id;
do $$ begin if exists (select 1 from pg_trigger where tgname = 'verrouiller_champs_sensibles_profiles') then execute 'alter table public.profiles enable trigger verrouiller_champs_sensibles_profiles'; end if; end $$;
insert into public.bellaia_permissions (user_id, permission, univers) values (:'A', 'editions.voix.dicter', 'EDITIONS'), (:'A', 'editions.brouillons.modifier', 'EDITIONS'), (:'B', 'editions.voix.dicter', 'EDITIONS'), (:'X', 'food.consulter', 'FOOD');
-- Simulation d'un élargissement FUTUR de l'espace des tomes (production : jeunesse, editions) pour éprouver la liste blanche.
alter table public.histoires_tomes drop constraint if exists histoires_tomes_espace_check;
-- Colonnes obligatoires de la structure réelle (identifiant, numéro, collection) renseignées pour que le script tourne
-- aussi bien sur la réplique minimale que sur la structure complète (bellaia-test).
insert into public.histoires_tomes (id, titre, espace, identifiant, numero, collection, collection_titre) values
  (:'TJ', 'Tome jeunesse fictif', 'jeunesse', 'test-0158-tj', 9901, 'test', 'Collection de test'),
  (:'TA', 'Tome adulte fictif', 'after_dark', 'test-0158-ta', 9902, 'test', 'Collection de test') on conflict do nothing;

select '01 l''assistante (dictée) crée sa session', pg_temp.essai(:'A', format($q$insert into editorial_sessions_voix (id, titre, type, versions) values (%L, 'Histoire fictive', 'histoire', '[{"couche":"original","texte":"il était une fois"}]')$q$, :'SA')) = 'accepté'
union all select '02 un compte sans la permission ne crée rien', pg_temp.essai(:'X', $q$insert into editorial_sessions_voix (titre) values ('X')$q$) = 'refusé'
union all select '03 personne ne crée une session au nom d''une autre', pg_temp.essai(:'A', format($q$insert into editorial_sessions_voix (auteur, titre) values (%L, 'usurpation')$q$, :'B')) = 'refusé'
union all select '04 l''assistante B crée sa propre session', pg_temp.essai(:'B', format($q$insert into editorial_sessions_voix (id, titre) values (%L, 'Fiche B')$q$, :'SB')) = 'accepté'
union all select '05 A ne voit pas la session de B', pg_temp.compte(:'A', format('select count(*) from editorial_sessions_voix where id = %L', :'SB')) = 0
union all select '06 A voit la sienne', pg_temp.compte(:'A', format('select count(*) from editorial_sessions_voix where id = %L', :'SA')) = 1
union all select '07 la fondatrice voit tout', pg_temp.compte(:'F', 'select count(*) from editorial_sessions_voix') = 2
union all select '08 visiteur (anon) : aucun accès', pg_temp.compte_anon('select count(*) from editorial_sessions_voix') = -1
union all select '09 A ajoute une version (ajout seul)', pg_temp.maj(:'A', format($q$update editorial_sessions_voix set versions = versions || '[{"couche":"corrige","texte":"Il était une fois."}]' where id = %L$q$, :'SA')) = 1
union all select '10 A ne remplace pas la transcription originale', pg_temp.maj(:'A', format($q$update editorial_sessions_voix set versions = jsonb_set(versions, '{0,texte}', '"autre chose"') where id = %L$q$, :'SA')) = -1
union all select '11 A ne supprime pas une version', pg_temp.maj(:'A', format($q$update editorial_sessions_voix set versions = versions - 0 where id = %L$q$, :'SA')) = -1
union all select '12 A ne crée pas de version validée', pg_temp.maj(:'A', format($q$update editorial_sessions_voix set versions = versions || '[{"couche":"valide","texte":"x"}]' where id = %L$q$, :'SA')) = -1
union all select '13 A transmet pour validation', pg_temp.maj(:'A', format($q$update editorial_sessions_voix set statut = 'transmis' where id = %L$q$, :'SA')) = 1
union all select '14 A ne se valide pas elle-même', pg_temp.maj(:'A', format($q$update editorial_sessions_voix set statut = 'valide' where id = %L$q$, :'SA')) = -1
union all select '15 A ne demande pas de corrections à sa place', pg_temp.maj(:'A', format($q$update editorial_sessions_voix set statut = 'corrections_demandees' where id = %L$q$, :'SA')) = -1
union all select '16 la fondatrice demande des corrections', pg_temp.maj(:'F', format($q$update editorial_sessions_voix set statut = 'corrections_demandees' where id = %L$q$, :'SA')) = 1
union all select '17 A corrige et ajoute une version', pg_temp.maj(:'A', format($q$update editorial_sessions_voix set statut = 'corrige', versions = versions || '[{"couche":"corrige","texte":"Version 2."}]' where id = %L$q$, :'SA')) = 1
union all select '18 B (sans « modifier ses brouillons ») ne modifie rien', pg_temp.maj(:'B', format($q$update editorial_sessions_voix set titre = 'modifié' where id = %L$q$, :'SB')) = 0
union all select '19 A ne modifie pas la session de B', pg_temp.maj(:'A', format($q$update editorial_sessions_voix set titre = 'pirate' where id = %L$q$, :'SB')) = 0
union all select '20 isolation : aucun ouvrage adulte rattaché', pg_temp.maj(:'A', format($q$update editorial_sessions_voix set tome_id = %L where id = %L$q$, :'TA', :'SA')) = -1
union all select '20b un ouvrage inexistant n''est pas rattaché', pg_temp.maj(:'A', format($q$update editorial_sessions_voix set tome_id = gen_random_uuid() where id = %L$q$, :'SA')) = -1
union all select '21 rattachement à un ouvrage jeunesse accepté', pg_temp.maj(:'A', format($q$update editorial_sessions_voix set tome_id = %L where id = %L$q$, :'TJ', :'SA')) = 1
union all select '22 espace adulte refusé par la contrainte', pg_temp.essai(:'A', $q$insert into editorial_sessions_voix (titre, espace) values ('adulte', 'after_dark')$q$) = 'refusé'
union all select '23 l''autrice ne change pas', pg_temp.maj(:'F', format($q$update editorial_sessions_voix set auteur = %L where id = %L$q$, :'B', :'SA')) = -1
union all select '24 la fondatrice valide (version validée + statut)', pg_temp.maj(:'F', format($q$update editorial_sessions_voix set statut = 'transmis' where id = %L$q$, :'SA')) = 1 and pg_temp.maj(:'F', format($q$update editorial_sessions_voix set statut = 'valide', versions = versions || '[{"couche":"valide","texte":"Version 2."}]' where id = %L$q$, :'SA')) = 1
union all select '25 production validée : A ne la modifie plus', pg_temp.maj(:'A', format($q$update editorial_sessions_voix set titre = 'après validation' where id = %L$q$, :'SA')) = -1
union all select '26 production validée : A ne la supprime pas', pg_temp.maj(:'A', format($q$delete from editorial_sessions_voix where id = %L$q$, :'SA')) = 0
union all select '27 A supprime une session non validée (enregistrement original compris)', pg_temp.essai(:'A', format($q$insert into editorial_sessions_voix (id, titre) values (%L, 'à jeter')$q$, :'SV')) = 'accepté' and pg_temp.maj(:'A', format($q$delete from editorial_sessions_voix where id = %L$q$, :'SV')) = 1
-- Compartiment audio privé
union all select '28 compartiment voix-prive : privé, audio seulement, 50 Mo', (select public = false and file_size_limit::text = '52428800' and 'audio/mp4' = any(allowed_mime_types::text::text[]) and not ('image/png' = any(allowed_mime_types::text::text[])) from storage.buckets where id = 'voix-prive')
union all select '29 A dépose dans SON dossier', pg_temp.essai(:'A', format($q$insert into storage.objects (bucket_id, name) values ('voix-prive', %L)$q$, :'A' || '/s1/dictee.m4a')) = 'accepté'
union all select '30 A ne dépose pas dans le dossier de B', pg_temp.essai(:'A', format($q$insert into storage.objects (bucket_id, name) values ('voix-prive', %L)$q$, :'B' || '/s1/x.m4a')) = 'refusé'
union all select '31 un compte sans permission ne dépose rien', pg_temp.essai(:'X', format($q$insert into storage.objects (bucket_id, name) values ('voix-prive', %L)$q$, :'X' || '/x.m4a')) = 'refusé'
union all select '32 B n''écoute pas les enregistrements de A', pg_temp.compte(:'B', $q$select count(*) from storage.objects where bucket_id = 'voix-prive'$q$) = 0
union all select '33 la fondatrice écoute les enregistrements', pg_temp.compte(:'F', $q$select count(*) from storage.objects where bucket_id = 'voix-prive'$q$) = 1
union all select '34 visiteur : aucun accès au compartiment', pg_temp.compte_anon($q$select count(*) from storage.objects where bucket_id = 'voix-prive'$q$) in (-1, 0)
union all select '15b A ne se publie pas ni ne s''archive', pg_temp.maj(:'A', format($q$update editorial_sessions_voix set statut = 'publie' where id = %L$q$, :'SB')) <= 0 and pg_temp.maj(:'A', format($q$update editorial_sessions_voix set statut = 'archive' where id = %L$q$, :'SA')) = -1
union all select '15c statut hors circuit refusé', pg_temp.essai(:'A', $q$insert into editorial_sessions_voix (titre, statut) values ('x', 'a_valider')$q$) = 'refusé'
union all select '35 aucun droit pour anon sur la table', (select count(*) from information_schema.role_table_grants where table_name = 'editorial_sessions_voix' and grantee = 'anon') = 0
union all select '36 RLS active', (select relrowsecurity from pg_class where oid = 'public.editorial_sessions_voix'::regclass);
