-- Retour arrière : révocation tracée (0136) de la fonction « fondatrice_pole » d'Elsa sur Vil'Dor. Données de l'entreprise conservées.
--   psql -v elsa_id='<uuid>' -v vildor_org='<uuid>' -f retirer_fondatrice_pole_elsa.sql
\set ON_ERROR_STOP on
begin;
select set_config('bellaia.motif', 'Retrait de la fonction de dirigeante de Vil''Dor (retour arrière)', true) is not null as _m \gset
-- DELETE est converti en révocation par 0136 (ligne conservée dans l'historique).
delete from public.bellaia_roles where user_id = :'elsa_id'::uuid and role = 'fondatrice_pole' and organisation_id = :'vildor_org'::uuid and statut = 'actif';
select count(*) = 0 as plus_active from public.bellaia_roles where user_id = :'elsa_id'::uuid and role = 'fondatrice_pole' and organisation_id = :'vildor_org'::uuid and statut = 'actif' \gset
\if :plus_active
commit;
\echo 'Fonction révoquée (trace conservée).'
\else
rollback;
\echo 'ANNULÉ : la fonction est toujours active.'
\endif
