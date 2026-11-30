-- 0149 : paiements par entreprise (personnes et comptes fictifs). Chaque ligne doit afficher « t ».
-- F = fondatrice générale de Bella'Studio ; L = dirigeante de l'entreprise partenaire C1 ; A = assistante ; M = cliente.
\set F '00000000-0000-0000-0000-0000000000f1'
\set L '00000000-0000-0000-0000-00000000a001'
\set A '00000000-0000-0000-0000-00000000c001'
\set M '00000000-0000-0000-0000-00000000b001'
\set C1 '00000000-0000-0000-0000-0000000000c1'
\set C2 '00000000-0000-0000-0000-0000000000c2'
\set K1 '00000000-0000-0000-0000-0000000000d1'
\set K2 '00000000-0000-0000-0000-0000000000d2'
\set CMD '00000000-0000-0000-0000-0000000000e1'
create or replace function pg_temp.admin(q text) returns text language plpgsql as $$
begin execute q; return 'accepté'; exception when others then return 'refusé'; end $$;
insert into public.bellaia_organisations (id, nom_commercial) values (:'C2', 'Bella''Studio (fictif)') on conflict do nothing;
insert into public.bellaia_roles (user_id, role, organisation_id) values (:'L', 'fondatrice_pole', :'C1');
insert into public.paiement_comptes (id, organisation_id, prestataire, mode, statut, merchant_code, portees) values
  (:'K1', :'C1', 'sumup', 'sandbox', 'connecte', 'MFICTIF01', '{transactions.history,user.profile_readonly}'),
  (:'K2', :'C2', 'sumup', 'production', 'connecte', 'MFICTIF02', '{payments,transactions.history}');
insert into public.paiement_secrets (compte_id, jeton_acces_chiffre) values (:'K1', 'v1.chiffre-fictif');
insert into public.paiement_commandes (id, organisation_id, reference, nature, total_centimes, acompte_centimes) values (:'CMD', :'C1', 'VD-0001', 'vente_directe', 10000, 3000);

select '01 la dirigeante voit le compte de SON entreprise', pg_temp.compte(:'L', 'select count(*) from paiement_comptes') = 1
union all select '02 la fondatrice générale ne voit PAS le compte marchand de l''entreprise partenaire', pg_temp.compte(:'F', format('select count(*) from paiement_comptes where organisation_id = %L', :'C1')) = 0
union all select '03 la fondatrice générale ne lit pas les jetons', pg_temp.compte(:'F', 'select count(*) from paiement_secrets') = -1
union all select '04 la dirigeante non plus (jetons réservés au serveur)', pg_temp.compte(:'L', 'select count(*) from paiement_secrets') = -1
union all select '05 visiteur : aucun accès aux comptes', pg_temp.compte_anon('select count(*) from paiement_comptes') <= 0
union all select '06 une opération de C1 ne peut pas viser le compte de Bella''Studio (clé composée)', pg_temp.admin(format($q$insert into paiement_operations (organisation_id, compte_id, commande_id, type, montant_centimes, checkout_reference, cle_idempotence) values (%L,%L,%L,'acompte',3000,'R-X1','I-X1')$q$, :'C1', :'K2', :'CMD')) = 'refusé'
union all select '07 la dirigeante ne crée pas d''opération directement (serveur seulement)', pg_temp.essai(:'L', format($q$insert into paiement_operations (organisation_id, compte_id, commande_id, type, montant_centimes, checkout_reference, cle_idempotence) values (%L,%L,%L,'acompte',3000,'R-X2','I-X2')$q$, :'C1', :'K1', :'CMD')) = 'refusé'
union all select '08 la dirigeante crée une commande de son entreprise', pg_temp.essai(:'L', format($q$insert into paiement_commandes (organisation_id, reference, total_centimes) values (%L,'VD-0002',4500)$q$, :'C1')) = 'accepté'
union all select '09 la fondatrice générale ne crée pas de commande pour l''entreprise', pg_temp.essai(:'F', format($q$insert into paiement_commandes (organisation_id, reference, total_centimes) values (%L,'VD-0003',4500)$q$, :'C1')) = 'refusé'
union all select '10 personne ne déclare une commande payée depuis l''application', pg_temp.essai(:'L', format($q$update paiement_commandes set statut_paiement = 'integralement_paye' where id = %L$q$, :'CMD')) = 'refusé'
union all select '11 un paiement « payé » sans vérification serveur est refusé', pg_temp.admin(format($q$insert into paiement_operations (organisation_id, compte_id, commande_id, type, montant_centimes, statut, checkout_reference, cle_idempotence) values (%L,%L,%L,'acompte',3000,'paye','R-X3','I-X3')$q$, :'C1', :'K1', :'CMD')) = 'refusé';

