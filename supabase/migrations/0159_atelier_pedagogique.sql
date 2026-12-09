-- ═══════════════════════════════════════════════════════════════════════════════
-- 0159 — Atelier de production pédagogique (Bella'Studio Éditions) : boîte à idées, classement pédagogique
-- de la bibliothèque, circuit de production en 10 statuts, dépôts privés.
-- PRÉPARÉE. Appliquée d'abord sur bellaia-test ; en production uniquement sur autorisation de la fondatrice,
-- après une sauvegarde COMPLET. Retour arrière : rollback/0159_atelier_pedagogique_rollback.sql
-- Principes :
--  • réutilise editions_ressources (bibliothèque, empreintes sha256), bellaia_missions, a_permission, is_fondatrice ;
--  • AJOUTS seulement : une table (editions_idees), des colonnes nullables, des règles d'accès ; aucune donnée modifiée ;
--  • circuit : idee → a_etudier → a_produire → en_cours → a_corriger → a_valider → valide → pret_publier → publie → archive ;
--    a_produire, a_corriger, valide, pret_publier, publie, archive : réservés à la fondatrice (vérifié en base) ;
--  • l'assistante éditoriale n'agit qu'avec les permissions du pôle EDITIONS accordées par la fondatrice ;
--  • aucun contenu adulte : les collections BSH/Secret ne sont jamais visibles par l'assistante ;
--  • fichiers dans un compartiment PRIVÉ (editions-pedago), rangés par personne.
-- ═══════════════════════════════════════════════════════════════════════════════

-- ── Garde commune du circuit (10 statuts) ─────────────────────────────────────
create or replace function public.atelier_transition_permise(de text, vers text, fondatrice boolean) returns boolean
language sql immutable as $$
  select case
    when de is not distinct from vers then true
    when not (vers = any (case de
      when 'idee' then array['a_etudier','archive'] when 'a_etudier' then array['a_produire','archive']
      when 'a_produire' then array['en_cours','archive'] when 'en_cours' then array['a_valider','archive']
      when 'a_corriger' then array['en_cours','a_valider'] when 'a_valider' then array['valide','a_corriger']
      when 'valide' then array['pret_publier','a_corriger','archive'] when 'pret_publier' then array['publie','valide']
      when 'publie' then array['archive'] when 'archive' then array['idee'] else array[]::text[] end)) then false
    when not fondatrice and vers in ('a_produire','a_corriger','valide','pret_publier','publie','archive') then false
    else true end
$$;

-- ── Boîte à idées ────────────────────────────────────────────────────────────────
create table if not exists public.editions_idees (
  id uuid primary key default gen_random_uuid(),
  auteur uuid not null default auth.uid(),
  titre text not null check (char_length(titre) between 1 and 200),
  contenu text check (char_length(contenu) <= 20000),
  source text not null default 'texte' check (source in ('texte','dictee','photo','lien','fichier','exemple','demande')),
  liens text[] not null default '{}',
  fichiers jsonb not null default '[]'::jsonb,              -- chemins dans le compartiment privé editions-pedago
  niveau text, matiere text, type_support text,
  priorite text not null default 'normale' check (priorite in ('basse','normale','haute','urgente')),
  echeance date,
  statut text not null default 'idee' check (statut in ('idee','a_etudier','a_produire','en_cours','a_corriger','a_valider','valide','pret_publier','publie','archive')),
  mission_id uuid references public.bellaia_missions(id) on delete set null,
  ressource_id uuid references public.editions_ressources(id) on delete set null,
  historique jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists editions_idees_statut_idx on public.editions_idees (statut, priorite, echeance);
create index if not exists editions_idees_auteur_idx on public.editions_idees (auteur, updated_at desc);

create or replace function public.editions_idees_garde() returns trigger language plpgsql security definer set search_path = public as $$
declare f boolean := public.is_fondatrice();
begin
  if tg_op = 'INSERT' then
    if new.statut <> 'idee' and not f then raise exception 'Une idée commence au statut « Idée ».'; end if;
  else
    if new.auteur is distinct from old.auteur then raise exception 'L''autrice d''une idée ne change pas.'; end if;
    if not public.atelier_transition_permise(old.statut, new.statut, f) then raise exception 'Passage de statut non autorisé (% → %).', old.statut, new.statut; end if;
    if new.statut is distinct from old.statut then
      new.historique := old.historique || jsonb_build_array(jsonb_build_object('le', now(), 'de', old.statut, 'vers', new.statut, 'par', auth.uid()));
    end if;
  end if;
  new.updated_at := now(); return new;
end $$;
drop trigger if exists editions_idees_garde on public.editions_idees;
create trigger editions_idees_garde before insert or update on public.editions_idees for each row execute function public.editions_idees_garde();

alter table public.editions_idees enable row level security;
revoke all on public.editions_idees from anon;
grant select, insert, update, delete on public.editions_idees to authenticated;
do $$ begin
  drop policy if exists idees_lire on public.editions_idees;
  create policy idees_lire on public.editions_idees for select to authenticated using (auteur = auth.uid() or public.is_fondatrice());
  drop policy if exists idees_creer on public.editions_idees;
  create policy idees_creer on public.editions_idees for insert to authenticated with check (auteur = auth.uid() and (public.is_fondatrice()
    or public.a_permission('editions.projets.collectifs', 'EDITIONS') or public.a_permission('editions.fiches.creer', 'EDITIONS')));
  drop policy if exists idees_modifier on public.editions_idees;
  create policy idees_modifier on public.editions_idees for update to authenticated
    using (public.is_fondatrice() or (auteur = auth.uid() and public.a_permission('editions.brouillons.modifier', 'EDITIONS')))
    with check (public.is_fondatrice() or (auteur = auth.uid() and public.a_permission('editions.brouillons.modifier', 'EDITIONS')));
  drop policy if exists idees_supprimer on public.editions_idees;
  create policy idees_supprimer on public.editions_idees for delete to authenticated using (public.is_fondatrice() or (auteur = auth.uid() and statut = 'idee'));
end $$;

-- ── Bibliothèque : classement pédagogique et circuit sur editions_ressources (colonnes ajoutées, nullables) ──
alter table public.editions_ressources add column if not exists titre text;
alter table public.editions_ressources add column if not exists matiere text;
alter table public.editions_ressources add column if not exists competence text;
alter table public.editions_ressources add column if not exists cycle text;
alter table public.editions_ressources add column if not exists thematique text;
alter table public.editions_ressources add column if not exists type_support text;
alter table public.editions_ressources add column if not exists statut_production text;
alter table public.editions_ressources add column if not exists apercu_chemin text;
alter table public.editions_ressources add column if not exists original_id uuid references public.editions_ressources(id) on delete set null;
alter table public.editions_ressources add column if not exists page int;
alter table public.editions_ressources add column if not exists source_url text;
alter table public.editions_ressources add column if not exists classement jsonb;   -- confiance et raisons du classement automatique
alter table public.editions_ressources add column if not exists depose_par uuid;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'editions_ressources_statut_production_check') then
    alter table public.editions_ressources add constraint editions_ressources_statut_production_check
      check (statut_production is null or statut_production in ('idee','a_etudier','a_produire','en_cours','a_corriger','a_valider','valide','pret_publier','publie','archive'));
  end if;
end $$;
create index if not exists editions_ressources_sha_idx on public.editions_ressources (sha256);
create index if not exists editions_ressources_classement_idx on public.editions_ressources (niveau, matiere, type_support, statut_production);

create or replace function public.editions_ressources_garde_circuit() returns trigger language plpgsql security definer set search_path = public as $$
declare f boolean := public.is_fondatrice();
begin
  if tg_op = 'INSERT' then
    if not f and coalesce(new.statut_production, 'a_etudier') not in ('idee','a_etudier','en_cours','a_valider') then raise exception 'Statut réservé à la fondatrice.'; end if;
    if not f then new.depose_par := auth.uid(); new.publication := 'brouillon'; end if;   -- tout dépôt reste privé
  else
    if not f and new.publication is distinct from old.publication then raise exception 'La publication est réservée à la fondatrice.'; end if;
    if old.statut_production is not null and not public.atelier_transition_permise(old.statut_production, new.statut_production, f) then
      raise exception 'Passage de statut non autorisé (% → %).', old.statut_production, new.statut_production; end if;
  end if;
  return new;
end $$;
drop trigger if exists editions_ressources_garde_circuit on public.editions_ressources;
create trigger editions_ressources_garde_circuit before insert or update on public.editions_ressources for each row execute function public.editions_ressources_garde_circuit();

do $$ begin
  -- La règle « fondatrice : tout » existante est conservée ; l'assistante éditoriale (permissions EDITIONS) est AJOUTÉE.
  drop policy if exists ressources_assistante_lire on public.editions_ressources;
  create policy ressources_assistante_lire on public.editions_ressources for select to authenticated using (
    public.a_permission('editions.ressources.consulter', 'EDITIONS') and collection !~* '(bsh|secret|adulte|after.?dark)');
  drop policy if exists ressources_assistante_deposer on public.editions_ressources;
  create policy ressources_assistante_deposer on public.editions_ressources for insert to authenticated with check (
    public.a_permission('editions.fiches.creer', 'EDITIONS') and collection !~* '(bsh|secret|adulte|after.?dark)');
  drop policy if exists ressources_assistante_modifier on public.editions_ressources;
  create policy ressources_assistante_modifier on public.editions_ressources for update to authenticated
    using (depose_par = auth.uid() and public.a_permission('editions.brouillons.modifier', 'EDITIONS'))
    with check (depose_par = auth.uid() and public.a_permission('editions.brouillons.modifier', 'EDITIONS') and collection !~* '(bsh|secret|adulte|after.?dark)');
end $$;

-- ── Compartiment PRIVÉ des dépôts (originaux, pages extraites, miniatures, pièces de la boîte à idées) ──
do $$ begin
  if exists (select 1 from information_schema.columns where table_schema = 'storage' and table_name = 'buckets' and column_name = 'allowed_mime_types') then
    execute $x$insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
      values ('editions-pedago', 'editions-pedago', false, 52428800, array['application/pdf','image/png','image/jpeg','image/webp','application/zip',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/msword'])
      on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types$x$;
  else
    insert into storage.buckets (id, name, public) values ('editions-pedago', 'editions-pedago', false) on conflict (id) do update set public = false;
  end if;
end $$;
do $$ begin
  drop policy if exists pedago_deposer on storage.objects;
  create policy pedago_deposer on storage.objects for insert to authenticated with check (
    bucket_id = 'editions-pedago' and (storage.foldername(name))[1] = auth.uid()::text
    and (public.is_fondatrice() or public.a_permission('editions.fiches.creer', 'EDITIONS') or public.a_permission('editions.projets.collectifs', 'EDITIONS')));
  drop policy if exists pedago_lire on storage.objects;
  create policy pedago_lire on storage.objects for select to authenticated using (
    bucket_id = 'editions-pedago' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_fondatrice()
      or public.a_permission('editions.ressources.consulter', 'EDITIONS')));
  drop policy if exists pedago_supprimer on storage.objects;
  create policy pedago_supprimer on storage.objects for delete to authenticated using (
    bucket_id = 'editions-pedago' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_fondatrice()));
end $$;

comment on table public.editions_idees is 'Atelier pédagogique (0159) : boîte à idées de Bella''Studio Éditions ; circuit en 10 statuts gardé en base ; fichiers privés (editions-pedago).';
