-- Retour arrière de 0149 — Paiements par entreprise.
-- Les fonctions, déclencheurs et politiques sont retirés. Les TABLES ne sont supprimées que si elles sont vides :
-- des opérations, transactions ou versements réels sont des pièces comptables, conservés (accès fermé, RLS active, aucune politique).
-- Les permissions « paiements.* » pour « ORG:… » accordées entre-temps sont retirées.
drop trigger if exists trg_paiement_permissions_garde on public.bellaia_permissions;
drop function if exists public.paiement_permissions_garde();
drop trigger if exists trg_paiement_commandes_controle on public.paiement_commandes;
drop function if exists public.paiement_commandes_controle();
drop function if exists public.paiement_vue_partagee(uuid);
drop function if exists public.paiement_retirer(uuid, uuid, text);
drop function if exists public.paiement_accorder(uuid, uuid, text, timestamptz);
-- Uniquement les tables créées par 0149 (la table de production paiement_historique n'est pas concernée).
do $$ declare p record; begin
  for p in select tablename, policyname from pg_policies where schemaname = 'public' and tablename = any (array['paiement_comptes','paiement_secrets',
             'paiement_oauth_etats','paiement_commandes','paiement_operations','paiement_transactions','paiement_versements','paiement_notifications',
             'paiement_remboursements','paiement_partages','paiement_journal']) loop
    execute format('drop policy if exists %I on public.%I', p.policyname, p.tablename);
  end loop;
end $$;
do $$ declare t text; plein boolean; begin
  foreach t in array array['paiement_journal','paiement_partages','paiement_remboursements','paiement_notifications','paiement_versements',
                           'paiement_transactions','paiement_operations','paiement_commandes','paiement_oauth_etats','paiement_secrets','paiement_comptes'] loop
    if to_regclass('public.' || t) is null then continue; end if;
    execute format('select exists (select 1 from public.%I)', t) into plein;
    if plein then raise notice 'Table % conservée (données présentes), accès fermé', t;
      execute format('revoke all on public.%I from anon, authenticated', t);
    else execute format('drop table public.%I cascade', t); end if;
  end loop;
end $$;
delete from public.bellaia_permissions where permission like 'paiements.%' and univers like 'ORG:%';
drop function if exists public.paiement_peut(uuid, text);
drop function if exists public.dirige_organisation(uuid);
-- Correspondances du verrou de maintenance (0178) ajoutées par 0149
do $$ begin if to_regclass('public.bellaia_disponibilite_tables') is not null then delete from public.bellaia_disponibilite_tables where table_name in ('paiement_comptes', 'paiement_secrets', 'paiement_oauth_etats', 'paiement_commandes', 'paiement_operations', 'paiement_transactions', 'paiement_versements', 'paiement_notifications', 'paiement_remboursements', 'paiement_partages', 'paiement_journal'); end if; end $$;
