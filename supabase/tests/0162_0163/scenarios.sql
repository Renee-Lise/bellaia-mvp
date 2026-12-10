-- Scénarios 0162 (mémoire) et 0163 (jeux) sur base jetable, données FICTIVES. Chaque scénario affiche OK ou ÉCHEC.
\set ON_ERROR_STOP 0
create or replace function pg_temp.en(sub text) returns void language plpgsql as $$ begin
  perform set_config('request.jwt.claims', json_build_object('sub', sub, 'role', 'authenticated')::text, false); end $$;
create or replace function pg_temp.ok(nom text, cond boolean) returns void language plpgsql as $$ begin raise notice '% %', case when cond then 'OK   ' else 'ÉCHEC' end, nom; end $$;
create or replace function pg_temp.refus(nom text, sql text) returns void language plpgsql as $$ begin
  begin execute sql; raise notice 'ÉCHEC %', nom; exception when others then raise notice 'OK    %', nom; end; end $$;
reset role;
insert into public.profiles (id, prenom, role) values ('00000000-0000-0000-0000-0000000000f0', 'F', 'fondatrice'), ('00000000-0000-0000-0000-0000000000a1', 'A', 'assistante') on conflict do nothing;
insert into public.jeux_ressources (id, nom, version, public, contenu, empreinte, taille) values ('ticode_guyane', 'Ti-Code Guyane', 'V3', 'jeunesse', '<!doctype html><title>x</title>', repeat('a', 64), 30);
grant usage on schema public to authenticated, anon;
-- Mémoire
select pg_temp.en('00000000-0000-0000-0000-0000000000f0'); set role authenticated;
insert into public.bellaia_memoire (nature, texte, pole) values ('preference', 'Rendez-vous le matin', null), ('proposition', 'Ouvrir le dimanche', 'FOOD');
select pg_temp.ok('fondatrice : 2 souvenirs, propriétaire = elle', (select count(*) = 2 and bool_and(proprietaire = '00000000-0000-0000-0000-0000000000f0') from public.bellaia_memoire));
select pg_temp.refus('nature inconnue refusée', $q$insert into public.bellaia_memoire (nature, texte) values ('rumeur', 'x')$q$);
select pg_temp.refus('texte vide refusé', $q$insert into public.bellaia_memoire (nature, texte) values ('fait', '   ')$q$);
select pg_temp.refus('impossible d''écrire au nom d''une autre personne', $q$insert into public.bellaia_memoire (proprietaire, nature, texte) values ('00000000-0000-0000-0000-0000000000a1', 'fait', 'x')$q$);
update public.bellaia_memoire set nature = 'decision' where texte = 'Ouvrir le dimanche';
select pg_temp.ok('correction de nature par la propriétaire, horodatée', (select nature = 'decision' and modifie_le is not null from public.bellaia_memoire where texte = 'Ouvrir le dimanche'));
update public.bellaia_memoire set proprietaire = '00000000-0000-0000-0000-0000000000a1' where texte = 'Ouvrir le dimanche';
select pg_temp.ok('la propriétaire ne peut pas être changée', (select count(*) = 2 from public.bellaia_memoire));
reset role; select pg_temp.en('00000000-0000-0000-0000-0000000000a1'); set role authenticated;
select pg_temp.ok('assistante : ne voit rien de la mémoire de la fondatrice', (select count(*) = 0 from public.bellaia_memoire));
delete from public.bellaia_memoire;
reset role; select pg_temp.ok('assistante : ne peut rien supprimer chez la fondatrice', (select count(*) = 2 from public.bellaia_memoire));
set role anon; select pg_temp.refus('visiteur anonyme : aucun accès à la mémoire', $q$select count(*) from public.bellaia_memoire$q$); reset role;
select pg_temp.en('00000000-0000-0000-0000-0000000000f0'); set role authenticated;
delete from public.bellaia_memoire where texte = 'Rendez-vous le matin';
select pg_temp.ok('suppression par la propriétaire', (select count(*) = 1 from public.bellaia_memoire));
-- Jeux
select pg_temp.ok('fondatrice : lit le jeu', (select count(*) = 1 from public.jeux_ressources));
select pg_temp.refus('fondatrice : ne peut pas modifier le jeu (chargement par le dépôt privé seulement)', $q$update public.jeux_ressources set nom = 'x'$q$);
reset role; select pg_temp.en('00000000-0000-0000-0000-0000000000a1'); set role authenticated;
select pg_temp.ok('assistante : ne lit pas les jeux non ouverts', (select count(*) = 0 from public.jeux_ressources));
set role anon; select pg_temp.refus('visiteur anonyme : aucun accès aux jeux', $q$select count(*) from public.jeux_ressources$q$); reset role;