select pg_temp.admin(format($q$insert into paiement_operations (organisation_id, compte_id, commande_id, type, montant_centimes, checkout_reference, cle_idempotence) values (%L,%L,%L,'acompte',3000,'R-001','I-001')$q$, :'C1', :'K1', :'CMD')) as op1 \gset
select '12 préparation : premier paiement en attente créé', :'op1' = 'accepté'
union all select '13 un second paiement en attente pour la même commande est refusé (double encaissement)', pg_temp.admin(format($q$insert into paiement_operations (organisation_id, compte_id, commande_id, type, montant_centimes, checkout_reference, cle_idempotence) values (%L,%L,%L,'total',10000,'R-002','I-002')$q$, :'C1', :'K1', :'CMD')) = 'refusé'
union all select '14 même clé d''idempotence refusée', pg_temp.admin(format($q$insert into paiement_operations (organisation_id, compte_id, commande_id, type, montant_centimes, statut, checkout_reference, cle_idempotence) values (%L,%L,%L,'total',10000,'annule','R-003','I-001')$q$, :'C1', :'K1', :'CMD')) = 'refusé';

select pg_temp.admin($q$insert into paiement_notifications (compte_id, type_evenement, objet_id, empreinte_transition) values ('00000000-0000-0000-0000-0000000000d1','CHECKOUT_STATUS_CHANGED','chk-1','d1|chk-1|PAID|3000')$q$) as n1 \gset
select '15 notification enregistrée une fois', :'n1' = 'accepté'
union all select '16 la même transition reçue deux fois est refusée (notification dupliquée)', pg_temp.admin($q$insert into paiement_notifications (compte_id, type_evenement, objet_id, empreinte_transition) values ('00000000-0000-0000-0000-0000000000d1','CHECKOUT_STATUS_CHANGED','chk-1','d1|chk-1|PAID|3000')$q$) = 'refusé'
union all select '17 un même compte marchand ne peut pas être relié à deux entreprises', pg_temp.admin($q$update paiement_comptes set merchant_code = 'MFICTIF02' where id = '00000000-0000-0000-0000-0000000000d1'$q$) = 'refusé'
union all select '18 la fondatrice générale ne s''accorde pas l''accès aux paiements de l''entreprise', pg_temp.essai(:'F', format($q$insert into bellaia_permissions (user_id, permission, univers) values (%L,'paiements.consulter',%L)$q$, :'F', 'ORG:' || :'C1')) = 'refusé'
union all select '19 ... ni à une autre personne', pg_temp.essai(:'F', format($q$insert into bellaia_permissions (user_id, permission, univers) values (%L,'paiements.consulter',%L)$q$, :'A', 'ORG:' || :'C1')) = 'refusé'
union all select '20 l''assistante ne voit rien sans permission', pg_temp.compte(:'A', 'select count(*) from paiement_comptes') = 0;

select pg_temp.essai(:'L', format('select paiement_accorder(%L, %L, %L)', :'C1', :'A', 'consulter')) as acc \gset
select '21 la dirigeante accorde la consultation à l''assistante', :'acc' = 'accepté'
union all select '22 l''assistante consulte alors le compte de cette entreprise seulement', pg_temp.compte(:'A', 'select count(*) from paiement_comptes') = 1
union all select '23 ... mais ne rembourse pas (permission distincte)', pg_temp.compte(:'A', format('select count(*) from (select 1 where paiement_peut(%L, %L)) x', :'C1', 'rembourser')) = 0
union all select '24 l''assistante ne peut pas accorder de droits', pg_temp.essai(:'A', format('select paiement_accorder(%L, %L, %L)', :'C1', :'M', 'consulter')) = 'refusé'
union all select '25 la fondatrice générale ne peut pas accorder de droits sur cette entreprise', pg_temp.essai(:'F', format('select paiement_accorder(%L, %L, %L)', :'C1', :'F', 'consulter')) = 'refusé';

