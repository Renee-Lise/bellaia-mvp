-- Test 0174 sur base jetable : structure minimale de bellaia_pieces + déclencheurs.
\set ON_ERROR_STOP 0
create table public.bellaia_pieces (id uuid primary key default gen_random_uuid(), type text, numero text, statut text default 'brouillon', destinataire jsonb, updated_at timestamptz);
insert into public.bellaia_pieces (id, type, statut) values ('00000000-0000-0000-0000-000000000001', 'facture', 'brouillon'), ('00000000-0000-0000-0000-000000000002', 'devis', 'brouillon');
\i supabase/migrations/0174_pieces_statut_coherent.sql
\echo T1 facture brouillon -> valide (attendu REFUS)
update bellaia_pieces set statut = 'valide' where id = '00000000-0000-0000-0000-000000000001';
\echo T2 facture brouillon -> paye (attendu REFUS)
update bellaia_pieces set statut = 'paye' where id = '00000000-0000-0000-0000-000000000001';
\echo T3 insertion facture valide sans numero (attendu REFUS)
insert into bellaia_pieces (type, statut) values ('avoir', 'valide');
\echo T4 facture brouillon -> annule (attendu OK)
update bellaia_pieces set statut = 'annule' where id = '00000000-0000-0000-0000-000000000001';
update bellaia_pieces set statut = 'brouillon' where id = '00000000-0000-0000-0000-000000000001';
\echo T5 numerotation : numero + valide ensemble (attendu OK)
update bellaia_pieces set numero = 'FAC-2026-0001', statut = 'valide' where id = '00000000-0000-0000-0000-000000000001';
\echo T6 numerotee -> paye (attendu OK)
update bellaia_pieces set statut = 'paye' where id = '00000000-0000-0000-0000-000000000001';
\echo T7 numerotee -> brouillon (attendu REFUS)
update bellaia_pieces set statut = 'brouillon' where id = '00000000-0000-0000-0000-000000000001';
\echo T8 devis envoye sans numero (attendu OK, non comptable)
update bellaia_pieces set statut = 'envoye' where id = '00000000-0000-0000-0000-000000000002';
\echo T9 import archive : facture numerotee valide (attendu OK)
insert into bellaia_pieces (type, numero, statut) values ('facture', 'BF00001', 'valide');
select 'ETAT', type, numero, statut from bellaia_pieces order by type, numero nulls first;
\i supabase/migrations/rollback/0174_pieces_statut_coherent_rollback.sql
\echo T10 apres retour arriere : declencheur absent
select 'DECLENCHEURS', count(*) from pg_trigger where tgname = 'bellaia_pieces_garde_statut';
\i supabase/migrations/0174_pieces_statut_coherent.sql
\i supabase/migrations/0174_pieces_statut_coherent.sql
\echo T11 reapplication idempotente
select 'DECLENCHEURS', count(*) from pg_trigger where tgname = 'bellaia_pieces_garde_statut';
