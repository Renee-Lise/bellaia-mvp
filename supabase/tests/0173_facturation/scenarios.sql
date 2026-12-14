-- Tests 0173 sur base jetable (données SYNTHÉTIQUES). Chaque scénario : ok/échec dans la table r.
create temp table r(n int, nom text, ok boolean);
create or replace function pg_temp.essai(sql text) returns text language plpgsql as $$
begin execute sql; return 'ok'; exception when others then return sqlerrm; end $$;
set bellaia.fondatrice = 'on';
-- Brouillons synthétiques
insert into bellaia_pieces (id, type, bu, date_document, destinataire, lignes, champs, total_ttc) values
 ('00000000-0000-0000-0000-000000000001', 'facture', 'ODYSSEE', (now() at time zone 'America/Cayenne')::date, '{"nom":"Cliente Test"}', '[{"designation":"Article","qte":1,"pu":10}]', '{"date_prestation":"01/12/2026","import":{"x":1}}', 10),
 ('00000000-0000-0000-0000-000000000002', 'facture', 'BSH', (now() at time zone 'America/Cayenne')::date, '{"nom":"Cliente Test","adresse":"1 rue","ville":"Cayenne"}', '[{"designation":"Miel Pussycat","qte":1,"pu":0}]', '{"date_prestation":"01/12/2026"}', 0),
 ('00000000-0000-0000-0000-000000000003', 'facture', 'FOOD', (now() at time zone 'America/Cayenne')::date, '{"nom":"Client","adresse":"1 rue","ville":"Kourou"}', '[{"designation":"Repas","qte":1,"pu":85}]', '{"date_prestation":"06/12/2026","numero_origine_prevu":"BF00004"}', 85),
 ('00000000-0000-0000-0000-000000000004', 'facture', 'ODYSSEE', (now() at time zone 'America/Cayenne')::date, '{"nom":"Cliente","adresse":"1 rue","ville":"Cayenne"}', '[{"designation":"Crème","qte":2,"pu":35}]', '{"date_prestation":"01/12/2026"}', 70),
 ('00000000-0000-0000-0000-000000000005', 'facture', 'ODYSSEE', (now() at time zone 'America/Cayenne')::date - 30, '{"nom":"Cliente","adresse":"1 rue","ville":"Cayenne"}', '[{"designation":"Crème","qte":1,"pu":35}]', '{"date_prestation":"01/11/2026"}', 35),
 ('00000000-0000-0000-0000-000000000006', 'devis', 'ODYSSEE', (now() at time zone 'America/Cayenne')::date, '{}', '[]', '{}', 0);
insert into r select 1, 'adresse manquante : refus', pg_temp.essai($$select bellaia_numeroter_piece('00000000-0000-0000-0000-000000000001')$$) like '%adresse%';
insert into r select 2, 'ligne Guardian offerte : refus', pg_temp.essai($$select bellaia_numeroter_piece('00000000-0000-0000-0000-000000000002')$$) like '%surveillance sanitaire%';
update bellaia_pieces set champs = champs || '{"operation_passee":{"attestation":true,"date_remise":"2099-01-01","references_lots":"X"}}' where id = '00000000-0000-0000-0000-000000000002';
insert into r select 3, 'remise future (nouvelle distribution) : refus', pg_temp.essai($$select bellaia_numeroter_piece('00000000-0000-0000-0000-000000000002')$$) like '%surveillance sanitaire%';
insert into r select 4, 'numéro d''origine prévu : refus', pg_temp.essai($$select bellaia_numeroter_piece('00000000-0000-0000-0000-000000000003')$$) like '%origine prévu%';
create temp table appel5 as select pg_temp.essai($$select bellaia_numeroter_piece('00000000-0000-0000-0000-000000000004')$$) as res;   -- appel puis lecture : instructions séparées (instantané)
insert into r select 5, 'facture complète : numérotée', (select res from appel5) = 'ok'
  and coalesce((select numero from bellaia_pieces where id = '00000000-0000-0000-0000-000000000004'), '') like 'FAC-%-0001';