select pg_temp.essai(:'L', format('select paiement_retirer(%L, %L, %L)', :'C1', :'A', 'consulter')) as ret \gset
select '26 retrait de la permission', :'ret' = 'accepté'
union all select '27 l''assistante ne voit plus rien', pg_temp.compte(:'A', 'select count(*) from paiement_comptes') = 0
union all select '28 la fondatrice générale sans partage : vue partagée refusée', pg_temp.essai(:'F', format('select paiement_vue_partagee(%L)', :'C1')) = 'refusé'
union all select '29 partage au périmètre inconnu refusé', pg_temp.essai(:'L', format($q$insert into paiement_partages (organisation_id, beneficiaire, perimetre) values (%L,%L,'{donnees_bancaires}')$q$, :'C1', :'F')) = 'refusé';

select pg_temp.essai(:'L', format($q$insert into paiement_partages (organisation_id, beneficiaire, perimetre) values (%L,%L,'{chiffre_affaires_agrege,statut_connexion}')$q$, :'C1', :'F')) as par \gset
select set_config('request.jwt.claims', json_build_object('sub', :'F')::text, false) is not null as _j \gset
set role authenticated;
select paiement_vue_partagee(:'C1')::text as vue \gset
reset role;
select set_config('request.jwt.claims', '{}', false) is not null as _r \gset
select '30 la dirigeante partage le chiffre d''affaires agrégé avec la fondatrice', :'par' = 'accepté'
union all select '31 la fondatrice lit le chiffre d''affaires agrégé', (:'vue')::jsonb ? 'chiffre_affaires_mois_centimes'
union all select '32 ... sans les commandes ni les transactions (hors périmètre)', not ((:'vue')::jsonb ? 'commandes') and not ((:'vue')::jsonb::text like '%transaction%')
union all select '33 la fondatrice ne voit toujours pas les tables détaillées', pg_temp.compte(:'F', format('select count(*) from paiement_transactions where organisation_id = %L', :'C1')) = 0;

select pg_temp.admin(format($q$update paiement_operations set statut = 'paye', verifie_serveur = true, verifie_le = now() where checkout_reference = 'R-001'$q$)) as paye \gset
select '34 paiement vérifié par le serveur accepté', :'paye' = 'accepté'
union all select '35 le total ne peut pas descendre sous l''encaissé', pg_temp.essai(:'L', format('update paiement_commandes set total_centimes = 2000 where id = %L', :'CMD')) = 'refusé'
union all select '36 une commande ne change pas d''entreprise', pg_temp.essai(:'L', format('update paiement_commandes set organisation_id = %L where id = %L', :'C2', :'CMD')) = 'refusé'
union all select '37 remboursement supérieur au payé refusé', pg_temp.admin(format($q$update paiement_operations set montant_rembourse_centimes = 5000 where checkout_reference = 'R-001'$q$)) = 'refusé'
union all select '40 le compte de Bella''Studio reste invisible pour la dirigeante partenaire', pg_temp.compte(:'L', format('select count(*) from paiement_comptes where organisation_id = %L', :'C2')) = 0;
select pg_temp.admin(format($q$update profiles set statut = 'suspendu' where id = %L$q$, :'L')) as susp \gset
select '38 dirigeante suspendue : plus aucun accès aux paiements', :'susp' = 'accepté' and pg_temp.compte(:'L', 'select count(*) from paiement_comptes') = 0
union all select '39 dirigeante suspendue : ne peut plus accorder de droits', pg_temp.essai(:'L', format('select paiement_accorder(%L, %L, %L)', :'C1', :'A', 'consulter')) = 'refusé';
