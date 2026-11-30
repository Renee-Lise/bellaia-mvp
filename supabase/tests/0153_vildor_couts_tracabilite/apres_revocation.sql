-- Après le script de retour arrière retirer_fondatrice_pole_elsa.sql : la révocation est effective et tracée.
\set E '00000000-0000-0000-0000-00000000e15a'
select '41 fonction révoquée : E ne voit plus rien de Vil''Dor (atelier, traçabilité, paiements)', pg_temp.compte(:'E', 'select (select count(*) from atelier_ingredients) + (select count(*) from atelier_lots) + (select count(*) from paiement_commandes)') = 0
union all select '42 révocation tracée (ligne conservée, statut « revoque », motif)', (select count(*) from bellaia_roles where user_id = :'E' and role = 'fondatrice_pole' and statut = 'revoque' and motif_revocation like 'Retrait de la fonction%') = 1
union all select '43 données de Vil''Dor conservées après la révocation', (select count(*) from atelier_ingredients where nom = 'Farine T55') = 1 and (select count(*) from atelier_lots) = 1
union all select '44 E ne se réattribue pas la fonction elle-même', pg_temp.essai(:'E', format($q$insert into bellaia_roles (user_id, role, organisation_id) values (%L,'fondatrice_pole','00000000-0000-0000-0000-0000000000c1')$q$, :'E')) = 'refusé';
