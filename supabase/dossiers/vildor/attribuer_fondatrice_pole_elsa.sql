-- ═══════════════════════════════════════════════════════════
-- PRÉPARÉ, NON EXÉCUTÉ. Attribution à Elsa de la fonction « fondatrice_pole » LIMITÉE à l'entreprise Vil'Dor Pâtisse.
-- À exécuter uniquement après : 0136, 0147, 0149, 0151 et 0153 appliquées, ET accord écrit de la fondatrice.
-- Aucun identifiant réel dans ce dépôt public : les deux identifiants sont fournis à l'exécution.
--   psql -v elsa_id='<uuid du compte d''Elsa>' -v vildor_org='<uuid de l''organisation Vil''Dor>' -f attribuer_fondatrice_pole_elsa.sql
-- Ce que la fonction DONNE : diriger les données de CETTE entreprise seulement (atelier 0151/0153, paiements 0149),
--   accorder ou retirer les permissions « atelier.* » et « paiements.* » de cette entreprise à d'autres personnes.
-- Ce qu'elle NE DONNE PAS : is_fondatrice() reste faux ; aucun accès aux autres entreprises, ni aux données de Bella'Studio
--   (food_*, commandes, finances globales), ni à Bellaïa Core ; aucune capacité de s'attribuer un rôle ou une permission.
-- Le mot de passe, le compte et les autres fonctions d'Elsa ne sont PAS modifiés.
-- Retour arrière : retirer_fondatrice_pole_elsa.sql (révocation tracée, 0136).
-- ═══════════════════════════════════════════════════════════
\set ON_ERROR_STOP on
begin;
select set_config('bellaia.elsa_id', :'elsa_id', true) is not null as _e, set_config('bellaia.vildor_org', :'vildor_org', true) is not null as _o \gset
-- Contrôles préalables : le compte et l'organisation existent ; ce n'est pas le compte de la fondatrice générale.
do $$ begin
  if not exists (select 1 from auth.users where id = current_setting('bellaia.elsa_id')::uuid) then raise exception 'Compte introuvable'; end if;
  if not exists (select 1 from public.bellaia_organisations where id = current_setting('bellaia.vildor_org')::uuid and nom_commercial ilike 'vil%dor%') then raise exception 'Organisation Vil''Dor introuvable'; end if;
  if exists (select 1 from public.profiles where id = current_setting('bellaia.elsa_id')::uuid and role = 'fondatrice') then raise exception 'Compte de la fondatrice générale : refusé'; end if;
end $$;
insert into public.bellaia_roles (user_id, role, organisation_id, pole, statut, libelle)
select :'elsa_id'::uuid, 'fondatrice_pole', :'vildor_org'::uuid, 'VILDOR', 'actif', 'Dirigeante de Vil''Dor Pâtisse (limitée à cette entreprise)'
 where not exists (select 1 from public.bellaia_roles where user_id = :'elsa_id'::uuid and role = 'fondatrice_pole' and organisation_id = :'vildor_org'::uuid and statut = 'actif');
-- Vérification immédiate : une seule fonction « fondatrice_pole » active pour ce compte, et sur Vil'Dor.
select count(*) = 1 and bool_and(organisation_id = :'vildor_org'::uuid) as fonction_vildor_unique
  from public.bellaia_roles where user_id = :'elsa_id'::uuid and role = 'fondatrice_pole' and statut = 'actif' \gset
\if :fonction_vildor_unique
commit;
\echo 'Fonction fondatrice_pole attribuée, limitée à Vil''Dor.'
\else
rollback;
\echo 'ANNULÉ : aucune fonction attribuée (plusieurs fonctions actives ou attribution absente).'
\endif
