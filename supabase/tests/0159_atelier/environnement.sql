-- Environnement minimal (structure de production relevée, données FICTIVES) pour la migration 0159.
-- Socle Supabase (rôles, auth.uid, storage, profiles, is_fondatrice, a_permission) repris de 0129 ; editions_ressources de 0130.
create table if not exists public.bellaia_missions (id uuid primary key default gen_random_uuid(), pole text not null default 'FOOD' check (pole = any (array['FOOD','EVENTS','BSH','STUDIO'])),
  type text not null default 'patisserie' check (type = any (array['patisserie','creation','hotesse','autre'])), titre text not null, details text, statut text not null default 'a_faire',
  priorite smallint not null default 2, echeance date, assigne_a uuid, cree_par uuid default auth.uid(), univers text, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
alter table public.bellaia_missions enable row level security;
create policy missions_fondatrice on public.bellaia_missions for all to authenticated using (public.is_fondatrice()) with check (public.is_fondatrice());
create policy missions_assignee_lecture on public.bellaia_missions for select to authenticated using (assigne_a = auth.uid());
-- Compartiments : colonnes de la version Supabase actuelle
alter table storage.buckets add column if not exists file_size_limit bigint, add column if not exists allowed_mime_types text[];
alter table storage.objects add column if not exists owner uuid;
-- editions_ressources : contraintes de production (0109)
alter table public.editions_ressources alter column publication set default 'brouillon', alter column preuve set default 'a_retrouver', alter column validation set default '[]'::jsonb;
alter table public.editions_ressources add constraint editions_ressources_collection_identifiant_key unique (collection, identifiant);
-- Personnes fictives
insert into public.profiles (id, prenom, role) values
 ('f0000000-0000-0000-0000-000000000001', 'Fondatrice (fictive)', 'fondatrice'),
 ('e0000000-0000-0000-0000-000000000001', 'Assistante éditoriale (fictive)', 'assistante'),
 ('e0000000-0000-0000-0000-000000000002', 'Assistante sans permission (fictive)', 'assistante'),
 ('a0000000-0000-0000-0000-000000000001', 'Cliente (fictive)', 'cliente');
insert into public.bellaia_permissions (user_id, permission, univers) select 'e0000000-0000-0000-0000-000000000001', p, 'EDITIONS'
  from unnest(array['editions.fiches.creer','editions.brouillons.modifier','editions.ressources.consulter','editions.projets.collectifs']) p;
-- Données existantes à préserver par la migration et son retour arrière
insert into public.editions_ressources (collection, identifiant, type, publication, sha256) values ('mo-ti-peyi-gs', 'MTP-REF-01', 'fiche_pedagogique', 'brouillon', 'empreinte-fictive-1'), ('bsh-edit', 'BSH-X', 'manuscrit', 'brouillon', 'empreinte-fictive-2');
