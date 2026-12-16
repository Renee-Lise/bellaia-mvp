  -- Les tables d'essai sont créées AVANT 0178 (voir préambule) et reçoivent donc le déclencheur.
  -- Comptes fictifs de bellaia-test : fondatrice cddc…, cliente 7174…, partenaire b0a4…, assistante 9eb6…
  insert into public.bellaia_roles(user_id, role, statut) values ('717451c1-4d2b-41a7-a5ea-f8f25b53d3b4', 'prestataire', 'actif');  -- cliente + prestataire
  -- A. configuration ouverte : une cliente écrit partout
  perform set_config('request.jwt.claims', json_build_object('sub','c1b65cc2-53e8-4c31-86f6-c0e4285a469b','role','authenticated')::text, true); perform set_config('request.jwt.claim.role', 'authenticated', true); perform set_config('request.jwt.claim.sub', 'c1b65cc2-53e8-4c31-86f6-c0e4285a469b', true);
  execute 'set local role authenticated';
  insert into public.essai_commandes(x) values (1); insert into public.bsh_essai_salons(x) values (1); insert into public.essai_libre(x) values (1);
  r := r || text 'A ouvert : écritures permises OK';
  execute 'reset role';
  -- B. fonctionnalité « commandes » fermée
  perform set_config('request.jwt.claims', json_build_object('sub','cddc9e66-6e0f-4cd9-b7ba-b7d2b4c823d7','role','authenticated')::text, true); perform set_config('request.jwt.claim.sub', 'cddc9e66-6e0f-4cd9-b7ba-b7d2b4c823d7', true);
  update public.bellaia_disponibilite set config = config || '{"fonctions":{"commandes":{"mode":"ferme"}}}' where id = 1;
  perform set_config('request.jwt.claims', json_build_object('sub','c1b65cc2-53e8-4c31-86f6-c0e4285a469b','role','authenticated')::text, true); perform set_config('request.jwt.claim.sub', 'c1b65cc2-53e8-4c31-86f6-c0e4285a469b', true);
  execute 'set local role authenticated';
  insert into public.essai_commandes(x) values (11); r := r || text 'A2 fermeture enregistrée mais verrou désactivé : rien n''est bloqué OK';
  begin update public.bellaia_disponibilite set verrou_actif = true where id = 1; get diagnostics n = row_count; r := r || ('A3 une cliente active le verrou : ' || case when n = 0 then 'refusé (0 ligne) OK' else 'ÉCHEC' end); exception when others then r := r || text 'A3 une cliente active le verrou : refusé OK'; end;
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub','cddc9e66-6e0f-4cd9-b7ba-b7d2b4c823d7','role','authenticated')::text, true); perform set_config('request.jwt.claim.sub', 'cddc9e66-6e0f-4cd9-b7ba-b7d2b4c823d7', true);
  execute 'set local role authenticated';
  update public.bellaia_disponibilite set verrou_actif = true where id = 1;
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub','c1b65cc2-53e8-4c31-86f6-c0e4285a469b','role','authenticated')::text, true); perform set_config('request.jwt.claim.sub', 'c1b65cc2-53e8-4c31-86f6-c0e4285a469b', true);
  execute 'set local role authenticated';
  begin insert into public.essai_commandes(x) values (2); r := r || text 'B1 cliente commande pendant fermeture : ÉCHEC'; exception when others then r := r || ('B1 cliente commande refusée : OK (' || sqlerrm || ')'); end;
  begin update public.essai_commandes set x = 9; r := r || text 'B2 modification depuis un onglet ouvert : ÉCHEC'; exception when others then r := r || text 'B2 modification refusée : OK'; end;
  begin delete from public.essai_commandes; r := r || text 'B3 suppression : ÉCHEC'; exception when others then r := r || text 'B3 suppression refusée : OK'; end;
  insert into public.essai_libre(x) values (2); r := r || text 'B4 table non concernée : permise OK';
  begin perform public.essai_ecrire_definer(); r := r || text 'B5 écriture via fonction de la base : ÉCHEC'; exception when others then r := r || text 'B5 écriture via fonction de la base refusée : OK'; end;
  perform set_config('request.jwt.claims', json_build_object('sub','717451c1-4d2b-41a7-a5ea-f8f25b53d3b4','role','authenticated')::text, true); perform set_config('request.jwt.claim.sub', '717451c1-4d2b-41a7-a5ea-f8f25b53d3b4', true);
  begin insert into public.essai_commandes(x) values (3); r := r || text 'B6 compte cliente+prestataire contourne la fonctionnalité fermée : ÉCHEC'; exception when others then r := r || text 'B6 compte à plusieurs rôles bloqué sur la fonctionnalité fermée : OK'; end;
  perform set_config('request.jwt.claims', json_build_object('sub','cddc9e66-6e0f-4cd9-b7ba-b7d2b4c823d7','role','authenticated')::text, true); perform set_config('request.jwt.claim.sub', 'cddc9e66-6e0f-4cd9-b7ba-b7d2b4c823d7', true);
  insert into public.essai_commandes(x) values (4); r := r || text 'B7 fondatrice : permise OK';
  execute 'reset role';
  perform set_config('request.jwt.claims', '{"role":"service_role"}', true); perform set_config('request.jwt.claim.role', 'service_role', true); perform set_config('request.jwt.claim.sub', '', true);
  execute 'set local role service_role';
  insert into public.essai_commandes(x) values (5); r := r || text 'B8 serveur (confirmation de paiement, clé de service) : permis OK';
  execute 'reset role';
  perform set_config('request.jwt.claims', '', true); perform set_config('request.jwt.claim.role', '', true);
  insert into public.essai_commandes(x) values (6); r := r || text 'B9 opération technique sans jeton (sauvegarde, migration) : permise OK';
  -- C. pôle BSH fermé : partenaire et visiteur bloqués sur une table BSH
  perform set_config('request.jwt.claims', json_build_object('sub','cddc9e66-6e0f-4cd9-b7ba-b7d2b4c823d7','role','authenticated')::text, true); perform set_config('request.jwt.claim.role', 'authenticated', true); perform set_config('request.jwt.claim.sub', 'cddc9e66-6e0f-4cd9-b7ba-b7d2b4c823d7', true);
  update public.bellaia_disponibilite set config = config || '{"fonctions":{},"poles":{"BSH":{"mode":"ferme"}}}' where id = 1;
  perform set_config('request.jwt.claims', json_build_object('sub','b0a44c68-29ba-49df-9139-5643aba04950','role','authenticated')::text, true); perform set_config('request.jwt.claim.sub', 'b0a44c68-29ba-49df-9139-5643aba04950', true);
  execute 'set local role authenticated';
  begin insert into public.bsh_essai_salons(x) values (2); r := r || text 'C1 partenaire sur pôle fermé : ÉCHEC'; exception when others then r := r || text 'C1 partenaire bloquée sur le pôle fermé : OK'; end;
  insert into public.essai_commandes(x) values (7); r := r || text 'C2 autre pôle : permis OK';
  execute 'reset role';
  perform set_config('request.jwt.claims', '{"role":"anon"}', true); perform set_config('request.jwt.claim.role', 'anon', true); perform set_config('request.jwt.claim.sub', '', true);
  execute 'set local role anon';
  begin insert into public.bsh_essai_salons(x) values (3); r := r || text 'C3 visiteur sur pôle fermé : ÉCHEC'; exception when others then r := r || text 'C3 visiteur bloqué sur le pôle fermé : OK'; end;
  execute 'reset role';
  -- D. profil « cliente » fermé : cliente seule bloquée ; cliente+prestataire et partenaire non concernés
  perform set_config('request.jwt.claims', json_build_object('sub','cddc9e66-6e0f-4cd9-b7ba-b7d2b4c823d7','role','authenticated')::text, true); perform set_config('request.jwt.claim.role', 'authenticated', true); perform set_config('request.jwt.claim.sub', 'cddc9e66-6e0f-4cd9-b7ba-b7d2b4c823d7', true);
  update public.bellaia_disponibilite set config = config || '{"poles":{},"profils":{"cliente":{"mode":"ferme"}}}' where id = 1;
  perform set_config('request.jwt.claims', json_build_object('sub','c1b65cc2-53e8-4c31-86f6-c0e4285a469b','role','authenticated')::text, true); perform set_config('request.jwt.claim.sub', 'c1b65cc2-53e8-4c31-86f6-c0e4285a469b', true);
  execute 'set local role authenticated';
  begin insert into public.essai_libre(x) values (3); r := r || text 'D1 cliente (profil fermé) : ÉCHEC'; exception when others then r := r || text 'D1 cliente bloquée (profil fermé) : OK'; end;
  perform set_config('request.jwt.claims', json_build_object('sub','717451c1-4d2b-41a7-a5ea-f8f25b53d3b4','role','authenticated')::text, true); perform set_config('request.jwt.claim.sub', '717451c1-4d2b-41a7-a5ea-f8f25b53d3b4', true);
  insert into public.essai_libre(x) values (4); r := r || text 'D2 cliente+prestataire : profil prestataire ouvert, permise OK';
  perform set_config('request.jwt.claims', json_build_object('sub','b0a44c68-29ba-49df-9139-5643aba04950','role','authenticated')::text, true); perform set_config('request.jwt.claim.sub', 'b0a44c68-29ba-49df-9139-5643aba04950', true);
  insert into public.essai_libre(x) values (5); r := r || text 'D3 partenaire non concernée : permise OK';
  execute 'reset role';
  -- E. lecture seule générale : lecture permise, écriture refusée (assistante), fondatrice permise
  perform set_config('request.jwt.claims', json_build_object('sub','cddc9e66-6e0f-4cd9-b7ba-b7d2b4c823d7','role','authenticated')::text, true); perform set_config('request.jwt.claim.sub', 'cddc9e66-6e0f-4cd9-b7ba-b7d2b4c823d7', true);
  update public.bellaia_disponibilite set config = config || '{"profils":{},"general":{"mode":"lecture_seule"}}' where id = 1;
  perform set_config('request.jwt.claims', json_build_object('sub','9eb6d024-477a-4e41-8ffc-dd8879fd46e9','role','authenticated')::text, true); perform set_config('request.jwt.claim.sub', '9eb6d024-477a-4e41-8ffc-dd8879fd46e9', true);
  execute 'set local role authenticated';
  select count(*) into n from public.essai_libre; r := r || ('E1 lecture seule : lecture permise (' || n || ' lignes) OK');
  begin insert into public.essai_libre(x) values (6); r := r || text 'E2 écriture en lecture seule : ÉCHEC'; exception when others then r := r || text 'E2 écriture refusée en lecture seule : OK'; end;
  execute 'reset role';
  -- F. accès réservé : compte autorisé permis, autre compte refusé
  perform set_config('request.jwt.claims', json_build_object('sub','cddc9e66-6e0f-4cd9-b7ba-b7d2b4c823d7','role','authenticated')::text, true); perform set_config('request.jwt.claim.sub', 'cddc9e66-6e0f-4cd9-b7ba-b7d2b4c823d7', true);
  update public.bellaia_disponibilite set config = config || '{"general":{"mode":"ferme","reserve":true},"autorises":["b0a44c68-29ba-49df-9139-5643aba04950"]}' where id = 1;
  perform set_config('request.jwt.claims', json_build_object('sub','b0a44c68-29ba-49df-9139-5643aba04950','role','authenticated')::text, true); perform set_config('request.jwt.claim.sub', 'b0a44c68-29ba-49df-9139-5643aba04950', true);
  execute 'set local role authenticated';
  insert into public.essai_libre(x) values (7); r := r || text 'F1 accès réservé : compte autorisé permis OK';
  perform set_config('request.jwt.claims', json_build_object('sub','c1b65cc2-53e8-4c31-86f6-c0e4285a469b','role','authenticated')::text, true); perform set_config('request.jwt.claim.sub', 'c1b65cc2-53e8-4c31-86f6-c0e4285a469b', true);
  begin insert into public.essai_libre(x) values (8); r := r || text 'F2 compte non autorisé : ÉCHEC'; exception when others then r := r || text 'F2 compte non autorisé refusé : OK'; end;
  execute 'reset role';
  -- G. maintenance programmée dans le futur : rien n'est encore bloqué
  perform set_config('request.jwt.claims', json_build_object('sub','cddc9e66-6e0f-4cd9-b7ba-b7d2b4c823d7','role','authenticated')::text, true); perform set_config('request.jwt.claim.sub', 'cddc9e66-6e0f-4cd9-b7ba-b7d2b4c823d7', true);
  update public.bellaia_disponibilite set config = config || jsonb_build_object('general', jsonb_build_object('mode','ferme','debut', (now() + interval '1 hour')::text), 'autorises', '[]'::jsonb) where id = 1;
  perform set_config('request.jwt.claims', json_build_object('sub','c1b65cc2-53e8-4c31-86f6-c0e4285a469b','role','authenticated')::text, true); perform set_config('request.jwt.claim.sub', 'c1b65cc2-53e8-4c31-86f6-c0e4285a469b', true);
  execute 'set local role authenticated';
  insert into public.essai_libre(x) values (9); r := r || text 'G maintenance programmée (future) : écriture encore permise OK';
  execute 'reset role';
  -- H. réouverture : tout redevient permis
  perform set_config('request.jwt.claims', json_build_object('sub','cddc9e66-6e0f-4cd9-b7ba-b7d2b4c823d7','role','authenticated')::text, true); perform set_config('request.jwt.claim.sub', 'cddc9e66-6e0f-4cd9-b7ba-b7d2b4c823d7', true);
  update public.bellaia_disponibilite set config = config || '{"general":null,"profils":{},"poles":{},"fonctions":{}}' where id = 1;
  perform set_config('request.jwt.claims', json_build_object('sub','c1b65cc2-53e8-4c31-86f6-c0e4285a469b','role','authenticated')::text, true); perform set_config('request.jwt.claim.sub', 'c1b65cc2-53e8-4c31-86f6-c0e4285a469b', true);
  execute 'set local role authenticated';
  insert into public.essai_commandes(x) values (10); r := r || text 'H réouverture : écritures permises OK';
  execute 'reset role';
  select count(*) into n from information_schema.triggers where trigger_name = 'bellaia_verrou_maintenance' and event_manipulation = 'INSERT';
  r := r || ('I déclencheur posé sur ' || n || ' tables');
  select count(*) into n from public.bellaia_disponibilite_tables where pole is not null or fonction is not null; r := r || ('J tables rattachées à un pôle ou une fonctionnalité : ' || n);
  raise exception 'ESSAI_0178_ANNULE %', array_to_string(r, ' | ');