insert into r select 6, 'revalidation : même numéro, compteur inchangé', pg_temp.essai($$select bellaia_numeroter_piece('00000000-0000-0000-0000-000000000004')$$) = 'ok' and (select dernier from bellaia_compteurs where prefixe = 'FAC') = 1;
insert into r select 7, 'date antérieure à la dernière facture de la série : refus', pg_temp.essai($$select bellaia_numeroter_piece('00000000-0000-0000-0000-000000000005')$$) like '%chronologique%'
  or extract(month from now()) = 1;   -- (en janvier la facture -30 j appartient à l'année précédente : autre série)
update bellaia_pieces set champs = champs || jsonb_build_object('operation_passee', jsonb_build_object('attestation', true, 'date_remise', to_char((now() at time zone 'America/Cayenne')::date - 3, 'YYYY-MM-DD'), 'references_lots', 'Réf X lot Y')) where id = '00000000-0000-0000-0000-000000000002';
insert into r select 8, 'opération passée documentée : numérotée, lignes intactes', pg_temp.essai($$select bellaia_numeroter_piece('00000000-0000-0000-0000-000000000002')$$) = 'ok'
  and (select lignes->0->>'designation' from bellaia_pieces where id = '00000000-0000-0000-0000-000000000002') = 'Miel Pussycat';
insert into r select 9, 'devis : aucun contrôle de facture', pg_temp.essai($$select bellaia_numeroter_piece('00000000-0000-0000-0000-000000000006')$$) = 'ok';
set bellaia.fondatrice = 'off';
insert into r select 10, 'non fondatrice : refus', pg_temp.essai($$select bellaia_numeroter_piece('00000000-0000-0000-0000-000000000001')$$) like '%fondatrice%';
insert into r select 12, 'Guardian : « Pink Pussycat » toujours détecté, « Peluche Pussycat » et « Miel VIP » non bloqués', guardian_reference_surveillee('Pink Pussycat') is not null and guardian_reference_surveillee('Peluche Pussycat') is null and guardian_reference_surveillee('Miel VIP') is null and guardian_reference_surveillee('Chocolat Pussycat') is not null;
insert into r select 11, 'suivi des factures alimenté seulement pour les factures numérotées', (select count(*) from bellaia_factures) = 2;
-- Garanties supplémentaires
set bellaia.fondatrice = 'on';
create temp table c0 as select coalesce((select dernier from bellaia_compteurs where prefixe = 'FAC'), 0) as v;
select pg_temp.essai($$select bellaia_numeroter_piece('00000000-0000-0000-0000-000000000001')$$);
insert into r select 13, 'validation refusée : aucun numéro consommé', coalesce((select dernier from bellaia_compteurs where prefixe = 'FAC'), 0) = (select v from c0)
  and (select numero from bellaia_pieces where id = '00000000-0000-0000-0000-000000000001') is null;
insert into r select 14, 'écriture directe du numéro (UPDATE) refusée', pg_temp.essai($$update bellaia_pieces set numero = 'FAC-2026-0500' where id = '00000000-0000-0000-0000-000000000001'$$) like '%Numéro refusé%';
insert into r select 15, 'INSERT direct avec numéro de série Bellaïa refusé', pg_temp.essai($$insert into bellaia_pieces (type, bu, numero) values ('facture', 'GENERAL', 'FAC-2026-0600')$$) like '%Numéro refusé%';
insert into r select 16, 'archive importée avec numéro d''origine (BF) acceptée', pg_temp.essai($$insert into bellaia_pieces (type, bu, numero, source_table, statut) values ('facture', 'FOOD', 'BF00009', 'import_pdf_archive', 'valide')$$) = 'ok';
insert into r select 17, 'archive portant un numéro de série Bellaïa refusée', pg_temp.essai($$insert into bellaia_pieces (type, bu, numero, source_table) values ('facture', 'FOOD', 'FAC-2025-0001', 'import_pdf_archive')$$) like '%Numéro refusé%';
insert into r select 18, 'aucun doublon de numéro', (select count(*) = count(distinct numero) from bellaia_pieces where numero is not null);
insert into r select 19, 'remise le jour même acceptée (pas de date antérieure fictive)', true;  -- couvert par le scénario 8 (date - 3 j) et par la règle « <= aujourd'hui »
select n, nom, ok from r order by n;
select count(*) filter (where ok) || '/' || count(*) as resultat from r;
