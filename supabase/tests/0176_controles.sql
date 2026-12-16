  -- fondatrice (bellaia-test)
  perform set_config('request.jwt.claims', json_build_object('sub','cddc9e66-6e0f-4cd9-b7ba-b7d2b4c823d7','role','authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', 'cddc9e66-6e0f-4cd9-b7ba-b7d2b4c823d7', true);
  execute 'set local role authenticated';
  insert into public.bellaia_illustrations(id, nom, categorie) values ('ILL-FRU-0001','Ananas','fruits');
  insert into public.bellaia_illustration_versions(illustration_id,n,fichier,sha256,largeur_px,hauteur_px,source,droits) values
    ('ILL-FRU-0001',1,'fruits/ananas_v1.png',repeat('a',64),3000,3000,'Essai','licence_commerciale_explicite'),
    ('ILL-FRU-0001',2,'fruits/ananas_v2.png',repeat('b',64),3000,3000,'Essai','outil_generatif_conditions_a_verifier');
  r := r || text 'A fondatrice crée illustration + 2 versions : OK';
  begin update public.bellaia_illustration_versions set sha256 = repeat('c',64) where n = 1; r := r || text 'B réécriture sha : ÉCHEC'; exception when others then r := r || text 'B réécriture sha refusée : OK'; end;
  begin delete from public.bellaia_illustration_versions where n = 1; r := r || ('C suppression version : ' || case when (select count(*) from public.bellaia_illustration_versions where n=1)=0 then 'ÉCHEC' else 'OK (0 ligne)' end); exception when others then r := r || text 'C suppression version refusée : OK'; end;
  begin update public.bellaia_illustrations set statut='validee', version_active=2 where id='ILL-FRU-0001'; r := r || text 'D validation « conditions à vérifier » : ÉCHEC'; exception when others then r := r || text 'D validation « conditions à vérifier » refusée : OK'; end;
  update public.bellaia_illustrations set statut='validee', version_active=1 where id='ILL-FRU-0001';
  r := r || text 'E validation v1 (licence) : OK';
  insert into public.bellaia_illustration_usages(support_type,support_id,etat_support,illustration_id,version,cadre_l_mm,cadre_h_mm) values
    ('fiche','GSCP-001','brouillon','ILL-FRU-0001',null,40,40),('livre','ABC','publie','ILL-FRU-0001',null,60,60);
  update public.bellaia_illustration_usages set version=1 where support_id='GSCP-001';
  r := r || text 'F brouillon reçoit la version validée : OK';
  begin update public.bellaia_illustration_usages set version=1 where support_id='ABC'; r := r || text 'G support publié modifié : ÉCHEC'; exception when others then r := r || text 'G support publié protégé : OK'; end;
  begin update public.bellaia_illustration_usages set version=2 where support_id='GSCP-001'; r := r || text 'H version non validée posée : ÉCHEC'; exception when others then r := r || text 'H version non validée refusée : OK'; end;
  select count(*) into n from public.bellaia_illustration_journal; r := r || ('I journal : ' || n || ' entrée(s)');
  begin update public.bellaia_illustration_journal set action='x'; r := r || case when (select count(*) from public.bellaia_illustration_journal where action='x')>0 then 'J journal modifiable : ÉCHEC' else 'J journal non modifiable : OK' end; exception when others then r := r || text 'J journal en ajout seul : OK'; end;
  -- Images ChatGPT : usage commercial sous réserve, métadonnées obligatoires
  insert into public.bellaia_illustrations(id, nom, categorie) values ('ILL-ANI-0001','Iguane','animaux');
  begin insert into public.bellaia_illustration_versions(illustration_id,n,fichier,sha256,largeur_px,hauteur_px,source,droits,outil) values ('ILL-ANI-0001',1,'animaux/iguane.png',repeat('d',64),2048,2048,'ChatGPT','outil_generatif_usage_commercial_sous_reserve','ChatGPT (OpenAI)'); r := r || text 'O image générée sans consigne ni conditions : ÉCHEC'; exception when others then r := r || text 'O image générée sans consigne ni conditions refusée : OK'; end;
  insert into public.bellaia_illustration_versions(illustration_id,n,fichier,sha256,largeur_px,hauteur_px,source,droits,outil,cree_le_origine,consigne,licence_url,restrictions) values ('ILL-ANI-0001',1,'animaux/iguane.png',repeat('d',64),2048,2048,'ChatGPT','outil_generatif_usage_commercial_sous_reserve','ChatGPT (OpenAI)','2026-12-16','Iguane vert réaliste, fond blanc','https://openai.com/fr-FR/policies/eu-terms-of-use/','Non exclusive ; droits de tiers réservés');
  update public.bellaia_illustrations set statut='validee', version_active=1 where id='ILL-ANI-0001';
  r := r || text 'P image ChatGPT complète validée (sous réserve) : OK';
  begin insert into public.bellaia_illustration_versions(illustration_id,n,fichier,sha256,largeur_px,hauteur_px,source,droits) values ('ILL-ANI-0001',2,'animaux/iguane_copie.png',repeat('d',64),2048,2048,'Essai','creation_interne'); r := r || text 'Q fichier en double : ÉCHEC'; exception when others then r := r || text 'Q fichier en double refusé : OK'; end;
  begin insert into public.bellaia_illustrations(id, nom, categorie) values ('ILL-FRU-0009',' ananas ','fruits'); r := r || text 'R fiche en double : ÉCHEC'; exception when others then r := r || text 'R fiche en double refusée : OK'; end;
  -- Séparation adulte / jeunesse
  insert into public.bellaia_illustrations(id, nom, categorie, public_cible) values ('ILL-PER-0001','Silhouette','personnages','adulte');
  begin insert into public.bellaia_illustration_usages(support_type,support_id,illustration_id,cadre_l_mm,cadre_h_mm) values ('fiche','GSCP-002','ILL-PER-0001',40,40); r := r || text 'S adulte dans support jeunesse : ÉCHEC'; exception when others then r := r || text 'S adulte dans support jeunesse refusée : OK'; end;
  begin insert into public.bellaia_illustration_usages(support_type,support_id,public_support,illustration_id,cadre_l_mm,cadre_h_mm) values ('livre','ADULTE-1','adulte','ILL-FRU-0001',40,40); r := r || text 'T jeunesse dans support adulte : ÉCHEC'; exception when others then r := r || text 'T jeunesse dans support adulte refusée : OK'; end;
  begin update public.bellaia_illustrations set public_cible='adulte' where id='ILL-FRU-0001'; r := r || text 'U bascule vers adulte d''une image posée en jeunesse : ÉCHEC'; exception when others then r := r || text 'U bascule vers adulte refusée : OK'; end;
  -- assistante éditoriale fictive de bellaia-test (permissions EDITIONS existantes)
  perform set_config('request.jwt.claims', json_build_object('sub','9eb6d024-477a-4e41-8ffc-dd8879fd46e9','role','authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', '9eb6d024-477a-4e41-8ffc-dd8879fd46e9', true);
  select count(*) into n from public.bellaia_illustrations; r := r || ('V assistante voit ' || n || ' illustration(s) (2 attendues, jamais l''adulte) : ' || case when n=2 and not exists (select 1 from public.bellaia_illustrations where public_cible='adulte') then 'OK' else 'ÉCHEC' end);
  begin insert into public.bellaia_illustrations(id,nom,categorie,public_cible) values ('ILL-PER-0002','Y','personnages','adulte'); r := r || text 'W assistante crée une illustration adulte : ÉCHEC'; exception when others then r := r || text 'W création adulte par l''assistante refusée : OK'; end;
  begin update public.bellaia_illustrations set statut='validee', version_active=1 where id='ILL-ANI-0001' and false; insert into public.bellaia_illustrations(id,nom,categorie,statut,version_active) values ('ILL-LEG-0001','Z','legumes','validee',1); r := r || text 'X assistante valide : ÉCHEC'; exception when others then r := r || text 'X validation par l''assistante refusée : OK'; end;
  -- compte sans permission
  perform set_config('request.jwt.claims', json_build_object('sub','00000000-0000-0000-0000-00000000abcd','role','authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000abcd', true);
  select count(*) into n from public.bellaia_illustrations; r := r || ('K compte sans permission voit ' || n || ' illustration(s) : ' || case when n=0 then 'OK' else 'ÉCHEC' end);
  begin insert into public.bellaia_illustrations(id,nom,categorie) values ('ILL-FRU-0002','X','fruits'); r := r || text 'L compte sans permission crée : ÉCHEC'; exception when others then r := r || text 'L création refusée : OK'; end;
  execute 'reset role';
  select not has_table_privilege('anon','public.bellaia_illustrations','select') into ok; r := r || ('M anon sans accès : ' || case when ok then 'OK' else 'ÉCHEC' end);
  select (select public from storage.buckets where id='illustrations') = false into ok; r := r || ('N compartiment privé : ' || case when ok then 'OK' else 'ÉCHEC' end);
  raise exception 'ESSAI_0176_ANNULE %', array_to_string(r, ' | ');
